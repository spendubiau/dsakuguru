/**
 * Complete 21-Slide PowerPoint Deck for:
 * MATERI LATIHAN DASAR KEPEMIMPINAN – PUBLIC SPEAKING (LDK SMP)
 * "Berani Bicara • Percaya Diri • Menginspirasi"
 *
 * Strictly client-side (imports Vite static JPG illustrations).
 * Never import this file from server.ts.
 */

import ldkCoverImg from '../assets/images/ldk_cover_pemimpin_muda_1797569843996.jpg';
import ldkPemanasanImg from '../assets/images/ldk_pemanasan_berani_bicara_1797569843980.jpg';
import ldkEtikaImg from '../assets/images/ldk_etika_pemimpin_smp_1797569846179.jpg';
import ldkPenutupImg from '../assets/images/ldk_penutup_keberanian_1797569846614.jpg';
import formula3vImg from '../assets/images/ps_slide_formula_3v_1797568265681.jpg';
import napasDiafragmaImg from '../assets/images/ps_slide_napas_diafragma_1797568267887.jpg';
import vokalIntonasiImg from '../assets/images/ps_slide_vokal_intonasi_1797568268473.jpg';
import posturKontakMataImg from '../assets/images/ps_slide_postur_kontak_mata_1797568270665.jpg';
import strukturPipImg from '../assets/images/ps_slide_struktur_pip_1797568270197.jpg';
import type { PublicSpeakingModuleId } from './publicSpeakingData';

export type LdkSlideLayout =
  | 'cover'
  | 'bullets'
  | 'warmup'
  | 'cards_grid'
  | 'pillars'
  | 'pbi_formula'
  | 'pbi_example'
  | 'ethics_compare'
  | 'practice_one_min'
  | 'practice_osis'
  | 'practice_speech'
  | 'rubric_table'
  | 'reflection'
  | 'closing';

export interface LdkGridItem {
  title: string;
  description: string;
  badge?: string;
}

export interface LdkPbiPart {
  code: string;
  heading: string;
  content: string;
}

export interface LdkSlideData {
  /** Slide index matching PowerPoint order: 0=Sampul, 1..19=Slide 1..19, 20=Penutup */
  slideNumber: number;
  badgeLabel: string;
  shortNavLabel: string;
  title: string;
  subtitle?: string;
  layout: LdkSlideLayout;
  imageUrl: string;
  imageAlt: string;
  imageCaption: string;
  motionModuleId: PublicSpeakingModuleId;
  accentTone: 'sky' | 'amber' | 'teal' | 'emerald' | 'indigo' | 'rose';
  /** Main bullet points or numbered list */
  points?: string[];
  numbered?: boolean;
  /** Optional structured grid cards (Slide 4, Slide 8) */
  cards?: LdkGridItem[];
  /** Warm-up chant sentence (Slide 2) */
  warmupChant?: string;
  /** P-B-I 3-part formula or annotated example (Slide 12, Slide 13) */
  pbiParts?: LdkPbiPart[];
  /** Ethics Do vs Avoid columns (Slide 14) */
  doList?: string[];
  avoidList?: string[];
  /** Practice topics (Slide 15), situation (Slide 16), speech lines (Slide 17) */
  situationNote?: string;
  topics?: string[];
  speechLines?: string[];
  durationNote?: string;
  /** Optional quick jump to Live Practice script id or Rubric tab */
  practiceScriptId?: string;
  openRubricTab?: boolean;
  /** Bottom highlight banner / quote */
  calloutLabel?: string;
  calloutText?: string;
  /** Tailored live-teaching directives for JOE, JORA, and Duet */
  joeTeachDirective: string;
  joraTeachDirective: string;
  duetTeachDirective: string;
  ttsNarrationScript: string;
}

export const LDK_PUBLIC_SPEAKING_SLIDES: LdkSlideData[] = [
  // ==================== SLIDE 0: SAMPUL / JUDUL ====================
  {
    slideNumber: 0,
    badgeLabel: 'SAMPUL',
    shortNavLabel: 'Sampul',
    title: 'MATERI LATIHAN DASAR KEPEMIMPINAN — PUBLIC SPEAKING',
    subtitle: 'Berani Bicara • Percaya Diri • Menginspirasi — Untuk Peserta Didik Jenjang SMP',
    layout: 'cover',
    imageUrl: ldkCoverImg,
    imageAlt: 'Ilustrasi siswa pemimpin muda SMP Indonesia berbicara percaya diri di panggung LDK',
    imageCaption: 'LDK SMP · Membangun pemimpin muda yang komunikatif',
    motionModuleId: 'formula_3v',
    accentTone: 'sky',
    calloutLabel: 'YEL-YEL PEMBUKA',
    calloutText: 'AKU BISA! SUARAKAN IDE! — LDK: Membangun pemimpin muda yang komunikatif.',
    joeTeachDirective:
      'Kamu (JOE) membuka sesi Materi Latihan Dasar Kepemimpinan (LDK) Public Speaking untuk peserta didik jenjang SMP. Sampaikan sambutan penuh semangat, sebut slogan "Berani Bicara, Percaya Diri, Menginspirasi" dan ajak seluruh siswa meneriakkan yel-yel "AKU BISA! SUARAKAN IDE!" bersama-sama, lalu tanyakan siapa yang sudah siap belajar menjadi pemimpin muda yang komunikatif.',
    joraTeachDirective:
      'Kamu (JORA) membuka sesi LDK Public Speaking SMP dengan hangat dan ceria! Perkenalkan tema "Berani Bicara, Percaya Diri, Menginspirasi", ajak siswa tersenyum dan meneriakkan "AKU BISA! SUARAKAN IDE!" bersama-sama, lalu berikan 1 pertanyaan pemantik singkat: menurut kalian, apa ciri pemimpin muda yang hebat?',
    duetTeachDirective:
      'Duet JOE dan JORA membuka LDK Public Speaking SMP dengan energik! Sampaikan tema "Berani Bicara, Percaya Diri, Menginspirasi" dan ajak kelas meneriakkan "AKU BISA! SUARAKAN IDE!" dengan penuh semangat.',
    ttsNarrationScript:
      'Assalamu alaikum dan salam semangat pemimpin muda SMP! Selamat datang di Materi Latihan Dasar Kepemimpinan: Public Speaking — Berani Bicara, Percaya Diri, dan Menginspirasi. Ayo kita bangun pemimpin muda yang komunikatif! Katakan bersama: AKU BISA! SUARAKAN IDE!',
  },

  // ==================== SLIDE 1: TUJUAN PEMBELAJARAN ====================
  {
    slideNumber: 1,
    badgeLabel: 'SLIDE 1',
    shortNavLabel: '1. Tujuan',
    title: 'TUJUAN PEMBELAJARAN',
    layout: 'bullets',
    numbered: true,
    imageUrl: ldkCoverImg,
    imageAlt: 'Ilustrasi tujuan pembelajaran LDK Public Speaking SMP',
    imageCaption: '5 capaian utama peserta LDK Public Speaking SMP',
    motionModuleId: 'formula_3v',
    accentTone: 'sky',
    points: [
      'Memahami arti dan manfaat public speaking.',
      'Berani menyampaikan ide dan pendapat di depan orang lain.',
      'Menggunakan suara, ekspresi, dan bahasa tubuh dengan tepat.',
      'Menyusun pembicaraan secara runtut dan mudah dipahami.',
      'Mempraktikkan komunikasi seorang pemimpin muda.',
    ],
    calloutLabel: 'Target kita',
    calloutText: 'Bukan sempurna, tetapi berani mencoba dan terus berkembang.',
    joeTeachDirective:
      'Ajarkan Slide 1 LDK Public Speaking SMP: Tujuan Pembelajaran. Jelaskan 5 tujuan belajar hari ini secara runtut dan hangat, tekankan pesan penting bahwa target kita bukan langsung sempurna melainkan berani mencoba dan terus berkembang, lalu tanyakan ke siswa SMP tujuan nomor berapa yang paling ingin mereka kuasai hari ini.',
    joraTeachDirective:
      'Ajarkan Slide 1 Tujuan Pembelajaran LDK Public Speaking SMP dengan gaya ramah dan memotivasi! Sampaikan 5 tujuan pembelajaran secara ringkas, kuatkan kepercayaan diri siswa bahwa kita tidak harus langsung sempurna yang penting berani mencoba, lalu ajak siswa mengacungkan tangan siapa yang ingin lebih berani berbicara di depan kelas.',
    duetTeachDirective:
      'Duet JOE dan JORA menjelaskan Slide 1 Tujuan Pembelajaran (5 tujuan utama LDK Public Speaking) serta menekankan target utama: bukan sempurna, tetapi berani mencoba dan terus berkembang.',
    ttsNarrationScript:
      'Slide 1: Tujuan Pembelajaran. Hari ini kita belajar lima hal: memahami arti dan manfaat public speaking, berani menyampaikan ide, menggunakan suara dan bahasa tubuh dengan tepat, menyusun pembicaraan secara runtut, serta mempraktikkan komunikasi pemimpin muda. Ingat, target kita bukan sempurna, tetapi berani mencoba dan terus berkembang!',
  },

  // ==================== SLIDE 2: PEMANASAN: BERANI BICARA! ====================
  {
    slideNumber: 2,
    badgeLabel: 'SLIDE 2',
    shortNavLabel: '2. Pemanasan',
    title: 'PEMANASAN: BERANI BICARA!',
    subtitle: 'Ikuti instruksi fasilitator dengan ekspresi berbeda:',
    layout: 'warmup',
    imageUrl: ldkPemanasanImg,
    imageAlt: 'Ilustrasi siswa SMP melakukan pemanasan vokal dan ekspresi berani bicara di kelas',
    imageCaption: 'Latihan 4 gaya ekspresi: Semangat · Tenang · Pemimpin · Motivator',
    motionModuleId: 'vokal_intonasi',
    accentTone: 'amber',
    points: [
      'Ucapkan dengan penuh semangat.',
      'Ucapkan dengan tenang dan meyakinkan.',
      'Ucapkan seperti seorang pemimpin.',
      'Ucapkan seperti motivator di atas panggung.',
    ],
    warmupChant: 'SAYA BISA! SAYA BERANI! SAYA SIAP MEMIMPIN!',
    practiceScriptId: 'pemanasan_slide2',
    calloutLabel: 'Tujuan permainan',
    calloutText: 'Mencairkan suasana dan membiasakan suara terdengar jelas.',
    joeTeachDirective:
      'Pimpin Slide 2: Pemanasan Berani Bicara! Contohkan LANGSUNG dengan suara berbeda saat mengucapkan kalimat "SAYA BISA! SAYA BERANI! SAYA SIAP MEMIMPIN!" — versi penuh semangat, lalu versi tenang dan meyakinkan, lalu versi pemimpin yang tegas! Setelah itu beri aba-aba "Satu, dua, tiga!" agar seluruh siswa SMP menirukan dengan suara lantang dan jelas.',
    joraTeachDirective:
      'Pimpin Slide 2 Pemanasan Berani Bicara dengan super seru! Ajak seluruh peserta LDK duduk tegak, lalu contohkan kalimat "SAYA BISA! SAYA BERANI! SAYA SIAP MEMIMPIN!" dalam 4 gaya: penuh semangat, tenang meyakinkan, pemimpin, dan motivator panggung! Beri aba-aba hitungan 1-2-3 supaya kelas ikut meneriakkan bersama!',
    duetTeachDirective:
      'Duet JOE dan JORA memimpin Pemanasan Berani Bicara Slide 2! Contohkan langsung kalimat "SAYA BISA! SAYA BERANI! SAYA SIAP MEMIMPIN!" dengan variasi 4 gaya ekspresi dan ajak seluruh kelas menirukan bersama.',
    ttsNarrationScript:
      'Slide 2: Pemanasan, Berani Bicara! Ayo ikuti kalimat latihan ini dengan empat gaya berbeda: penuh semangat, tenang dan meyakinkan, seperti seorang pemimpin, dan seperti motivator di atas panggung. Siap? Satu, dua, tiga: SAYA BISA! SAYA BERANI! SAYA SIAP MEMIMPIN! Tujuannya agar suasana cair dan suara kita terbiasa terdengar jelas.',
  },

  // ==================== SLIDE 3: APA ITU PUBLIC SPEAKING? ====================
  {
    slideNumber: 3,
    badgeLabel: 'SLIDE 3',
    shortNavLabel: '3. Pengertian',
    title: 'APA ITU PUBLIC SPEAKING?',
    layout: 'bullets',
    imageUrl: formula3vImg,
    imageAlt: 'Ilustrasi konsep komunikasi efektif public speaking Visual Vokal Verbal',
    imageCaption: 'Seni berbicara agar orang lain mau mendengarkan dan memahami',
    motionModuleId: 'formula_3v',
    accentTone: 'sky',
    points: [
      'Public speaking adalah kemampuan menyampaikan informasi, ide, gagasan, atau pesan secara lisan kepada orang lain.',
      'Berbicara bukan sekadar mengeluarkan kata-kata; kita ingin pesan dipahami oleh pendengar.',
      'Pembicara yang baik menyampaikan pesan dengan jelas, terarah, dan santun.',
    ],
    calloutLabel: 'Sederhananya',
    calloutText: 'Seni berbicara agar orang lain mau mendengarkan dan memahami.',
    joeTeachDirective:
      'Ajarkan Slide 3: Apa Itu Public Speaking? Jelaskan bahwa public speaking bukan sekadar mengeluarkan kata-kata, melainkan menyampaikan ide secara lisan agar dipahami dengan jelas, terarah, dan santun. Tekankan kalimat inti: seni berbicara agar orang lain mau mendengarkan dan memahami. Berikan 1 contoh sederhana di kelas SMP dan tanya siswa apa bedanya berbicara cepat tanpa arah dengan berbicara yang mudah dipahami.',
    joraTeachDirective:
      'Ajarkan Slide 3: Apa Itu Public Speaking dengan bahasa santai yang mudah dipahami anak SMP! Jelaskan 3 kunci pembicara yang baik — jelas, terarah, dan santun — serta definisi sederhananya, lalu ajak siswa menyebutkan 1 tokoh atau guru yang cara bicaranya enak didengarkan.',
    duetTeachDirective:
      'Duet JOE dan JORA menjelaskan Slide 3 Apa Itu Public Speaking — menekankan bahwa berbicara bukan sekadar mengeluarkan kata-kata, melainkan seni menyampaikan pesan secara jelas, terarah, dan santun agar dipahami pendengar.',
    ttsNarrationScript:
      'Slide 3: Apa itu Public Speaking? Public speaking adalah kemampuan menyampaikan informasi, ide, gagasan, atau pesan secara lisan kepada orang lain. Berbicara bukan sekadar mengeluarkan kata-kata, karena kita ingin pesan dipahami oleh pendengar dengan jelas, terarah, dan santun. Sederhananya: seni berbicara agar orang lain mau mendengarkan dan memahami.',
  },

  // ==================== SLIDE 4: PUBLIC SPEAKING ADA DI SEKITAR KITA ====================
  {
    slideNumber: 4,
    badgeLabel: 'SLIDE 4',
    shortNavLabel: '4. Di Sekitar Kita',
    title: 'PUBLIC SPEAKING ADA DI SEKITAR KITA',
    layout: 'cards_grid',
    imageUrl: ldkEtikaImg,
    imageAlt: 'Ilustrasi aktivitas public speaking di sekolah SMP seperti diskusi kelas dan rapat OSIS',
    imageCaption: '6 situasi nyata sehari-hari siswa SMP melatih kepemimpinan',
    motionModuleId: 'formula_3v',
    accentTone: 'teal',
    cards: [
      { badge: '1', title: 'DISKUSI KELAS', description: 'Menyampaikan pendapat.' },
      { badge: '2', title: 'PRESENTASI', description: 'Menjelaskan tugas.' },
      { badge: '3', title: 'RAPAT OSIS', description: 'Memberi arahan.' },
      { badge: '4', title: 'UPACARA', description: 'Menyampaikan pidato.' },
      { badge: '5', title: 'MC KEGIATAN', description: 'Memandu acara.' },
      { badge: '6', title: 'KERJA KELOMPOK', description: 'Mengajak bekerja sama.' },
    ],
    calloutLabel: 'Pesan Pemimpin',
    calloutText: 'Setiap kesempatan berbicara adalah kesempatan melatih kepemimpinan.',
    joeTeachDirective:
      'Ajarkan Slide 4: Public Speaking Ada di Sekitar Kita. Jelaskan bahwa public speaking bukan hanya di panggung besar, melainkan terjadi setiap hari di sekolah SMP: diskusi kelas, presentasi tugas, rapat OSIS, pidato upacara, MC kegiatan, dan kerja kelompok. Tanyakan kepada siswa dari 6 kegiatan itu, mana yang paling sering mereka lakukan di sekolah?',
    joraTeachDirective:
      'Ajarkan Slide 4 tentang 6 contoh public speaking di sekitar siswa SMP dengan penuh semangat! Sebutkan Diskusi Kelas, Presentasi, Rapat OSIS, Upacara, MC Kegiatan, dan Kerja Kelompok, lalu motivasi siswa bahwa setiap kesempatan berbicara adalah latihan kepemimpinan.',
    duetTeachDirective:
      'Duet JOE dan JORA membahas Slide 4 Public Speaking Ada di Sekitar Kita — menyebutkan 6 situasi nyata di sekolah SMP dan mengajak siswa mengingat pengalaman berbicara pertama mereka.',
    ttsNarrationScript:
      'Slide 4: Public Speaking Ada di Sekitar Kita. Tidak harus menunggu panggung besar! Ada enam kesempatan nyata di sekolah: Diskusi Kelas untuk menyampaikan pendapat, Presentasi menjelaskan tugas, Rapat OSIS memberi arahan, Upacara menyampaikan pidato, MC Kegiatan memandu acara, dan Kerja Kelompok mengajak bekerja sama. Setiap kesempatan berbicara adalah kesempatan melatih kepemimpinan.',
  },

  // ==================== SLIDE 5: MENGAPA PENTING BAGI PEMIMPIN? ====================
  {
    slideNumber: 5,
    badgeLabel: 'SLIDE 5',
    shortNavLabel: '5. Bagi Pemimpin',
    title: 'MENGAPA PENTING BAGI PEMIMPIN?',
    layout: 'bullets',
    imageUrl: ldkCoverImg,
    imageAlt: 'Ilustrasi pemimpin muda SMP menggerakkan teman dengan komunikasi positif',
    imageCaption: 'Pemimpin mampu berkomunikasi sekaligus mendengarkan',
    motionModuleId: 'formula_3v',
    accentTone: 'indigo',
    points: [
      'Membangun kepercayaan diri untuk menyampaikan pendapat.',
      'Mengajak dan menggerakkan teman melakukan hal positif.',
      'Menjelaskan gagasan agar dipahami bersama.',
      'Membangun kerja sama dan hubungan yang sehat.',
      'Menyampaikan solusi ketika kelompok menghadapi masalah.',
    ],
    calloutLabel: 'Kunci Kepemimpinan',
    calloutText: 'Pemimpin bukan hanya memberi perintah; pemimpin mampu berkomunikasi dan mendengarkan.',
    joeTeachDirective:
      'Ajarkan Slide 5: Mengapa Public Speaking Penting Bagi Pemimpin? Bahas 5 manfaat utama bagi pemimpin muda SMP (percaya diri, menggerakkan hal positif, menjelaskan gagasan, membangun kerja sama, dan memberi solusi). Tekankan kutipan penutup: pemimpin bukan hanya memberi perintah, melainkan mampu berkomunikasi dan mendengarkan! Tanyakan contoh hal positif apa yang bisa mereka ajak di sekolah.',
    joraTeachDirective:
      'Ajarkan Slide 5 dengan gaya inspiratif! Jelaskan 5 alasan mengapa calon pemimpin OSIS/kelas butuh kemampuan public speaking, dan garis bawahi bahwa pemimpin sejati bukan hanya pintar bicara tetapi juga mau mendengarkan teman-temannya.',
    duetTeachDirective:
      'Duet JOE dan JORA menjelaskan Slide 5 Mengapa Public Speaking Penting Bagi Pemimpin — membahas 5 manfaat kepemimpinan dan peran mendengarkan.',
    ttsNarrationScript:
      'Slide 5: Mengapa Public Speaking Penting bagi Pemimpin? Ada lima alasan: membangun kepercayaan diri, mengajak teman melakukan hal positif, menjelaskan gagasan agar dipahami bersama, membangun kerja sama yang sehat, serta menyampaikan solusi saat kelompok menghadapi masalah. Ingat, pemimpin bukan hanya memberi perintah, tetapi juga mampu berkomunikasi dan mendengarkan.',
  },

  // ==================== SLIDE 6: KENALI HAMBATAN SAAT BERBICARA ====================
  {
    slideNumber: 6,
    badgeLabel: 'SLIDE 6',
    shortNavLabel: '6. Hambatan',
    title: 'KENALI HAMBATAN SAAT BERBICARA',
    layout: 'bullets',
    imageUrl: napasDiafragmaImg,
    imageAlt: 'Ilustrasi mengenali rasa gugup dan menenangkan diri sebelum berbicara',
    imageCaption: 'Gugup itu manusiawi — kenali hambatannya agar bisa diatasi',
    motionModuleId: 'napas_diafragma',
    accentTone: 'rose',
    points: [
      'Takut salah atau ditertawakan.',
      'Malu dan merasa kurang percaya diri.',
      'Gugup, jantung berdebar, atau tangan berkeringat.',
      'Lupa materi dan bingung memulai kalimat.',
      'Suara terlalu kecil atau berbicara terlalu cepat.',
    ],
    calloutLabel: 'Ingat selalu',
    calloutText: 'Gugup itu wajar. Keberanian tumbuh melalui persiapan dan latihan.',
    joeTeachDirective:
      'Ajarkan Slide 6: Kenali Hambatan Saat Berbicara dengan empati dan santai! Sebutkan 5 hambatan umum (takut salah/ditertawakan, malu, jantung berdebar/tangan berkeringat, lupa materi, dan suara terlalu kecil atau terlalu cepat). Yakinkan siswa bahwa pembicara hebat pun pernah gugup — gugup itu wajar, dan tanyakan ke kelas siapa yang pernah merasakan tangan berkeringat atau bicara kecepetan saat presentasi?',
    joraTeachDirective:
      'Ajarkan Slide 6 dengan hangat agar siswa tidak malu mengakui rasa gugup! Uraikan 5 hambatan saat berbicara di depan umum, tegaskan bahwa gugup adalah tanda kita peduli agar tampil baik, lalu ajak kelas angkat tangan hambatan mana yang paling sering mereka alami.',
    duetTeachDirective:
      'Duet JOE dan JORA membahas Slide 6 Kenali Hambatan Saat Berbicara dengan empati, menormalkan rasa gugup, dan mengajak siswa jujur mengenali tantangan terbesar mereka.',
    ttsNarrationScript:
      'Slide 6: Kenali Hambatan Saat Berbicara. Banyak dari kita pernah takut salah atau ditertawakan, malu, jantung berdebar, tangan berkeringat, lupa materi, atau berbicara terlalu cepat. Tenang saja — gugup itu sangat wajar! Keberanian tumbuh melalui persiapan dan latihan.',
  },

  // ==================== SLIDE 7: CARA MENGATASI RASA GUGUP ====================
  {
    slideNumber: 7,
    badgeLabel: 'SLIDE 7',
    shortNavLabel: '7. Atasi Gugup',
    title: 'CARA MENGATASI RASA GUGUP',
    layout: 'bullets',
    imageUrl: napasDiafragmaImg,
    imageAlt: 'Ilustrasi teknik pernapasan perlahan untuk mengatasi gugup sebelum berbicara',
    imageCaption: '6 langkah praktis mengubah gugup menjadi tenang dan siap tampil',
    motionModuleId: 'napas_diafragma',
    accentTone: 'teal',
    points: [
      'Persiapkan tiga sampai lima poin utama sebelum tampil.',
      'Tarik napas perlahan, lalu mulai dengan kalimat sederhana.',
      'Fokus pada pesan yang ingin disampaikan, bukan pada rasa takut.',
      'Lihat beberapa wajah audiens secara bergantian.',
      'Berlatih dari kelompok kecil, lalu tingkatkan ke audiens lebih besar.',
      'Jika lupa, berhenti sejenak dan lanjutkan dengan tenang.',
    ],
    calloutLabel: 'Kalimat Penguat',
    calloutText: 'Jangan menunggu percaya diri untuk mulai. Mulailah, maka percaya diri akan tumbuh.',
    joeTeachDirective:
      'Ajarkan Slide 7: Cara Mengatasi Rasa Gugup! Jelaskan 6 langkah praktisnya (siapkan 3–5 poin utama, tarik napas perlahan, fokus pada pesan, tatap beberapa wajah audiens, berlatih dari kelompok kecil, dan berhenti sejenak jika lupa). Pimpin langsung 1 kali latihan tarik napas perlahan bersama siswa, lalu kutip kalimat emas: "Jangan menunggu percaya diri untuk mulai. Mulailah, maka percaya diri akan tumbuh."',
    joraTeachDirective:
      'Ajarkan Slide 7 Cara Mengatasi Rasa Gugup dengan tenang dan menenangkan! Pimpin siswa menarik napas perlahan satu kali bersama-sama, jelaskan trik menyiapkan 3 sampai 5 poin utama agar tidak panik saat lupa, lalu tanyakan langkah nomor berapa yang ingin mereka coba pertama kali.',
    duetTeachDirective:
      'Duet JOE dan JORA mengajarkan Slide 7 Cara Mengatasi Rasa Gugup lengkap dengan 1 kali panduan tarik napas perlahan langsung bersama seluruh siswa di kelas.',
    ttsNarrationScript:
      'Slide 7: Cara Mengatasi Rasa Gugup. Siapkan tiga sampai lima poin utama, tarik napas perlahan lalu mulai dengan kalimat sederhana, fokus pada pesan bukan rasa takut, lihat wajah audiens bergantian, berlatih dari kelompok kecil, dan jika lupa cukup berhenti sejenak lalu lanjutkan dengan tenang. Jangan menunggu percaya diri untuk mulai — mulailah, maka percaya diri akan tumbuh!',
  },

  // ==================== SLIDE 8: LIMA TEKNIK DASAR PUBLIC SPEAKING ====================
  {
    slideNumber: 8,
    badgeLabel: 'SLIDE 8',
    shortNavLabel: '8. Lima Teknik',
    title: 'LIMA TEKNIK DASAR PUBLIC SPEAKING',
    layout: 'pillars',
    imageUrl: formula3vImg,
    imageAlt: 'Infografis lima teknik dasar public speaking bagi pemimpin muda SMP',
    imageCaption: '5 pilar utama: Vokal · Bahasa Tubuh · Kontak Mata · Penguasaan Materi · Bahasa',
    motionModuleId: 'formula_3v',
    accentTone: 'sky',
    cards: [
      { badge: '1', title: 'VOKAL', description: 'Suara jelas dan bervariasi.' },
      { badge: '2', title: 'BAHASA TUBUH', description: 'Postur dan gestur wajar.' },
      { badge: '3', title: 'KONTAK MATA', description: 'Terhubung dengan audiens.' },
      { badge: '4', title: 'PENGUASAAN MATERI', description: 'Pahami, jangan sekadar hafal.' },
      { badge: '5', title: 'BAHASA', description: 'Sopan, sederhana, terarah.' },
    ],
    calloutLabel: 'Peta Teknik',
    calloutText: 'Kelima teknik ini saling melengkapi agar pesan kita kuat, santun, dan mudah diikuti.',
    joeTeachDirective:
      'Ajarkan Slide 8: Lima Teknik Dasar Public Speaking! Sebutkan ke-5 teknik secara mantap seperti menghitung jari 1 sampai 5: Vokal, Bahasa Tubuh, Kontak Mata, Penguasaan Materi (pahami, bukan sekadar hafal), dan Bahasa yang sopan-sederhana-terarah. Tanyakan ke siswa teknik mana yang menurut mereka paling menarik untuk dilatih.',
    joraTeachDirective:
      'Ajarkan Slide 8 Lima Teknik Dasar Public Speaking dengan ritme ceria dan mudah diingat! Tekankan poin 4 — "Pahami, jangan sekadar hafal" — supaya kalau satu kata lupa, siswa tetap bisa menjelaskan dengan kalimat sendiri.',
    duetTeachDirective:
      'Duet JOE dan JORA memaparkan Slide 8 Lima Teknik Dasar Public Speaking (Vokal, Bahasa Tubuh, Kontak Mata, Penguasaan Materi, dan Bahasa) dengan ringkas dan interaktif.',
    ttsNarrationScript:
      'Slide 8: Lima Teknik Dasar Public Speaking. Pertama, Vokal: suara jelas dan bervariasi. Kedua, Bahasa Tubuh: postur dan gestur wajar. Ketiga, Kontak Mata: terhubung dengan audiens. Keempat, Penguasaan Materi: pahami, jangan sekadar hafal. Kelima, Bahasa: sopan, sederhana, dan terarah.',
  },

  // ==================== SLIDE 9: TEKNIK 1: SUARA YANG MEYAKINKAN ====================
  {
    slideNumber: 9,
    badgeLabel: 'SLIDE 9',
    shortNavLabel: '9. Suara',
    title: 'TEKNIK 1: SUARA YANG MEYAKINKAN',
    layout: 'bullets',
    imageUrl: vokalIntonasiImg,
    imageAlt: 'Ilustrasi gelombang suara, artikulasi, intonasi, tempo, dan jeda vokal',
    imageCaption: '5 kunci suara meyakinkan + latihan 3 emosi',
    motionModuleId: 'vokal_intonasi',
    accentTone: 'amber',
    points: [
      'Volume: cukup keras agar terdengar seluruh ruangan.',
      'Artikulasi: ucapkan kata dengan jelas.',
      'Intonasi: variasikan naik-turun suara agar tidak monoton.',
      'Tempo: jangan terlalu cepat atau terlalu lambat.',
      'Jeda: berhenti sejenak pada bagian penting.',
    ],
    calloutLabel: 'Latihan langsung',
    calloutText: 'Ucapkan satu kalimat dengan tiga emosi: semangat, tenang, meyakinkan.',
    joeTeachDirective:
      'Ajarkan Slide 9: Teknik 1 — Suara yang Meyakinkan! Jelaskan Volume, Artikulasi, Intonasi, Tempo, dan Jeda secara ringkas. Lalu PRAKTIKKAN LANGSUNG satu kalimat ("Kita bisa membuat sekolah kita semakin membanggakan!") dengan 3 emosi berbeda: (1) Semangat, (2) Tenang, dan (3) Meyakinkan — kemudian ajak siswa menilai perbedaan rasanya!',
    joraTeachDirective:
      'Ajarkan Slide 9 Teknik Suara yang Meyakinkan dengan demonstrasi vokal hidup! Jelaskan 5 unsur suara (volume, artikulasi, intonasi, tempo, jeda), beri contoh langsung membaca satu kalimat dengan 3 emosi (semangat, tenang, meyakinkan), lalu tantang 1 siswa di kelas untuk menirukan versi paling meyakinkan.',
    duetTeachDirective:
      'Duet JOE dan JORA mengajarkan Slide 9 Teknik 1 Suara yang Meyakinkan lengkap dengan contoh langsung mengucapkan 1 kalimat dalam 3 emosi: semangat, tenang, dan meyakinkan.',
    ttsNarrationScript:
      'Slide 9: Teknik Satu, Suara yang Meyakinkan. Perhatikan lima hal: Volume cukup keras agar terdengar seisi ruangan, Artikulasi jelas, Intonasi naik-turun tidak monoton, Tempo pas tidak terburu-buru, dan Jeda sejenak di bagian penting. Ayo coba latih mengucapkan satu kalimat dengan tiga emosi: semangat, tenang, dan meyakinkan!',
  },

  // ==================== SLIDE 10: TEKNIK 2: BAHASA TUBUH ====================
  {
    slideNumber: 10,
    badgeLabel: 'SLIDE 10',
    shortNavLabel: '10. Bahasa Tubuh',
    title: 'TEKNIK 2: BAHASA TUBUH',
    layout: 'bullets',
    imageUrl: posturKontakMataImg,
    imageAlt: 'Ilustrasi postur berdiri tegak terbuka dan gestur tangan alami pembicara SMP',
    imageCaption: 'Postur terbuka & gestur tangan membantu pesan terasa percaya diri',
    motionModuleId: 'postur_kontak_mata',
    accentTone: 'emerald',
    points: [
      'Berdiri tegak, bahu rileks, dan kepala menghadap audiens.',
      'Gunakan gerakan tangan untuk menegaskan pesan.',
      'Tampilkan ekspresi wajah yang sesuai.',
      'Hindari membungkuk, menyilangkan tangan terus-menerus, atau memainkan benda.',
      'Jangan mondar-mandir tanpa tujuan.',
    ],
    calloutLabel: 'Prinsip Postur',
    calloutText: 'Tubuh yang terbuka membantu pesan terasa lebih percaya diri.',
    joeTeachDirective:
      'Ajarkan Slide 10: Teknik 2 — Bahasa Tubuh! Jelaskan cara berdiri tegak dengan bahu rileks, menggerakkan tangan wajar untuk menegaskan pesan, menampilkan ekspresi wajah ramah, serta menghindari membungkuk, menyilangkan tangan, memainkan pulpen, atau mondar-mandir. Ajak siswa langsung meluruskan punggung dan merilekskan bahu di tempat duduknya sekarang!',
    joraTeachDirective:
      'Ajarkan Slide 10 Teknik Bahasa Tubuh dengan interaktif! Minta seluruh peserta mengecek posisi bahu dan ekspresi wajah mereka saat ini, jelaskan kenapa tubuh terbuka membuat pesan terasa lebih percaya diri, dan beri contoh kebiasaan kecil yang perlu dihindari seperti memainkan ujung baju atau pulpen.',
    duetTeachDirective:
      'Duet JOE dan JORA mengajarkan Slide 10 Teknik 2 Bahasa Tubuh dan langsung mengajak seluruh siswa mencoba pose berdiri/duduk tegak rileks bersama.',
    ttsNarrationScript:
      'Slide 10: Teknik Dua, Bahasa Tubuh. Berdiri tegak dengan bahu rileks dan kepala menghadap audiens, gunakan gerakan tangan untuk menegaskan pesan, serta tampilkan ekspresi wajah yang sesuai. Hindari membungkuk, menyilangkan tangan terus-menerus, memainkan benda, atau mondar-mandir tanpa tujuan. Tubuh yang terbuka membantu pesan terasa lebih percaya diri.',
  },

  // ==================== SLIDE 11: TEKNIK 3: KONTAK MATA ====================
  {
    slideNumber: 11,
    badgeLabel: 'SLIDE 11',
    shortNavLabel: '11. Kontak Mata',
    title: 'TEKNIK 3: KONTAK MATA',
    layout: 'bullets',
    imageUrl: posturKontakMataImg,
    imageAlt: 'Ilustrasi peta kontak mata bergantian ke seluruh bagian ruangan audiens',
    imageCaption: 'Berbicara kepada audiens, bukan kepada kertas atau lantai',
    motionModuleId: 'postur_kontak_mata',
    accentTone: 'emerald',
    points: [
      'Jangan terus-menerus melihat lantai atau membaca teks.',
      'Arahkan pandangan ke beberapa bagian ruangan secara bergantian.',
      'Tahan pandangan beberapa detik secara alami.',
      'Jika gugup, arahkan pandangan ke area sekitar wajah audiens.',
      'Kontak mata menunjukkan perhatian dan keterhubungan.',
    ],
    calloutLabel: 'Aturan Emas',
    calloutText: 'Berbicara kepada audiens, bukan kepada kertas.',
    joeTeachDirective:
      'Ajarkan Slide 11: Teknik 3 — Kontak Mata! Jelaskan cara menyapu pandangan ke kiri, tengah, dan kanan ruangan bergantian beberapa detik secara alami, plus trik jitu jika masih gugup (arahkan pandangan ke area sekitar wajah/dahi audiens). Tekankan kutipan: "Berbicara kepada audiens, bukan kepada kertas." Ajak siswa mencoba menoleh lembut ke kiri, tengah, dan kanan selama 3 detik.',
    joraTeachDirective:
      'Ajarkan Slide 11 Teknik Kontak Mata dengan hangat! Jelaskan kenapa pendengar merasa dihargai saat kita menatap mereka secara bergantian, beri tips ramah jika masih malu menatap mata langsung, lalu tanyakan ke siswa pernahkah mereka melihat pembicara yang hanya menunduk membaca kertas?',
    duetTeachDirective:
      'Duet JOE dan JORA mengajarkan Slide 11 Teknik 3 Kontak Mata dan memandu latihan singkat menyapu pandangan ke kiri, tengah, dan kanan ruangan.',
    ttsNarrationScript:
      'Slide 11: Teknik Tiga, Kontak Mata. Jangan terus-menerus melihat lantai atau membaca teks. Arahkan pandangan ke beberapa bagian ruangan secara bergantian dan tahan beberapa detik secara alami. Jika gugup, arahkan pandangan ke area sekitar wajah audiens. Ingat, berbicara kepada audiens, bukan kepada kertas!',
  },

  // ==================== SLIDE 12: RUMUS MUDAH: P–B–I ====================
  {
    slideNumber: 12,
    badgeLabel: 'SLIDE 12',
    shortNavLabel: '12. Rumus P–B–I',
    title: 'RUMUS MUDAH: P–B–I',
    subtitle: 'Gunakan pola ini untuk pidato, sambutan, presentasi, dan arahan rapat.',
    layout: 'pbi_formula',
    imageUrl: strukturPipImg,
    imageAlt: 'Ilustrasi struktur pembicaraan tiga bagian: Pembukaan, Pembahasan, dan Penutup',
    imageCaption: 'P (Pembukaan) → B (Pembahasan) → I (Penutup)',
    motionModuleId: 'struktur_pip',
    accentTone: 'indigo',
    pbiParts: [
      {
        code: 'P',
        heading: 'P – PEMBUKAAN',
        content: 'Salam, sapaan, atau pertanyaan menarik.',
      },
      {
        code: 'B',
        heading: 'B – PEMBAHASAN',
        content: 'Inti pesan, alasan, dan contoh.',
      },
      {
        code: 'I',
        heading: 'I – PENUTUP',
        content: 'Kesimpulan dan kalimat yang berkesan.',
      },
    ],
    calloutLabel: 'Serbaguna',
    calloutText: 'Gunakan pola P–B–I untuk pidato, sambutan, presentasi, dan arahan rapat.',
    joeTeachDirective:
      'Ajarkan Slide 12: Rumus Mudah P–B–I! Uraikan dengan jernih: P adalah Pembukaan (salam, sapaan, atau pertanyaan menarik), B adalah Pembahasan (inti pesan, alasan, dan contoh), dan I adalah Penutup (kesimpulan dan kalimat berkesan). Jelaskan bahwa rumus ini bisa dipakai untuk pidato, sambutan, presentasi, sampai arahan rapat OSIS, lalu uji ingatan siswa dengan menanyakan kepanjangan P–B–I.',
    joraTeachDirective:
      'Ajarkan Slide 12 Rumus Mudah P–B–I supaya siswa tidak pernah lagi bingung memulai atau mengakhiri pembicaraan! Beri contoh 1 pertanyaan pembuka yang menarik perhatian teman SMP, lalu ajak kelas mengulang bersama tiga bagiannya: Pembukaan, Pembahasan, Penutup!',
    duetTeachDirective:
      'Duet JOE dan JORA menjelaskan Slide 12 Rumus Mudah P–B–I (Pembukaan, Pembahasan, Penutup) sebagai rumus praktis menyusun pidato, sambutan, presentasi, dan rapat.',
    ttsNarrationScript:
      'Slide 12: Rumus Mudah P-B-I. P adalah Pembukaan, berisi salam, sapaan, atau pertanyaan menarik. B adalah Pembahasan, berisi inti pesan, alasan, dan contoh. I adalah Penutup, berisi kesimpulan dan kalimat yang berkesan. Gunakan pola ini untuk pidato, sambutan, presentasi, dan arahan rapat!',
  },

  // ==================== SLIDE 13: CONTOH: MENJAGA KEBERSIHAN SEKOLAH ====================
  {
    slideNumber: 13,
    badgeLabel: 'SLIDE 13',
    shortNavLabel: '13. Contoh P–B–I',
    title: 'CONTOH: MENJAGA KEBERSIHAN SEKOLAH',
    layout: 'pbi_example',
    imageUrl: strukturPipImg,
    imageAlt: 'Ilustrasi penerapan rumus P-B-I pada contoh pidato singkat kebersihan sekolah',
    imageCaption: 'Contoh penerapan nyata P–B–I dalam 30–60 detik',
    motionModuleId: 'struktur_pip',
    accentTone: 'emerald',
    practiceScriptId: 'contoh_pbi_slide13',
    pbiParts: [
      {
        code: 'P',
        heading: 'PEMBUKAAN',
        content: '"Teman-teman, pernahkah kita melihat sampah berserakan di halaman sekolah?"',
      },
      {
        code: 'B',
        heading: 'PEMBAHASAN',
        content:
          '"Sekolah yang bersih membuat kita nyaman belajar. Mari buang sampah pada tempatnya dan menjaga kelas."',
      },
      {
        code: 'I',
        heading: 'PENUTUP',
        content:
          '"Mari jadikan sekolah tempat yang bersih dan nyaman. Perubahan dimulai dari diri kita."',
      },
    ],
    calloutLabel: 'Amati Polanya',
    calloutText: 'Singkat, runtut, diawali pertanyaan menarik, dan ditutup dengan ajakan yang kuat!',
    joeTeachDirective:
      'Ajarkan Slide 13: Contoh Penerapan P–B–I "Menjaga Kebersihan Sekolah"! PRAKTIKKAN LANGSUNG membaca naskah contoh pada slide secara ekspresif dengan intonasi alami — dari Pembukaan ("Teman-teman, pernahkah kita melihat sampah berserakan di halaman sekolah?"), Pembahasan, hingga Penutup ("Perubahan dimulai dari diri kita."). Setelah itu tunjukkan bagian mana P, B, dan I-nya lalu tanyakan pendapat siswa.',
    joraTeachDirective:
      'Demonstrasikan Slide 13 Contoh Menjaga Kebersihan Sekolah dengan suara hangat, jelas, dan berjeda rapi! Bacakan contoh Pembukaan, Pembahasan, dan Penutup persis sesuai slide, lalu ajak 1 siswa mencoba membacakan ulang dengan gaya mereka sendiri.',
    duetTeachDirective:
      'Duet JOE dan JORA mendemonstrasikan langsung Slide 13 Contoh Menjaga Kebersihan Sekolah dan membedah kekuatan kalimat pembuka serta ajakan penutupnya.',
    ttsNarrationScript:
      'Slide 13: Contoh Penerapan P-B-I tentang Menjaga Kebersihan Sekolah. Pembukaan: Teman-teman, pernahkah kita melihat sampah berserakan di halaman sekolah? Pembahasan: Sekolah yang bersih membuat kita nyaman belajar. Mari buang sampah pada tempatnya dan menjaga kelas. Penutup: Mari jadikan sekolah tempat yang bersih dan nyaman. Perubahan dimulai dari diri kita.',
  },

  // ==================== SLIDE 14: ETIKA KOMUNIKASI SEORANG PEMIMPIN ====================
  {
    slideNumber: 14,
    badgeLabel: 'SLIDE 14',
    shortNavLabel: '14. Etika Pemimpin',
    title: 'ETIKA KOMUNIKASI SEORANG PEMIMPIN',
    layout: 'ethics_compare',
    imageUrl: ldkEtikaImg,
    imageAlt: 'Ilustrasi etika komunikasi pemimpin muda SMP yang santun dan saling menghargai dalam rapat OSIS',
    imageCaption: 'Perbandingan sikap komunikasi yang harus dilakukan vs dihindari',
    motionModuleId: 'postur_kontak_mata',
    accentTone: 'teal',
    doList: [
      'Dengarkan sampai selesai.',
      'Hargai perbedaan pendapat.',
      'Gunakan kata-kata santun.',
      'Terima kritik dengan terbuka.',
      'Akui kesalahan.',
    ],
    avoidList: [
      'Memotong pembicaraan.',
      'Meremehkan orang lain.',
      'Berkata kasar atau mengejek.',
      'Memaksakan kehendak.',
      'Menyalahkan orang lain.',
    ],
    calloutLabel: 'Etika Pemimpin Muda',
    calloutText: 'Gunakan kemampuan berbicara untuk membangun, bukan menjatuhkan.',
    joeTeachDirective:
      'Ajarkan Slide 14: Etika Komunikasi Seorang Pemimpin! Bandingkan 5 hal yang wajib DILAKUKAN (dengarkan sampai selesai, hargai perbedaan, kata santun, terima kritik terbuka, akui kesalahan) dengan 5 hal yang harus DIHINDARI (memotong pembicaraan, meremehkan, berkata kasar/mengejek, memaksakan kehendak, menyalahkan orang lain). Tekankan: gunakan kemampuan berbicara untuk membangun, bukan menjatuhkan! Berikan 1 pertanyaan refleksi singkat ke siswa.',
    joraTeachDirective:
      'Ajarkan Slide 14 Etika Komunikasi Pemimpin dengan menyentuh dan bijak! Soroti betapa hebatnya seorang pemimpin SMP yang berani mengakui kesalahan dan mendengarkan temannya sampai selesai. Tanyakan kepada siswa, bagaimana perasaan kita jika pendapat kita didengarkan tanpa dipotong?',
    duetTeachDirective:
      'Duet JOE dan JORA mengajarkan Slide 14 Etika Komunikasi Seorang Pemimpin — membandingkan kolom LAKUKAN dan HINDARI serta menekankan berbicara untuk membangun, bukan menjatuhkan.',
    ttsNarrationScript:
      'Slide 14: Etika Komunikasi Seorang Pemimpin. Lakukan lima hal ini: dengarkan sampai selesai, hargai perbedaan pendapat, gunakan kata-kata santun, terima kritik dengan terbuka, dan berani akui kesalahan. Hindari memotong pembicaraan, meremehkan, berkata kasar, memaksakan kehendak, atau menyalahkan orang lain. Gunakan kemampuan berbicara untuk membangun, bukan menjatuhkan.',
  },

  // ==================== SLIDE 15: PRAKTIK 1: BICARA SATU MENIT ====================
  {
    slideNumber: 15,
    badgeLabel: 'SLIDE 15',
    shortNavLabel: '15. Praktik 1',
    title: 'PRAKTIK 1: BICARA SATU MENIT',
    subtitle: 'Tantangan untuk setiap peserta:',
    layout: 'practice_one_min',
    imageUrl: ldkPemanasanImg,
    imageAlt: 'Ilustrasi peserta LDK SMP tampil berbicara satu menit di depan kelompok',
    imageCaption: '5 pilihan topik siap latih langsung di Lab Mikrofon',
    motionModuleId: 'struktur_pip',
    accentTone: 'amber',
    practiceScriptId: 'praktik1_slide15',
    points: [
      'Pilih satu topik dari daftar.',
      'Berdiri di depan kelompok.',
      'Berbicara selama 1 menit tanpa membaca teks.',
      'Gunakan pembukaan, isi, dan penutup.',
      'Peserta lain mendengarkan dengan hormat.',
    ],
    topics: [
      'Mengapa saya ingin memimpin?',
      'Sekolah impian saya.',
      'Arti persahabatan.',
      'Disiplin dan tanggung jawab.',
      'Jika saya menjadi ketua OSIS.',
    ],
    durationNote: 'Durasi: 1 menit per peserta',
    calloutLabel: 'Ingat',
    calloutText: 'Jangan menertawakan teman yang sedang belajar. Beri tepuk tangan untuk setiap usaha.',
    joeTeachDirective:
      'Pandu Slide 15: Praktik 1 — Bicara Satu Menit! Jelaskan aturannya dengan bersemangat (pilih 1 dari 5 topik, berdiri di depan, bicara 1 menit tanpa membaca teks dengan pola pembukaan-isi-penutup). Sebutkan ke-5 topik pilihan secara singkat dan ingatkan seluruh audiens agar mendengarkan dengan hormat, tidak menertawakan, serta memberi tepuk tangan! Ajak 1 relawan pertama memilih topik nomor 1 sampai 5.',
    joraTeachDirective:
      'Pandu Praktik 1: Bicara Satu Menit (Slide 15) dengan hangat dan suportif! Beri contoh kilat 1 kalimat pembuka untuk topik "Sekolah impian saya", lalu ajak kelas berjanji memberi tepuk tangan meriah untuk setiap teman yang berani maju.',
    duetTeachDirective:
      'Duet JOE dan JORA memandu Slide 15 Praktik 1 Bicara Satu Menit, menjelaskan 5 topik pilihan, dan menyemangati peserta pertama yang berani maju!',
    ttsNarrationScript:
      'Slide 15: Praktik Satu, Bicara Satu Menit! Pilih satu dari lima topik: Mengapa saya ingin memimpin, Sekolah impian saya, Arti persahabatan, Disiplin dan tanggung jawab, atau Jika saya menjadi ketua OSIS. Berdiri di depan kelompok, bicara satu menit tanpa teks dengan Pembukaan, Isi, dan Penutup. Ingat, jangan menertawakan teman yang belajar — beri tepuk tangan untuk setiap usaha!',
  },

  // ==================== SLIDE 16: PRAKTIK 2: BERI ARAHAN SEBAGAI KETUA OSIS ====================
  {
    slideNumber: 16,
    badgeLabel: 'SLIDE 16',
    shortNavLabel: '16. Praktik 2',
    title: 'PRAKTIK 2: BERI ARAHAN SEBAGAI KETUA OSIS',
    layout: 'practice_osis',
    imageUrl: ldkEtikaImg,
    imageAlt: 'Ilustrasi Ketua OSIS SMP memberi arahan kegiatan Jumat Bersih kepada anggota',
    imageCaption: 'Simulasi kepemimpinan langsung: Arahan kegiatan Jumat Bersih',
    motionModuleId: 'vokal_intonasi',
    accentTone: 'sky',
    practiceScriptId: 'praktik2_slide16',
    situationNote: 'SITUASI: Besok sekolah mengadakan kegiatan Jumat Bersih.',
    points: [
      'Jelaskan tujuan kegiatan kepada seluruh anggota.',
      'Sampaikan pembagian tugas secara singkat dan jelas.',
      'Ajak semua anggota bekerja sama dan datang tepat waktu.',
      'Akhiri dengan ucapan terima kasih dan semangat.',
    ],
    durationNote: 'Durasi latihan: 1–2 menit per peserta.',
    calloutLabel: 'Tips Ketua OSIS',
    calloutText: 'Gunakan suara tegas namun bersahabat, singkat, jelas, dan penuh energi positif!',
    joeTeachDirective:
      'Pandu Slide 16: Praktik 2 — Beri Arahan Sebagai Ketua OSIS! Jelaskan situasinya: besok sekolah mengadakan kegiatan Jumat Bersih, dan peserta bertugas memberi arahan 1–2 menit mencakup tujuan kegiatan, pembagian tugas singkat, ajakan kerja sama & tepat waktu, serta penutup penuh semangat. Beri contoh singkat gaya bicara seorang Ketua OSIS yang tegas tapi ramah, lalu undang peserta mencoba!',
    joraTeachDirective:
      'Pandu Slide 16 Simulasi Ketua OSIS! Ajak siswa membayangkan diri mereka berdiri di depan seluruh pengurus OSIS membahas Jumat Bersih besok pagi. Ingatkan 4 poin wajib dalam arahan 1–2 menit, lalu tanyakan siapa yang siap berperan menjadi Ketua OSIS pertama!',
    duetTeachDirective:
      'Duet JOE dan JORA memandu Slide 16 Praktik 2 Beri Arahan Sebagai Ketua OSIS untuk kegiatan Jumat Bersih dengan contoh pembukaan tegas dan suportif.',
    ttsNarrationScript:
      'Slide 16: Praktik Dua, Beri Arahan sebagai Ketua OSIS. Situasinya: besok sekolah mengadakan kegiatan Jumat Bersih. Tugas peserta dalam satu sampai dua menit: jelaskan tujuan kegiatan, sampaikan pembagian tugas singkat dan jelas, ajak semua bekerja sama serta datang tepat waktu, lalu akhiri dengan ucapan terima kasih dan semangat!',
  },

  // ==================== SLIDE 17: PRAKTIK 3: PIDATO PEMIMPIN MUDA ====================
  {
    slideNumber: 17,
    badgeLabel: 'SLIDE 17',
    shortNavLabel: '17. Praktik 3',
    title: 'PRAKTIK 3: PIDATO PEMIMPIN MUDA',
    subtitle: 'Contoh naskah pidato:',
    layout: 'practice_speech',
    imageUrl: ldkCoverImg,
    imageAlt: 'Ilustrasi siswa SMP berpidato penuh keyakinan di podium sebagai pemimpin muda',
    imageCaption: 'Latihan pidato pemimpin muda durasi 2–3 menit',
    motionModuleId: 'postur_kontak_mata',
    accentTone: 'indigo',
    practiceScriptId: 'praktik3_slide17',
    speechLines: [
      "Assalamu'alaikum warahmatullahi wabarakatuh.",
      'Teman-teman, menjadi pemimpin bukan hanya tentang jabatan.',
      'Menjadi pemimpin adalah tentang tanggung jawab, keberanian, dan memberi contoh.',
      'Kita mungkin masih SMP, tetapi kita tidak terlalu muda untuk membawa perubahan.',
      'Perubahan dimulai dari hal sederhana: disiplin, menghargai guru, membantu teman, dan berani menyampaikan pendapat dengan santun.',
      'Mari berani berbicara, berani bertindak, dan berani bertanggung jawab.',
      'Terima kasih.',
    ],
    durationNote: 'Durasi: 2–3 menit.',
    calloutLabel: 'Fokus Praktik',
    calloutText: 'Gabungkan seluruh teknik: suara meyakinkan, postur tegak, kontak mata, dan jeda bermakna!',
    joeTeachDirective:
      'Demonstrasikan Slide 17: Praktik 3 — Pidato Pemimpin Muda! Bacakan naskah pidato pada slide secara PENUH KHIDMAT, berwibawa, berintonasi naik-turun, dan berjeda mantap sebagai contoh terbaik bagi siswa SMP — mulai dari "Assalamu\'alaikum warahmatullahi wabarakatuh. Teman-teman, menjadi pemimpin bukan hanya tentang jabatan..." sampai "Terima kasih." Lalu ajak siswa menirukan bagian kalimat ajakan terakhir dengan penuh percaya diri!',
    joraTeachDirective:
      'Demonstrasikan Slide 17 Pidato Pemimpin Muda dengan penuh penghayatan dan inspiratif! Bacakan contoh naskah pidato dengan artikulasi jernih dan penekanan hangat pada kalimat "Kita mungkin masih SMP, tetapi kita tidak terlalu muda untuk membawa perubahan", lalu beri tepuk tangan penyemangat bagi peserta yang siap praktik maju.',
    duetTeachDirective:
      'Duet JOE dan JORA mendemonstrasikan Slide 17 Pidato Pemimpin Muda — JOE menyampaikan contoh pidato penuh wibawa dan JORA mengulas teknik jeda serta kontak mata yang bisa ditiru siswa!',
    ttsNarrationScript:
      'Slide 17: Praktik Tiga, Pidato Pemimpin Muda. Dengarkan contoh penyampaiannya: Assalamu alaikum warahmatullahi wabarakatuh. Teman-teman, menjadi pemimpin bukan hanya tentang jabatan. Menjadi pemimpin adalah tentang tanggung jawab, keberanian, dan memberi contoh. Kita mungkin masih SMP, tetapi kita tidak terlalu muda untuk membawa perubahan. Perubahan dimulai dari hal sederhana: disiplin, menghargai guru, membantu teman, dan berani menyampaikan pendapat dengan santun. Mari berani berbicara, berani bertindak, dan berani bertanggung jawab. Terima kasih.',
  },

  // ==================== SLIDE 18: PENILAIAN PRAKTIK PUBLIC SPEAKING ====================
  {
    slideNumber: 18,
    badgeLabel: 'SLIDE 18',
    shortNavLabel: '18. Penilaian',
    title: 'PENILAIAN PRAKTIK PUBLIC SPEAKING',
    layout: 'rubric_table',
    imageUrl: formula3vImg,
    imageAlt: 'Ilustrasi rubrik penilaian praktik public speaking LDK SMP total skor 100',
    imageCaption: '6 aspek penilaian transparan dengan skor total 100',
    motionModuleId: 'formula_3v',
    accentTone: 'sky',
    openRubricTab: true,
    calloutLabel: 'Prinsip Penilaian',
    calloutText: 'Penilaian bertujuan memberi umpan balik, bukan membuat peserta takut tampil.',
    joeTeachDirective:
      'Ajarkan Slide 18: Penilaian Praktik Public Speaking! Jelaskan ke-6 aspek penilaian dengan total skor 100: Keberanian & percaya diri (20), Kejelasan suara & artikulasi (20), Kontak mata (15), Bahasa tubuh & ekspresi (15), Penguasaan materi (15), dan Susunan pembicaraan (15). Tekankan pesan penting bahwa penilaian adalah umpan balik agar makin berkembang, bukan untuk membuat takut tampil!',
    joraTeachDirective:
      'Jelaskan Slide 18 Penilaian Praktik Public Speaking (total 100 poin) dengan bahasa yang menenangkan! Tunjukkan bahwa bobot terbesar ada pada keberanian dan kejelasan suara (masing-masing 20), sehingga siapa pun yang berani mencoba sudah meraih langkah awal yang hebat.',
    duetTeachDirective:
      'Duet JOE dan JORA menjelaskan Slide 18 Tabel Penilaian 100 Poin (6 aspek) dan mengingatkan bahwa penilaian berfungsi memberi umpan balik positif.',
    ttsNarrationScript:
      'Slide 18: Penilaian Praktik Public Speaking, total skor 100. Keberanian dan percaya diri 20 poin, kejelasan suara dan artikulasi 20 poin, kontak mata 15 poin, bahasa tubuh dan ekspresi 15 poin, penguasaan materi 15 poin, dan susunan pembicaraan 15 poin. Ingat, penilaian bertujuan memberi umpan balik, bukan membuat peserta takut tampil.',
  },

  // ==================== SLIDE 19: REFLEKSI DAN KOMITMEN ====================
  {
    slideNumber: 19,
    badgeLabel: 'SLIDE 19',
    shortNavLabel: '19. Refleksi',
    title: 'REFLEKSI DAN KOMITMEN',
    subtitle: 'Renungkan dan jawab pertanyaan berikut:',
    layout: 'reflection',
    numbered: true,
    imageUrl: ldkPenutupImg,
    imageAlt: 'Ilustrasi refleksi dan komitmen pemimpin muda SMP yang berani berubah',
    imageCaption: 'BERANI BICARA • BERANI MEMIMPIN • BERANI BERUBAH',
    motionModuleId: 'napas_diafragma',
    accentTone: 'teal',
    points: [
      'Apa satu hal yang akan saya latih mulai hari ini?',
      'Apa yang paling membuat saya gugup?',
      'Teknik apa yang sudah saya kuasai?',
      'Apa yang akan saya lakukan agar lebih berani?',
    ],
    calloutLabel: 'BERANI BICARA • BERANI MEMIMPIN • BERANI BERUBAH',
    calloutText: 'Terima kasih — jadilah pemimpin yang mampu berbicara dan mendengarkan.',
    joeTeachDirective:
      'Pandu Slide 19: Refleksi dan Komitmen dengan suara hangat dan mendalam! Bacakan 4 pertanyaan refleksi secara tenang agar siswa SMP merenungkan komitmen mereka sendiri, lalu tanyakan ke 1 atau 2 siswa: "Apa satu hal yang akan kalian latih mulai hari ini?" Tutup dengan slogan: Berani Bicara, Berani Memimpin, Berani Berubah!',
    joraTeachDirective:
      'Pandu Slide 19 Refleksi dan Komitmen dengan menyentuh! Ajak siswa memikirkan 1 teknik yang sudah mereka kuasai hari ini dan 1 langkah kecil agar semakin berani besok di sekolah, lalu ucapkan apresiasi tulus bagi seluruh peserta LDK.',
    duetTeachDirective:
      'Duet JOE dan JORA memandu Slide 19 Refleksi dan Komitmen dengan hangat serta mengajak siswa menyebutkan satu komitmen nyata mulai hari ini.',
    ttsNarrationScript:
      'Slide 19: Refleksi dan Komitmen. Renungkan empat pertanyaan ini: Apa satu hal yang akan saya latih mulai hari ini? Apa yang paling membuat saya gugup? Teknik apa yang sudah saya kuasai? Dan apa yang akan saya lakukan agar lebih berani? Berani Bicara, Berani Memimpin, Berani Berubah. Jadilah pemimpin yang mampu berbicara dan mendengarkan.',
  },

  // ==================== SLIDE 20: PENUTUP ====================
  {
    slideNumber: 20,
    badgeLabel: 'PENUTUP',
    shortNavLabel: 'Penutup',
    title: 'PEMIMPIN HEBAT DIMULAI DARI KEBERANIAN',
    subtitle:
      '"Jangan takut suaramu belum sempurna. Latihlah, gunakan untuk hal baik, dan terus bertumbuh."',
    layout: 'closing',
    imageUrl: ldkPenutupImg,
    imageAlt: 'Ilustrasi penutup inspiratif siswa pemimpin SMP disambut tepuk tangan hangat',
    imageCaption: 'TERIMA KASIH! · AKU BISA!',
    motionModuleId: 'formula_3v',
    accentTone: 'amber',
    calloutLabel: 'TERIMA KASIH!',
    calloutText: 'AKU BISA! — Pemimpin Hebat Dimulai dari Keberanian.',
    joeTeachDirective:
      'Sampaikan Slide Penutup LDK Public Speaking SMP dengan penuh haru dan membangkitkan semangat! Bacakan kutipan penutup: "Pemimpin hebat dimulai dari keberanian. Jangan takut suaramu belum sempurna. Latihlah, gunakan untuk hal baik, dan terus bertumbuh." Akhiri dengan ucapan terima kasih hangat dan ajak seluruh kelas berteriak bersama: "AKU BISA!"',
    joraTeachDirective:
      'Tutup sesi LDK Public Speaking SMP dengan penuh sukacita dan kebanggaan! Sampaikan pesan bahwa pemimpin hebat dimulai dari keberanian untuk terus bertumbuh, ucapkan terima kasih kepada Pak Guru dan seluruh peserta hebat hari ini, lalu pimpin sorakan penutup: "AKU BISA!"',
    duetTeachDirective:
      'Duet JOE dan JORA menutup sesi LDK Public Speaking SMP dengan penuh kebanggaan, membacakan pesan keberanian, mengucapkan terima kasih, dan memimpin yel-yel penutup "AKU BISA!" bersama seluruh kelas.',
    ttsNarrationScript:
      'Penutup: Pemimpin Hebat Dimulai dari Keberanian. Jangan takut suaramu belum sempurna. Latihlah, gunakan untuk hal baik, dan terus bertumbuh. Terima kasih atas semangat luar biasa hari ini! Katakan bersama: AKU BISA!',
  },
];

export const LDK_TOTAL_SLIDES = LDK_PUBLIC_SPEAKING_SLIDES.length;

export function getLdkSlideByNumber(slideNumber: number): LdkSlideData {
  const clamped = Math.max(0, Math.min(LDK_PUBLIC_SPEAKING_SLIDES.length - 1, Math.round(slideNumber)));
  return LDK_PUBLIC_SPEAKING_SLIDES[clamped];
}
