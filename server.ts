import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  EndSensitivity,
  GoogleGenAI,
  Modality,
  StartSensitivity,
  ThinkingLevel,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const portArgIdx = process.argv.indexOf('--port');
const cliPort =
  portArgIdx !== -1 && process.argv[portArgIdx + 1]
    ? Number(process.argv[portArgIdx + 1])
    : 0;
const defaultAppPort = Number(process.env.DEFAULT_APP_PORT || 0);
const nginxPort = Number(process.env.NGINX_PORT || 0);
const envPort = Number(process.env.PORT || 0);

// In AI Studio proxy containers, Nginx holds port 8080 (NGINX_PORT=8080) and forwards to 3000.
// In direct Cloud Run publish containers (no NGINX_PORT), Cloud Run routes directly to PORT (e.g. 8080).
const PORT =
  cliPort ||
  (nginxPort && envPort === nginxPort
    ? defaultAppPort || 3000
    : envPort || defaultAppPort || 3000);

const DIST_PATH = path.resolve(__dirname, 'dist');
const IS_TSX_DEV = process.execArgv.some((arg) => arg.includes('tsx'));
const IS_PROD =
  process.env.NODE_ENV === 'production' ||
  (!IS_TSX_DEV && fs.existsSync(path.join(DIST_PATH, 'index.html')));

// Lazy-initialized Gemini clients so server starts cleanly even before secrets are injected
let _ai: GoogleGenAI | null = null;
let _aiKey: string | undefined;
function getAi(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY;
  if (!_ai || _aiKey !== key) {
    _aiKey = key;
    _ai = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return _ai;
}

let _liveAi: GoogleGenAI | null = null;
let _liveAiKey: string | undefined;
function getLiveAi(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY;
  if (!_liveAi || _liveAiKey !== key) {
    _liveAiKey = key;
    _liveAi = new GoogleGenAI({
      apiKey: key,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return _liveAi;
}

let _ttsAi: GoogleGenAI | null = null;
let _ttsAiKey: string | undefined;
function getTtsAi(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY;
  if (!_ttsAi || _ttsAiKey !== key) {
    _ttsAiKey = key;
    _ttsAi = new GoogleGenAI({
      apiKey: key,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return _ttsAi;
}

// Locked voice profiles: Charon (JOE - warm Indonesian adult male), Aoede (JORA - warm Indonesian adult female)
const LOCKED_VOICE_NAME = 'Charon';
const ALLOWED_VOICES = new Set(['Charon', 'Aoede']);

interface RobotTtsPayload {
  audioBase64: string;
  mimeType: string;
  voiceName: string;
}

// L1 memory + L2 disk cache + in-flight deduplication for robot portal greetings
const robotTtsCache = new Map<string, RobotTtsPayload>();
const inflightRobotTts = new Map<string, Promise<RobotTtsPayload>>();
const MAX_ROBOT_TTS_CACHE = 80;
const MAX_ROBOT_TTS_DISK_FILES = 100;
const ROBOT_TTS_DISK_CACHE_DIR = path.join(os.tmpdir(), 'joe_jora_robot_tts_cache_v1');

// Quota circuit breakers so exhausted free-tier endpoints are not spammed repeatedly
let liveTtsQuotaBlockedUntilMs = 0;
let ttsLiteQuotaBlockedUntilMs = 0;

function isQuotaExceededError(errMsg: string): boolean {
  return /429|RESOURCE_EXHAUSTED|quota exceeded|rate.?limit/i.test(errMsg);
}

function parseQuotaRetryDelayMs(errMsg: string, defaultMs = 30 * 60 * 1000): number {
  const secMatch = /"retryDelay"\s*:\s*"(\d+)s"/i.exec(errMsg);
  if (secMatch) {
    const parsedMs = Number(secMatch[1]) * 1000;
    if (Number.isFinite(parsedMs) && parsedMs > 0) {
      return Math.min(6 * 60 * 60 * 1000, Math.max(60 * 1000, parsedMs));
    }
  }
  return defaultMs;
}

function getRobotTtsDiskPath(cacheKey: string): string {
  const hash = crypto.createHash('sha256').update(`v2:${cacheKey}`).digest('hex');
  return path.join(ROBOT_TTS_DISK_CACHE_DIR, `${hash}.wav`);
}

function readRobotTtsDiskCache(cacheKey: string, voiceName: string): RobotTtsPayload | null {
  try {
    const filePath = getRobotTtsDiskPath(cacheKey);
    if (!fs.existsSync(filePath)) return null;
    const wavBuf = fs.readFileSync(filePath);
    if (wavBuf.length < 44) return null;
    return {
      audioBase64: wavBuf.toString('base64'),
      mimeType: 'audio/wav',
      voiceName,
    };
  } catch {
    return null;
  }
}

function writeRobotTtsDiskCache(cacheKey: string, wavBuf: Buffer): void {
  try {
    fs.mkdirSync(ROBOT_TTS_DISK_CACHE_DIR, { recursive: true });
    const filePath = getRobotTtsDiskPath(cacheKey);
    fs.writeFileSync(filePath, wavBuf);

    // Prune oldest cached WAVs if disk cache exceeds bound
    const files = fs
      .readdirSync(ROBOT_TTS_DISK_CACHE_DIR)
      .filter((f) => f.endsWith('.wav'));
    if (files.length > MAX_ROBOT_TTS_DISK_FILES) {
      const sorted = files
        .map((f) => {
          const full = path.join(ROBOT_TTS_DISK_CACHE_DIR, f);
          try {
            return { full, mtimeMs: fs.statSync(full).mtimeMs };
          } catch {
            return { full, mtimeMs: 0 };
          }
        })
        .sort((a, b) => a.mtimeMs - b.mtimeMs);
      const toRemove = sorted.slice(0, files.length - MAX_ROBOT_TTS_DISK_FILES);
      for (const item of toRemove) {
        try {
          fs.unlinkSync(item.full);
        } catch {
          // ignore cleanup race
        }
      }
    }
  } catch {
    // Disk cache is best-effort
  }
}

function ensureWavBuffer(rawBuf: Buffer, sampleRate = 24000): Buffer {
  // Unary gemini-3.8-flash-lite-tts returns a complete RIFF/WAV file by default.
  if (rawBuf.length >= 12 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF') {
    return rawBuf;
  }
  // Wrap raw 16-bit mono PCM (from Gemini Live API) in a standard 44-byte WAV header
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + rawBuf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(rawBuf.length, 40);
  return Buffer.concat([header, rawBuf]);
}

async function synthesizeRobotSpeechViaLive(
  speaker: 'joe' | 'jora',
  voiceName: 'Charon' | 'Aoede',
  text: string
): Promise<Buffer> {
  const personaInstruction =
    speaker === 'jora'
      ? 'Kamu adalah JORA, asisten robot kelas perempuan Indonesia yang ramah, ceria, dan hangat. Tugasmu HANYA membacakan kalimat Bahasa Indonesia yang diberikan pengguna secara persis dengan intonasi alami. Jangan menambahkan salam lain, komentar, atau kata tambahan apa pun.'
      : 'Kamu adalah JOE, asisten robot kelas laki-laki Indonesia yang ramah, hangat, dan antusias. Tugasmu HANYA membacakan kalimat Bahasa Indonesia yang diberikan pengguna secara persis dengan intonasi alami. Jangan menambahkan salam lain, komentar, atau kata tambahan apa pun.';

  let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
  const audioChunks: Buffer[] = [];
  let outputSampleRate = 24000;
  let settled = false;
  let resolveAudio!: (buf: Buffer) => void;
  let rejectAudio!: (err: Error) => void;

  const audioDonePromise = new Promise<Buffer>((resolve, reject) => {
    resolveAudio = resolve;
    rejectAudio = reject;
  });

  const finishSuccess = () => {
    if (settled) return;
    settled = true;
    const pcmBuf = audioChunks.length === 1 ? audioChunks[0] : Buffer.concat(audioChunks);
    if (pcmBuf.byteLength === 0) {
      rejectAudio(new Error('Gemini Live tidak mengembalikan data audio.'));
      return;
    }
    resolveAudio(ensureWavBuffer(pcmBuf, outputSampleRate));
  };

  const finishError = (err: Error) => {
    if (settled) return;
    settled = true;
    rejectAudio(err);
  };

  const timeoutHandle = setTimeout(() => {
    if (audioChunks.length > 0) {
      finishSuccess();
    } else {
      finishError(new Error('Batas waktu sintesis suara Gemini Live tercapai.'));
    }
  }, 15000);

  try {
    liveSession = await getLiveAi().live.connect({
      model: 'gemini-4-live',
      config: {
        responseModalities: [Modality.AUDIO],
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MINIMAL,
        },
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName,
            },
          },
        },
        systemInstruction: personaInstruction,
      },
      callbacks: {
        onopen: () => {},
        onmessage: (serverMsg: LiveServerMessage) => {
          const content = serverMsg.serverContent;
          if (!content) return;
          for (const part of content.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              const mime = String(part.inlineData.mimeType || '');
              const rateMatch = /rate=(\d+)/i.exec(mime);
              if (rateMatch) {
                const parsedRate = Number(rateMatch[1]);
                if (parsedRate > 0) outputSampleRate = parsedRate;
              }
              audioChunks.push(Buffer.from(part.inlineData.data, 'base64'));
            }
          }
          if (content.turnComplete) {
            finishSuccess();
          }
        },
        onerror: (errEvent) => {
          const msg =
            errEvent instanceof Error
              ? errEvent.message
              : typeof errEvent === 'object' && errEvent && 'message' in errEvent
              ? String((errEvent as { message: unknown }).message)
              : 'Koneksi Gemini Live mengalami gangguan.';
          finishError(new Error(msg));
        },
        onclose: () => {
          if (audioChunks.length > 0) {
            finishSuccess();
          } else {
            finishError(new Error('Sesi Gemini Live tertutup sebelum audio selesai.'));
          }
        },
      },
    });

    liveSession.sendClientContent({
      turns: [
        {
          role: 'user',
          parts: [
            {
              text: `Bacakan kalimat berikut dengan persis, jelas, dan alami:\n${text}`,
            },
          ],
        },
      ],
      turnComplete: true,
    });

    return await audioDonePromise;
  } finally {
    clearTimeout(timeoutHandle);
    if (liveSession) {
      try {
        liveSession.close();
      } catch {
        // ignore close errors
      }
    }
  }
}

async function synthesizeRobotSpeechViaTtsLite(
  speaker: 'joe' | 'jora',
  voiceName: 'Charon' | 'Aoede',
  text: string
): Promise<Buffer> {
  const stylePrompt =
    speaker === 'jora'
      ? 'Warm, cheerful, articulate Indonesian adult female classroom assistant speaking Bahasa Indonesia naturally and encouragingly'
      : 'Warm, friendly, articulate Indonesian adult male classroom assistant speaking Bahasa Indonesia naturally and enthusiastically';

  const response = await getTtsAi().models.generateContent({
    model: 'gemini-3.8-flash-lite-tts',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text,
            speechMetadata: {
              style: stylePrompt,
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName,
          },
        },
      },
    },
  });

  const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  const base64Audio = inlineData?.data;
  if (!base64Audio) {
    throw new Error('Audio TTS tidak tersedia dari model.');
  }
  const rawBuf = Buffer.from(base64Audio, 'base64');
  return ensureWavBuffer(rawBuf, 24000);
}

// Jarvis-style real classroom tool declarations executed by Robot JOE & JORA on Pak Guru Asari's voice commands
const JOE_TOOLS: FunctionDeclaration[] = [
  {
    name: 'start_attendance',
    description:
      'Membuka papan absensi kelas tertentu (misalnya 7A, 7B, 8A, 9A) dan mengembalikan daftar lengkap siswa kelas tersebut untuk dipanggil satu per satu oleh asisten robot yang sedang aktif.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        className: {
          type: Type.STRING,
          description: 'Nama kelas yang akan diabsen, misalnya "7A", "7B", "8A", atau "9A".',
        },
      },
      required: ['className'],
    },
  },
  {
    name: 'mark_attendance',
    description:
      'Mencatat status kehadiran satu siswa pada papan absensi aktif (hadir, izin, sakit, atau alpha) lalu mengembalikan nama siswa berikutnya yang belum diabsen.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        studentName: {
          type: Type.STRING,
          description: 'Nama lengkap, nama panggilan, atau nomor urut siswa yang sedang diabsen.',
        },
        status: {
          type: Type.STRING,
          description: 'Status kehadiran siswa: "hadir", "izin", "sakit", atau "alpha".',
          enum: ['hadir', 'izin', 'sakit', 'alpha'],
        },
        className: {
          type: Type.STRING,
          description: 'Opsional: nama kelas jika belum terbuka.',
        },
      },
      required: ['studentName', 'status'],
    },
  },
  {
    name: 'get_attendance_summary',
    description:
      'Mengambil rekap jumlah kehadiran (hadir, izin, sakit, alpha, dan yang belum dipanggil) untuk kelas yang sedang aktif atau kelas tertentu.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        className: {
          type: Type.STRING,
          description: 'Opsional: nama kelas, misalnya "7A".',
        },
      },
    },
  },
  {
    name: 'finalize_attendance_recap',
    description:
      'Menutup papan rekapan absensi hari ini secara otomatis HANYA SETELAH seluruh siswa selesai diabsen, papan rekapan sudah ditampilkan, robot sudah menanyakan apakah ada perubahan kepada Pak Guru Asari, dan Pak Guru Asari mengonfirmasi bahwa tidak ada perubahan / sudah sesuai / silakan ditutup.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        confirmed: {
          type: Type.BOOLEAN,
          description: 'Set true jika Pak Guru Asari sudah mengonfirmasi tidak ada perubahan dan rekapan boleh ditutup otomatis.',
        },
        className: {
          type: Type.STRING,
          description: 'Opsional: nama kelas yang rekapan absensinya diselesaikan.',
        },
      },
      required: ['confirmed'],
    },
  },
  {
    name: 'pick_random_student',
    description:
      'Memilih satu siswa secara acak dari daftar kelas untuk memimpin doa di depan kelas ("pimpin_doa"), maju ke depan kelas menerima pertanyaan acak terkait materi ("pertanyaan_materi"), menjawab pertanyaan singkat ("jawab_pertanyaan"), atau maju presentasi ("maju_presentasi"), lalu menampilkannya di layar. Khusus "pertanyaan_materi", sistem otomatis menyalakan kamera depan kelas agar robot dapat mendeteksi siswa sudah berada di depan kelas sebelum memberikan pertanyaan.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        className: {
          type: Type.STRING,
          description: 'Opsional: nama kelas (misalnya "7A"). Jika kosong menggunakan kelas aktif.',
        },
        purpose: {
          type: Type.STRING,
          description:
            'Tujuan pemilihan siswa: gunakan "pimpin_doa" untuk memimpin doa, "pertanyaan_materi" jika Pak Guru Asari meminta memberikan pertanyaan acak sesuai materi kepada siswa dan menyuruhnya maju ke depan kelas, "jawab_pertanyaan", "maju_presentasi", atau "umum".',
          enum: ['pimpin_doa', 'pertanyaan_materi', 'jawab_pertanyaan', 'maju_presentasi', 'umum'],
        },
        topicFocus: {
          type: Type.STRING,
          description:
            'Opsional: fokus topik materi spesifik yang diminta Pak Guru Asari untuk ditanyakan kepada siswa terpilih.',
        },
      },
    },
  },
  {
    name: 'confirm_student_at_front',
    description:
      'Panggil fungsi ini SEGERA saat siswa yang dipanggil maju untuk "pertanyaan_materi" SUDAH TERDETEKSI berada di depan kelas (terlihat berdiri di kamera depan kelas atau siswa/Pak Guru mengonfirmasi sudah siap di depan). Setelah memanggil fungsi ini, robot langsung memberikan 1 pertanyaan acak sesuai materi kepada siswa tersebut.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        studentName: {
          type: Type.STRING,
          description: 'Nama siswa yang sudah terdeteksi berdiri di depan kelas.',
        },
        detectedVia: {
          type: Type.STRING,
          description: 'Cara deteksi kehadiran siswa di depan kelas: "kamera" atau "suara".',
          enum: ['kamera', 'suara'],
        },
      },
    },
  },
  {
    name: 'enter_standby_mode',
    description:
      'Memasukkan robot JOE / JORA ke Mode Standby (diam tenang di layar sampai Pak Guru Asari memanggil lagi dengan "Halo JOE" atau "Halo JORA"). WAJIB dipanggil HANYA SETELAH Pak Guru Asari memberikan konfirmasi/izin secara eksplisit (berlaku untuk SEMUA kondisi: setelah membuka materi/slide, setelah menjelaskan materi tambahan, setelah sesi menunjuk siswa/pertanyaan, maupun perintah langsung).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        reason: {
          type: Type.STRING,
          description:
            'Alasan singkat masuk mode standby, misalnya "konfirmasi_pak_guru_setelah_buka_materi", "konfirmasi_pak_guru_setelah_penjelasan", "konfirmasi_pak_guru_setelah_tanya_siswa", atau "perintah_pak_guru".',
        },
      },
    },
  },
  {
    name: 'start_class_timer',
    description:
      'Menyalakan timer hitung mundur di layar kelas (misalnya untuk diskusi kelompok, kuis, atau pengerjaan tugas).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        minutes: {
          type: Type.NUMBER,
          description: 'Durasi timer dalam menit (misalnya 3, 5, 10).',
        },
        label: {
          type: Type.STRING,
          description: 'Label kegiatan timer, misalnya "Diskusi Kelompok" atau "Kuis Cepat".',
        },
      },
      required: ['minutes'],
    },
  },
  {
    name: 'open_chapter_material',
    description:
      'Membuka materi bab Pendidikan Pancasila tertentu di layar proyektor sesuai perintah Pak Guru Asari.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        grade: {
          type: Type.INTEGER,
          description: 'Kelas SMP: 7, 8, atau 9.',
        },
        chapterNumber: {
          type: Type.INTEGER,
          description: 'Nomor bab: 1 sampai 6.',
        },
        topicQuery: {
          type: Type.STRING,
          description: 'Kata kunci topik bab jika nomor bab tidak disebut.',
        },
        taskMode: {
          type: Type.STRING,
          description: 'Mode materi: materi_lengkap, contoh_nyata, atau diskusi_praktik.',
          enum: ['materi_lengkap', 'contoh_nyata', 'diskusi_praktik'],
        },
        presenterRole: {
          type: Type.STRING,
          description:
            'Peran asisten robot saat materi tampil: "joe_presenter" jika diminta menjelaskan materi, atau "slide_assistant" jika hanya menampilkan/menggeser slide dan Pak Guru Asari asli yang menjelaskan.',
          enum: ['joe_presenter', 'slide_assistant'],
        },
      },
    },
  },
  {
    name: 'control_slide',
    description:
      'Mengontrol papan slide proyektor (Alur 6 Tahap Kurikulum Merdeka) dan seluruh tampilan materi: buka slide, tutup slide/materi/rangkuman/presentasi ("close" — WAJIB dipanggil saat diminta tutup slide materi atau tutup materi), slide berikutnya, slide sebelumnya, lompat ke nomor slide 1-6 (1=Berkesadaran/Mindful, 2=Video Materi YouTube, 3=Isi Materi Lengkap, 4=Bermakna/Meaningful Contoh Nyata & Studi Kasus, 5=Menggembirakan/Joyful, 6=Tugas Proyek Individu & Kelompok), perbesar/fullscreen slide, atau keluar dari fullscreen.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description:
            'Aksi slide: "open", "close" (tutup papan slide materi, rangkuman, katalog materi, dan presentasi), "next", "prev", "goto", "fullscreen" (perbesar slide layar penuh), atau "exit_fullscreen" (kecilkan / keluar layar penuh).',
          enum: ['open', 'close', 'next', 'prev', 'goto', 'fullscreen', 'exit_fullscreen'],
        },
        slideNumber: {
          type: Type.INTEGER,
          description:
            'Nomor slide/tahap 1 sampai 6 jika action adalah "goto" (1=Berkesadaran, 2=Video Materi, 3=Isi Materi Lengkap, 4=Bermakna, 5=Menggembirakan, 6=Tugas Proyek).',
        },
        presenterRole: {
          type: Type.STRING,
          description:
            'Opsional: ubah peran menjadi "slide_assistant" (Pak Guru Asari yang menjelaskan) atau "joe_presenter" (asisten robot yang menjelaskan).',
          enum: ['joe_presenter', 'slide_assistant'],
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'play_youtube_video',
    description:
      'Masuk ke Slide 2 Video Materi, langsung memutar video pembelajaran bersumber dari YouTube, dan memperbesar tampilan video menjadi layar penuh (fullscreen). Panggil saat Pak Guru Asari menyuruh memutar video YouTube atau video materi.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        fullscreen: {
          type: Type.BOOLEAN,
          description: 'true (default) untuk memperbesar tampilan video YouTube menjadi fullscreen layar penuh.',
        },
        videoIndex: {
          type: Type.INTEGER,
          description: 'Opsional: nomor video rekomendasi YouTube (1, 2, atau 3). Default 1.',
        },
      },
    },
  },
  {
    name: 'start_ice_breaking',
    description:
      'Membuka, memutar, menggulir (scroll ke bawah/atas), kembali ke daftar poster, atau menutup galeri Ice Breaking Video YouTube (14 video senam & penyegar kelas berposter: 1. Senam Maumere, 2. Clap Snap, 3. Banana, 4. DJ Hati Yang Luka, 5. Anak Sekolah Chrisye, 6. Kalau Cinta Sudah Membara, 7. Dance Monkey, 8. It\'s My Life Bon Jovi, 9. Jena Jena, 10. Senam India Dil Laga Liya, 11. Goyang Menyala-Nyala, 12. Astaga Bercanda, 13. Teh Hijau, 14. Tor Monitor Ketua).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description:
            'Aksi Ice Breaking Video: "open" (tampilkan galeri poster 14 video di layar), "play" (putar video sesuai nomor 1-14 atau judul), "scroll_down" (geser/skrol daftar video ke bawah), "scroll_up" (geser/skrol ke atas), "scroll_top" (kembali ke paling atas), "scroll_bottom" (geser ke paling bawah), "back_to_list" (kembali dari pemutar video ke daftar poster), atau "close" (tutup Ice Breaking Video).',
          enum: [
            'open',
            'play',
            'scroll_down',
            'scroll_up',
            'scroll_top',
            'scroll_bottom',
            'back_to_list',
            'close',
          ],
        },
        videoQuery: {
          type: Type.STRING,
          description:
            'Opsional (khusus action "play"): nomor urut 1 sampai 14 atau kata kunci judul video Ice Breaking (mis. "Maumere", "Clap Snap", "Banana", "Hati Yang Luka", "Anak Sekolah", "Cinta Membara", "Dance Monkey", "Bon Jovi", "Jena Jena", "Senam India", "Goyang Menyala", "Astaga Bercanda", "Teh Hijau", "Tor Monitor Ketua", atau "nomor 5"). Kosongkan jika Pak Guru baru menyuruh "buka ice breaking" agar seluruh poster tampil di layar.',
        },
      },
    },
  },
  {
    name: 'control_camera',
    description: 'Menyalakan atau mematikan kamera kelas untuk mengamati siswa secara langsung.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        enabled: {
          type: Type.BOOLEAN,
          description: 'true untuk menyalakan kamera, false untuk mematikan kamera.',
        },
      },
      required: ['enabled'],
    },
  },
  {
    name: 'perform_robot_gesture',
    description:
      'Membuat tubuh robot 3D yang sedang aktif melakukan gerakan ramah/lucu (melambaikan tangan, hormat, menyapa siswa, atau bergembira). Panggil saat menyapa pagi atau diminta menyapa kelas.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        reason: {
          type: Type.STRING,
          description: 'Alasan singkat gerakan, misalnya "sapa_pagi" atau "semangat_kelas".',
        },
      },
    },
  },
  {
    name: 'control_robot_stage_pose',
    description:
      'Mengatur arah hadap dan posisi berdiri robot 3D JOE dan/atau JORA di panggung: balik badan menghadap ke belakang (face_back), balik menghadap ke depan kembali (face_front), bertukar tempat kiri-kanan antara JOE dan JORA (swap_positions), atau mengembalikan posisi kiri-kanan ke posisi awal (reset_positions).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description:
            'Aksi posisi robot: "face_back" (balik badan menghadap ke belakang), "face_front" (hadap ke depan/kamera kembali), "swap_positions" (bertukar tempat kiri dan kanan antara JOE dan JORA), atau "reset_positions" (kembali ke posisi awal JOE kiri & JORA kanan sambil menghadap depan).',
          enum: ['face_back', 'face_front', 'swap_positions', 'reset_positions'],
        },
        target: {
          type: Type.STRING,
          description:
            'Target robot untuk face_back / face_front: "joe" (hanya JOE), "jora" (hanya JORA), atau "both" (keduanya). Untuk swap_positions boleh diisi "both".',
          enum: ['joe', 'jora', 'both'],
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'control_app_menu',
    description:
      'Membuka/menampilkan atau menutup/menyembunyikan menu, modal, panel, atau indikator di layar aplikasi: Progress Pencapaian Kompetensi Kurikulum Merdeka Fase D (progress_kompetensi), Menu Atas & Tombol Kontrol Bawah (menu_dan_kontrol), Menu Bagian Atas saja (menu_atas), Tombol Kontrol Bawah saja (panel_kontrol), Dashboard Admin Pak Guru Asari, Dashboard Inspirasi Ruang Murid untuk melihat aktivitas berbagi karya, tips belajar, refleksi Pancasila, dan motivasi murid (dashboard_inspirasi), Materi Khusus Dasar Public Speaking SMP lengkap 5 slide presentasi bergambar, grafik motion & latihan mikrofon (public_speaking), Kenali Suara, Data Kelas, Absensi, Rekap Kehadiran Bulanan & Laporan Wali Kelas (rekap_bulanan), Buku Administrasi Nilai Pegangan Guru — Asesmen Formatif Non-Rapor (nilai_formatif) & Asesmen Sumatif/Rapor (nilai_sumatif / buku_nilai), Poin Keaktifan & Lencana Karakter Pancasila (karakter), Mode Debat & Studi Kasus Mini JOE vs JORA (debat), Slide, Rangkuman Materi, Generator LKPD & Rubrik Siap Cetak (lkpd), Mode Refleksi Akhir Pelajaran 2 Menit & Jurnal Mengajar Otomatis (refleksi), Halaman Panduan Lengkap Aplikasi & Daftar Perintah Suara Robot (panduan), Materi (Katalog 18 Bab), Analisis AI, Remote HP Guru, Ice Breaking Video (Galeri 14 Poster Video YouTube), atau semua menu sekaligus.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        menu: {
          type: Type.STRING,
          description:
            'Nama menu/panel aplikasi yang dituju: "progress_kompetensi", "menu_dan_kontrol", "menu_atas", "panel_kontrol", "admin", "dashboard_inspirasi" (Dashboard Inspirasi Ruang Murid untuk melihat aktivitas berbagi karya & inspirasi para murid), "public_speaking" (Materi Khusus Dasar Public Speaking SMP: 5 slide presentasi grafik gambar & motion + latihan langsung), "kenali_suara", "data_kelas", "absensi", "rekap_bulanan", "buku_nilai", "nilai_formatif", "nilai_sumatif", "karakter" (papan poin keaktifan & lencana karakter Pancasila), "debat" (mode debat & studi kasus mini JOE vs JORA), "slide", "rangkuman", "lkpd", "refleksi" (mode refleksi 2 menit & jurnal mengajar otomatis), "panduan" (halaman panduan lengkap aplikasi, daftar perintah suara robot, Songkok Taud & Haruas, serta panduan bab aktif), "materi", "analisis", "remote_hp", "ice_breaking", atau "semua".',
          enum: [
            'progress_kompetensi',
            'menu_dan_kontrol',
            'menu_atas',
            'panel_kontrol',
            'admin',
            'dashboard_inspirasi',
            'public_speaking',
            'kenali_suara',
            'data_kelas',
            'absensi',
            'rekap_bulanan',
            'buku_nilai',
            'nilai_formatif',
            'nilai_sumatif',
            'karakter',
            'debat',
            'slide',
            'rangkuman',
            'lkpd',
            'refleksi',
            'panduan',
            'materi',
            'analisis',
            'remote_hp',
            'ice_breaking',
            'semua',
          ],
        },
        action: {
          type: Type.STRING,
          description: '"open" untuk membuka/menampilkan menu atau indikator, atau "close" untuk menutup/menyembunyikan.',
          enum: ['open', 'close'],
        },
        slideNumber: {
          type: Type.INTEGER,
          description:
            'Opsional khusus menu "public_speaking" (LDK Public Speaking SMP — 21 slide): 0=Sampul, 1=Tujuan Pembelajaran, 2=Pemanasan Berani Bicara, 3=Apa Itu Public Speaking, 4=Di Sekitar Kita, 5=Penting Bagi Pemimpin, 6=Hambatan Berbicara, 7=Atasi Rasa Gugup, 8=Lima Teknik Dasar, 9=Teknik 1 Suara Meyakinkan, 10=Teknik 2 Bahasa Tubuh, 11=Teknik 3 Kontak Mata, 12=Rumus P-B-I, 13=Contoh Kebersihan Sekolah, 14=Etika Komunikasi Pemimpin, 15=Praktik 1 Bicara 1 Menit, 16=Praktik 2 Arahan Ketua OSIS Jumat Bersih, 17=Praktik 3 Pidato Pemimpin Muda, 18=Penilaian Praktik (100 Poin), 19=Refleksi & Komitmen, 20=Penutup.',
        },
        expanded: {
          type: Type.BOOLEAN,
          description:
            'Opsional khusus menu "progress_kompetensi": true (default saat diminta menampilkan detail progress) untuk membuka rincian lengkap 4 elemen & daftar bab, atau false untuk hanya menampilkan indikator ringkas di sudut atas layar.',
        },
        autoRunAnalysis: {
          type: Type.BOOLEAN,
          description:
            'Opsional: set true jika menu adalah "analisis" dan Pak Guru Asari juga meminta langsung menjalankan evaluasi/analisis sesi sekarang.',
        },
      },
      required: ['menu', 'action'],
    },
  },
  {
    name: 'control_app_feature',
    description:
      'Mengaktifkan, mematikan, atau mengatur fitur-fitur aplikasi: putar/matikan lagu daerah Kabupaten Buol (background_music — tersedia 5 pilihan: Bvuoyo Lripu Versi Instrumen, Bvuoyo Lripu Versi Vokal Anak, Bvuoyo Lripu Versi Vokal Dewasa, Morindo, dan Gigile), ganti tampilan Mode Siang atau Mode Malam (display_theme), Auto-Sync Slide, lanjutkan Auto-Slide, ganti kamera depan/belakang, bisukan mikrofon, ganti peran slide (Asisten Slide vs Penyampai Materi), ganti mode tugas materi, ganti kostum robot adat Buol/modern, atau akhiri sesi suara JOE/JORA.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        feature: {
          type: Type.STRING,
          description:
            'Fitur yang dikontrol: "background_music" (putar atau matikan lagu daerah Buol: Bvuoyo Lripu / Morindo / Gigile), "display_theme" (ganti tampilan Mode Siang terang vs Mode Malam gelap), "auto_sync", "resume_auto_slide", "switch_camera", "mute_microphone", "slide_role_assistant", "slide_role_presenter", "task_mode", "robot_costume" (ganti busana adat Kabupaten Buol vs robot modern), atau "stop_session".',
          enum: [
            'background_music',
            'display_theme',
            'auto_sync',
            'resume_auto_slide',
            'switch_camera',
            'mute_microphone',
            'slide_role_assistant',
            'slide_role_presenter',
            'task_mode',
            'robot_costume',
            'stop_session',
          ],
        },
        enabled: {
          type: Type.BOOLEAN,
          description:
            'Opsional: true untuk menyalakan / memutar lagu, atau false untuk mematikan / menghentikan lagu (dipakai untuk background_music dan auto_sync).',
        },
        theme: {
          type: Type.STRING,
          description:
            'Opsional (khusus feature "display_theme"): "day" untuk Mode Siang (tampilan terang/cerah), "night" untuk Mode Malam (tampilan gelap), atau "toggle" untuk menukar mode siang/malam.',
          enum: ['day', 'night', 'toggle'],
        },
        track: {
          type: Type.STRING,
          description:
            'Opsional (khusus feature "background_music"): lagu yang dipilih Pak Guru Asari: "instrumen" (Bvuoyo Lripu Versi Instrumen), "vokal_anak" (Bvuoyo Lripu Versi Vokal Anak), "vokal_dewasa" (Bvuoyo Lripu Versi Vokal Dewasa), "morindo" (Morindo), "gigile" (Gigile), atau judul/nomor lagu kustom yang diunggah Pak Guru di Dashboard Admin. WAJIB KOSONGKAN parameter ini jika Pak Guru baru bilang "putar musik" tanpa menyebut judul/versi agar form daftar lagu berposter tampil di tengah antara JOE dan JORA, lalu cukup tanyakan singkat "Lagu mana yang akan diputar Pak Guru Asari?" tanpa menyebutkan judul lagu satu per satu.',
        },
        taskMode: {
          type: Type.STRING,
          description:
            'Opsional: mode pembelajaran jika feature adalah "task_mode": "materi_lengkap", "contoh_nyata", atau "diskusi_praktik".',
          enum: ['materi_lengkap', 'contoh_nyata', 'diskusi_praktik'],
        },
        costume: {
          type: Type.STRING,
          description:
            'Opsional: jenis kostum robot jika feature adalah "robot_costume": "adat_buol" (Busana Adat Daerah Kabupaten Buol) atau "modern" (Kostum Robot Modern).',
          enum: ['adat_buol', 'modern'],
        },
        volume: {
          type: Type.STRING,
          description:
            'Opsional: penyesuaian volume lagu daerah jika diminta mengubah besar suara.',
          enum: ['rendah', 'sedang', 'tinggi'],
        },
      },
      required: ['feature'],
    },
  },
  {
    name: 'summon_assistant_robot',
    description:
      'Memanggil, memunculkan, atau mengistirahatkan/mengundurkan diri Asisten Robot 3D secara sinematik di layar. ATURAN MUTLAK: Robot yang sudah tampil di layar DILARANG menghilang sebelum ada perintah eksplisit dari Pak Guru Asari! Jika JOE sedang tampil lalu Pak Guru menyuruh "JOE panggil JORA" (atau sebaliknya), WAJIB gunakan target "both" dengan calledByPartner: true agar keduanya tampil berdampingan. Jika Pak Guru menyuruh SALAH SATU robot istirahat / undur diri (mis. "JOE silakan istirahat", "JOE boleh undur diri", atau "JORA silakan istirahat"): set dismissRobot ke robot yang disuruh istirahat ("joe" atau "jora"), lalu set target ke robot yang TETAP tampil di layar ("jora" jika JOE istirahat saat tampil berdua, "joe" jika JORA istirahat saat tampil berdua, atau "none" jika hanya robot itu sendiri yang sedang tampil di layar). JANGAN PERNAH memanggil target "none" untuk menyalakan/mematikan musik!',
    parameters: {
      type: Type.OBJECT,
      properties: {
        target: {
          type: Type.STRING,
          description:
            'Robot yang akan TAMPIL di layar setelah perintah dijalankan: "both" (keduanya tampil berdampingan), "jora" (hanya JORA yang tampil di layar — dipakai saat memanggil JORA saja ATAU saat JOE disuruh istirahat sementara JORA tetap tampil), "joe" (hanya JOE yang tampil di layar — dipakai saat memanggil JOE saja ATAU saat JORA disuruh istirahat sementara JOE tetap tampil), atau "none" (semua robot undur diri / layar kosong).',
          enum: ['none', 'joe', 'jora', 'both'],
        },
        calledByPartner: {
          type: Type.BOOLEAN,
          description:
            'Set true HANYA jika robot aktif diminta memanggil rekan robotnya agar tampil bersama ("both"). Jangan set true saat mengistirahatkan/menyembunyikan robot.',
        },
        dismissRobot: {
          type: Type.STRING,
          description:
            'Isi ketika Pak Guru Asari menyuruh robot tertentu istirahat / undur diri dari layar: "joe" (JOE undur diri), "jora" (JORA undur diri), atau "both" (keduanya undur diri).',
          enum: ['joe', 'jora', 'both'],
        },
      },
      required: ['target'],
    },
  },
  {
    name: 'hand_over_to_partner',
    description:
      'Menyerahkan giliran bicara kepada rekan robot (JORA atau JOE) saat KEDUA robot sedang tampil bersamaan di panggung, ketika Pak Guru Asari atau siswa menyebut, menyapa, bertanya, atau memberi perintah langsung kepada rekan robot tersebut. Panggil tool ini SEGERA lalu JANGAN menjawab pertanyaannya sendiri agar rekan robot tersebut langsung menjawab dengan suaranya sendiri.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        targetRobot: {
          type: Type.STRING,
          description: 'Robot yang dituju oleh Pak Guru Asari atau siswa: "jora" atau "joe".',
          enum: ['joe', 'jora'],
        },
        userMessage: {
          type: Type.STRING,
          description:
            'Kalimat lengkap atau ringkasan akurat dari pertanyaan, ucapan, atau perintah yang baru saja disampaikan Pak Guru Asari atau siswa kepada robot tujuan tersebut.',
        },
      },
      required: ['targetRobot', 'userMessage'],
    },
  },
  {
    name: 'award_character_points',
    description:
      'Memberikan poin keaktifan dan lencana karakter Profil Pelajar Pancasila kepada siswa atas perintah Pak Guru Asari (misalnya "Beri 10 poin gotong royong untuk Ahmad" atau "Kasih lencana bernalar kritis untuk Siti"). Data otomatis tersimpan ke papan klasemen kelas dan rapor sikap.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        studentName: {
          type: Type.STRING,
          description: 'Nama lengkap atau panggilan siswa yang diberi poin/lencana.',
        },
        points: {
          type: Type.NUMBER,
          description: 'Jumlah poin yang diberikan (default 10, rentang 5 sampai 50).',
        },
        badge: {
          type: Type.STRING,
          description:
            'Dimensi lencana Profil Pelajar Pancasila: "beriman" (Beriman & Berakhlak Mulia), "berkebinekaan" (Berkebinekaan Global), "gotong_royong" (Gotong Royong), "mandiri" (Mandiri), "bernalar_kritis" (Bernalar Kritis), atau "kreatif" (Kreatif).',
          enum: [
            'beriman',
            'berkebinekaan',
            'gotong_royong',
            'mandiri',
            'bernalar_kritis',
            'kreatif',
          ],
        },
        reason: {
          type: Type.STRING,
          description: 'Alasan singkat pemberian poin (misalnya "Berani menjawab dengan runtut di depan kelas").',
        },
        className: {
          type: Type.STRING,
          description: 'Opsional: nama kelas jika disebut Pak Guru (mis. "7A", "8B", "9C").',
        },
      },
      required: ['studentName'],
    },
  },
  {
    name: 'start_debate_case',
    description:
      'Membuka atau menutup Mode Debat & Studi Kasus Mini (JOE vs JORA) untuk melatih nalar kritis siswa Pendidikan Pancasila SMP Kelas 7–9. Saat dibuka, JOE dan JORA otomatis tampil berdampingan dan menampilkan studi kasus dilema kelas.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: '"open" untuk membuka mode debat & studi kasus mini (default), atau "close" untuk menutup.',
          enum: ['open', 'close'],
        },
        topicQuery: {
          type: Type.STRING,
          description:
            'Opsional: kata kunci topik kasus yang diminta (mis. "nyontek", "hoaks", "sampah", "piket", "bully", "tata tertib", "media sosial", "pemilu", "budaya").',
        },
        grade: {
          type: Type.NUMBER,
          description: 'Opsional: jenjang kelas SMP (7, 8, atau 9).',
        },
      },
    },
  },
  {
    name: 'start_roleplay_drama',
    description:
      'Membuka atau menutup Panggung Sandiwara / Roleplay Kasus Pancasila (JOE & JORA Berakting) di tengah layar antara JOE dan JORA. Robot akan berakting memainkan konflik nyata kehidupan siswa SMP Kelas 7–9 lalu mengajak siswa menebak Sila Pancasila yang relevan dan memilih penyelesaian terbaik.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: '"open" untuk membuka Panggung Sandiwara Pancasila (default), atau "close" untuk menutup.',
          enum: ['open', 'close'],
        },
        topicQuery: {
          type: Type.STRING,
          description:
            'Opsional: kata kunci naskah drama yang diminta (mis. "dompet", "ibadah", "ejekan", "musyawarah", "hoaks", "kerja bakti", "piket", "bantuan", "media sosial").',
        },
        grade: {
          type: Type.NUMBER,
          description: 'Opsional: jenjang kelas SMP (7, 8, atau 9).',
        },
      },
    },
  },
  {
    name: 'open_student_certificate',
    description:
      'Membuka atau menutup Generator Sertifikat / Piagam Siswa Teladan Pancasila otomatis berdasarkan peringkat Poin Karakter & kehadiran siswa SMPN 2 BIAU, lengkap dengan pratinjau piagam siap cetak PDF dan penganugerahan panggung oleh JOE & JORA.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: '"open" untuk membuka form Sertifikat / Piagam Siswa Teladan (default), atau "close" untuk menutup.',
          enum: ['open', 'close'],
        },
        className: {
          type: Type.STRING,
          description: 'Opsional: nama kelas yang ingin dilihat kandidat siswa teladannya (mis. "7A", "8B", "9C").',
        },
      },
    },
  },
  {
    name: 'close_panels',
    description:
      'Menutup papan absensi, slide, timer, atau semua menu/modal di layar agar kembali menampilkan Robot Asisten layar penuh.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        target: {
          type: Type.STRING,
          description: 'Panel yang ditutup: "all", "attendance", "slides", atau "timer".',
          enum: ['all', 'attendance', 'slides', 'timer'],
        },
      },
    },
  },
];

interface TranscriptTurn {
  speaker: 'guru' | 'siswa';
  text: string;
  timestamp: string;
}

interface AnalyzeSessionBody {
  chapterTitle: string;
  grade: number;
  element: string;
  taskMode: string;
  transcript: TranscriptTurn[];
}

function safeJsonSend(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // Health checks (AI Studio & Cloud Run)
  app.get('/healthz', (_req, res) => {
    res.status(200).send('ok');
  });
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
      voice: LOCKED_VOICE_NAME,
    });
  });

  // ==================== RUANG GURU SERVER-SIDE PASSWORD AUTH ====================
  const TEACHER_SESSION_SECRET =
    process.env.TEACHER_SESSION_SECRET && process.env.TEACHER_SESSION_SECRET.trim().length >= 16
      ? process.env.TEACHER_SESSION_SECRET.trim()
      : crypto.randomBytes(32).toString('hex');
  const DEFAULT_TEACHER_PASS_SALT = 'smpn2biau-ruang-guru-v1-salt';
  const DEFAULT_TEACHER_PASS_HASH_HEX =
    '4ef03b64df5d7bf17396e6385c8ec976d0a0e90eb0bb70e51dceeeb1616bf98c5e152d9f48b98bd82ae55acebf4e13a40f41fc8631152fcfe1fff4199399c29f';
  const TEACHER_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

  interface AuthRateEntry {
    failedCount: number;
    windowStartMs: number;
    blockedUntilMs: number;
  }
  const teacherAuthRateMap = new Map<string, AuthRateEntry>();
  const AUTH_RATE_WINDOW_MS = 5 * 60 * 1000;
  const AUTH_RATE_MAX_FAILS = 10;

  function verifyTeacherPasswordConstantTime(candidate: string): boolean {
    const envPassword = (process.env.TEACHER_ROOM_PASSWORD || '').trim();
    if (envPassword.length > 0) {
      const salt = 'smpn2biau-env-pass-salt';
      const expectedDigest = crypto.scryptSync(envPassword, salt, 64);
      const actualDigest = crypto.scryptSync(candidate, salt, 64);
      return crypto.timingSafeEqual(expectedDigest, actualDigest);
    }
    const expectedDigest = Buffer.from(DEFAULT_TEACHER_PASS_HASH_HEX, 'hex');
    const actualDigest = crypto.scryptSync(candidate, DEFAULT_TEACHER_PASS_SALT, 64);
    if (expectedDigest.length !== actualDigest.length) return false;
    return crypto.timingSafeEqual(expectedDigest, actualDigest);
  }

  function signTeacherSessionToken(): { token: string; expiresAt: number } {
    const expiresAt = Date.now() + TEACHER_SESSION_TTL_MS;
    const payload = Buffer.from(
      JSON.stringify({ role: 'teacher', exp: expiresAt, nonce: crypto.randomBytes(12).toString('hex') }),
      'utf8'
    ).toString('base64url');
    const sig = crypto
      .createHmac('sha256', TEACHER_SESSION_SECRET)
      .update(payload)
      .digest('base64url');
    return { token: `${payload}.${sig}`, expiresAt };
  }

  function verifyTeacherSessionToken(token: string): boolean {
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const [payload, sig] = parts;
    if (!payload || !sig) return false;
    const expectedSig = crypto
      .createHmac('sha256', TEACHER_SESSION_SECRET)
      .update(payload)
      .digest('base64url');
    const sigBuf = Buffer.from(sig, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return false;
    }
    try {
      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
        role?: string;
        exp?: number;
      };
      return decoded.role === 'teacher' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
    } catch {
      return false;
    }
  }

  app.post('/api/teacher-auth/verify', (req, res) => {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown').slice(0, 80);
    const now = Date.now();
    let rate = teacherAuthRateMap.get(ip);
    if (rate && now - rate.windowStartMs > AUTH_RATE_WINDOW_MS && now >= rate.blockedUntilMs) {
      teacherAuthRateMap.delete(ip);
      rate = undefined;
    }
    if (rate && now < rate.blockedUntilMs) {
      const retrySec = Math.max(1, Math.ceil((rate.blockedUntilMs - now) / 1000));
      return res.status(429).json({
        ok: false,
        error: `Terlalu banyak percobaan sandi salah. Silakan coba lagi dalam ${retrySec} detik.`,
      });
    }

    const rawPassword = req.body?.password;
    if (typeof rawPassword !== 'string') {
      return res.status(400).json({ ok: false, error: 'Sandi wajib diisi.' });
    }
    const candidate = rawPassword.trim();
    if (candidate.length === 0 || candidate.length > 128) {
      return res.status(400).json({ ok: false, error: 'Sandi tidak valid.' });
    }

    const matched = verifyTeacherPasswordConstantTime(candidate);
    if (!matched) {
      const nextEntry: AuthRateEntry = rate
        ? {
            failedCount: rate.failedCount + 1,
            windowStartMs: rate.windowStartMs,
            blockedUntilMs:
              rate.failedCount + 1 >= AUTH_RATE_MAX_FAILS ? now + AUTH_RATE_WINDOW_MS : 0,
          }
        : { failedCount: 1, windowStartMs: now, blockedUntilMs: 0 };
      teacherAuthRateMap.set(ip, nextEntry);
      if (teacherAuthRateMap.size > 500) {
        const firstKey = teacherAuthRateMap.keys().next().value;
        if (firstKey) teacherAuthRateMap.delete(firstKey);
      }
      return res.status(401).json({
        ok: false,
        error: 'Sandi Ruang Guru salah. Silakan periksa kembali sandi Anda.',
      });
    }

    teacherAuthRateMap.delete(ip);
    const session = signTeacherSessionToken();
    return res.json({
      ok: true,
      token: session.token,
      expiresAt: session.expiresAt,
    });
  });

  app.get('/api/teacher-auth/session', (req, res) => {
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token || !verifyTeacherSessionToken(token)) {
      return res.status(401).json({ ok: false });
    }
    return res.json({ ok: true });
  });

  // Cached verified YouTube educational videos per chapter
  interface VerifiedChapterVideo {
    videoId: string;
    title: string;
    author: string;
    url: string;
    thumbnailUrl: string;
  }
  const chapterVideoCache = new Map<string, VerifiedChapterVideo[]>();

  function extractYouTubeIds(text: string): string[] {
    const ids = new Set<string>();
    const patterns = [
      /(?:youtube\.com\/watch\?[^\s"']*v=)([a-zA-Z0-9_-]{11})/g,
      /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/g,
      /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/g,
      /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/g,
    ];
    for (const regex of patterns) {
      let match: RegExpExecArray | null;
      while ((match = regex.exec(text)) !== null) {
        if (match[1]) ids.add(match[1]);
      }
    }
    return Array.from(ids);
  }

  async function verifyYouTubeEmbed(videoId: string): Promise<VerifiedChapterVideo | null> {
    const url = `https://www.youtube.com/watch?v=${videoId}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const resp = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`,
        { signal: controller.signal }
      );
      if (!resp.ok) return null;
      const data = (await resp.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
      };
      return {
        videoId,
        title: String(data.title || 'Video Pembelajaran Pendidikan Pancasila').slice(0, 140),
        author: String(data.author_name || 'YouTube Edukasi').slice(0, 80),
        url,
        thumbnailUrl:
          data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function searchYouTubeDirectIds(query: string): Promise<string[]> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=id&gl=ID`;
      const resp = await fetch(searchUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
        },
      });
      if (!resp.ok) return [];
      const html = await resp.text();
      const ids = new Set<string>();
      // Prefer full standard videoRenderer blocks (avoids Shorts & ads)
      const videoRendererRegex = /"videoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})"/g;
      let match: RegExpExecArray | null;
      while ((match = videoRendererRegex.exec(html)) !== null) {
        if (match[1]) ids.add(match[1]);
        if (ids.size >= 8) break;
      }
      if (ids.size < 4) {
        const fallbackRegex = /"videoId":"([a-zA-Z0-9_-]{11})"/g;
        while ((match = fallbackRegex.exec(html)) !== null) {
          if (match[1]) ids.add(match[1]);
          if (ids.size >= 8) break;
        }
      }
      return Array.from(ids);
    } catch {
      return [];
    } finally {
      clearTimeout(timer);
    }
  }

  // Discover real, embeddable Indonesian Pendidikan Pancasila YouTube videos for any chapter
  app.post('/api/chapter-videos', async (req, res) => {
    const body = req.body as {
      chapterId?: string;
      chapterTitle?: string;
      grade?: number;
      element?: string;
      forceRefresh?: boolean;
    };

    const chapterId = String(body.chapterId || '').slice(0, 40);
    const chapterTitle = String(body.chapterTitle || '').trim().slice(0, 180);
    const grade = Number(body.grade) || 7;
    const element = String(body.element || 'Pancasila').slice(0, 60);
    const forceRefresh = Boolean(body.forceRefresh);

    if (!chapterTitle) {
      res.status(400).json({ error: 'Judul bab diperlukan untuk mencari video pembelajaran.' });
      return;
    }

    const cacheKey = `${chapterId || chapterTitle}-k${grade}`;
    if (!forceRefresh && chapterVideoCache.has(cacheKey)) {
      res.json({
        videos: chapterVideoCache.get(cacheKey) ?? [],
        cached: true,
      });
      return;
    }

    try {
      const candidateIds = new Set<string>();

      // 1. Fast, quota-free direct YouTube Indonesia search for exact chapter + grade
      const primaryQuery = `Pendidikan Pancasila Kelas ${grade} ${chapterTitle} Kurikulum Merdeka`;
      const directIds = await searchYouTubeDirectIds(primaryQuery);
      for (const id of directIds) {
        candidateIds.add(id);
      }

      // 2. Broader fallback search if needed
      if (candidateIds.size < 3) {
        const secondaryQuery = `PPKn SMP Kelas ${grade} ${chapterTitle}`;
        const secondaryIds = await searchYouTubeDirectIds(secondaryQuery);
        for (const id of secondaryIds) {
          candidateIds.add(id);
        }
      }

      // 3. Optional Gemini Search Grounding fallback if direct YouTube search yielded nothing
      if (candidateIds.size === 0 && process.env.GEMINI_API_KEY) {
        try {
          const searchPrompt = `Carikan 4 link video YouTube pembelajaran berbahasa Indonesia untuk Pendidikan Pancasila (PPKn) SMP Kelas ${grade} Kurikulum Merdeka tentang "${chapterTitle}" (Elemen: ${element}). Tuliskan URL lengkap youtube.com/watch?v=...`;
          const response = await getAi().models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: searchPrompt,
            config: {
              tools: [{ googleSearch: {} }],
            },
          });

          const groundingChunks =
            response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
          for (const chunk of groundingChunks) {
            const uri = chunk?.web?.uri;
            if (typeof uri === 'string') {
              for (const id of extractYouTubeIds(uri)) {
                candidateIds.add(id);
              }
            }
          }
          const responseText = response.text ?? '';
          for (const id of extractYouTubeIds(responseText)) {
            candidateIds.add(id);
          }
        } catch (geminiErr) {
          console.warn('[POST /api/chapter-videos] Gemini fallback skipped:', geminiErr);
        }
      }

      // 4. Verify each candidate ID via YouTube oEmbed so only real, embeddable public videos are returned
      const idsToVerify = Array.from(candidateIds).slice(0, 6);
      const verifiedResults = await Promise.all(idsToVerify.map((id) => verifyYouTubeEmbed(id)));
      const verifiedVideos = verifiedResults
        .filter((v): v is VerifiedChapterVideo => v !== null)
        .slice(0, 3);

      if (verifiedVideos.length > 0) {
        chapterVideoCache.set(cacheKey, verifiedVideos);
      }

      res.json({
        videos: verifiedVideos,
        cached: false,
      });
    } catch (err) {
      console.error('[POST /api/chapter-videos] Error:', err);
      res.json({ videos: [], cached: false });
    }
  });

  // One-shot Classroom AI Analysis endpoint (Mode Hemat Kuota — 1x call per session)
  app.post('/api/analyze-session', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY belum terkonfigurasi di server. Periksa panel Settings > Secrets.',
      });
      return;
    }

    const body = req.body as Partial<AnalyzeSessionBody>;
    const transcript = Array.isArray(body.transcript) ? body.transcript : [];
    const chapterTitle =
      typeof body.chapterTitle === 'string' && body.chapterTitle.trim()
        ? body.chapterTitle.trim().slice(0, 200)
        : 'Pendidikan Pancasila SMP';
    const grade = Number(body.grade) || 7;
    const element =
      typeof body.element === 'string' && body.element.trim()
        ? body.element.trim().slice(0, 80)
        : 'Pancasila';
    const taskMode =
      typeof body.taskMode === 'string' && body.taskMode.trim()
        ? body.taskMode.trim().slice(0, 60)
        : 'materi_lengkap';

    if (transcript.length === 0) {
      res.status(400).json({
        error:
          'Belum ada transkrip interaksi suara yang terkumpul. Mulai sesi suara terlebih dahulu sebelum menjalankan Analisis Sesi.',
      });
      return;
    }

    const condensedTranscript = transcript
      .slice(-80)
      .map((t) => `[${t.speaker === 'siswa' ? 'SISWA' : 'PAK GURU ASARI'}]: ${String(t.text || '').slice(0, 500)}`)
      .join('\n');

    try {
      const response = await getAi().models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analisis hasil interaksi kelas Pendidikan Pancasila berikut ini.

Konteks Pembelajaran:
- Jenjang: SMP Kelas ${grade} (Kurikulum Merdeka Fase D)
- Elemen: ${element}
- Materi: ${chapterTitle}
- Mode Sesi: ${taskMode}

Transkrip Percakapan:
${condensedTranscript}

Tugas Evaluasi (dalam Bahasa Indonesia yang objektif, pedagogis, dan konstruktif untuk Guru):
1. Berikan skor Berpikir Kritis (0-100) berdasarkan kualitas pertanyaan, penalaran, atau tanggapan lisan siswa. Jika siswa hanya merespons singkat atau belum banyak menjawab, beri skor objektif yang mencerminkan partisipasi aktual beserta saran konkret bagi guru.
2. Tentukan level Taksonomi Bloom (C1 Mengingat, C2 Memahami, C3 Menerapkan, C4 Menganalisis, C5 Mengevaluasi, atau C6 Mencipta) yang paling akurat menggambarkan respons siswa.
3. Identifikasi 2-4 Kekuatan utama dari interaksi siswa/kelas.
4. Berikan 2-4 Arahan Pengembangan praktis bagi guru pada pertemuan berikutnya.
5. Identifikasi 2-4 Nilai Pancasila (sebutkan Sila dan nilainya) yang tercermin atau perlu dikuatkan dari percakapan.
6. Tuliskan ringkasan singkat (2-3 kalimat) evaluasi keseluruhan sesi.`,
        config: {
          systemInstruction:
            'Anda adalah pakar evaluasi pedagogi Pendidikan Pancasila Kurikulum Merdeka Fase D (SMP). Berikan analisis yang jujur, spesifik berdasarkan transkrip nyata, tanpa mengada-ada jawaban siswa yang tidak ada di transkrip.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              criticalThinkingScore: {
                type: Type.INTEGER,
                description: 'Skor berpikir kritis siswa dari 0 sampai 100.',
              },
              bloomCode: {
                type: Type.STRING,
                description: 'Kode level Taksonomi Bloom, misalnya C1, C2, C3, C4, C5, atau C6.',
              },
              bloomLabel: {
                type: Type.STRING,
                description: 'Nama level Taksonomi Bloom, misalnya C4 — Menganalisis.',
              },
              summary: {
                type: Type.STRING,
                description: 'Ringkasan evaluasi sesi 2-3 kalimat dalam Bahasa Indonesia.',
              },
              strengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Daftar 2-4 kekuatan respons dan keterlibatan siswa.',
              },
              improvementAreas: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Daftar 2-4 arahan pengembangan praktis untuk guru dan siswa.',
              },
              pancasilaValues: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Daftar 2-4 nilai Pancasila dan nomor sila yang tercermin.',
              },
            },
            required: [
              'criticalThinkingScore',
              'bloomCode',
              'bloomLabel',
              'summary',
              'strengths',
              'improvementAreas',
              'pancasilaValues',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText);
      const clampedScore = Math.max(
        0,
        Math.min(100, Math.round(Number(parsed.criticalThinkingScore) || 0))
      );

      res.json({
        criticalThinkingScore: clampedScore,
        bloomCode: String(parsed.bloomCode || 'C2').slice(0, 6),
        bloomLabel: String(parsed.bloomLabel || 'C2 — Memahami').slice(0, 80),
        summary: String(parsed.summary || '').slice(0, 600),
        strengths: Array.isArray(parsed.strengths)
          ? parsed.strengths.slice(0, 5).map((s: unknown) => String(s).slice(0, 260))
          : [],
        improvementAreas: Array.isArray(parsed.improvementAreas)
          ? parsed.improvementAreas.slice(0, 5).map((s: unknown) => String(s).slice(0, 260))
          : [],
        pancasilaValues: Array.isArray(parsed.pancasilaValues)
          ? parsed.pancasilaValues.slice(0, 5).map((s: unknown) => String(s).slice(0, 260))
          : [],
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[POST /api/analyze-session] Error:', msg);
      res.status(502).json({
        error: `Gagal menjalankan analisis AI: ${msg}`,
      });
    }
  });

  // On-demand lightweight Kurikulum Merdeka chapter generator for any Education Level & Subject
  app.post('/api/generate-subject-curriculum', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY belum terkonfigurasi di server.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const rawLevel = String(req.body?.educationLevel ?? 'SMP').toUpperCase();
      const educationLevel = ['SD', 'SMP', 'SMA', 'SMK'].includes(rawLevel) ? rawLevel : 'SMP';
      const subjectName = String(req.body?.subjectName ?? 'Matematika').trim().slice(0, 100);
      const schoolName = String(req.body?.schoolName ?? 'SMPN 2 BIAU').trim().slice(0, 100);
      const teacherName = String(req.body?.teacherName ?? 'Pak Guru Asari').trim().slice(0, 80);

      const prompt = `Susun 6 bab Kurikulum Merdeka yang ringkas, akurat, dan menarik dalam Bahasa Indonesia untuk mata pelajaran "${subjectName}" jenjang ${educationLevel} (Sekolah: ${schoolName}, Guru: ${teacherName}).
Aturan:
- Buat tepat 6 bab (3 bab Semester 1 dan 3 bab Semester 2) yang urut sesuai standar Kurikulum Merdeka Indonesia jenjang ${educationLevel}.
- Setiap bab punya: chapterNumber (1..6), semester (1 atau 2), title, summary, apersepsi, motivasi, tujuan, 3 materiPoin (judul & uraian ringkas), intiPemahaman, 3 contohNyata (konteks & uraian), diskusiSokratik, tugasKelompok, kesimpulan, refleksi, dan 2 evaluasiLisan.`;

      const interaction = await getAi().interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction:
          'Kamu adalah pakar Kurikulum Merdeka Indonesia. Jawab hanya dengan JSON valid berbahasa Indonesia yang ramah siswa, padat, dan siap ditampilkan di Papan Interaktif Digital.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              chapters: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    chapterNumber: { type: 'integer' },
                    semester: { type: 'integer' },
                    title: { type: 'string' },
                    summary: { type: 'string' },
                    apersepsi: { type: 'string' },
                    motivasi: { type: 'string' },
                    tujuan: { type: 'string' },
                    materiPoin: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          judul: { type: 'string' },
                          uraian: { type: 'string' },
                        },
                        required: ['judul', 'uraian'],
                      },
                    },
                    intiPemahaman: { type: 'string' },
                    contohNyata: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          konteks: { type: 'string' },
                          uraian: { type: 'string' },
                        },
                        required: ['konteks', 'uraian'],
                      },
                    },
                    diskusiSokratik: { type: 'string' },
                    tugasKelompok: { type: 'string' },
                    kesimpulan: { type: 'string' },
                    refleksi: { type: 'string' },
                    evaluasiLisan: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                  },
                  required: [
                    'chapterNumber',
                    'semester',
                    'title',
                    'summary',
                    'apersepsi',
                    'motivasi',
                    'tujuan',
                    'materiPoin',
                    'intiPemahaman',
                    'contohNyata',
                    'diskusiSokratik',
                    'tugasKelompok',
                    'kesimpulan',
                    'refleksi',
                    'evaluasiLisan',
                  ],
                },
              },
            },
            required: ['chapters'],
          },
        },
      });

      const rawText = (interaction.output_text ?? '').trim();
      const parsed = JSON.parse(rawText || '{"chapters":[]}');
      const items = Array.isArray(parsed.chapters) ? parsed.chapters.slice(0, 6) : [];
      res.json({ chapters: items });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[POST /api/generate-subject-curriculum] Error:', msg);
      res.status(502).json({
        error: `Gagal menyusun kurikulum AI: ${msg}`,
      });
    }
  });

  // Consistent TTS endpoint for Portal 3D JOE (Charon) & JORA (Aoede) greetings
  // Uses gemini-4-live (same locked voice engine as Ruang Guru) + disk/memory cache + quota guard
  app.post('/api/robot-tts', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY belum terkonfigurasi di server.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const rawSpeaker = String(req.body?.speaker ?? 'joe').toLowerCase();
      const speaker: 'joe' | 'jora' = rawSpeaker === 'jora' ? 'jora' : 'joe';
      const voiceName: 'Charon' | 'Aoede' = speaker === 'jora' ? 'Aoede' : 'Charon';
      const text = String(req.body?.text ?? '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 360);

      if (!text) {
        res.status(400).json({ error: 'Teks sapaan kosong.' });
        return;
      }

      const cacheKey = `${voiceName}:${text}`;

      // L1: In-memory cache
      const memCached = robotTtsCache.get(cacheKey);
      if (memCached) {
        res.json(memCached);
        return;
      }

      // L2: Persistent disk cache (survives server restarts)
      const diskCached = readRobotTtsDiskCache(cacheKey, voiceName);
      if (diskCached) {
        if (robotTtsCache.size >= MAX_ROBOT_TTS_CACHE) {
          const oldestKey = robotTtsCache.keys().next().value;
          if (oldestKey) robotTtsCache.delete(oldestKey);
        }
        robotTtsCache.set(cacheKey, diskCached);
        res.json(diskCached);
        return;
      }

      // Deduplicate concurrent requests for the exact same greeting
      let synthesisPromise = inflightRobotTts.get(cacheKey);
      if (!synthesisPromise) {
        synthesisPromise = (async (): Promise<RobotTtsPayload> => {
          const now = Date.now();
          let lastError: Error | null = null;
          let wavBuf: Buffer | null = null;

          // Primary path: gemini-4-live (exact same Charon/Aoede engine as Ruang Guru, avoids 10/day TTS-lite free cap)
          if (now >= liveTtsQuotaBlockedUntilMs) {
            try {
              wavBuf = await synthesizeRobotSpeechViaLive(speaker, voiceName, text);
            } catch (liveErr) {
              const liveMsg = liveErr instanceof Error ? liveErr.message : String(liveErr);
              lastError = new Error(liveMsg);
              if (isQuotaExceededError(liveMsg)) {
                liveTtsQuotaBlockedUntilMs =
                  Date.now() + parseQuotaRetryDelayMs(liveMsg, 15 * 60 * 1000);
              }
            }
          } else {
            lastError = new Error('RESOURCE_EXHAUSTED: Kuota Gemini Live sedang dalam masa jeda.');
          }

          // Guarded secondary fallback: gemini-3.8-flash-lite-tts (only if not in quota cooldown)
          if (!wavBuf && Date.now() >= ttsLiteQuotaBlockedUntilMs) {
            try {
              wavBuf = await synthesizeRobotSpeechViaTtsLite(speaker, voiceName, text);
            } catch (ttsErr) {
              const ttsMsg = ttsErr instanceof Error ? ttsErr.message : String(ttsErr);
              lastError = new Error(ttsMsg);
              if (isQuotaExceededError(ttsMsg)) {
                ttsLiteQuotaBlockedUntilMs =
                  Date.now() + parseQuotaRetryDelayMs(ttsMsg, 60 * 60 * 1000);
              }
            }
          }

          if (!wavBuf) {
            throw lastError ?? new Error('Layanan suara Gemini sedang tidak tersedia.');
          }

          const payload: RobotTtsPayload = {
            audioBase64: wavBuf.toString('base64'),
            mimeType: 'audio/wav',
            voiceName,
          };

          if (robotTtsCache.size >= MAX_ROBOT_TTS_CACHE) {
            const oldestKey = robotTtsCache.keys().next().value;
            if (oldestKey) robotTtsCache.delete(oldestKey);
          }
          robotTtsCache.set(cacheKey, payload);
          writeRobotTtsDiskCache(cacheKey, wavBuf);

          return payload;
        })().finally(() => {
          inflightRobotTts.delete(cacheKey);
        });

        inflightRobotTts.set(cacheKey, synthesisPromise);
      }

      const payload = await synthesisPromise;
      res.json(payload);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (isQuotaExceededError(msg)) {
        console.warn(
          `[POST /api/robot-tts] Quota limit reached for ${req.body?.speaker === 'jora' ? 'JORA' : 'JOE'} (circuit breaker active).`
        );
        res.status(429).json({
          error:
            'Kuota harian suara Gemini sementara penuh. Coba lagi nanti atau pilih API key berbayar di Settings > Secrets.',
          code: 'QUOTA_EXCEEDED',
        });
        return;
      }
      console.warn('[POST /api/robot-tts] Synthesis unavailable:', msg.slice(0, 240));
      res.status(502).json({
        error: `Gagal menghasilkan suara ${req.body?.speaker === 'jora' ? 'JORA' : 'JOE'}: ${msg}`,
      });
    }
  });

  // Create HTTP server & attach WebSocket servers (Gemini Live + Teacher Phone Remote Control)
  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true, perMessageDeflate: false });
  const remoteWss = new WebSocketServer({ noServer: true, perMessageDeflate: false });

  interface RemoteRoom {
    host: WebSocket | null;
    remotes: Set<WebSocket>;
    lastState: Record<string, unknown> | null;
  }

  const remoteRooms = new Map<string, RemoteRoom>();
  const ALLOWED_REMOTE_ACTIONS = new Set([
    'start_presentation',
    'stop_session',
    'select_chapter',
    'select_task',
    'next_slide',
    'prev_slide',
    'select_slide',
    'toggle_slide_board',
    'narrate_slide',
    'resume_auto_slide',
    'toggle_mute',
    'toggle_camera',
    'toggle_auto_sync',
    'play_ice_breaking',
    'trigger_cute_gesture',
    'summon_robot',
    'toggle_costume',
    'robot_pose',
    'toggle_standby',
    'toggle_theme',
    'control_music',
    'open_panel',
    'start_attendance',
    'close_attendance',
    'pick_prayer_leader',
    'pick_random_quiz_student',
    'send_robot_command',
  ]);

  function normalizeRoomCode(raw: string | null): string {
    const cleaned = String(raw || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 10);
    return cleaned.length >= 4 ? cleaned : '';
  }

  function broadcastPresence(roomCode: string) {
    const room = remoteRooms.get(roomCode);
    if (!room) return;
    const presenceMsg = {
      type: 'presence',
      roomCode,
      hostOnline: Boolean(room.host && room.host.readyState === WebSocket.OPEN),
      remoteCount: room.remotes.size,
    };
    if (room.host && room.host.readyState === WebSocket.OPEN) {
      safeJsonSend(room.host, presenceMsg);
    }
    for (const remote of room.remotes) {
      if (remote.readyState === WebSocket.OPEN) {
        safeJsonSend(remote, presenceMsg);
      }
    }
  }

  remoteWss.on('connection', (ws, request) => {
    const reqUrl = new URL(request.url || '/ws/remote', `http://${request.headers.host}`);
    const role = reqUrl.searchParams.get('role') === 'host' ? 'host' : 'remote';
    const roomCode = normalizeRoomCode(reqUrl.searchParams.get('room'));

    if (!roomCode) {
      safeJsonSend(ws, { type: 'error', message: 'Kode ruang kelas tidak valid.' });
      ws.close();
      return;
    }

    let room = remoteRooms.get(roomCode);
    if (!room) {
      room = { host: null, remotes: new Set(), lastState: null };
      remoteRooms.set(roomCode, room);
    }

    // Keep-alive WebSocket ping so Cloud Run / reverse proxies never drop idle PID <-> HP remote sessions
    const remotePingTimer = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.ping();
        } catch {
          // ignore
        }
      }
    }, 20000);

    if (role === 'host') {
      const previousHost = room.host;
      room.host = ws;
      if (previousHost && previousHost !== ws && previousHost.readyState === WebSocket.OPEN) {
        try {
          previousHost.close();
        } catch {
          // ignore
        }
      }
      safeJsonSend(ws, {
        type: 'init',
        role: 'host',
        roomCode,
        hostOnline: true,
        remoteCount: room.remotes.size,
      });
      broadcastPresence(roomCode);
    } else {
      room.remotes.add(ws);
      safeJsonSend(ws, {
        type: 'init',
        role: 'remote',
        roomCode,
        hostOnline: Boolean(room.host && room.host.readyState === WebSocket.OPEN),
        remoteCount: room.remotes.size,
        state: room.lastState,
      });
      broadcastPresence(roomCode);
    }

    ws.on('message', (rawData) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawData.toString());
      } catch {
        return;
      }

      if (msg.type === 'ping') {
        safeJsonSend(ws, { type: 'pong' });
        return;
      }

      const currentRoom = remoteRooms.get(roomCode);
      if (!currentRoom) return;

      if (role === 'host' && msg.type === 'state' && msg.payload && typeof msg.payload === 'object') {
        currentRoom.lastState = msg.payload as Record<string, unknown>;
        const statePacket = {
          type: 'state',
          roomCode,
          hostOnline: true,
          remoteCount: currentRoom.remotes.size,
          state: currentRoom.lastState,
        };
        for (const remote of currentRoom.remotes) {
          if (remote.readyState === WebSocket.OPEN) {
            safeJsonSend(remote, statePacket);
          }
        }
        return;
      }

      if (role === 'remote' && msg.type === 'command') {
        const action = String(msg.action || '');
        if (!ALLOWED_REMOTE_ACTIONS.has(action)) return;
        if (!currentRoom.host || currentRoom.host.readyState !== WebSocket.OPEN) {
          safeJsonSend(ws, {
            type: 'error',
            message: 'Papan Interaktif Digital sedang tidak terhubung. Pastikan tab layar kelas terbuka.',
          });
          return;
        }
        safeJsonSend(currentRoom.host, {
          type: 'command',
          action,
          payload: msg.payload ?? null,
        });
      }
    });

    const handleDisconnect = () => {
      clearInterval(remotePingTimer);
      const currentRoom = remoteRooms.get(roomCode);
      if (!currentRoom) return;
      if (role === 'host' && currentRoom.host === ws) {
        currentRoom.host = null;
      } else if (role === 'remote') {
        currentRoom.remotes.delete(ws);
      }
      if (!currentRoom.host && currentRoom.remotes.size === 0) {
        remoteRooms.delete(roomCode);
      } else {
        broadcastPresence(roomCode);
      }
    };

    ws.on('close', handleDisconnect);
    ws.on('error', handleDisconnect);
  });

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = new URL(request.url || '/', `http://${request.headers.host}`);
    if (reqUrl.pathname === '/ws/live') {
      if ('setNoDelay' in socket && typeof socket.setNoDelay === 'function') {
        socket.setNoDelay(true);
      }
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else if (reqUrl.pathname === '/ws/remote') {
      remoteWss.handleUpgrade(request, socket, head, (ws) => {
        remoteWss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', (clientWs) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let isClosed = false;
    let sessionGen = 0;
    let isSwitchingSession = false;
    let lastOutputSampleRate = 24000;

    // Keep Cloud Run / Nginx WebSocket tunnel alive even when mic audio is gated (voiceprint, standby, music, mute)
    const heartbeatInterval = setInterval(() => {
      if (isClosed || clientWs.readyState !== WebSocket.OPEN) return;
      try {
        clientWs.ping();
      } catch {
        // ignore transient ping error
      }
    }, 20000);

    const cleanup = () => {
      if (isClosed) return;
      isClosed = true;
      clearInterval(heartbeatInterval);
      sessionGen++;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore close errors
        }
        liveSession = null;
      }
    };

    const openLiveSession = async (
      msg: Record<string, unknown>,
      isSwitch: boolean
    ) => {
      if (!process.env.GEMINI_API_KEY) {
        safeJsonSend(clientWs, {
          type: 'error',
          message:
            'GEMINI_API_KEY belum tersedia di server. Silakan periksa Settings > Secrets.',
        });
        return;
      }

      const myGen = ++sessionGen;
      isSwitchingSession = true;
      lastOutputSampleRate = 24000;

      if (liveSession) {
        const oldSession = liveSession;
        liveSession = null;
        try {
          oldSession.close();
        } catch {
          // ignore
        }
      }

      const systemInstruction = String(msg.systemInstruction || '');
      const initialPrompt = typeof msg.initialPrompt === 'string' ? msg.initialPrompt : '';
      const requestedCharacter =
        msg.character === 'jora' ? 'jora' : msg.character === 'joe' ? 'joe' : null;
      const requestedVoice =
        requestedCharacter === 'jora'
          ? 'Aoede'
          : requestedCharacter === 'joe'
          ? 'Charon'
          : typeof msg.voiceName === 'string' && ALLOWED_VOICES.has(msg.voiceName)
          ? msg.voiceName
          : LOCKED_VOICE_NAME;

      const isTransientLiveError = (rawMessage: string): boolean => {
        const lower = rawMessage.toLowerCase();
        // Never retry auth, invalid argument, or not-found errors
        if (
          lower.includes('api_key_invalid') ||
          lower.includes('api key not valid') ||
          lower.includes('permission_denied') ||
          lower.includes('403') ||
          lower.includes('not_found') ||
          lower.includes('404') ||
          lower.includes('1007') ||
          lower.includes('invalid_argument')
        ) {
          return false;
        }
        return (
          lower.includes('1011') ||
          lower.includes('unavailable') ||
          lower.includes('503') ||
          lower.includes('502') ||
          lower.includes('500') ||
          lower.includes('1006') ||
          lower.includes('1013') ||
          lower.includes('internal') ||
          lower.includes('timeout') ||
          lower.includes('timed out') ||
          lower.includes('econnreset') ||
          lower.includes('closed before setup completed')
        );
      };

      const MAX_CONNECT_ATTEMPTS = 4;
      const RETRY_DELAYS_MS = [0, 1000, 2200, 3800];
      let lastConnectErrMsg = '';

      for (let attempt = 1; attempt <= MAX_CONNECT_ATTEMPTS; attempt++) {
        if (isClosed || myGen !== sessionGen) return;

        if (attempt > 1) {
          const jitter = Math.floor(Math.random() * 350);
          const waitMs = (RETRY_DELAYS_MS[attempt - 1] ?? 2500) + jitter;
          safeJsonSend(clientWs, {
            type: 'status',
            message: `Server suara live sedang sibuk — menyambungkan ulang otomatis (${attempt}/${MAX_CONNECT_ATTEMPTS})...`,
          });
          await new Promise<void>((resolve) => setTimeout(resolve, waitMs));
          if (isClosed || myGen !== sessionGen) return;
        }

        let setupCompleted = false;

        try {
          const nextSession = await getLiveAi().live.connect({
            model: 'gemini-4-live',
            config: {
              responseModalities: [Modality.AUDIO],
              thinkingConfig: {
                thinkingLevel: ThinkingLevel.MINIMAL,
              },
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: requestedVoice,
                  },
                },
              },
              realtimeInputConfig: {
                automaticActivityDetection: {
                  startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_HIGH,
                  endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_HIGH,
                  prefixPaddingMs: 90,
                  silenceDurationMs: 280,
                },
              },
              tools: [{ functionDeclarations: JOE_TOOLS }],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction,
            },
            callbacks: {
              onopen: () => {
                // Wait for live.connect() to resolve (setupComplete) before notifying clientWs
              },
              onmessage: (serverMsg: LiveServerMessage) => {
                if (isClosed || myGen !== sessionGen) return;

                // Forward proactive Gemini Live session rotation notice so long classroom lessons never drop
                if (serverMsg.goAway) {
                  safeJsonSend(clientWs, {
                    type: 'goAway',
                    timeLeft: String(serverMsg.goAway.timeLeft || ''),
                  });
                }

                // Forward real-time Jarvis tool calls to browser for immediate UI/data execution
                if (serverMsg.toolCall?.functionCalls && serverMsg.toolCall.functionCalls.length > 0) {
                  safeJsonSend(clientWs, {
                    type: 'toolCall',
                    calls: serverMsg.toolCall.functionCalls.map((call) => ({
                      id: call.id ?? `call-${Date.now()}`,
                      name: call.name ?? '',
                      args: call.args ?? {},
                    })),
                  });
                }

                const content = serverMsg.serverContent;
                if (!content) return;

                if (content.interrupted) {
                  safeJsonSend(clientWs, { type: 'interrupted' });
                }

                if (content.inputTranscription?.text) {
                  safeJsonSend(clientWs, {
                    type: 'inputTranscript',
                    text: content.inputTranscription.text,
                  });
                }

                if (content.outputTranscription?.text) {
                  safeJsonSend(clientWs, {
                    type: 'outputTranscript',
                    text: content.outputTranscription.text,
                  });
                }

                const audioBuffers: Buffer[] = [];
                for (const part of content.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    const mime = String(part.inlineData.mimeType || '');
                    const rateMatch = /rate=(\d+)/i.exec(mime);
                    if (rateMatch) {
                      const parsedRate = Number(rateMatch[1]);
                      if (parsedRate > 0 && parsedRate !== lastOutputSampleRate) {
                        lastOutputSampleRate = parsedRate;
                        safeJsonSend(clientWs, {
                          type: 'audioConfig',
                          sampleRate: parsedRate,
                        });
                      }
                    }
                    audioBuffers.push(Buffer.from(part.inlineData.data, 'base64'));
                  }
                }
                if (audioBuffers.length > 0 && clientWs.readyState === WebSocket.OPEN) {
                  const combined =
                    audioBuffers.length === 1 ? audioBuffers[0] : Buffer.concat(audioBuffers);
                  if (combined.byteLength > 0) {
                    clientWs.send(combined, { binary: true });
                  }
                }

                if (content.turnComplete) {
                  safeJsonSend(clientWs, { type: 'turnComplete' });
                }
              },
              onerror: (errEvent) => {
                // Before setup completes, live.connect() rejection handles retries cleanly
                if (!setupCompleted || isClosed || myGen !== sessionGen) return;
                const errMsg =
                  errEvent instanceof Error
                    ? errEvent.message
                    : typeof errEvent === 'object' && errEvent && 'message' in errEvent
                    ? String((errEvent as { message: unknown }).message)
                    : 'Koneksi Gemini Live mengalami gangguan.';
                console.error('[LiveAPI onerror]', errMsg);
                safeJsonSend(clientWs, { type: 'error', message: errMsg });
              },
              onclose: (closeEvent) => {
                // Before setup completes, live.connect() rejection handles retries cleanly
                if (!setupCompleted || isClosed || myGen !== sessionGen) return;
                const reason =
                  closeEvent && 'reason' in closeEvent ? String(closeEvent.reason || '') : '';
                safeJsonSend(clientWs, { type: 'closed', reason });
              },
            },
          });

          if (isClosed || myGen !== sessionGen) {
            try {
              nextSession.close();
            } catch {
              // ignore stale session
            }
            return;
          }

          setupCompleted = true;
          liveSession = nextSession;
          isSwitchingSession = false;

          // Notify browser ONLY after Gemini Live setupComplete has succeeded
          safeJsonSend(clientWs, {
            type: isSwitch ? 'switched' : 'ready',
            character: requestedCharacter ?? (requestedVoice === 'Aoede' ? 'jora' : 'joe'),
            voice: requestedVoice,
          });

          // If initial prompt was requested, kick off speaker immediately
          if (initialPrompt && liveSession && !isClosed && myGen === sessionGen) {
            liveSession.sendClientContent({
              turns: [
                {
                  role: 'user',
                  parts: [{ text: initialPrompt }],
                },
              ],
              turnComplete: true,
            });
          }
          return;
        } catch (err) {
          if (isClosed || myGen !== sessionGen) return;
          const errMsg = err instanceof Error ? err.message : String(err);
          lastConnectErrMsg = errMsg;
          console.error(
            `[LiveAPI connect error] attempt ${attempt}/${MAX_CONNECT_ATTEMPTS}:`,
            errMsg
          );

          if (attempt < MAX_CONNECT_ATTEMPTS && isTransientLiveError(errMsg)) {
            continue;
          }
          break;
        }
      }

      if (isClosed || myGen !== sessionGen) return;
      isSwitchingSession = false;

      const lowerErr = lastConnectErrMsg.toLowerCase();
      let friendlyMessage = `Tidak dapat menghubungkan suara live Pak Guru Asari: ${lastConnectErrMsg}`;
      if (
        lowerErr.includes('api_key_invalid') ||
        lowerErr.includes('api key not valid') ||
        lowerErr.includes('permission_denied') ||
        lowerErr.includes('403')
      ) {
        friendlyMessage = `API key Gemini belum valid atau tidak diizinkan. Periksa API key di panel Settings > Secrets. (${lastConnectErrMsg})`;
      } else if (lowerErr.includes('resource_exhausted') || lowerErr.includes('429')) {
        friendlyMessage = `Kuota API Gemini sedang penuh (429). Tunggu beberapa saat atau gunakan API key berbayar di panel Settings > Secrets. (${lastConnectErrMsg})`;
      } else if (lowerErr.includes('1011') || lowerErr.includes('unavailable')) {
        friendlyMessage = `Layanan suara live Gemini sedang sibuk sementara di server pusat (kode 1011). Sudah dicoba ${MAX_CONNECT_ATTEMPTS}x otomatis — tunggu beberapa detik lalu klik "Coba Hubungkan Ulang". (${lastConnectErrMsg})`;
      }

      safeJsonSend(clientWs, {
        type: 'error',
        message: friendlyMessage,
      });
    };

    clientWs.on('close', cleanup);
    clientWs.on('error', cleanup);

    clientWs.on('message', async (rawData, isBinary) => {
      // Fast path: raw binary 16kHz Int16 PCM mic audio from browser
      if (isBinary) {
        if (!liveSession || isSwitchingSession) return;
        try {
          const buf = Buffer.isBuffer(rawData)
            ? rawData
            : Array.isArray(rawData)
            ? Buffer.concat(rawData)
            : Buffer.from(rawData as ArrayBuffer);
          if (buf.byteLength > 0) {
            liveSession.sendRealtimeInput({
              audio: {
                data: buf.toString('base64'),
                mimeType: 'audio/pcm;rate=16000',
              },
            });
          }
        } catch {
          // ignore transient stream send error
        }
        return;
      }

      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawData.toString());
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'ping') {
        safeJsonSend(clientWs, { type: 'pong', ts: Date.now() });
        return;
      }

      if (type === 'start') {
        await openLiveSession(msg, false);
        return;
      }

      if (type === 'switchCharacter') {
        await openLiveSession(msg, true);
        return;
      }

      if (!liveSession || isSwitchingSession) return;

      if (type === 'audio' && typeof msg.data === 'string') {
        try {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } catch {
          // ignore transient stream send error
        }
        return;
      }

      if (type === 'video' && typeof msg.data === 'string') {
        try {
          liveSession.sendRealtimeInput({
            video: {
              data: msg.data,
              mimeType: 'image/jpeg',
            },
          });
        } catch {
          // ignore transient frame error
        }
        return;
      }

      if (type === 'contextUpdate' && typeof msg.systemInstruction === 'string') {
        try {
          liveSession.sendContextUpdate({
            systemInstruction: msg.systemInstruction,
          });
        } catch (err) {
          console.warn('[LiveAPI contextUpdate]', err);
        }
        return;
      }

      if (type === 'prompt' && typeof msg.text === 'string') {
        try {
          liveSession.sendClientContent({
            turns: [
              {
                role: 'user',
                parts: [{ text: msg.text }],
              },
            ],
            turnComplete: true,
          });
        } catch (err) {
          console.warn('[LiveAPI prompt]', err);
        }
        return;
      }

      if (type === 'toolResponse' && Array.isArray(msg.responses)) {
        try {
          liveSession.sendToolResponse({
            functionResponses: msg.responses.map((r: Record<string, unknown>) => ({
              id: String(r.id || ''),
              name: String(r.name || ''),
              response:
                r.response && typeof r.response === 'object'
                  ? (r.response as Record<string, unknown>)
                  : { ok: true },
            })),
          });
        } catch (err) {
          console.warn('[LiveAPI toolResponse]', err);
        }
        return;
      }

      if (type === 'stop') {
        cleanup();
      }
    });
  });

  // Ensure browsers always fetch the freshest HTML shell immediately
  app.use((req, res, next) => {
    if (req.method === 'GET' && (req.path === '/' || req.path === '/index.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
    next();
  });

  // Mount Vite middleware in development or static dist in production
  const serveProductionDist = () => {
    app.use(express.static(DIST_PATH));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_PATH, 'index.html'));
    });
  };

  if (IS_PROD) {
    serveProductionDist();
  } else {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: process.env.DISABLE_HMR !== 'true',
        },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch (viteErr) {
      if (fs.existsSync(path.join(DIST_PATH, 'index.html'))) {
        console.warn('[Pak Guru Asari] Vite middleware unavailable, serving dist/:', viteErr);
        serveProductionDist();
      } else {
        throw viteErr;
      }
    }
  }

  let activePort = PORT;
  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE' && activePort !== 3000) {
      console.warn(
        `[Pak Guru Asari] Port ${activePort} sedang dipakai proxy/service lain, beralih otomatis ke port 3000.`
      );
      activePort = 3000;
      server.listen(activePort, '0.0.0.0');
      return;
    }
    console.error('[Pak Guru Asari] Server listen error:', err);
    process.exit(1);
  });

  server.listen(activePort, '0.0.0.0', () => {
    console.log(
      `[Pak Guru Asari] Server (${IS_PROD ? 'production' : 'development'}) berjalan pada http://0.0.0.0:${activePort}`
    );
  });

  const gracefulShutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on('SIGTERM', gracefulShutdown);
  process.on('SIGINT', gracefulShutdown);
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
