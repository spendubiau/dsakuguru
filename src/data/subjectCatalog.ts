import {
  CURRICULUM_CHAPTERS,
  type ChapterData,
  type GradeLevel,
  type SemesterNumber,
} from './curriculum';

export type EducationLevel = 'SD' | 'SMP' | 'SMA' | 'SMK';

export type SubjectId =
  | 'pendidikan_pancasila'
  | 'matematika'
  | 'ipa'
  | 'ips'
  | 'bahasa_indonesia'
  | 'bahasa_inggris'
  | 'informatika'
  | 'pai'
  | 'seni_budaya'
  | 'pjok'
  | 'bimbingan_konseling'
  | 'custom';

export interface EducationLevelMeta {
  id: EducationLevel;
  label: string;
  shortLabel: string;
  phaseLabel: string;
  gradeNumbers: number[];
  defaultGradeLabel: string;
}

export interface SubjectMeta {
  id: SubjectId;
  name: string;
  shortName: string;
  elementDefault: ChapterData['element'];
  description: string;
  sampleTopics: Record<EducationLevel, string[]>;
}

export const EDUCATION_LEVELS: EducationLevelMeta[] = [
  {
    id: 'SD',
    label: 'SD / MI',
    shortLabel: 'SD',
    phaseLabel: 'Kurikulum Merdeka Fase A–C',
    gradeNumbers: [4, 5, 6],
    defaultGradeLabel: 'Kelas 4–6',
  },
  {
    id: 'SMP',
    label: 'SMP / MTs',
    shortLabel: 'SMP',
    phaseLabel: 'Kurikulum Merdeka Fase D',
    gradeNumbers: [7, 8, 9],
    defaultGradeLabel: 'Kelas 7–9',
  },
  {
    id: 'SMA',
    label: 'SMA / MA',
    shortLabel: 'SMA',
    phaseLabel: 'Kurikulum Merdeka Fase E–F',
    gradeNumbers: [10, 11, 12],
    defaultGradeLabel: 'Kelas 10–12',
  },
  {
    id: 'SMK',
    label: 'SMK / MAK',
    shortLabel: 'SMK',
    phaseLabel: 'Kurikulum Merdeka Fase E–F Vokasi',
    gradeNumbers: [10, 11, 12],
    defaultGradeLabel: 'Kelas 10–12',
  },
];

export const SUBJECT_CATALOG: SubjectMeta[] = [
  {
    id: 'pendidikan_pancasila',
    name: 'Pendidikan Pancasila',
    shortName: 'Pancasila',
    elementDefault: 'Pancasila',
    description: 'Nilai Pancasila, UUD NRI 1945, Bhinneka Tunggal Ika, dan NKRI.',
    sampleTopics: {
      SD: [
        'Mengenal Simbol dan Sila Pancasila',
        'Aturan di Rumah dan Sekolah',
        'Keberagaman Teman di Sekitarku',
        'Gotong Royong di Lingkungan Sekitar',
        'Menjaga Persatuan Bangsa Sejak Dini',
        'Cinta Tanah Air dan Budaya Daerah',
      ],
      SMP: [
        'Sejarah Kelahiran Pancasila',
        'Norma dan UUD NRI Tahun 1945',
        'Kesatuan Indonesia dan Karakteristik Daerah',
        'Kebinekaan Indonesia',
        'Menghargai Lingkungan dan Budaya Lokal',
        'Bekerja Sama dan Bergotong Royong',
      ],
      SMA: [
        'Pancasila sebagai Ideologi Terbuka',
        'Konstitusi dan Hak Asasi Manusia',
        'Demokrasi Pancasila dan Pemilu',
        'Harmoni dalam Keberagaman Global',
        'Ketahanan Nasional dan Geopolitik',
        'Peran Pemuda dalam Menjaga NKRI',
      ],
      SMK: [
        'Etos Kerja Berbasis Nilai Pancasila',
        'Hak dan Kewajiban Warga Negara di Dunia Kerja',
        'Kerja Sama Tim Lintas Budaya',
        'Hukum Ketenagakerjaan dan Konstitusi',
        'Integritas Profesi dan Anti-Korupsi',
        'Kontribusi Lulusan Vokasi bagi NKRI',
      ],
    },
  },
  {
    id: 'matematika',
    name: 'Matematika',
    shortName: 'Matematika',
    elementDefault: 'Pancasila',
    description: 'Bilangan, aljabar, geometri, pengukuran, analisis data, dan peluang.',
    sampleTopics: {
      SD: [
        'Bilangan Cacah dan Operasi Hitung',
        'Pecahan, Desimal, dan Persen',
        'Bangun Datar dan Keliling Luas',
        'Pengukuran Waktu, Panjang, dan Berat',
        'Bangun Ruang Sederhana',
        'Membaca Diagram dan Data Kelas',
      ],
      SMP: [
        'Bilangan Bulat dan Pecahan',
        'Bentuk Aljabar dan Persamaan Linear',
        'Perbandingan, Skala, dan Aritmetika Sosial',
        'Garis, Sudut, dan Teorema Pythagoras',
        'Bangun Ruang Sisi Datar dan Lengkung',
        'Statistika dan Peluang',
      ],
      SMA: [
        'Eksponen, Logaritma, dan Barisan',
        'Sistem Persamaan dan Pertidaksamaan Linear',
        'Fungsi Kuadrat dan Trigonometri',
        'Matriks dan Transformasi Geometri',
        'Limit dan Turunan Fungsi',
        'Statistika Inferensial dan Peluang',
      ],
      SMK: [
        'Bilangan Real, Persentase, dan Aritmetika Bisnis',
        'Sistem Persamaan Linear Terapan',
        'Geometri Teknik dan Pengukuran Presisi',
        'Trigonometri untuk Konstruksi & Rekayasa',
        'Statistika Mutu dan Grafik Produksi',
        'Matematika Keuangan dan Bunga Majemuk',
      ],
    },
  },
  {
    id: 'ipa',
    name: 'Ilmu Pengetahuan Alam (IPA)',
    shortName: 'IPA',
    elementDefault: 'NKRI',
    description: 'Sains, metode ilmiah, makhluk hidup, zat, energi, bumi, dan antariksa.',
    sampleTopics: {
      SD: [
        'Bagian Tubuh Tumbuhan dan Fotosintesis',
        'Wujud Zat dan Perubahannya',
        'Gaya, Gerak, dan Energi di Sekitar Kita',
        'Ekosistem dan Rantai Makanan',
        'Sistem Pernapasan dan Pencernaan Manusia',
        'Tata Surya dan Rotasi Bumi',
      ],
      SMP: [
        'Hakikat Ilmu Sains dan Pengukuran',
        'Zat, Suhu, Kalor, dan Pemuaian',
        'Klasifikasi Makhluk Hidup dan Ekologi',
        'Gerak, Gaya, dan Hukum Newton',
        'Sistem Organ Manusia dan Kesehatan',
        'Getaran, Gelombang, Listrik, dan Magnet',
      ],
      SMA: [
        'Pengukuran dan Metode Ilmiah Fisika-Kimia',
        'Struktur Atom dan Ikatan Kimia',
        'Sel, Genetika, dan Bioteknologi',
        'Usaha, Energi, dan Termodinamika',
        'Reaksi Kimia dan Laju Reaksi',
        'Perubahan Iklim dan Energi Terbarukan',
      ],
      SMK: [
        'Keselamatan Kerja Laboratorium & Pengukuran',
        'Sifat Material dan Perubahan Kimia Industri',
        'Energi Listrik dan Efisiensi Daya',
        'Dampak Limbah dan Pengolahan Lingkungan',
        'Bioteknologi dan Pangan Terapan',
        'Mitigasi Bencana dan Energi Hijau',
      ],
    },
  },
  {
    id: 'ips',
    name: 'Ilmu Pengetahuan Sosial (IPS)',
    shortName: 'IPS',
    elementDefault: 'Bhinneka Tunggal Ika',
    description: 'Geografi, sejarah, sosiologi, ekonomi, dan dinamika masyarakat.',
    sampleTopics: {
      SD: [
        'Lingkungan Alam dan Sosial Sekitarku',
        'Kegiatan Ekonomi Masyarakat Daerah',
        'Peta Wilayah dan Kenampakan Alam',
        'Kerajaan Nusantara dan Pahlawan Daerah',
        'Keragaman Budaya dan Adat Indonesia',
        'Koperasi dan Kewirausahaan Cilik',
      ],
      SMP: [
        'Kondisi Geografis dan Pelestarian Sumber Daya',
        'Interaksi Sosial dan Lembaga Masyarakat',
        'Aktivitas Ekonomi, Pasar, dan Literasi Finansial',
        'Sejarah Pergerakan Kebangsaan Indonesia',
        'Perubahan Sosial dan Globalisasi',
        'Pembangunan Berkelanjutan di Daerah',
      ],
      SMA: [
        'Konsep Dasar Sejarah dan Penelitian Sosial',
        'Dinamika Litosfer, Atmosfer, dan Hidrosfer',
        'Masalah Ekonomi dan Mekanisme Pasar',
        'Struktur Sosial, Konflik, dan Integrasi',
        'Perdagangan Internasional dan Ekonomi Digital',
        'Geografi Pembangunan dan Tata Ruang',
      ],
      SMK: [
        'Peluang Usaha dan Ekonomi Kreatif Daerah',
        'Perilaku Konsumen dan Pemasaran Dasar',
        'Interaksi Sosial di Lingkungan Industri',
        'Literasi Keuangan dan Pembukuan Sederhana',
        'Ekonomi Digital dan UMKM Lokal',
        'Tanggung Jawab Sosial Usaha',
      ],
    },
  },
  {
    id: 'bahasa_indonesia',
    name: 'Bahasa Indonesia',
    shortName: 'B. Indonesia',
    elementDefault: 'Bhinneka Tunggal Ika',
    description: 'Menyimak, membaca, memirsa, berbicara, mempresentasikan, dan menulis.',
    sampleTopics: {
      SD: [
        'Membaca Nyaring dan Memahami Cerita',
        'Kalimat Efektif dan Ejaan yang Baik',
        'Menulis Deskripsi Lingkungan Sekitar',
        'Teks Petunjuk dan Wawancara Sederhana',
        'Puisi Anak dan Pantun Daerah',
        'Bercerita di Depan Kelas dengan Percaya Diri',
      ],
      SMP: [
        'Teks Deskripsi Keindahan Daerah Kita',
        'Teks Prosedur dan Teks Berita Faktual',
        'Cerita Fantasi dan Puisi Rakyat',
        'Teks Eksplanasi dan Laporan Hasil Observasi',
        'Teks Persuasi, Pidato, dan Diskusi',
        'Apresiasi Cerpen dan Resensi Buku',
      ],
      SMA: [
        'Teks Laporan Hasil Observasi & Anekdot',
        'Teks Negosiasi dan Debat Akademik',
        'Karya Ilmiah dan Proposal Kegiatan',
        'Editorial, Opini, dan Literasi Kritis',
        'Analisis Novel dan Drama Modern',
        'Presentasi Gagasan dan Retorika Publik',
      ],
      SMK: [
        'Komunikasi Profesional dan Surat Dinas',
        'Teks Prosedur Operasional Standar (SOP)',
        'Proposal Usaha dan Laporan Praktik Kerja',
        'Teknik Negosiasi dengan Klien',
        'Presentasi Produk dan Portofolio',
        'Etika Berbahasa di Media Digital',
      ],
    },
  },
  {
    id: 'bahasa_inggris',
    name: 'Bahasa Inggris',
    shortName: 'B. Inggris',
    elementDefault: 'Bhinneka Tunggal Ika',
    description: 'Listening, speaking, reading, viewing, writing, dan komunikasi global.',
    sampleTopics: {
      SD: [
        'Greetings, Introductions, and Polite Words',
        'Numbers, Colors, and Classroom Objects',
        'My Family, Pets, and Daily Routines',
        'Food, Drinks, and Likes/Dislikes',
        'Places in Town and Simple Directions',
        'Short Stories and Simple Descriptions',
      ],
      SMP: [
        'Self-Introduction & Describing People',
        'Daily Habits & Simple Present Tense',
        'Descriptive Text: Local Culture & Tourism',
        'Recount Text: Unforgettable Experiences',
        'Procedure Text & Everyday Instructions',
        'Narrative Text & Speaking Presentations',
      ],
      SMA: [
        'Analytical Exposition & Expressing Opinions',
        'Narrative, Report, and Discussion Texts',
        'Formal Presentations & Academic Speaking',
        'News Item & Critical Media Literacy',
        'Application Letters & Interview Skills',
        'Cross-Cultural Communication',
      ],
      SMK: [
        'Workplace Greetings & Professional Profiles',
        'Technical Manuals & Standard Procedures',
        'Handling Customer Inquiries & Telephoning',
        'Writing Business Emails & Resumes',
        'Product Pitching & Service Presentations',
        'Job Interview Simulation in English',
      ],
    },
  },
  {
    id: 'informatika',
    name: 'Informatika & Koding',
    shortName: 'Informatika',
    elementDefault: 'NKRI',
    description: 'Berpikir komputasional, literasi digital, algoritma, data, dan etika AI.',
    sampleTopics: {
      SD: [
        'Mengenal Perangkat Digital Secara Aman',
        'Pola dan Langkah Berurutan (Algoritma Dasar)',
        'Membuat Poster dan Presentasi Kreatif',
        'Keamanan Kata Sandi dan Etika Berinternet',
        'Koding Blok Visual Sederhana',
        'Proyek Mini Cerita Interaktif',
      ],
      SMP: [
        'Berpikir Komputasional dan Dekomposisi Masalah',
        'Sistem Komputer dan Jaringan Internet',
        'Analisis Data dengan Lembar Kerja',
        'Algoritma dan Pemrograman Dasar',
        'Dampak Sosial Informatika & Anti-Hoaks',
        'Praktik Lintas Bidang: Proyek Digital Kelas',
      ],
      SMA: [
        'Strategi Algoritmik dan Struktur Data',
        'Jaringan Komputer dan Keamanan Siber',
        'Pengolahan Data dan Visualisasi',
        'Pemrograman Web & Aplikasi Modern',
        'Kecerdasan Artifisial dan Etika Digital',
        'Kolaborasi Proyek Perangkat Lunak',
      ],
      SMK: [
        'Dasar Pemrograman dan Logika Aplikasi',
        'Basis Data Relasional dan Manajemen File',
        'Desain Antarmuka Pengguna (UI/UX)',
        'Jaringan Komputer dan Layanan Cloud',
        'Pengujian Aplikasi dan Keamanan Sistem',
        'Portofolio Proyek Teknologi Vokasi',
      ],
    },
  },
  {
    id: 'pai',
    name: 'Pendidikan Agama & Budi Pekerti',
    shortName: 'Agama',
    elementDefault: 'Pancasila',
    description: 'Keimanan, ibadah, akhlak mulia, toleransi, dan moderasi beragama.',
    sampleTopics: {
      SD: [
        'Kasih Sayang dan Bersyukur kepada Tuhan',
        'Jujur, Santun, dan Hormat kepada Orang Tua',
        'Tata Cara Ibadah Harian dengan Tertib',
        'Kisah Teladan Kesabaran dan Kedermawanan',
        'Hidup Rukun dan Saling Menghargai',
        'Menjaga Kebersihan Diri dan Lingkungan',
      ],
      SMP: [
        'Iman, Takwa, dan Akhlak Mulia Remaja',
        'Kejujuran, Amanah, dan Tanggung Jawab',
        'Adab kepada Orang Tua, Guru, dan Sesama',
        'Moderasi Beragama dan Toleransi di Sekolah',
        'Etika Pergaulan dan Bermedia Sosial',
        'Kepedulian Sosial dan Semangat Berbagi',
      ],
      SMA: [
        'Etos Kerja, Integritas, dan Kompetisi Sehat',
        'Etika Pergaulan dan Kesehatan Mental Remaja',
        'Harmoni Antarumat Beragama dalam NKRI',
        'Muamalah dan Kejujuran Ekonomi',
        'Kepemimpinan yang Adil dan Amanah',
        'Kontribusi Generasi Muda bagi Peradaban',
      ],
      SMK: [
        'Integritas Spiritual di Dunia Kerja',
        'Etika Profesi, Amanah, dan Disiplin Waktu',
        'Kerja Sama Lintas Keyakinan di Industri',
        'Etika Transaksi dan Anti-Kecurangan',
        'Kepedulian Sosial dan Filantropi',
        'Menjadi Profesional Berakhlak Mulia',
      ],
    },
  },
  {
    id: 'seni_budaya',
    name: 'Seni Budaya & Prakarya',
    shortName: 'Seni Budaya',
    elementDefault: 'Bhinneka Tunggal Ika',
    description: 'Seni rupa, musik daerah, tari tradisional, teater, dan kriya kreatif.',
    sampleTopics: {
      SD: [
        'Menggambar Ekspresi dan Warna Dasar',
        'Menyanyikan Lagu Daerah dengan Riang',
        'Gerak Tari Sederhana dan Irama',
        'Kerajinan Tangan dari Bahan Daur Ulang',
        'Mengenal Alat Musik Tradisional',
        'Pameran Karya Kreatif Kelas',
      ],
      SMP: [
        'Unsur Seni Rupa dan Menggambar Ornamen Daerah',
        'Teknik Vokal dan Musik Daerah Nusantara',
        'Pola Lantai dan Tari Kreasi Tradisional',
        'Dasar Pemeranan dan Teater Sekolah',
        'Desain Poster dan Kriya Kearifan Lokal',
        'Apresiasi dan Pergelaran Seni Kelas',
      ],
      SMA: [
        'Estetika Seni Rupa Modern dan Kontemporer',
        'Aransemen Musik Nusantara & Modern',
        'Koreografi Tari dan Tata Artistik',
        'Penulisan Naskah dan Penyutradaraan Teater',
        'Kurasi Pameran dan Manajemen Pertunjukan',
        'Kritik Seni dan Pelestarian Budaya',
      ],
      SMK: [
        'Desain Grafis dan Komunikasi Visual Dasar',
        'Estetika Produk dan Kemasan Kreatif',
        'Fotografi dan Produksi Konten Budaya',
        'Seni Pertunjukan untuk Event Sekolah',
        'Kriya Bernilai Jual Berbasis Budaya Lokal',
        'Pameran Portofolio Industri Kreatif',
      ],
    },
  },
  {
    id: 'pjok',
    name: 'PJOK (Olahraga & Kesehatan)',
    shortName: 'PJOK',
    elementDefault: 'NKRI',
    description: 'Kebugaran jasmani, sportivitas, permainan bola, atletik, dan pola hidup sehat.',
    sampleTopics: {
      SD: [
        'Gerak Dasar Lokomotor dan Keseimbangan',
        'Permainan Tradisional dan Kerja Sama Tim',
        'Senam Irama Ceria untuk Anak',
        'Kebersihan Diri dan Gizi Seimbang',
        'Pemanasan, Pendinginan, dan Keselamatan',
        'Sportivitas dalam Bermain Bersama',
      ],
      SMP: [
        'Permainan Bola Besar dan Strategi Tim',
        'Permainan Bola Kecil dan Koordinasi Gerak',
        'Atletik: Lari, Lompat, dan Lempar',
        'Kebugaran Jasmani dan Pengukuran Denyut Nadi',
        'Senam Lantai dan Aktivitas Berirama',
        'Pola Makan Sehat dan Pencegahan Cedera',
      ],
      SMA: [
        'Taktik Permainan Tim dan Kepemimpinan Lapangan',
        'Program Latihan Kebugaran Pribadi',
        'Bela Diri Tradisional dan Pengendalian Diri',
        'Kesehatan Reproduksi dan Manajemen Stres',
        'Pertolongan Pertama pada Cedera Olahraga',
        'Manajemen Turnamen Olahraga Sekolah',
      ],
      SMK: [
        'Ergonomi Kerja dan Pencegahan Kelelahan Otot',
        'Kebugaran Fisik untuk Ketahanan Kerja',
        'Peregangan Aktif di Lingkungan Praktik',
        'Gizi Seimbang dan Istirahat Berkualitas',
        'Kerja Sama Tim Melalui Olahraga Permainan',
        'Keselamatan dan Pertolongan Pertama Dasar',
      ],
    },
  },
  {
    id: 'bimbingan_konseling',
    name: 'Bimbingan Konseling & Soft Skills',
    shortName: 'BK & Soft Skills',
    elementDefault: 'Pancasila',
    description: 'Kepercayaan diri, public speaking, manajemen emosi, anti-perundungan, dan karier.',
    sampleTopics: {
      SD: [
        'Mengenal Perasaan dan Cara Menenangkan Diri',
        'Berteman Baik dan Anti-Mengejek',
        'Berani Berbicara dan Bertanya di Kelas',
        'Mengatur Waktu Belajar dan Bermain',
        'Mengenal Bakat dan Cita-Citaku',
        'Saling Tolong dan Menghargai Perbedaan',
      ],
      SMP: [
        'Mengenal Potensi Diri dan Rasa Percaya Diri',
        'Dasar Public Speaking dan Komunikasi Asertif',
        'Manajemen Emosi dan Stres Remaja',
        'Pencegahan Perundungan (Anti-Bullying)',
        'Etika Pertemanan dan Penggunaan Gawai Sehat',
        'Eksplorasi Minat, Bakat, dan Cita-Cita',
      ],
      SMA: [
        'Pengambilan Keputusan dan Berpikir Kritis',
        'Komunikasi Publik dan Kepemimpinan Organisasi',
        'Kesehatan Mental dan Resiliensi Akademik',
        'Strategi Belajar Efektif dan Manajemen Waktu',
        'Perencanaan Studi Lanjut dan Beasiswa',
        'Personal Branding Positif di Era Digital',
      ],
      SMK: [
        'Etika Komunikasi dan Budaya Kerja Industri',
        'Persiapan Wawancara Kerja dan Presentasi Diri',
        'Kerja Sama Tim dan Resolusi Konflik',
        'Manajemen Stres Saat Praktik Kerja Lapangan',
        'Kewirausahaan Muda dan Pola Pikir Bertumbuh',
        'Perencanaan Karier Lulusan Vokasi',
      ],
    },
  },
  {
    id: 'custom',
    name: 'Mata Pelajaran Lainnya',
    shortName: 'Kustom',
    elementDefault: 'Pancasila',
    description: 'Masukkan nama mata pelajaran khusus sekolah atau muatan lokal Anda.',
    sampleTopics: {
      SD: [
        'Pengenalan Konsep Dasar Pelajaran',
        'Mengamati Contoh di Lingkungan Sekitar',
        'Latihan Praktik Terbimbing',
        'Diskusi Kelompok dan Berbagi Ide',
        'Proyek Mini Kreatif Kelas',
        'Refleksi dan Evaluasi Pemahaman',
      ],
      SMP: [
        'Konsep Dasar dan Ruang Lingkup Materi',
        'Analisis Fenomena Nyata di Sekitar Kita',
        'Penerapan Prinsip dan Keterampilan Inti',
        'Kolaborasi Pemecahan Masalah Kelas',
        'Proyek Kontekstual Berbasis Daerah',
        'Presentasi Karya dan Evaluasi Akhir',
      ],
      SMA: [
        'Landasan Teori dan Kerangka Berpikir',
        'Analisis Studi Kasus Mendalam',
        'Eksplorasi dan Penelitian Sederhana',
        'Diskusi Kritis dan Argumentasi',
        'Inovasi Solusi Berbasis Proyek',
        'Diseminasi dan Refleksi Pembelajaran',
      ],
      SMK: [
        'Standar Kompetensi dan Keselamatan Kerja',
        'Pengenalan Alat, Bahan, dan Prosedur',
        'Simulasi Praktik Kerja Terbimbing',
        'Pemecahan Masalah Teknis Lapangan',
        'Produksi Proyek Mini Sesuai Standar',
        'Uji Presentasi dan Evaluasi Mutu',
      ],
    },
  },
];

const CUSTOM_CURRICULUM_STORAGE_PREFIX = 'pak_guru_subject_chapters_v1_';

export function getEducationLevelMeta(level?: EducationLevel | string): EducationLevelMeta {
  return EDUCATION_LEVELS.find((l) => l.id === level) ?? EDUCATION_LEVELS[1]; // Default SMP
}

export function getSubjectMeta(subjectId?: SubjectId | string): SubjectMeta {
  return SUBJECT_CATALOG.find((s) => s.id === subjectId) ?? SUBJECT_CATALOG[0];
}

export function inferSubjectIdFromName(subjectName: string): SubjectId {
  const low = (subjectName || '').toLowerCase();
  if (low.includes('pancasila') || low.includes('ppkn') || low.includes('pkn')) {
    return 'pendidikan_pancasila';
  }
  if (low.includes('matematika')) return 'matematika';
  if (low.includes('ipa') || low.includes('ilmu pengetahuan alam') || low.includes('fisika') || low.includes('biologi') || low.includes('kimia')) {
    return 'ipa';
  }
  if (low.includes('ips') || low.includes('ilmu pengetahuan sosial') || low.includes('sejarah') || low.includes('geografi') || low.includes('ekonomi')) {
    return 'ips';
  }
  if (low.includes('bahasa indonesia') || low.includes('b. indonesia')) return 'bahasa_indonesia';
  if (low.includes('inggris') || low.includes('english')) return 'bahasa_inggris';
  if (low.includes('informatika') || low.includes('koding') || low.includes('tik') || low.includes('komputer')) {
    return 'informatika';
  }
  if (low.includes('agama') || low.includes('pai') || low.includes('budi pekerti')) return 'pai';
  if (low.includes('seni') || low.includes('prakarya') || low.includes('budaya')) return 'seni_budaya';
  if (low.includes('pjok') || low.includes('olahraga') || low.includes('penjas')) return 'pjok';
  if (low.includes('konseling') || low.includes('bk') || low.includes('public speaking') || low.includes('soft skill')) {
    return 'bimbingan_konseling';
  }
  return 'custom';
}

export function inferEducationLevelFromText(text: string): EducationLevel {
  const up = (text || '').toUpperCase();
  if (/\bSMK\b|\bMAK\b|VOKASI/.test(up)) return 'SMK';
  if (/\bSMA\b|\bMA\b|FASE\s*[EF]\b/.test(up)) return 'SMA';
  if (/\bSD\b|\bMI\b|FASE\s*[ABC]\b/.test(up)) return 'SD';
  return 'SMP';
}

export function formatSubjectDisplayName(
  level: EducationLevel,
  subjectId: SubjectId,
  customName?: string
): string {
  const levelMeta = getEducationLevelMeta(level);
  const subjMeta = getSubjectMeta(subjectId);
  const cleanSubject =
    subjectId === 'custom' && customName?.trim()
      ? customName.trim()
      : subjMeta.name;
  return `${cleanSubject} — ${levelMeta.label} (${levelMeta.phaseLabel})`;
}

/**
 * Maps internal 3-tier curriculum slot (7 | 8 | 9) to display grade label for SD (4/5/6), SMP (7/8/9), SMA/SMK (10/11/12).
 */
export function getDisplayGradeNumber(slot: GradeLevel, level: EducationLevel): number {
  const idx = slot === 7 ? 0 : slot === 8 ? 1 : 2;
  const meta = getEducationLevelMeta(level);
  return meta.gradeNumbers[idx] ?? slot;
}

export function loadCachedSubjectChapters(
  level: EducationLevel,
  subjectId: SubjectId
): ChapterData[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(
      `${CUSTOM_CURRICULUM_STORAGE_PREFIX}${level}_${subjectId}`
    );
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ChapterData[];
    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.id && parsed[0]?.title) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedSubjectChapters(
  level: EducationLevel,
  subjectId: SubjectId,
  chapters: ChapterData[]
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${CUSTOM_CURRICULUM_STORAGE_PREFIX}${level}_${subjectId}`,
      JSON.stringify(chapters)
    );
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Generates lightweight, structured Kurikulum Merdeka chapters on-demand for any subject & education level
 * so switching subjects never increases the initial app bundle or memory usage.
 */
export function buildOnDemandChapters(params: {
  level: EducationLevel;
  subjectId: SubjectId;
  subjectLabel?: string;
  schoolName?: string;
  teacherName?: string;
}): ChapterData[] {
  const {
    level,
    subjectId,
    subjectLabel,
    schoolName = 'SMPN 2 BIAU',
    teacherName = 'Pak Guru Asari',
  } = params;

  // Default SMP Pendidikan Pancasila always uses the full authored 18-chapter curriculum!
  if (level === 'SMP' && subjectId === 'pendidikan_pancasila') {
    return CURRICULUM_CHAPTERS;
  }

  // Return locally cached AI-generated chapters if the teacher previously generated them
  const cached = loadCachedSubjectChapters(level, subjectId);
  if (cached && cached.length >= 6) {
    return cached;
  }

  const levelMeta = getEducationLevelMeta(level);
  const subjMeta = getSubjectMeta(subjectId);
  const resolvedSubject =
    subjectId === 'custom' && subjectLabel?.trim() ? subjectLabel.trim() : subjMeta.name;
  const baseTopics = subjMeta.sampleTopics[level] ?? subjMeta.sampleTopics.SMP;
  const slots: GradeLevel[] = [7, 8, 9];
  const stageDescriptors = ['Dasar & Pengenalan', 'Pengembangan & Penerapan', 'Pendalaman & Proyek'];

  const chapters: ChapterData[] = [];

  slots.forEach((gradeSlot, tierIdx) => {
    const displayGrade = getDisplayGradeNumber(gradeSlot, level);
    const stageDesc = stageDescriptors[tierIdx];

    baseTopics.forEach((topicTitle, idx) => {
      const chapNum = idx + 1;
      const semester: SemesterNumber = chapNum <= 3 ? 1 : 2;
      const title =
        tierIdx === 0
          ? topicTitle
          : tierIdx === 1
          ? `${topicTitle} — Praktik & Analisis`
          : `${topicTitle} — Proyek & Penguatan`;

      chapters.push({
        id: `${level.toLowerCase()}-${subjectId}-g${displayGrade}-b${chapNum}`,
        grade: gradeSlot,
        semester,
        chapterNumber: chapNum,
        title,
        element: subjMeta.elementDefault,
        summary: `Pembelajaran ${resolvedSubject} Kelas ${displayGrade} (${levelMeta.label}) tentang ${topicTitle.toLowerCase()} dengan pendekatan ${stageDesc.toLowerCase()} yang kontekstual di ${schoolName}.`,
        pendahuluan: {
          salamDoa: `Assalamualaikum dan salam semangat anak-anak Kelas ${displayGrade} ${schoolName}! Sebelum belajar ${resolvedSubject} bersama ${teacherName}, mari berdoa agar ilmu hari ini berkah dan mudah dipahami.`,
          apersepsi: `Pernahkah kalian menemui penerapan ${topicTitle.toLowerCase()} dalam kehidupan sehari-hari di rumah, sekolah, atau sekitar kita?`,
          motivasi: `Menguasai ${topicTitle.toLowerCase()} melatih cara berpikir runtut, percaya diri, dan siap menghadapi tantangan masa depan.`,
          tujuan: `Peserta didik Kelas ${displayGrade} ${levelMeta.label} mampu memahami konsep inti ${topicTitle.toLowerCase()}, menganalisis contoh nyata, dan mempraktikkannya bersama kelompok.`,
        },
        inti: {
          fokusPengamatan: `Amati contoh nyata terkait ${topicTitle} di lingkungan ${schoolName} dan temukan pola atau prinsip utamanya.`,
          materiPoin: [
            {
              judul: `Konsep Inti ${topicTitle}`,
              uraian: `Memahami pengertian, tujuan, dan prinsip dasar ${topicTitle.toLowerCase()} pada mata pelajaran ${resolvedSubject} Kelas ${displayGrade} (${levelMeta.phaseLabel}).`,
            },
            {
              judul: `Langkah & Cara Kerja`,
              uraian: `Menguraikan tahapan sistematis, aturan penting, dan hubungan antarkonsep dalam ${topicTitle.toLowerCase()} agar mudah diterapkan.`,
            },
            {
              judul: `Penerapan Kontekstual`,
              uraian: `Menghubungkan ${topicTitle.toLowerCase()} dengan pemecahan masalah nyata di lingkungan sekolah dan kehidupan sehari-hari siswa ${levelMeta.label}.`,
            },
          ],
          intiPemahaman: `Pemahaman yang utuh terhadap ${topicTitle.toLowerCase()} dibangun dari pengamatan nyata, latihan terstruktur, dan diskusi aktif bersama teman.`,
          contohNyata: [
            {
              konteks: 'Di Lingkungan Sekolah',
              uraian: `Penerapan ${topicTitle.toLowerCase()} saat kerja kelompok, proyek kelas, atau kegiatan harian di ${schoolName}.`,
            },
            {
              konteks: 'Di Rumah & Keluarga',
              uraian: `Contoh sederhana ${topicTitle.toLowerCase()} yang dapat langsung diamati dan dipraktikkan bersama keluarga.`,
            },
            {
              konteks: 'Di Masyarakat & Era Digital',
              uraian: `Manfaat memahami ${topicTitle.toLowerCase()} untuk menyelesaikan persoalan sehari-hari secara cerdas dan bertanggung jawab.`,
            },
          ],
          diskusiSokratik: `Menurut kelompok kalian, bagian mana dari "${topicTitle}" yang paling menantang dan bagaimana cara terbaik mempraktikkannya minggu ini?`,
          praktikSingkat: `Latihan terbimbing 10 menit: selesaikan 2 contoh kasus "${topicTitle}" bersama teman sebangku.`,
          presentasiKelompok: `Bentuk kelompok 4 siswa, susun 1 contoh penerapan nyata "${topicTitle}" di sekitar kita, lalu presentasikan selama 2 menit di depan Papan Interaktif Digital!`,
        },
        penutup: {
          kesimpulan: `Hari ini kita telah mempelajari inti ${topicTitle} dalam ${resolvedSubject} Kelas ${displayGrade} beserta langkah penerapan nyatanya.`,
          refleksi: `Satu hal baru apa yang paling berkesan dari pelajaran ${topicTitle} hari ini, dan apa yang ingin kalian pelajari lebih lanjut?`,
          evaluasiLisan: [
            `Jelaskan dengan bahasamu sendiri inti utama dari materi ${topicTitle}!`,
            `Berikan satu contoh nyata penerapan ${topicTitle} di sekolah atau di rumah!`,
          ],
          doaPenutup: `Terima kasih atas semangat belajar Kelas ${displayGrade} hari ini! Mari kita tutup pelajaran ${resolvedSubject} dengan doa dan salam hangat.`,
        },
      });
    });
  });

  return chapters;
}
