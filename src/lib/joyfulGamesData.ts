import type { ChapterData } from '../data/curriculum';
import { getChapterEnrichment } from '../data/chapterEnrichment';
import { getChapterQuizQuestions } from '../data/chapterQuizzes';
import { getChapterDeepLearningProfile } from '../data/chapterProjects';

export interface SpeedQuizQuestion {
  id: string;
  tag: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface MatchCardPair {
  pairId: string;
  term: string;
  definition: string;
}

export interface WheelChallengeSegment {
  id: string;
  shortLabel: string;
  category: string;
  colorHex: string;
  points: number;
  kind: 'true_false' | 'action_challenge' | 'bonus';
  prompt: string;
  answerGuide: string;
  /** Used only when kind === 'true_false' */
  correctBoolean?: boolean;
}

export interface TvSurveyAnswer {
  id: string;
  rank: number;
  label: string;
  detail: string;
  points: number;
}

export interface TvSurveyRound {
  id: string;
  roundNumber: number;
  prompt: string;
  hint: string;
  answers: TvSurveyAnswer[];
}

export interface CameraTrueFalseStatement {
  id: string;
  tag: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
}

export interface ChapterJoyfulGamePack {
  chapterId: string;
  speedQuestions: SpeedQuizQuestion[];
  matchPairs: MatchCardPair[];
  wheelSegments: WheelChallengeSegment[];
  tvSurveyRounds: TvSurveyRound[];
  cameraTfStatements: CameraTrueFalseStatement[];
}

function truncateClean(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

/**
 * Generates a full set of 3 interactive digital games tailored specifically
 * to any of the 18 Pendidikan Pancasila chapters (Grades 7, 8, and 9).
 */
export function buildChapterJoyfulGamePack(chapter: ChapterData): ChapterJoyfulGamePack {
  const quizQuestions = getChapterQuizQuestions(chapter);
  const enrichment = getChapterEnrichment(chapter.id);
  const profile = getChapterDeepLearningProfile(chapter.id);

  // 1. Cepat Tepat Pancasila (4 official MCQs + 2 concept/example fast questions)
  const baseQuestions: SpeedQuizQuestion[] = quizQuestions.map((q) => ({
    id: q.id,
    tag: q.competencyTag,
    question: q.question,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
  }));

  const extraQuestions: SpeedQuizQuestion[] = [];
  if (chapter.inti.contohNyata.length >= 3) {
    extraQuestions.push({
      id: `${chapter.id}-fast-ex1`,
      tag: 'Penerapan Nyata',
      question: `Manakah contoh nyata penerapan materi "${chapter.title}" di lingkungan ${chapter.inti.contohNyata[0].konteks}?`,
      options: [
        truncateClean(chapter.inti.contohNyata[0].uraian, 105),
        'Mengabaikan kesepakatan bersama demi kepentingan pribadi semata',
        'Menolak bekerja sama dengan teman yang berbeda latar belakang',
        'Menyebarkan informasi tanpa memeriksa kebenarannya terlebih dahulu',
      ],
      correctIndex: 0,
      explanation: `Di lingkungan ${chapter.inti.contohNyata[0].konteks}, penerapan yang tepat adalah: ${chapter.inti.contohNyata[0].uraian}`,
    });
  }

  if (chapter.inti.materiPoin.length >= 3) {
    extraQuestions.push({
      id: `${chapter.id}-fast-core`,
      tag: 'Inti Pemahaman',
      question: `Pesan utama Kurikulum Merdeka yang harus kita pegang dari Bab ${chapter.chapterNumber} (${chapter.title}) adalah...`,
      options: [
        'Menghafal definisi semata tanpa perlu menerapkannya di sekolah',
        truncateClean(chapter.inti.intiPemahaman, 115),
        'Menyerahkan seluruh tanggung jawab kebersamaan kepada ketua kelas saja',
        'Mengutamakan ego kelompok sendiri di atas persatuan sekolah',
      ],
      correctIndex: 1,
      explanation: chapter.inti.intiPemahaman,
    });
  }

  const speedQuestions = [...baseQuestions, ...extraQuestions].slice(0, 6);

  // 2. Pasangkan Kartu Konsep (5 crisp term <-> definition pairs)
  const rawPairs: MatchCardPair[] = [];
  const terms = enrichment?.rangkuman.istilahKunci ?? [];
  terms.slice(0, 5).forEach((item, idx) => {
    rawPairs.push({
      pairId: `${chapter.id}-term-${idx}`,
      term: truncateClean(item.istilah, 46),
      definition: truncateClean(item.arti, 92),
    });
  });

  // Top up to 5 pairs using core concepts & real-life contexts if needed
  chapter.inti.materiPoin.forEach((pt, idx) => {
    if (rawPairs.length < 5) {
      rawPairs.push({
        pairId: `${chapter.id}-poin-${idx}`,
        term: truncateClean(pt.judul, 46),
        definition: truncateClean(pt.uraian, 92),
      });
    }
  });
  chapter.inti.contohNyata.forEach((cth, idx) => {
    if (rawPairs.length < 5) {
      rawPairs.push({
        pairId: `${chapter.id}-cth-${idx}`,
        term: `Contoh: ${truncateClean(cth.konteks, 36)}`,
        definition: truncateClean(cth.uraian, 92),
      });
    }
  });

  const matchPairs = rawPairs.slice(0, 5);

  // 3. Roda Tantangan Digital (6 vibrant, curriculum-authentic segments)
  const firstCase = enrichment?.soalStudiKasus[0];
  const wheelSegments: WheelChallengeSegment[] = [
    {
      id: 'seg-tf-1',
      shortLabel: 'Fakta / Mitos',
      category: 'Cek Fakta Kilat (Benar / Salah)',
      colorHex: '#0284c7',
      points: 20,
      kind: 'true_false',
      prompt: `BENAR atau SALAH? Dalam materi "${chapter.title}", salah satu konsep pentingnya adalah: "${truncateClean(chapter.inti.materiPoin[0].uraian, 145)}"`,
      correctBoolean: true,
      answerGuide: `BENAR! Ini merupakan konsep inti "${chapter.inti.materiPoin[0].judul}" pada Bab ${chapter.chapterNumber}.`,
    },
    {
      id: 'seg-contoh',
      shortLabel: 'Aksi Nyata',
      category: 'Tantangan Penerapan Sehari-hari',
      colorHex: '#059669',
      points: 25,
      kind: 'action_challenge',
      prompt: `Sebutkan 1 tindakan nyata yang bisa langsung kamu lakukan hari ini di "${chapter.inti.contohNyata[0].konteks}" yang mencerminkan materi "${chapter.title}"!`,
      answerGuide: `Contoh inspirasi: ${chapter.inti.contohNyata[0].uraian}`,
    },
    {
      id: 'seg-tf-2',
      shortLabel: 'Uji Sikap',
      category: 'Cek Sikap Pancasila (Benar / Salah)',
      colorHex: '#d97706',
      points: 20,
      kind: 'true_false',
      prompt: `BENAR atau SALAH? Nilai "${chapter.title}" cukup dihafalkan saat ulangan saja dan tidak perlu diterapkan saat bergaul dengan teman di sekolah maupun media sosial.`,
      correctBoolean: false,
      answerGuide: `SALAH! Pendidikan Pancasila bertujuan membentuk karakter nyata sehari-hari. ${chapter.inti.intiPemahaman}`,
    },
    {
      id: 'seg-sokratik',
      shortLabel: 'Tantangan Kritis',
      category: 'Podium Berpikir Kritis (30 Detik)',
      colorHex: '#4f46e5',
      points: 30,
      kind: 'action_challenge',
      prompt: chapter.inti.diskusiSokratik,
      answerGuide: `Kunci jawaban baik: Jawaban disertai alasan logis, sikap saling menghormati, dan selaras dengan nilai elemen ${chapter.element}.`,
    },
    {
      id: 'seg-kasus',
      shortLabel: 'Tebak Solusi',
      category: 'Misi Solusi Kasus Nyata',
      colorHex: '#be123c',
      points: 30,
      kind: 'action_challenge',
      prompt: firstCase
        ? `${firstCase.judulKasus}: ${truncateClean(firstCase.skenario, 170)} — ${firstCase.pertanyaan}`
        : chapter.penutup.evaluasiLisan[0],
      answerGuide: firstCase
        ? firstCase.panduanJawaban
        : `Inti pemahaman: ${chapter.inti.intiPemahaman}`,
    },
    {
      id: 'seg-bonus',
      shortLabel: 'Bonus Bintang',
      category: 'Bonus Positif & Apresiasi Kelas',
      colorHex: '#0f766e',
      points: 25,
      kind: 'bonus',
      prompt: `Misi Positif "${profile.joyfulActivity.judul}": Ucapkan 1 kata kunci penting dari Bab ${chapter.chapterNumber} ("${chapter.title}") lalu berikan tepuk tangan semangat untuk 1 teman/kelompok lain!`,
      answerGuide: `Apresiasi langsung +25 poin untuk keberanian berpartisipasi dan menebar energi positif di kelas!`,
    },
  ];

  // 4. Kuis Viral TV (Family 100 — 3 Ronde × 5 Jawaban Berpoin = 100 Poin per Ronde)
  const surveyWeights = [35, 25, 20, 12, 8];
  const r1Raw = [
    ...chapter.inti.contohNyata.map((c) => ({
      label: truncateClean(c.konteks, 42),
      detail: truncateClean(c.uraian, 115),
    })),
    ...(enrichment?.rangkuman.contohPenerapanSingkat ?? []).map((s) => ({
      label: truncateClean(s, 46),
      detail: s,
    })),
    {
      label: 'Saling menghargai & gotong royong',
      detail: chapter.inti.intiPemahaman,
    },
    {
      label: 'Menjadi teladan di SMPN 2 BIAU',
      detail: `Menerapkan ${chapter.title} secara konsisten bersama teman dan guru.`,
    },
  ].slice(0, 5);

  const r2Raw = [
    ...chapter.inti.materiPoin.map((p) => ({
      label: truncateClean(p.judul, 46),
      detail: truncateClean(p.uraian, 115),
    })),
    ...(enrichment?.rangkuman.istilahKunci ?? []).map((t) => ({
      label: truncateClean(t.istilah, 46),
      detail: truncateClean(t.arti, 115),
    })),
    {
      label: `Elemen ${chapter.element}`,
      detail: chapter.inti.intiPemahaman,
    },
  ].slice(0, 5);

  const r3Raw = [
    ...(enrichment?.soalStudiKasus ?? []).slice(0, 5).map((cs) => ({
      label: truncateClean(cs.judulKasus, 46),
      detail: truncateClean(cs.panduanJawaban, 115),
    })),
    ...chapter.inti.contohNyata.map((c) => ({
      label: truncateClean(c.konteks, 46),
      detail: truncateClean(c.uraian, 115),
    })),
    {
      label: 'Musyawarah & solusi damai',
      detail: chapter.inti.diskusiSokratik,
    },
  ].slice(0, 5);

  const tvSurveyRounds: TvSurveyRound[] = [
    {
      id: `${chapter.id}-tv-1`,
      roundNumber: 1,
      prompt: `SURVEI MEMBUKTIKAN! Sebutkan 5 contoh sikap atau penerapan nyata "${chapter.title}" dalam kehidupan siswa SMP sehari-hari!`,
      hint: 'Pikirkan lingkungan sekolah, rumah, masyarakat, dan pergaulan pelajar.',
      answers: r1Raw.map((item, i) => ({
        id: `${chapter.id}-tv-1-a${i}`,
        rank: i + 1,
        label: item.label,
        detail: item.detail,
        points: surveyWeights[i] ?? 8,
      })),
    },
    {
      id: `${chapter.id}-tv-2`,
      roundNumber: 2,
      prompt: `SURVEI MEMBUKTIKAN! Sebutkan 5 konsep utama atau istilah kunci penting yang wajib dipahami pada Bab ${chapter.chapterNumber}: "${chapter.title}"!`,
      hint: 'Ingat kembali 3 pilar materi inti dan istilah kunci Kurikulum Merdeka bab ini.',
      answers: r2Raw.map((item, i) => ({
        id: `${chapter.id}-tv-2-a${i}`,
        rank: i + 1,
        label: item.label,
        detail: item.detail,
        points: surveyWeights[i] ?? 8,
      })),
    },
    {
      id: `${chapter.id}-tv-3`,
      roundNumber: 3,
      prompt: `BABAK BONUS SURVEI! Sebutkan 5 situasi atau tantangan nyata yang dapat diselesaikan dengan nilai "${chapter.title}"!`,
      hint: 'Hubungkan dengan studi kasus di sekolah, keluarga, masyarakat, dan ruang digital.',
      answers: r3Raw.map((item, i) => ({
        id: `${chapter.id}-tv-3-a${i}`,
        rank: i + 1,
        label: item.label,
        detail: item.detail,
        points: surveyWeights[i] ?? 8,
      })),
    },
  ];

  // 5. Game Salah / Benar Kamera 2 Tim (6 Pernyataan Cepat: 3 Benar & 3 Salah)
  const firstTerm = enrichment?.rangkuman.istilahKunci[0];
  const secondTerm = enrichment?.rangkuman.istilahKunci[1];
  const cameraTfStatements: CameraTrueFalseStatement[] = [
    {
      id: `${chapter.id}-cam-1`,
      tag: 'Konsep Inti',
      statement: `Pada Bab ${chapter.chapterNumber} (${chapter.title}), "${chapter.inti.materiPoin[0].judul}" mengajarkan bahwa ${truncateClean(chapter.inti.materiPoin[0].uraian, 130)}`,
      isTrue: true,
      explanation: `BENAR! Itu merupakan inti dari "${chapter.inti.materiPoin[0].judul}" pada materi kelas ${chapter.grade}.`,
    },
    {
      id: `${chapter.id}-cam-2`,
      tag: 'Uji Sikap Pelajar',
      statement: `Nilai dalam materi "${chapter.title}" hanya berlaku untuk orang dewasa saja, sehingga siswa SMP belum perlu mempraktikkannya di sekolah maupun rumah.`,
      isTrue: false,
      explanation: `SALAH! Setiap siswa SMP justru mulai membiasakan nilai "${chapter.title}" sejak di kelas, rumah, dan masyarakat.`,
    },
    {
      id: `${chapter.id}-cam-3`,
      tag: 'Contoh Nyata',
      statement: `Salah satu wujud nyata "${chapter.title}" di lingkungan ${chapter.inti.contohNyata[0].konteks} adalah: ${truncateClean(chapter.inti.contohNyata[0].uraian, 125)}`,
      isTrue: true,
      explanation: `BENAR! Sikap tersebut adalah contoh penerapan langsung yang sangat baik di ${chapter.inti.contohNyata[0].konteks}.`,
    },
    {
      id: `${chapter.id}-cam-4`,
      tag: 'Mitos vs Fakta',
      statement: `Dalam menyelesaikan perbedaan pendapat terkait "${chapter.title}", memaksakan kehendak pribadi jauh lebih baik daripada bermusyawarah dan menghargai orang lain.`,
      isTrue: false,
      explanation: `SALAH! Nilai Pancasila mengutamakan musyawarah mufakat, saling menghargai, dan keadilan bersama.`,
    },
    {
      id: `${chapter.id}-cam-5`,
      tag: firstTerm ? `Istilah: ${firstTerm.istilah}` : 'Pendalaman Konsep',
      statement: firstTerm
        ? `Istilah "${firstTerm.istilah}" dalam materi ini berarti: ${truncateClean(firstTerm.arti, 125)}`
        : `${truncateClean(chapter.inti.materiPoin[1].uraian, 135)}`,
      isTrue: true,
      explanation: firstTerm
        ? `BENAR! ${firstTerm.istilah}: ${firstTerm.arti}`
        : `BENAR! Ini sesuai dengan konsep "${chapter.inti.materiPoin[1].judul}".`,
    },
    {
      id: `${chapter.id}-cam-6`,
      tag: secondTerm ? `Cek Istilah` : 'Cek Kesadaran',
      statement: `Materi "${chapter.title}" bertujuan agar kita mengabaikan aturan bersama dan tidak peduli pada lingkungan sekitar selama nilai ujian pribadi tetap tinggi.`,
      isTrue: false,
      explanation: `SALAH! Tujuan utama Pendidikan Pancasila adalah membentuk karakter peduli, taat aturan, dan gotong royong: ${chapter.inti.intiPemahaman}`,
    },
  ];

  return {
    chapterId: chapter.id,
    speedQuestions,
    matchPairs,
    wheelSegments,
    tvSurveyRounds,
    cameraTfStatements,
  };
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export type GameSfxType =
  | 'click'
  | 'correct'
  | 'wrong'
  | 'spin'
  | 'win'
  | 'tick'
  | 'buzzer'
  | 'strike';

/**
 * Lightweight Web Audio API sound synthesizer for crisp classroom game feedback.
 */
export function playGameSfx(type: GameSfxType, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const tone = (
    freq: number,
    startOffset: number,
    duration: number,
    oscType: OscillatorType = 'sine',
    peakGain = 0.12
  ) => {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = oscType;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    } catch {
      // ignore audio graph errors
    }
  };

  switch (type) {
    case 'click':
      tone(520, 0, 0.07, 'triangle', 0.08);
      break;
    case 'tick':
      tone(760, 0, 0.04, 'sine', 0.05);
      break;
    case 'correct':
      tone(523.25, 0, 0.14, 'triangle', 0.12);
      tone(659.25, 0.09, 0.16, 'triangle', 0.12);
      tone(783.99, 0.18, 0.24, 'sine', 0.13);
      break;
    case 'wrong':
      tone(240, 0, 0.16, 'sawtooth', 0.07);
      tone(190, 0.12, 0.22, 'sawtooth', 0.07);
      break;
    case 'spin':
      for (let i = 0; i < 8; i += 1) {
        tone(420 + i * 35, i * 0.09, 0.05, 'triangle', 0.06);
      }
      break;
    case 'win':
      tone(523.25, 0, 0.15, 'triangle', 0.12);
      tone(659.25, 0.12, 0.15, 'triangle', 0.12);
      tone(783.99, 0.24, 0.18, 'triangle', 0.13);
      tone(1046.5, 0.38, 0.36, 'sine', 0.14);
      break;
    case 'buzzer':
      tone(880, 0, 0.12, 'square', 0.09);
      tone(1174.66, 0.08, 0.22, 'triangle', 0.13);
      break;
    case 'strike':
      tone(165, 0, 0.22, 'sawtooth', 0.11);
      tone(130, 0.14, 0.32, 'sawtooth', 0.12);
      break;
  }
}
