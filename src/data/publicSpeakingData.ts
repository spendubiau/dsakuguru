/**
 * Materi Khusus: Latihan Dasar Kepemimpinan (LDK) – Public Speaking SMP
 * Berani Bicara • Percaya Diri • Menginspirasi
 * Complete structured data for interactive motion canvases, live practice scripts,
 * vocal drills, exact 100-point LDK rubric (Slide 18), and reflection prompts (Slide 19).
 */

export type PublicSpeakingModuleId =
  | 'formula_3v'
  | 'napas_diafragma'
  | 'vokal_intonasi'
  | 'postur_kontak_mata'
  | 'struktur_pip';

export interface PublicSpeakingModule {
  id: PublicSpeakingModuleId;
  order: number;
  shortLabel: string;
  title: string;
  subtitle: string;
  accentHex: string;
  keyTakeaways: string[];
  classroomTip: string;
  robotDemoPrompt: string;
}

export interface PracticeScript {
  id: string;
  slideRef: string;
  title: string;
  category: string;
  durationSec: number;
  tips: string;
  lines: string[];
}

export interface TongueTwisterDrill {
  id: string;
  level: 'Dasar' | 'Menengah' | 'Tantangan';
  focus: string;
  text: string;
  targetSec: number;
}

export interface SpeakingRubricCriterion {
  id: string;
  label: string;
  maxScore: number;
  description: string;
}

export interface WarmupExpressionMode {
  id: string;
  label: string;
  cue: string;
  colorClass: string;
}

/**
 * Interactive motion simulation modules paired across the 21-slide LDK SMP deck.
 */
export const PUBLIC_SPEAKING_MODULES: PublicSpeakingModule[] = [
  {
    id: 'formula_3v',
    order: 1,
    shortLabel: '5 Teknik & 3V',
    title: 'Visual, Vokal & Verbal dalam Public Speaking',
    subtitle: 'Simulasi keseimbangan pesan lisan, suara meyakinkan, dan bahasa tubuh terbuka',
    accentHex: '#0284c7',
    keyTakeaways: [
      'Visual (Bahasa Tubuh & Kontak Mata) memberi kesan pertama paling kuat bagi audiens.',
      'Vokal (Volume, Artikulasi, Intonasi, Tempo, Jeda) membuat pesan hidup dan tidak monoton.',
      'Verbal (Pilihan Kata Santun & Runtut) memastikan gagasan pemimpin mudah dipahami.',
    ],
    classroomTip:
      'Ajak siswa mencoba mengucapkan kalimat yang sama dengan sikap membungkuk vs tegak tersenyum untuk merasakan bedanya.',
    robotDemoPrompt:
      'Jelaskan bagaimana suara, bahasa tubuh, dan pilihan kata saling menguatkan agar pesan pemimpin muda SMP mudah dipahami teman-teman.',
  },
  {
    id: 'napas_diafragma',
    order: 2,
    shortLabel: 'Atasi Gugup',
    title: 'Pernapasan Perlahan — Cara Mengatasi Rasa Gugup',
    subtitle: 'Tarik napas perlahan, tenangkan detak jantung, lalu mulai dengan kalimat sederhana',
    accentHex: '#0d9488',
    keyTakeaways: [
      'Gugup itu wajar — keberanian tumbuh melalui persiapan 3–5 poin utama dan latihan.',
      'Tarik napas perlahan sebelum berbicara agar suara stabil dan tidak terburu-buru.',
      'Jika lupa materi, berhenti sejenak, tarik napas tenang, lalu lanjutkan.',
    ],
    classroomTip:
      'Pimpin seluruh peserta LDK menarik napas perlahan bersama 2 siklus sebelum praktik maju ke depan.',
    robotDemoPrompt:
      'Pimpin peserta LDK SMP menarik napas perlahan bersama untuk meredakan rasa gugup sebelum tampil bicara di depan kelas.',
  },
  {
    id: 'vokal_intonasi',
    order: 3,
    shortLabel: 'Teknik Suara',
    title: 'Teknik 1: Suara yang Meyakinkan',
    subtitle: 'Volume, Artikulasi, Intonasi, Tempo & Jeda pada bagian penting',
    accentHex: '#d97706',
    keyTakeaways: [
      'Volume cukup keras agar terdengar seluruh ruangan dan artikulasi setiap kata jelas.',
      'Variasikan intonasi naik-turun, jaga tempo tidak terlalu cepat/lambat, dan beri jeda.',
      'Latih mengucapkan 1 kalimat dengan 3 emosi: semangat, tenang, dan meyakinkan.',
    ],
    classroomTip:
      'Uji kalimat latihan dengan gaya semangat, tenang, dan meyakinkan agar audiens merasakan perubahan intonasi.',
    robotDemoPrompt:
      'Contohkan langsung perbedaan suara penuh semangat, tenang, dan meyakinkan sesuai Teknik 1 Suara yang Meyakinkan.',
  },
  {
    id: 'postur_kontak_mata',
    order: 4,
    shortLabel: 'Tubuh & Mata',
    title: 'Teknik 2 & 3: Bahasa Tubuh dan Kontak Mata',
    subtitle: 'Berdiri tegak rileks, gestur wajar, dan menyapu pandangan ke audiens',
    accentHex: '#059669',
    keyTakeaways: [
      'Berdiri tegak, bahu rileks, kepala menghadap audiens, hindari membungkuk atau menyilangkan tangan.',
      'Arahkan kontak mata ke kiri, tengah, dan kanan ruangan bergantian beberapa detik secara alami.',
      'Berbicara kepada audiens, bukan kepada kertas atau lantai.',
    ],
    classroomTip:
      'Minta peserta menahan pandangan 3 detik ke area kiri, tengah, dan kanan saat latihan 1 menit.',
    robotDemoPrompt:
      'Ajarkan posisi berdiri tegak yang rileks dan cara mengarahkan kontak mata bergantian ke kiri, tengah, dan kanan ruangan.',
  },
  {
    id: 'struktur_pip',
    order: 5,
    shortLabel: 'Rumus P–B–I',
    title: 'Rumus Mudah P–B–I (Pembukaan • Pembahasan • Penutup)',
    subtitle: 'Pola praktis menyusun pidato, sambutan, presentasi, dan arahan rapat OSIS',
    accentHex: '#4f46e5',
    keyTakeaways: [
      'P – Pembukaan: salam, sapaan, atau pertanyaan menarik perhatian pendengar.',
      'B – Pembahasan: inti pesan, alasan yang jelas, dan contoh nyata.',
      'I – Penutup: kesimpulan singkat dan kalimat ajakan yang berkesan.',
    ],
    classroomTip:
      'Gunakan rumus P–B–I saat siswa mencoba Praktik 1 (Bicara 1 Menit), Praktik 2 (Arahan OSIS), dan Praktik 3 (Pidato).',
    robotDemoPrompt:
      'Uraikan rumus mudah P-B-I (Pembukaan, Pembahasan, Penutup) dengan contoh singkat menjaga kebersihan sekolah.',
  },
];

/**
 * Slide 2 — Pemanasan: Berani Bicara! (4 Gaya Ekspresi)
 */
export const WARMUP_EXPRESSION_MODES: WarmupExpressionMode[] = [
  {
    id: 'semangat',
    label: '1. Penuh Semangat',
    cue: 'Volume lantang, senyum lebar, kepalkan tangan penuh energi positif!',
    colorClass: 'border-amber-500/60 bg-amber-500/15 text-amber-200',
  },
  {
    id: 'tenang',
    label: '2. Tenang & Meyakinkan',
    cue: 'Tempo stabil, suara hangat dan mantap, tatap teman dengan yakin.',
    colorClass: 'border-teal-500/60 bg-teal-500/15 text-teal-200',
  },
  {
    id: 'pemimpin',
    label: '3. Seperti Seorang Pemimpin',
    cue: 'Postur tegak berwibawa, artikulasi tegas, beri jeda di tiap kalimat.',
    colorClass: 'border-sky-500/60 bg-sky-500/15 text-sky-200',
  },
  {
    id: 'motivator',
    label: '4. Motivator di Atas Panggung',
    cue: 'Ekspresi antusias, gestur tangan terbuka luas menyapa seluruh ruangan!',
    colorClass: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200',
  },
];

export const WARMUP_SENTENCE = 'SAYA BISA! SAYA BERANI! SAYA SIAP MEMIMPIN!';

/**
 * Slide 9 — Latihan 3 Emosi Teknik Suara
 */
export const VOCAL_EMOTION_MODES: WarmupExpressionMode[] = [
  {
    id: 'emosi_semangat',
    label: 'Semangat',
    cue: 'Nada naik cerah di awal & akhir kalimat, energi tinggi.',
    colorClass: 'border-amber-500/60 bg-amber-500/15 text-amber-200',
  },
  {
    id: 'emosi_tenang',
    label: 'Tenang',
    cue: 'Tempo sedikit lebih lambat, lembut, berjeda rapi dan nyaman didengar.',
    colorClass: 'border-sky-500/60 bg-sky-500/15 text-sky-200',
  },
  {
    id: 'emosi_meyakinkan',
    label: 'Meyakinkan',
    cue: 'Tekankan kata kunci dengan artikulasi bulat dan jeda 1 detik sebelum inti.',
    colorClass: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200',
  },
];

/**
 * Slide 15 — 5 Pilihan Topik Praktik 1: Bicara Satu Menit
 */
export const ONE_MINUTE_TOPICS: string[] = [
  'Mengapa saya ingin memimpin?',
  'Sekolah impian saya.',
  'Arti persahabatan.',
  'Disiplin dan tanggung jawab.',
  'Jika saya menjadi ketua OSIS.',
];

/**
 * Slide 19 — 4 Pertanyaan Refleksi dan Komitmen
 */
export const REFLECTION_QUESTIONS: string[] = [
  'Apa satu hal yang akan saya latih mulai hari ini?',
  'Apa yang paling membuat saya gugup?',
  'Teknik apa yang sudah saya kuasai?',
  'Apa yang akan saya lakukan agar lebih berani?',
];

/**
 * Exact Practice Scripts from Pak Guru's LDK SMP PowerPoint Slides (Slides 2, 13, 15, 16, 17)
 */
export const PRACTICE_SCRIPTS: PracticeScript[] = [
  {
    id: 'pemanasan_slide2',
    slideRef: 'Slide 2 · Pemanasan',
    title: 'Pemanasan: Berani Bicara! (4 Gaya Ekspresi)',
    category: 'Pemanasan Suara',
    durationSec: 30,
    tips: 'Ucapkan 4 kali berturut-turut: penuh semangat, tenang & meyakinkan, seperti seorang pemimpin, dan seperti motivator di atas panggung!',
    lines: [
      '[Gaya 1 — Penuh Semangat]',
      'SAYA BISA! SAYA BERANI! SAYA SIAP MEMIMPIN!',
      '[Gaya 2 — Tenang dan Meyakinkan]',
      'Saya bisa. Saya berani. Saya siap memimpin.',
      '[Gaya 3 — Seperti Seorang Pemimpin]',
      'SAYA BISA! SAYA BERANI! SAYA SIAP MEMIMPIN!',
      '[Gaya 4 — Seperti Motivator di Atas Panggung]',
      'SAYA BISA! SAYA BERANI! SAYA SIAP MEMIMPIN!',
    ],
  },
  {
    id: 'contoh_pbi_slide13',
    slideRef: 'Slide 13 · Contoh P–B–I',
    title: 'Contoh P–B–I: Menjaga Kebersihan Sekolah',
    category: 'Rumus P–B–I',
    durationSec: 60,
    tips: 'Perhatikan jeda singkat antara Pembukaan (P), Pembahasan (B), dan Penutup (I) sambil menyapu kontak mata ke audiens.',
    lines: [
      '[P — PEMBUKAAN]',
      'Teman-teman, pernahkah kita melihat sampah berserakan di halaman sekolah?',
      '[B — PEMBAHASAN]',
      'Sekolah yang bersih membuat kita nyaman belajar.',
      'Mari buang sampah pada tempatnya dan menjaga kelas.',
      '[I — PENUTUP]',
      'Mari jadikan sekolah tempat yang bersih dan nyaman. Perubahan dimulai dari diri kita.',
    ],
  },
  {
    id: 'praktik1_slide15',
    slideRef: 'Slide 15 · Praktik 1',
    title: 'Praktik 1: Bicara Satu Menit (Tanpa Membaca Teks)',
    category: 'Tantangan 1 Menit',
    durationSec: 60,
    tips: 'Pilih 1 dari 5 topik di bawah, gunakan kerangka Pembukaan – Isi – Penutup, dan berdiri percaya diri selama 1 menit.',
    lines: [
      '[PILIH 1 TOPIK: (1) Mengapa saya ingin memimpin? | (2) Sekolah impian saya | (3) Arti persahabatan | (4) Disiplin & tanggung jawab | (5) Jika saya menjadi ketua OSIS]',
      '[P — Pembukaan]: Assalamu\'alaikum / Selamat pagi teman-teman! Hari ini saya ingin berbagi tentang topik pilihan saya...',
      '[B — Pembahasan]: Menurut saya hal ini sangat penting karena... Contoh nyatanya di sekolah kita adalah...',
      '[I — Penutup]: Kesimpulannya, mari kita mulai dari langkah kecil hari ini. Terima kasih atas perhatian teman-teman!',
    ],
  },
  {
    id: 'praktik2_slide16',
    slideRef: 'Slide 16 · Praktik 2',
    title: 'Praktik 2: Beri Arahan Sebagai Ketua OSIS (Jumat Bersih)',
    category: 'Simulasi Ketua OSIS',
    durationSec: 90,
    tips: 'Durasi 1–2 menit. Jelaskan tujuan Jumat Bersih, pembagian tugas singkat, ajakan datang tepat waktu, dan penutup penuh semangat.',
    lines: [
      '[SITUASI: Besok sekolah mengadakan kegiatan Jumat Bersih]',
      'Assalamu\'alaikum warahmatullahi wabarakatuh. Selamat pagi seluruh pengurus OSIS dan teman-teman.',
      'Besok sekolah kita mengadakan kegiatan Jumat Bersih dengan tujuan menjadikan lingkungan sekolah sehat, rapi, dan nyaman untuk belajar.',
      'Pembagian tugas kita: Seksi Kebersihan mengoordinasi halaman depan dan taman, Seksi Perlengkapan menyiapkan sapu serta kantong sampah, dan perwakilan kelas menjaga kelas masing-masing.',
      'Mari kita bekerja sama dengan kompak dan hadir tepat waktu pukul 07.00 pagi besok.',
      'Terima kasih atas semangat dan kerja sama teman-teman semua. Ayo kita sukseskan Jumat Bersih! Semangat!',
    ],
  },
  {
    id: 'praktik3_slide17',
    slideRef: 'Slide 17 · Praktik 3',
    title: 'Praktik 3: Pidato Pemimpin Muda (Naskah Lengkap)',
    category: 'Pidato Pemimpin Muda',
    durationSec: 150,
    tips: 'Durasi 2–3 menit. Gunakan postur tegak terbuka, kontak mata bergantian ke kiri-tengah-kanan, dan penekanan intonasi pada kalimat ajakan.',
    lines: [
      'Assalamu\'alaikum warahmatullahi wabarakatuh.',
      'Teman-teman, menjadi pemimpin bukan hanya tentang jabatan.',
      'Menjadi pemimpin adalah tentang tanggung jawab, keberanian, dan memberi contoh.',
      'Kita mungkin masih SMP, tetapi kita tidak terlalu muda untuk membawa perubahan.',
      'Perubahan dimulai dari hal sederhana: disiplin, menghargai guru, membantu teman, dan berani menyampaikan pendapat dengan santun.',
      'Mari berani berbicara, berani bertindak, dan berani bertanggung jawab.',
      'Terima kasih.',
    ],
  },
];

export const TONGUE_TWISTER_DRILLS: TongueTwisterDrill[] = [
  {
    id: 'vocal_aiueo',
    level: 'Dasar',
    focus: 'Pemanasan Artikulasi Vokal A-I-U-E-O',
    text: 'A - I - U - E - O — Ba Bi Bu Be Bo — Pa Pi Pu Pe Po — Ta Ti Tu Te To — Saya bisa, saya berani, saya siap memimpin!',
    targetSec: 10,
  },
  {
    id: 'kuku_kaki',
    level: 'Dasar',
    focus: 'Konsonan K & G Jelas',
    text: 'Kuku kaki kakak kakekku kaku-kaku karena kelamaan kena krikil kering.',
    targetSec: 8,
  },
  {
    id: 'ular_melingkar',
    level: 'Menengah',
    focus: 'Kelenturan Lidah L & R',
    text: 'Ular melingkar-lingkar di atas pagar pak Umar yang lurus dan teratur.',
    targetSec: 7,
  },
  {
    id: 'pemimpin_santun',
    level: 'Tantangan',
    focus: 'Konsonan P, B, M & Kejelasan Artikulasi LDK',
    text: 'Pemimpin muda berani berbicara benar, bersikap bijak, membangun persatuan bersama pelajar SMP.',
    targetSec: 9,
  },
];

/**
 * Exact 100-Point Scoring Rubric from Slide 18: PENILAIAN PRAKTIK PUBLIC SPEAKING
 * Total = 20 + 20 + 15 + 15 + 15 + 15 = 100
 */
export const SPEAKING_RUBRIC_CRITERIA: SpeakingRubricCriterion[] = [
  {
    id: 'keberanian',
    label: 'Keberanian dan percaya diri',
    maxScore: 20,
    description: 'Berani tampil di depan audiens, tenang mengatasi gugup, dan percaya diri menyampaikan gagasan.',
  },
  {
    id: 'suara_artikulasi',
    label: 'Kejelasan suara dan artikulasi',
    maxScore: 20,
    description: 'Volume terdengar seluruh ruangan, artikulasi jelas, intonasi bervariasi, tempo dan jeda tepat.',
  },
  {
    id: 'kontak_mata',
    label: 'Kontak mata',
    maxScore: 15,
    description: 'Mengarahkan pandangan ke berbagai bagian ruangan secara alami, berbicara kepada audiens bukan kertas.',
  },
  {
    id: 'bahasa_tubuh',
    label: 'Bahasa tubuh dan ekspresi',
    maxScore: 15,
    description: 'Berdiri tegak, bahu rileks, gerakan tangan menegaskan pesan, ekspresi wajah sesuai.',
  },
  {
    id: 'penguasaan_materi',
    label: 'Penguasaan materi',
    maxScore: 15,
    description: 'Memahami inti pesan dan poin utama dengan baik, tidak sekadar menghafal kaku.',
  },
  {
    id: 'susunan_pembicaraan',
    label: 'Susunan pembicaraan',
    maxScore: 15,
    description: 'Alur pembicaraan runtut menggunakan pola Pembukaan – Pembahasan – Penutup (P–B–I) dan bahasa santun.',
  },
];

export const FILLER_WORD_REGEX = /\b(eee+|emm+|ehh+|anu|hmm+|apa ya|kayaknya|gitu sih)\b/gi;
