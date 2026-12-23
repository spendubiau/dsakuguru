import { getChapterEnrichment } from './chapterEnrichment';
import type { CaseStudyQuestion } from './chapterEnrichment';
import {
  getChapterDeepLearningProfile,
  type ChapterJoyfulActivity,
  type ChapterProjectTask,
} from './chapterProjects';

export type { ChapterJoyfulActivity, ChapterProjectTask };

export type GradeLevel = 7 | 8 | 9;
export type SemesterNumber = 1 | 2;
export type CurriculumElement =
  | 'Pancasila'
  | 'UUD NRI Tahun 1945'
  | 'Bhinneka Tunggal Ika'
  | 'NKRI';

export type RobotTaskMode =
  | 'materi_lengkap'
  | 'contoh_nyata'
  | 'diskusi_praktik'
  | 'ice_breaking';

export interface SlidePoint {
  index: number;
  label: string;
  title: string;
  content: string;
  detailPoints?: string[];
  legalOrValueBasis?: string;
}

export interface ChapterVideoMeta {
  title: string;
  searchQuery: string;
  focusObservation: string;
  scenes: {
    badge: string;
    heading: string;
    caption: string;
  }[];
}

export interface ChapterSlide {
  slideNumber: 1 | 2 | 3 | 4 | 5 | 6;
  stageTag: string;
  shortTitle: string;
  heading: string;
  subtitle: string;
  points: SlidePoint[];
  isVideoSlide?: boolean;
  videoMeta?: ChapterVideoMeta;
  isMeaningfulSlide?: boolean;
  isCaseStudySlide?: boolean;
  caseStudies?: CaseStudyQuestion[];
  isJoyfulSlide?: boolean;
  joyfulActivity?: ChapterJoyfulActivity;
  isProjectSlide?: boolean;
  projectTasks?: ChapterProjectTask[];
}

export interface ChapterData {
  id: string;
  grade: GradeLevel;
  semester: SemesterNumber;
  chapterNumber: number;
  title: string;
  element: CurriculumElement;
  summary: string;
  pendahuluan: {
    salamDoa: string;
    apersepsi: string;
    motivasi: string;
    tujuan: string;
  };
  inti: {
    fokusPengamatan: string;
    materiPoin: [
      { judul: string; uraian: string },
      { judul: string; uraian: string },
      { judul: string; uraian: string }
    ];
    intiPemahaman: string;
    contohNyata: [
      { konteks: string; uraian: string },
      { konteks: string; uraian: string },
      { konteks: string; uraian: string }
    ];
    diskusiSokratik: string;
    praktikSingkat: string;
    presentasiKelompok: string;
  };
  penutup: {
    kesimpulan: string;
    refleksi: string;
    evaluasiLisan: [string, string];
    doaPenutup: string;
  };
}

export const ROBOT_TASK_LABELS: Record<RobotTaskMode, { label: string; shortLabel: string; description: string }> = {
  materi_lengkap: {
    label: 'Alur Lengkap (6 Tahap)',
    shortLabel: 'Alur Lengkap',
    description:
      'Pembelajaran Mendalam Kurikulum Merdeka runtut: Berkesadaran → Video Materi → Isi Materi Lengkap → Bermakna → Menggembirakan → Tugas Proyek',
  },
  contoh_nyata: {
    label: 'Bermakna (Contoh & Kasus)',
    shortLabel: 'Bermakna',
    description:
      'Menghubungkan materi dengan contoh nyata kehidupan siswa SMP dan 10 studi kasus kontekstual (Slide 4)',
  },
  diskusi_praktik: {
    label: 'Menggembirakan & Proyek',
    shortLabel: 'Menggembirakan',
    description:
      'Aktivitas interaktif menyenangkan, diskusi Sokratik, praktik positif, hingga penugasan proyek (Slide 5–6)',
  },
  ice_breaking: {
    label: 'Ice Breaking',
    shortLabel: 'Ice Breaking',
    description: 'Penyegar kelas interaktif untuk menjaga antusiasme dan fokus siswa',
  },
};

export const CURRICULUM_CHAPTERS: ChapterData[] = [
  // ===================== KELAS 7 — SEMESTER 1 =====================
  {
    id: 'k7-bab1',
    grade: 7,
    semester: 1,
    chapterNumber: 1,
    title: 'Sejarah Kelahiran Pancasila',
    element: 'Pancasila',
    summary:
      'Memahami proses perumusan dan penetapan Pancasila sebagai dasar negara Indonesia melalui sidang BPUPKI, Panitia Sembilan, hingga pengesahan PPKI.',
    pendahuluan: {
      salamDoa:
        'Assalamu’alaikum warahmatullahi wabarakatuh, selamat pagi anak-anak hebat. Sebelum belajar, mari kita berdoa menurut agama dan kepercayaan masing-masing agar ilmu hari ini membawa berkah.',
      apersepsi:
        'Setiap hari Senin saat upacara bendera, kita mengucapkan lima sila Pancasila. Pernahkah kalian membayangkan bagaimana para pendiri bangsa menyusun lima sila tersebut di tengah situasi penjajahan?',
      motivasi:
        'Memahami sejarah kelahiran Pancasila membantu kita menghargai perjuangan para tokoh bangsa dan meneladani semangat musyawarah mereka dalam kehidupan sehari-hari.',
      tujuan:
        'Peserta didik mampu menjelaskan kronologi perumusan dan penetapan Pancasila sebagai dasar negara serta meneladani sikap patriotisme dan musyawarah para pendiri bangsa.',
    },
    inti: {
      fokusPengamatan:
        'Amati bagaimana perbedaan pendapat tokoh bangsa dalam sidang BPUPKI justru melahirkan kesepakatan luhur demi persatuan Indonesia.',
      materiPoin: [
        {
          judul: 'Pembentukan BPUPKI dan Usulan Dasar Negara',
          uraian:
            'BPUPKI dibentuk pada 29 April 1945 dan mengadakan sidang pertama pada 29 Mei–1 Juni 1945. Tokoh seperti Moh. Yamin, Soepomo, dan Ir. Soekarno menyampaikan gagasan dasar negara; pada 1 Juni 1945 Soekarno memperkenalkan istilah Pancasila.',
        },
        {
          judul: 'Piagam Jakarta oleh Panitia Sembilan',
          uraian:
            'Pada 22 Juni 1945, Panitia Sembilan merumuskan rancangan Mukadimah hukum dasar yang dikenal sebagai Piagam Jakarta (Jakarta Charter) sebagai jembatan kompromi golongan nasionalis dan agamis.',
        },
        {
          judul: 'Penetapan Resmi Pancasila oleh PPKI',
          uraian:
            'Sehari setelah Proklamasi, pada 18 Agustus 1945, PPKI mengesahkan UUD 1945 dengan perubahan sila pertama menjadi "Ketuhanan Yang Maha Esa" demi menjaga persatuan seluruh rakyat Indonesia.',
        },
      ],
      intiPemahaman:
        'Pancasila lahir bukan dari pemaksaan kehendak satu kelompok, melainkan buah musyawarah, kebesaran jiwa, dan semangat persatuan seluruh pendiri bangsa.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Pemilihan Ketua Kelas & OSIS)',
          uraian:
            'Saat menentukan program kerja kelas atau lomba 17 Agustus, siswa berdiskusi terbuka, menghargai usulan teman yang berbeda, lalu menyepakati keputusan bersama tanpa memaksakan kehendak.',
        },
        {
          konteks: 'Di Rumah (Musyawarah Keluarga)',
          uraian:
            'Ketika keluarga merencanakan jadwal bersih-bersih rumah atau tujuan liburan akhir pekan, semua anggota keluarga didengar pendapatnya dengan penuh rasa hormat.',
        },
        {
          konteks: 'Di Ruang Digital (Grup Kelas & Media Sosial)',
          uraian:
            'Menghindari perdebatan kasar atau ejekan di grup WhatsApp kelas saat berbeda pendapat mengenai tugas kelompok, dan mengutamakan bahasa yang santun demi kekompakan.',
        },
      ],
      diskusiSokratik:
        'Menurut kalian, mengapa tokoh-tokoh Panitia Sembilan rela mengubah rumusan tujuh kata pada sila pertama Piagam Jakarta pada 18 Agustus 1945? Apa pelajaran terpentingnya bagi persahabatan kita di kelas?',
      praktikSingkat:
        'Dalam kelompok beranggotakan 4 siswa, susun lini masa 3 peristiwa kunci kelahiran Pancasila (1 Juni, 22 Juni, 18 Agustus 1945) beserta 1 sikap teladan dari masing-masing peristiwa.',
      presentasiKelompok:
        'Setiap perwakilan kelompok memaparkan 1 sikap teladan pendiri bangsa dalam waktu 2 menit dan memberi contoh penerapannya di lingkungan SMP kita.',
    },
    penutup: {
      kesimpulan:
        'Pancasila dirumuskan melalui proses musyawarah yang panjang di BPUPKI dan Panitia Sembilan, lalu ditetapkan secara sah oleh PPKI pada 18 Agustus 1945 sebagai dasar negara Indonesia.',
      refleksi:
        'Sikap apa dari para pendiri bangsa yang paling menginspirasi kalian hari ini, dan kebiasaan apa yang ingin kalian terapkan mulai besok?',
      evaluasiLisan: [
        'Sebutkan perbedaan utama antara peristiwa 1 Juni 1945 dan 18 Agustus 1945 dalam sejarah Pancasila!',
        'Mengapa sikap rela berkorban dan mengutamakan persatuan sangat menentukan keberhasilan penetapan Pancasila?',
      ],
      doaPenutup:
        'Mari kita tutup pembelajaran hari ini dengan doa syukur. Semoga kita semua mampu menjaga nilai-nilai Pancasila dalam setiap langkah. Wassalamu’alaikum warahmatullahi wabarakatuh.',
    },
  },
  {
    id: 'k7-bab2',
    grade: 7,
    semester: 1,
    chapterNumber: 2,
    title: 'Norma dan UUD NRI Tahun 1945',
    element: 'UUD NRI Tahun 1945',
    summary:
      'Mengenal macam-macam norma yang berlaku di masyarakat serta memahami kedudukan UUD NRI Tahun 1945 sebagai konstitusi tertulis negara Indonesia.',
    pendahuluan: {
      salamDoa:
        'Selamat pagi anak-anak. Mari kita awali kelas Pendidikan Pancasila hari ini dengan berdoa bersama agar pikiran kita jernih dan siap belajar.',
      apersepsi:
        'Bayangkan apa yang terjadi jika di jalan raya tidak ada lampu lalu lintas atau di sekolah tidak ada tata tertib. Apakah kita bisa belajar dan bepergian dengan tenang?',
      motivasi:
        'Norma dan aturan bukanlah penghalang kebebasan, melainkan pagar pelindung yang membuat hak setiap orang tetap aman dan dihargai.',
      tujuan:
        'Peserta didik mampu mengidentifikasi 4 jenis norma beserta sanksinya serta menjelaskan peran UUD NRI Tahun 1945 sebagai hukum dasar tertinggi negara.',
    },
    inti: {
      fokusPengamatan:
        'Perhatikan aturan tidak tertulis dan aturan tertulis yang berlaku di kelas kita hari ini—apa perbedaan akibat jika keduanya dilanggar?',
      materiPoin: [
        {
          judul: 'Empat Jenis Norma dalam Masyarakat',
          uraian:
            'Masyarakat diatur oleh empat norma utama: Norma Agama (bersumber dari Tuhan), Norma Kesusilaan (hati nurani), Norma Kesopanan (pergaulan masyarakat), dan Norma Hukum (dibuat lembaga berwenang dengan sanksi tegas dan memaksa).',
        },
        {
          judul: 'Fungsi Norma bagi Ketertiban dan Keadilan',
          uraian:
            'Norma menjadi pedoman perilaku agar tercipta ketertiban, keamanan, rasa saling menghormati, serta mencegah benturan kepentingan antarwarga.',
        },
        {
          judul: 'Kedudukan UUD NRI Tahun 1945 sebagai Hukum Dasar',
          uraian:
            'UUD NRI Tahun 1945 adalah hukum dasar tertulis tertinggi di Indonesia. Seluruh peraturan di bawahnya, termasuk peraturan sekolah dan peraturan daerah, tidak boleh bertentangan dengan nilai UUD NRI Tahun 1945.',
        },
      ],
      intiPemahaman:
        'Ketaatan pada norma dan konstitusi dimulai dari disiplin diri sendiri tanpa harus selalu diawasi oleh guru atau aparat.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Tata Tertib & Antre Kantin)',
          uraian:
            'Mengantre dengan tertib di kantin, mengucapkan salam kepada guru, tidak menyontek saat ulangan, dan menjaga kebersihan ruang kelas.',
        },
        {
          konteks: 'Di Jalan Raya & Masyarakat',
          uraian:
            'Memakai helm saat dibonceng orang tua, menyeberang di zebra cross, dan membuang sampah pada tempatnya sesuai aturan lingkungan.',
        },
        {
          konteks: 'Di Ruang Digital (Etika Berkomentar)',
          uraian:
            'Menerapkan norma kesopanan dan norma hukum (UU ITE) dengan tidak menyebarkan hoaks, tidak melakukan perundungan siber, dan menghargai privasi teman.',
        },
      ],
      diskusiSokratik:
        'Jika tidak ada CCTV dan tidak ada guru yang melihat, mengapa kita tetap harus jujur saat ujian dan membuang sampah di tempatnya? Norma apa yang sedang bekerja saat itu?',
      praktikSingkat:
        'Secara berkelompok, pilih 1 masalah kedisiplinan di sekolah (misalnya terlambat atau sampah plastik) lalu buat 3 usulan kesepakatan kelas yang adil dan jelas.',
      presentasiKelompok:
        'Bacakan kesepakatan kelas buatan kelompokmu di depan teman-teman dan jelaskan mengapa aturan tersebut menguntungkan semua siswa.',
    },
    penutup: {
      kesimpulan:
        'Empat norma masyarakat dan UUD NRI Tahun 1945 saling melengkapi untuk mewujudkan kehidupan yang tertib, aman, dan berkeadilan.',
      refleksi:
        'Dari keempat norma yang kita pelajari hari ini, norma mana yang menurut kalian masih perlu kita perkuat bersama di kelas ini?',
      evaluasiLisan: [
        'Apa perbedaan mendasar antara sanksi norma kesopanan dan sanksi norma hukum?',
        'Mengapa UUD NRI Tahun 1945 disebut sebagai hukum dasar tertulis tertinggi di Indonesia?',
      ],
      doaPenutup:
        'Terima kasih atas semangat belajar hari ini. Mari berdoa sebelum pulang dan tetap tertib selama di perjalanan.',
    },
  },
  {
    id: 'k7-bab3',
    grade: 7,
    semester: 1,
    chapterNumber: 3,
    title: 'Kesatuan Indonesia dan Karakteristik Daerah',
    element: 'NKRI',
    summary:
      'Memahami bentuk negara kesatuan Republik Indonesia, batas wilayah Nusantara, serta kekayaan karakteristik daerah sebagai kekuatan persatuan bangsa.',
    pendahuluan: {
      salamDoa:
        'Assalamu’alaikum dan salam sejahtera untuk kita semua. Mari kita buka pelajaran hari ini dengan berdoa memohon kesehatan dan kemudahan memahami materi.',
      apersepsi:
        'Siapa di kelas ini yang orang tuanya berasal dari daerah atau pulau yang berbeda? Apa makanan khas atau tradisi menarik dari daerah asal kalian?',
      motivasi:
        'Indonesia terbentang dari Sabang sampai Merauke dengan ribuan pulau yang berbeda, tetapi tetap menyatu dalam satu rumah besar bernama NKRI.',
      tujuan:
        'Peserta didik mampu menjelaskan makna Negara Kesatuan Republik Indonesia serta menghargai karakteristik wilayah dan potensi daerah di Nusantara.',
    },
    inti: {
      fokusPengamatan:
        'Perhatikan peta Indonesia: bagaimana lautan luas di antara ribuan pulau justru menjadi penghubung, bukan pemisah bangsa kita?',
      materiPoin: [
        {
          judul: 'Makna Negara Kesatuan (Pasal 1 Ayat 1 UUD 1945)',
          uraian:
            'Indonesia adalah negara kesatuan yang berbentuk republik. Artinya, kedaulatan berada di satu negara utuh dengan pemerintahan pusat dan pemerintah daerah yang saling bersinergi melalui otonomi daerah.',
        },
        {
          judul: 'Wilayah Nusantara sebagai Negara Kepulauan',
          uraian:
            'Melalui Deklarasi Djuanda 1957, wilayah laut di antara pulau-pulau Indonesia diakui sebagai satu kesatuan wilayah darat, laut, dan udara yang tak terpisahkan.',
        },
        {
          judul: 'Karakteristik dan Peran Daerah dalam NKRI',
          uraian:
            'Setiap daerah memiliki keunikan geografis, sumber daya alam, budaya, dan pahlawan lokal yang berkontribusi membangun kemajuan serta ketahanan nasional.',
        },
      ],
      intiPemahaman:
        'Mencintai daerah sendiri adalah pintu masuk untuk mencintai Indonesia secara utuh, tanpa merendahkan daerah lain.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Pekan Budaya & Produk Lokal)',
          uraian:
            'Mengenakan pakaian batik atau tenun daerah pada hari tertentu dan antusias belajar sejarah perjuangan daerah lain di Nusantara.',
        },
        {
          konteks: 'Di Masyarakat (Menjaga Fasilitas & Lingkungan Daerah)',
          uraian:
            'Merawat kebersihan sungai, taman kota, dan ikon daerah agar menjadi kebanggaan bersama sekaligus menarik wisatawan secara positif.',
        },
        {
          konteks: 'Di Ruang Digital (Promosi Positif Daerah)',
          uraian:
            'Membuat konten video pendek yang kreatif tentang kuliner, wisata, atau bahasa daerah sendiri dengan tetap menggunakan bahasa pemersatu, Bahasa Indonesia.',
        },
      ],
      diskusiSokratik:
        'Mengapa pemerintah pusat memberikan kewenangan otonomi daerah kepada provinsi dan kabupaten/kota, padahal Indonesia adalah negara kesatuan?',
      praktikSingkat:
        'Setiap kelompok membuat "Kartu Profil Daerah" berisi nama daerah, potensi unggulan alam/budaya, dan bagaimana daerah tersebut mendukung kemajuan NKRI.',
      presentasiKelompok:
        'Presentasikan Kartu Profil Daerah kelompok kalian selama 2 menit seolah-olah kalian adalah duta muda pariwisata dan persatuan Indonesia.',
    },
    penutup: {
      kesimpulan:
        'NKRI adalah negara kepulauan yang menyatukan ribuan pulau dan beragam karakteristik daerah dalam satu kedaulatan yang kokoh.',
      refleksi:
        'Hal baru apa yang membuat kalian semakin bangga terhadap daerah tempat tinggal kita dan Indonesia hari ini?',
      evaluasiLisan: [
        'Apa makna penting Deklarasi Djuanda tahun 1957 bagi keutuhan wilayah Indonesia?',
        'Bagaimana cara siswa SMP ikut mempertahankan persatuan antar-daerah dalam kehidupan sehari-hari?',
      ],
      doaPenutup:
        'Mari kita tutup kelas dengan berdoa semoga Indonesia selalu damai, rukun, dan maju. Sampai jumpa di pertemuan berikutnya.',
    },
  },
  // ===================== KELAS 7 — SEMESTER 2 =====================
  {
    id: 'k7-bab4',
    grade: 7,
    semester: 2,
    chapterNumber: 4,
    title: 'Kebinekaan Indonesia',
    element: 'Bhinneka Tunggal Ika',
    summary:
      'Menghargai keberagaman suku, agama, ras, antargolongan (SARA), dan gender sebagai kekayaan bangsa yang dipersatukan semboyan Bhinneka Tunggal Ika.',
    pendahuluan: {
      salamDoa:
        'Selamat pagi anak-anak yang luar biasa! Mari kita awali hari ini dengan doa bersama supaya hati kita selalu terbuka dan saling menyayangi.',
      apersepsi:
        'Coba lihat teman-teman di sekeliling kalian: bentuk wajah, logat bicara, hobi, bahkan keyakinan kita mungkin berbeda. Apakah perbedaan itu membuat kelas kita membosankan atau justru makin seru?',
      motivasi:
        'Seperti pelangi yang indah karena beragam warna, Indonesia menjadi bangsa besar justru karena keberagamannya yang saling melengkapi.',
      tujuan:
        'Peserta didik mampu mengidentifikasi bentuk keberagaman di Indonesia serta menunjukkan sikap toleransi, empati, dan anti-diskriminasi.',
    },
    inti: {
      fokusPengamatan:
        'Amati bagaimana keberagaman di kelas kita menciptakan ide-ide yang lebih kaya saat mengerjakan tugas kelompok.',
      materiPoin: [
        {
          judul: 'Makna Semboyan Bhinneka Tunggal Ika',
          uraian:
            'Berasal dari Kitab Sutasoma karya Mpu Tantular, Bhinneka Tunggal Ika berarti "Berbeda-beda tetapi tetap satu jua", yang menjadi pedoman persatuan di tengah kemajemukan.',
        },
        {
          judul: 'Keberagaman Suku, Agama, Ras, Antargolongan, dan Gender',
          uraian:
            'Indonesia memiliki ratusan suku bangsa, enam agama resmi dan kepercayaan, keragaman ciri fisik/ras, latar belakang sosial, serta kesetaraan hak antara laki-laki dan perempuan.',
        },
        {
          judul: 'Menjaga Toleransi dan Mencegah Sikap Intoleran',
          uraian:
            'Toleransi aktif berarti menghormati hak beribadah dan tradisi orang lain, menghindari stereotip negatif, etnosentrisme berlebihan, dan perundungan berbasis perbedaan.',
        },
      ],
      intiPemahaman:
        'Perbedaan adalah anugerah Tuhan; persatuan adalah pilihan sadar yang harus kita rawat setiap hari melalui sikap toleransi.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Pertemanan Inklusif)',
          uraian:
            'Tidak memilih-milih teman berdasarkan suku, warna kulit, atau agama, serta memberi ruang tenang saat teman yang berbeda agama sedang beribadah.',
        },
        {
          konteks: 'Di Lingkungan Rumah (Toleransi Bertetangga)',
          uraian:
            'Mengucapkan selamat hari raya atau menjaga ketenangan lingkungan ketika tetangga yang berbeda keyakinan sedang melaksanakan peribadatan.',
        },
        {
          konteks: 'Di Ruang Digital (Anti Ujaran Kebencian)',
          uraian:
            'Menolak ikut membagikan meme atau komentar yang mengejek logat, suku, agama, atau fisik orang lain di media sosial.',
        },
      ],
      diskusiSokratik:
        'Mengapa candaan yang menyinggung logat daerah, warna kulit, atau keyakinan teman sering dianggap "hanya bercanda", padahal bisa melukai persatuan? Bagaimana cara menolaknya dengan santun?',
      praktikSingkat:
        'Dalam kelompok, buat 1 skenario singkat (roleplay 1 menit) tentang cara menengahi teman yang mengejek perbedaan latar belakang siswa baru di sekolah.',
      presentasiKelompok:
        'Peragakan skenario tersebut di depan kelas, lalu diskusikan kalimat empati apa yang paling efektif meredakan konflik.',
    },
    penutup: {
      kesimpulan:
        'Kebinekaan Indonesia mencakup suku, agama, ras, antargolongan, dan kesetaraan gender yang harus dijaga dengan toleransi aktif dan sikap saling menghormati.',
      refleksi:
        'Tindakan kecil apa yang bisa kita lakukan hari ini agar semua teman di kelas merasa aman, diterima, dan dihargai?',
      evaluasiLisan: [
        'Jelaskan arti Bhinneka Tunggal Ika dan mengapa semboyan ini sangat penting bagi Indonesia!',
        'Berikan satu contoh perilaku menghargai keberagaman agama dan suku di lingkungan sekolah!',
      ],
      doaPenutup:
        'Mari kita tutup pertemuan ini dengan doa bersama, semoga persahabatan dan kerukunan di kelas kita selalu terjaga.',
    },
  },
  {
    id: 'k7-bab5',
    grade: 7,
    semester: 2,
    chapterNumber: 5,
    title: 'Menghargai Lingkungan dan Budaya Lokal',
    element: 'Bhinneka Tunggal Ika',
    summary:
      'Mengenal kearifan lokal, lingkungan sekitar, situs budaya, kuliner, dan tradisi daerah serta berperan aktif menjaga kelestariannya.',
    pendahuluan: {
      salamDoa:
        'Assalamu’alaikum warahmatullahi wabarakatuh, selamat pagi semuanya. Mari kita mulai pelajaran dengan berdoa sesuai keyakinan masing-masing.',
      apersepsi:
        'Coba sebutkan satu makanan tradisional atau permainan tradisional dari daerah sekitar kita yang masih kalian ingat! Kapan terakhir kali kalian mencobanya?',
      motivasi:
        'Jika generasi muda melupakan budaya lokal dan merusak lingkungannya sendiri, jati diri kita akan hilang ditelan zaman. Kalian adalah penjaga warisan hebat itu!',
      tujuan:
        'Peserta didik mampu mengenali kekayaan lingkungan dan budaya lokal di sekitarnya serta merancang langkah nyata pelestariannya.',
    },
    inti: {
      fokusPengamatan:
        'Amati lingkungan sekitar sekolah dan tempat tinggal kita—tradisi lokal dan potensi alam apa yang unik dan patut kita rawat?',
      materiPoin: [
        {
          judul: 'Mengenal Lingkungan Fisik dan Sosial Sekitar',
          uraian:
            'Lingkungan sekitar meliputi alam (sungai, taman, kebun, udara) dan ruang sosial (pasar tradisional, balai warga, rumah ibadah) yang menopang kehidupan masyarakat sehari-hari.',
        },
        {
          judul: 'Ragam Budaya Lokal sebagai Identitas Daerah',
          uraian:
            'Budaya lokal mencakup bahasa daerah, kesenian tari/musik, situs sejarah, kuliner tradisional, pakaian adat, dan permainan tradisional yang sarat nilai luhur.',
        },
        {
          judul: 'Peran Pelajar Melestarikan Lingkungan dan Budaya',
          uraian:
            'Pelestarian dapat dilakukan melalui gaya hidup ramah lingkungan (kurangi sampah plastik, tanam pohon) serta mempelajari, mempraktikkan, dan bangga mempromosikan budaya daerah.',
        },
      ],
      intiPemahaman:
        'Menghargai lingkungan dan budaya lokal berarti merawat akar kehidupan kita agar tetap lestari sekaligus membanggakan di masa depan.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Jumat Bersih & Ekstrakurikuler Seni)',
          uraian:
            'Membawa botol minum isi ulang (tumbler) untuk mengurangi sampah plastik di kantin, serta mengikuti ekstrakurikuler tari tradisional, angklung, atau karawitan.',
        },
        {
          konteks: 'Di Rumah (Bahasa Daerah & Kuliner Lokal)',
          uraian:
            'Menggunakan bahasa daerah yang santun saat berbicara dengan kakek-nenek dan ikut membantu memasak kue atau masakan tradisional khas daerah.',
        },
        {
          konteks: 'Di Masyarakat & Digital (Kampanye Budaya Lokal)',
          uraian:
            'Mengunjungi museum atau situs budaya lokal saat liburan dan membagikan cerita inspiratifnya secara kreatif lewat poster atau vlog pelajar.',
        },
      ],
      diskusiSokratik:
        'Mengapa permainan tradisional seperti congklak, gobak sodor, atau egrang mulai jarang dimainkan anak remaja sekarang? Bagaimana cara membuatnya kembali seru di sekolah kita?',
      praktikSingkat:
        'Rancang ide "Proyek Mini Cinta Lokal" dalam kelompok: pilih 1 produk kuliner/seni lokal atau 1 aksi hijau di sekolah yang bisa dilakukan minggu ini.',
      presentasiKelompok:
        'Sampaikan rancangan Proyek Mini kelompok kalian dalam 2 menit dan ajak teman sekelas memberi 1 masukan kreatif.',
    },
    penutup: {
      kesimpulan:
        'Lingkungan alam yang sehat dan budaya lokal yang terjaga merupakan warisan tak ternilai yang membutuhkan kepedulian nyata generasi muda.',
      refleksi:
        'Satu kebiasaan ramah lingkungan atau cinta budaya lokal apa yang akan mulai kalian lakukan minggu ini?',
      evaluasiLisan: [
        'Sebutkan tiga contoh wujud budaya lokal yang ada di daerah tempat tinggal kalian!',
        'Mengapa menjaga kebersihan lingkungan sekitar juga berkaitan erat dengan pelestarian budaya lokal?',
      ],
      doaPenutup:
        'Mari kita akhiri pelajaran dengan doa syukur atas kekayaan alam dan budaya Nusantara. Tetap jaga kebersihan kelas sebelum pulang.',
    },
  },
  {
    id: 'k7-bab6',
    grade: 7,
    semester: 2,
    chapterNumber: 6,
    title: 'Bekerja Sama dan Bergotong Royong',
    element: 'NKRI',
    summary:
      'Memahami nilai kerja sama dan budaya gotong royong khas Indonesia serta menerapkannya untuk menyelesaikan tantangan bersama secara inklusif.',
    pendahuluan: {
      salamDoa:
        'Selamat pagi anak-anak hebat. Sebelum memulai pelajaran hari ini, mari kita menundukkan kepala sejenak untuk berdoa bersama.',
      apersepsi:
        'Coba bandingkan: lebih cepat dan ringan mana, membersihkan ruang kelas sendirian atau dikerjakan bersama-sama seluruh piket kelas?',
      motivasi:
        'Gotong royong adalah kepribadian asli bangsa Indonesia yang membuat pekerjaan berat menjadi ringan dan mempererat tali persaudaraan.',
      tujuan:
        'Peserta didik mampu menjelaskan makna kerja sama dan gotong royong serta mempraktikkan kolaborasi yang adil di sekolah, rumah, dan masyarakat.',
    },
    inti: {
      fokusPengamatan:
        'Perhatikan perbedaan antara "kerja kelompok yang kompak" dan "kerja kelompok yang hanya dikerjakan satu orang". Mengapa pembagian peran itu penting?',
      materiPoin: [
        {
          judul: 'Hakikat Kerja Sama dan Gotong Royong',
          uraian:
            'Gotong royong adalah kegiatan bekerja bersama secara sukarela dan saling membantu untuk mencapai tujuan bersama tanpa mengharap imbalan materi, selaras dengan Sila ke-3 dan Sila ke-5 Pancasila.',
        },
        {
          judul: 'Wujud Gotong Royong di Berbagai Daerah Indonesia',
          uraian:
            'Bangsa Indonesia memiliki tradisi gotong royong yang kaya, seperti Gugur Gunung di Jawa, Mapalus di Sulawesi Utara, Subak di Bali, Marsiadapari di Sumatera Utara, dan Sambatan.',
        },
        {
          judul: 'Prinsip Revolusi Mental dalam Gotong Royong',
          uraian:
            'Gotong royong modern menuntut sikap integritas (jujur dan bertanggung jawab), etos kerja tinggi, serta saling menghargai kontribusi setiap anggota tanpa membeda-bedakan.',
        },
      ],
      intiPemahaman:
        'Gotong royong bukan sekadar bekerja ramai-ramai, melainkan kepedulian tulus di mana setiap orang ikut memikul tanggung jawab bersama.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Piket Kelas & Kerja Kelompok Adil)',
          uraian:
            'Membagi tugas piket atau proyek kelompok secara merata sehingga tidak ada anggota yang menumpang nama saja, serta saling membantu teman yang kesulitan belajar.',
        },
        {
          konteks: 'Di Masyarakat (Kerja Bakti & Solidaritas Bencana)',
          uraian:
            'Ikut kerja bakti membersihkan selokan RT menjelang musim hujan atau menggalang donasi buku dan sembako saat ada warga tertimpa musibah.',
        },
        {
          konteks: 'Di Ruang Digital (Kolaborasi Daring Positif)',
          uraian:
            'Mengerjakan presentasi kelompok bersama secara kolaboratif melalui dokumen daring dengan saling memberi masukan yang membangun.',
        },
      ],
      diskusiSokratik:
        'Apa yang harus kita lakukan jika dalam sebuah kerja kelompok ada satu teman yang pasif atau tidak mau membantu? Bagaimana cara mengajaknya terlibat tanpa memarahi atau mengucilkannya?',
      praktikSingkat:
        'Lakukan simulasi pembagian peran "Panitia Class Meeting" dalam kelompok 4–5 orang: tentukan tugas koordinator, perlengkapan, dokumentasi, dan kebersihan dalam 3 menit.',
      presentasiKelompok:
        'Paparkan rencana kerja sama kelompok kalian dan sebutkan satu tantangan kolaborasi yang mungkin muncul beserta solusinya.',
    },
    penutup: {
      kesimpulan:
        'Kerja sama dan gotong royong merupakan modal sosial bangsa Indonesia yang menumbuhkan solidaritas, meringankan beban bersama, dan memperkuat persatuan.',
      refleksi:
        'Selama belajar berkelompok hari ini, apakah kita semua sudah berkontribusi secara adil dan saling mendengarkan?',
      evaluasiLisan: [
        'Sebutkan dua contoh tradisi gotong royong khas daerah yang ada di Indonesia!',
        'Mengapa gotong royong sangat penting dipertahankan di era serba digital saat ini?',
      ],
      doaPenutup:
        'Mari kita tutup pembelajaran hari ini dengan doa bersama. Terima kasih atas kekompakan dan semangat gotong royong kelas ini!',
    },
  },

  // ===================== KELAS 8 — SEMESTER 1 =====================
  {
    id: 'k8-bab1',
    grade: 8,
    semester: 1,
    chapterNumber: 1,
    title: 'Pancasila dalam Kehidupan Bangsaku',
    element: 'Pancasila',
    summary:
      'Memahami kedudukan dan fungsi Pancasila sebagai dasar negara, pandangan hidup bangsa, dan ideologi negara yang diterapkan secara nyata.',
    pendahuluan: {
      salamDoa:
        'Assalamu’alaikum warahmatullahi wabarakatuh, selamat pagi kelas 8 yang tangguh. Mari kita awali kelas dengan doa agar ilmu hari ini bermanfaat.',
      apersepsi:
        'Kalau rumah membutuhkan fondasi yang kuat agar tidak roboh saat badai, lalu apa fondasi dan kompas arah perjalanan bangsa Indonesia?',
      motivasi:
        'Pancasila bukan sekadar teks untuk dihafalkan saat upacara, melainkan pedoman hidup yang membuat keputusan kita selalu adil dan bermartabat.',
      tujuan:
        'Peserta didik mampu membedakan fungsi Pancasila sebagai dasar negara, pandangan hidup, dan ideologi bangsa serta memberi contoh pengamalannya.',
    },
    inti: {
      fokusPengamatan:
        'Amati bagaimana lima sila Pancasila membentuk satu kesatuan yang saling menjiwai—tidak bisa dipisah-pisahkan satu sama lain.',
      materiPoin: [
        {
          judul: 'Pancasila sebagai Dasar Negara',
          uraian:
            'Pancasila menjadi fondasi penyelenggaraan negara dan sumber dari segala sumber hukum di Indonesia. Seluruh kebijakan pemerintah dan peraturan perundang-undangan harus berlandaskan nilai Pancasila.',
        },
        {
          judul: 'Pancasila sebagai Pandangan Hidup Bangsa',
          uraian:
            'Pancasila berfungsi sebagai kompas moral atau way of life yang menuntun sikap, perilaku, dan cara bangsa Indonesia menyelesaikan persoalan sosial sehari-hari.',
        },
        {
          judul: 'Pancasila sebagai Ideologi Terbuka Bangsa',
          uraian:
            'Pancasila memiliki nilai dasar yang tetap, namun bersifat dinamis dan terbuka untuk menjawab perkembangan ilmu pengetahuan, teknologi, dan tantangan zaman tanpa kehilangan jati diri.',
        },
      ],
      intiPemahaman:
        'Menjadikan Pancasila sebagai pandangan hidup berarti menyelaraskan pikiran, ucapan, dan tindakan kita dengan nilai ketuhanan, kemanusiaan, persatuan, kerakyatan, dan keadilan.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Keadilan & Anti-Perundungan)',
          uraian:
            'Membela teman yang dikucilkan (Sila ke-2), mengikuti rapat OSIS secara demokratis (Sila ke-4), dan berbagi fasilitas sekolah secara adil (Sila ke-5).',
        },
        {
          konteks: 'Di Rumah (Ibadah & Tanggung Jawab Keluarga)',
          uraian:
            'Menjalankan ibadah dengan tekun (Sila ke-1), menghormati orang tua, dan membantu meringankan pekerjaan rumah tangga dengan tulus.',
        },
        {
          konteks: 'Di Ruang Digital (Konten Edukatif & Persatuan)',
          uraian:
            'Menggunakan media sosial untuk menyebarkan informasi positif, tidak mudah terprovokasi berita pecah belah, dan menghargai karya orang lain.',
        },
      ],
      diskusiSokratik:
        'Apa perbedaan nyata antara seseorang yang hanya hafal teks Pancasila dengan seseorang yang menjadikan Pancasila sebagai pandangan hidupnya?',
      praktikSingkat:
        'Dalam kelompok, pilih 1 kasus aktual di lingkungan remaja (misalnya tawuran pelajar atau sikap acuh terhadap teman baru) lalu analisis solusinya menggunakan kelima sila Pancasila.',
      presentasiKelompok:
        'Sajikan hasil analisis kelompok selama 2 menit dengan menekankan sila mana yang paling berperan menyelesaikan masalah tersebut.',
    },
    penutup: {
      kesimpulan:
        'Pancasila berkedudukan sebagai dasar negara, pandangan hidup bangsa, dan ideologi terbuka yang harus diwujudkan secara nyata di sekolah, rumah, masyarakat, dan ruang digital.',
      refleksi:
        'Sila ke berapa yang menurut kalian paling menantang untuk dipraktikkan di kehidupan remaja saat ini, dan mengapa?',
      evaluasiLisan: [
        'Jelaskan perbedaan fungsi Pancasila sebagai dasar negara dan sebagai pandangan hidup bangsa!',
        'Mengapa Pancasila disebut sebagai ideologi terbuka yang tetap relevan di era teknologi modern?',
      ],
      doaPenutup:
        'Mari kita tutup pembelajaran hari ini dengan doa syukur. Semoga nilai Pancasila selalu hidup dalam tindakan kita sehari-hari.',
    },
  },
  {
    id: 'k8-bab2',
    grade: 8,
    semester: 1,
    chapterNumber: 2,
    title: 'Pedoman Negaraku (UUD NRI Tahun 1945)',
    element: 'UUD NRI Tahun 1945',
    summary:
      'Memahami makna Pembukaan UUD NRI Tahun 1945, sistematika, sifat, serta kedudukan konstitusi sebagai pedoman bernegara yang hidup.',
    pendahuluan: {
      salamDoa:
        'Selamat pagi anak-anak kelas 8. Mari kita mulai kegiatan belajar dengan doa bersama agar diberi kelancaran dan pemahaman yang mendalam.',
      apersepsi:
        'Saat upacara bendera, ada satu teks yang selalu dibacakan dengan khidmat selain Pancasila, yaitu Pembukaan UUD NRI Tahun 1945. Pernahkah kalian meresapi pesan di setiap alineanya?',
      motivasi:
        'Pembukaan UUD 1945 memuat cita-cita besar berdirinya Indonesia, termasuk mencerdaskan kehidupan bangsa—itulah alasan negara menjamin hak belajar kalian!',
      tujuan:
        'Peserta didik mampu menguraikan makna empat alinea Pembukaan UUD NRI Tahun 1945 serta sifat dan fungsi konstitusi dalam kehidupan bernegara.',
    },
    inti: {
      fokusPengamatan:
        'Cermati bagaimana Pembukaan UUD NRI Tahun 1945 menjadi ikrar kemerdekaan sekaligus peta tujuan nasional Indonesia.',
      materiPoin: [
        {
          judul: 'Makna Empat Alinea Pembukaan UUD NRI Tahun 1945',
          uraian:
            'Alinea 1 menegaskan kemerdekaan ialah hak segala bangsa dan menolak penjajahan; Alinea 2 menegaskan cita-cita negara merdeka, bersatu, berdaulat, adil, dan makmur; Alinea 3 mengakui kemerdekaan atas berkat rahmat Allah; Alinea 4 memuat tujuan negara dan dasar negara Pancasila.',
        },
        {
          judul: 'Kedudukan dan Sifat UUD NRI Tahun 1945',
          uraian:
            'UUD NRI Tahun 1945 bersifat tertulis, singkat, supel (dapat mengikuti perkembangan zaman melalui aturan pelaksanaan), dan rigid (memiliki prosedur perubahan khusus melalui MPR).',
        },
        {
          judul: 'Hubungan Konstitusi dengan Hak Pelajar',
          uraian:
            'Pasal 31 UUD NRI Tahun 1945 menjamin setiap warga negara berhak mendapat pendidikan, sehingga belajar dengan sungguh-sungguh adalah bentuk penghargaan kita atas amanat konstitusi.',
        },
      ],
      intiPemahaman:
        'UUD NRI Tahun 1945 adalah pedoman tertinggi yang melindungi hak warga negara sekaligus membatasi kekuasaan agar pemerintahan berjalan adil.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Memanfaatkan Hak Pendidikan)',
          uraian:
            'Belajar dengan disiplin, menjaga buku perpustakaan dan fasilitas sekolah milik bersama sebagai wujud syukur atas amanat Pasal 31 UUD 1945.',
        },
        {
          konteks: 'Di Masyarakat (Menghargai Kebebasan Beribadah)',
          uraian:
            'Menghormati tetangga yang menjalankan ibadah sesuai Pasal 29 Ayat 2 UUD NRI Tahun 1945 tanpa mengganggu ketenangan mereka.',
        },
        {
          konteks: 'Di Lingkungan Pergaulan (Menolak Diskriminasi)',
          uraian:
            'Memperlakukan semua teman secara setara di hadapan aturan sekolah sesuai semangat persamaan kedudukan warga negara dalam konstitusi.',
        },
      ],
      diskusiSokratik:
        'Mengapa Pembukaan UUD NRI Tahun 1945 disepakati tidak boleh diubah meskipun pasal-pasalnya pernah mengalami amandemen sebanyak empat kali?',
      praktikSingkat:
        'Dalam kelompok, hubungkan 4 tujuan negara di Alinea ke-4 Pembukaan UUD 1945 dengan 1 contoh nyata yang kalian rasakan langsung sebagai pelajar SMP.',
      presentasiKelompok:
        'Presentasikan hasil diskusi kelompok selama 2 menit, lalu pilih satu tujuan negara yang menurut kalian paling dekat dengan peran pelajar saat ini.',
    },
    penutup: {
      kesimpulan:
        'Pembukaan dan pasal-pasal UUD NRI Tahun 1945 merupakan pedoman konstitusional yang memuat tujuan nasional, jaminan hak warga negara, dan dasar penyelenggaraan negara.',
      refleksi:
        'Bagaimana peran kita sebagai pelajar SMP dalam ikut mewujudkan tujuan negara "mencerdaskan kehidupan bangsa"?',
      evaluasiLisan: [
        'Sebutkan empat tujuan negara Indonesia yang tercantum dalam Alinea ke-4 Pembukaan UUD NRI Tahun 1945!',
        'Apa maksudnya UUD NRI Tahun 1945 bersifat supel sekaligus rigid?',
      ],
      doaPenutup:
        'Mari kita tutup pelajaran hari ini dengan berdoa bersama. Teruslah belajar dengan sungguh-sungguh untuk masa depan Indonesia.',
    },
  },
  {
    id: 'k8-bab3',
    grade: 8,
    semester: 1,
    chapterNumber: 3,
    title: 'Peraturan di Negaraku (Tata Urutan Perundang-undangan)',
    element: 'UUD NRI Tahun 1945',
    summary:
      'Memahami hierarki peraturan perundang-undangan di Indonesia (UU No. 12 Tahun 2011) serta menumbuhkan kesadaran taat hukum sejak usia remaja.',
    pendahuluan: {
      salamDoa:
        'Assalamu’alaikum dan salam semangat pagi. Mari kita buka pembelajaran dengan doa bersama agar ilmu yang kita pelajari menjadi bekal kebaikan.',
      apersepsi:
        'Jika peraturan sekolah bertentangan dengan Undang-Undang Pendidikan Nasional, aturan mana yang harus diikuti? Mengapa aturan perlu memiliki tingkatan?',
      motivasi:
        'Memahami tata urutan peraturan membantu kita menjadi warga negara muda yang melek hukum, kritis, dan taat aturan tanpa harus dipaksa.',
      tujuan:
        'Peserta didik mampu mengurutkan hierarki peraturan perundang-undangan di Indonesia dan menerapkan perilaku taat peraturan di kehidupan sehari-hari.',
    },
    inti: {
      fokusPengamatan:
        'Bayangkan piramida hukum: aturan paling puncak menjadi payung dan ukuran keabsahan bagi semua aturan di bawahnya.',
      materiPoin: [
        {
          judul: 'Tata Urutan Peraturan Perundang-undangan (UU No. 12/2011)',
          uraian:
            'Hierarki peraturan di Indonesia berurutan dari atas ke bawah: (1) UUD NRI Tahun 1945, (2) Ketetapan MPR, (3) UU/Perppu, (4) Peraturan Pemerintah (PP), (5) Peraturan Presiden (Perpres), (6) Perda Provinsi, dan (7) Perda Kabupaten/Kota.',
        },
        {
          judul: 'Asas Pembentukan dan Kekuatan Hukum Hierarki',
          uraian:
            'Peraturan yang lebih rendah tidak boleh bertentangan dengan peraturan yang lebih tinggi (lex superior derogat legi inferiori), dan setiap peraturan wajib dibentuk secara adil, terbuka, dan bermanfaat.',
        },
        {
          judul: 'Budaya Sadar Hukum di Kalangan Pelajar',
          uraian:
            'Kepatuhan hukum yang dewasa tidak lahir karena takut dihukum, melainkan karena kesadaran bahwa aturan menjaga keselamatan dan hak bersama.',
        },
      ],
      intiPemahaman:
        'Negara hukum yang kuat dibangun oleh peraturan yang adil serta warga negara yang taat hukum dengan kesadaran sendiri.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Disiplin Tata Tertib Sekolah)',
          uraian:
            'Mematuhi jam masuk sekolah, mengenakan seragam rapi sesuai ketentuan, dan menjaga integritas akademik saat mengerjakan ujian.',
        },
        {
          konteks: 'Di Jalan Raya (UU Lalu Lintas)',
          uraian:
            'Tidak mengendarai sepeda motor sebelum memiliki SIM dan cukup umur (17 tahun), serta selalu menaati rambu lalu lintas.',
        },
        {
          konteks: 'Di Masyarakat (Perda Kebersihan & Ketertiban)',
          uraian:
            'Memilah sampah dan tidak membuang limbah ke sungai sesuai Peraturan Daerah tentang pengelolaan lingkungan hidup.',
        },
      ],
      diskusiSokratik:
        'Banyak pelajar SMP yang sudah ingin mengendarai motor ke sekolah padahal belum cukup umur dan belum punya SIM. Mengapa aturan batas usia SIM itu dibuat, dan apa risikonya jika dilanggar?',
      praktikSingkat:
        'Susun piramida 7 tingkatan peraturan perundang-undangan secara berkelompok tanpa melihat buku, lalu beri 1 contoh peraturan nyata untuk tingkat UU dan tingkat Perda.',
      presentasiKelompok:
        'Jelaskan piramida hasil kerja kelompok kalian dan sampaikan satu ajakan sadar hukum bagi pelajar SMP.',
    },
    penutup: {
      kesimpulan:
        'Tata urutan peraturan perundang-undangan memastikan keselarasan hukum dari UUD NRI Tahun 1945 hingga Peraturan Daerah demi ketertiban dan keadilan masyarakat.',
      refleksi:
        'Aturan apa di sekolah atau rumah yang sebelumnya terasa berat, namun setelah belajar hari ini kalian pahami manfaat baiknya?',
      evaluasiLisan: [
        'Sebutkan secara berurutan 7 jenis peraturan perundang-undangan menurut UU Nomor 12 Tahun 2011!',
        'Mengapa peraturan daerah tidak boleh bertentangan dengan Undang-Undang maupun UUD NRI Tahun 1945?',
      ],
      doaPenutup:
        'Mari kita akhiri pelajaran dengan doa bersama. Jadilah pelajar yang tertib, amanah, dan menjadi teladan disiplin.',
    },
  },
  // ===================== KELAS 8 — SEMESTER 2 =====================
  {
    id: 'k8-bab4',
    grade: 8,
    semester: 2,
    chapterNumber: 4,
    title: 'Melestarikan Budaya Bangsaku',
    element: 'Bhinneka Tunggal Ika',
    summary:
      'Memahami budaya nasional sebagai identitas bangsa di tengah arus globalisasi serta strategi kreatif generasi muda melestarikan warisan budaya.',
    pendahuluan: {
      salamDoa:
        'Selamat pagi anak-anak kreatif kelas 8. Mari kita awali kelas hari ini dengan berdoa menurut agama dan kepercayaan masing-masing.',
      apersepsi:
        'Tahukah kalian bahwa batik, angklung, wayang, pencak silat, dan gamelan Indonesia telah diakui UNESCO sebagai warisan budaya dunia? Bagaimana perasaan kalian mendengar itu?',
      motivasi:
        'Di tengah derasnya budaya pop luar negeri, kita tetap bisa tampil modern sekaligus bangga membawa budaya Indonesia mendunia!',
      tujuan:
        'Peserta didik mampu menjelaskan peran budaya nasional sebagai jati diri bangsa dan menyusun aksi kreatif pelestarian budaya di era digital.',
    },
    inti: {
      fokusPengamatan:
        'Perhatikan bagaimana unsur budaya Nusantara seperti batik dan musik etnik kini bisa dipadukan dengan desain modern yang digemari anak muda.',
      materiPoin: [
        {
          judul: 'Budaya Nasional sebagai Jati Diri dan Pemersatu',
          uraian:
            'Budaya nasional Indonesia terbentuk dari puncak-puncak kebudayaan daerah yang beragam. Budaya menjadi identitas pembeda bangsa Indonesia di pergaulan internasional.',
        },
        {
          judul: 'Tantangan Pelestarian Budaya di Era Globalisasi',
          uraian:
            'Masuknya budaya asing yang cepat dapat memperkaya wawasan, tetapi jika tidak disaring dapat menggeser minat generasi muda terhadap bahasa daerah, sopan santun, dan seni tradisional.',
        },
        {
          judul: 'Strategi Pelestarian: Perlindungan, Pengembangan, dan Pemanfaatan',
          uraian:
            'Generasi muda dapat melestarikan budaya dengan mempelajarinya langsung, berinovasi memadukan tradisi dengan media digital, serta mendukung karya perajin lokal.',
        },
      ],
      intiPemahaman:
        'Menjadi generasi global bukan berarti melupakan akar budaya sendiri; justru budaya nasional adalah kekuatan unik kita di mata dunia.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Pentas Seni & Hari Batik)',
          uraian:
            'Memilih menampilkan tari tradisional, musik daerah, atau drama cerita rakyat Nusantara dalam acara pentas seni sekolah dengan konsep kekinian.',
        },
        {
          konteks: 'Di Rumah & Pergaulan (Sopan Santun Nusantara)',
          uraian:
            'Menjaga budaya unggah-ungguh seperti mengucapkan permisi, terima kasih, tolong, dan maaf kepada orang tua, guru, dan teman.',
        },
        {
          konteks: 'Di Ruang Digital (Konten Kreatif Budaya)',
          uraian:
            'Membuat infografis, cover lagu daerah, atau video pendek memperkenalkan filosofi motif batik dan kuliner Nusantara di media sosial.',
        },
      ],
      diskusiSokratik:
        'Apakah menyukai musik atau film luar negeri berarti kita tidak cinta budaya Indonesia? Bagaimana batas sikap yang seimbang antara terbuka pada dunia dan menjaga budaya sendiri?',
      praktikSingkat:
        'Dalam kelompok, rancang 1 konsep konten kreatif 60 detik (judul, ide visual, dan pesan budaya) untuk memperkenalkan satu budaya Indonesia agar viral secara positif di kalangan remaja.',
      presentasiKelompok:
        'Pitching konsep konten budaya kelompok kalian di depan kelas selama 2 menit layaknya tim kreator muda Indonesia.',
    },
    penutup: {
      kesimpulan:
        'Budaya nasional merupakan jati diri bangsa yang perlu dilindungi, dikembangkan, dan dipromosikan secara kreatif oleh generasi muda di era globalisasi.',
      refleksi:
        'Warisan budaya Indonesia mana yang paling ingin kalian pelajari lebih dalam setelah pelajaran hari ini?',
      evaluasiLisan: [
        'Bagaimana hubungan antara kebudayaan daerah dan kebudayaan nasional Indonesia?',
        'Sebutkan dua cara kreatif yang bisa dilakukan pelajar SMP untuk melestarikan budaya di era media sosial!',
      ],
      doaPenutup:
        'Mari kita tutup pertemuan ini dengan doa syukur atas kekayaan budaya bangsa Indonesia. Sampai bertemu di pertemuan selanjutnya.',
    },
  },
  {
    id: 'k8-bab5',
    grade: 8,
    semester: 2,
    chapterNumber: 5,
    title: 'Merawat Keutuhan Bangsa dan Negaraku',
    element: 'NKRI',
    summary:
      'Menghayati makna Kebangkitan Nasional 1908 dan Sumpah Pemuda 1928 serta menumbuhkan komitmen generasi muda merawat keutuhan NKRI.',
    pendahuluan: {
      salamDoa:
        'Assalamu’alaikum warahmatullahi wabarakatuh, selamat pagi pewaris masa depan bangsa. Mari kita buka kelas dengan doa bersama.',
      apersepsi:
        'Sebelum tahun 1908, perjuangan melawan penjajah masih bersifat kedaerahan dan mudah dipecah belah. Apa yang berubah sejak lahirnya Budi Utomo dan Sumpah Pemuda?',
      motivasi:
        'Sejarah membuktikan bahwa para pemuda—yang usianya tidak jauh di atas kalian—adalah motor penggerak lahirnya persatuan Indonesia!',
      tujuan:
        'Peserta didik mampu meneladani semangat Kebangkitan Nasional dan Sumpah Pemuda serta menunjukkan sikap nyata merawat keutuhan NKRI.',
    },
    inti: {
      fokusPengamatan:
        'Renungkan tiga ikrar Sumpah Pemuda 28 Oktober 1928: Satu Tanah Air, Satu Bangsa, dan Bahasa Persatuan Bahasa Indonesia.',
      materiPoin: [
        {
          judul: 'Semangat Kebangkitan Nasional 1908',
          uraian:
            'Berdirinya Budi Utomo pada 20 Mei 1908 menandai perubahan perjuangan dari senjata kedaerahan menjadi perjuangan terorganisasi berbasis pendidikan dan kesadaran nasional.',
        },
        {
          judul: 'Tonggak Persatuan dalam Sumpah Pemuda 1928',
          uraian:
            'Pemuda dari berbagai daerah (Jong Java, Jong Sumatranen Bond, Jong Ambon, Jong Celebes, dll.) menanggalkan ego kedaerahan dan berikrar bertumpah darah satu, berbangsa satu, dan menjunjung bahasa persatuan Indonesia.',
        },
        {
          judul: 'Tantangan dan Cara Merawat Keutuhan NKRI Masa Kini',
          uraian:
            'Ancaman keutuhan bangsa saat ini meliputi hoaks pemecah belah, intoleransi, tawuran, dan sikap apatis. Pelajar merawat NKRI dengan berprestasi, menjaga persahabatan lintas latar belakang, dan mencintai produk dalam negeri.',
        },
      ],
      intiPemahaman:
        'Persatuan bangsa tidak selesai di tahun 1928 atau 1945—persatuan harus terus diperjuangkan oleh setiap generasi muda sesuai tantangan zamannya.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Anti-Tawuran & Prestasi Positif)',
          uraian:
            'Menyalurkan energi remaja melalui olahraga, karya ilmiah, Pramuka, dan PMR, serta menolak segala ajakan tawuran atau geng sekolah.',
        },
        {
          konteks: 'Di Masyarakat (Peduli Sesama Warga)',
          uraian:
            'Aktif dalam kegiatan karang taruna remaja, upacara peringatan hari besar nasional, dan aksi sosial membantu warga kurang mampu.',
        },
        {
          konteks: 'Di Ruang Digital (Penjaga Persatuan di Medsos)',
          uraian:
            'Menjadi penyejuk saat terjadi perdebatan panas di media sosial dengan menyaring informasi sebelum menyebarkannya (saring sebelum sharing).',
        },
      ],
      diskusiSokratik:
        'Jika para pemuda tahun 1928 berjuang menyatukan organisasi kedaerahan mereka, tantangan perpecahan apa yang paling nyata dihadapi pemuda Indonesia zaman sekarang?',
      praktikSingkat:
        'Buat "Ikrar Pelajar Penjaga NKRI" versi kelompok (3 poin komitmen konkret yang bisa dilakukan di SMP sepanjang semester ini).',
      presentasiKelompok:
        'Bacakan Ikrar Pelajar kelompok kalian dengan suara lantang dan jelaskan alasan memilih ketiga poin tersebut.',
    },
    penutup: {
      kesimpulan:
        'Semangat Kebangkitan Nasional 1908 dan Sumpah Pemuda 1928 mengajarkan bahwa pendidikan, persatuan, dan peran aktif pemuda adalah kunci keutuhan NKRI.',
      refleksi:
        'Kontribusi positif apa yang ingin kalian wujudkan sebagai pelajar untuk membuat sekolah dan Indonesia lebih bersatu?',
      evaluasiLisan: [
        'Mengapa berdirinya Budi Utomo pada 20 Mei 1908 dijadikan tonggak Hari Kebangkitan Nasional?',
        'Sebutkan tiga isi pokok Sumpah Pemuda 28 Oktober 1928 dan maknanya bagi generasi muda saat ini!',
      ],
      doaPenutup:
        'Mari kita tutup pelajaran hari ini dengan doa bersama. Jadilah generasi muda yang cerdas, rukun, dan mencintai tanah air.',
    },
  },
  {
    id: 'k8-bab6',
    grade: 8,
    semester: 2,
    chapterNumber: 6,
    title: 'Literasi Digital dan Etika Bermedia Sosial Berlandaskan Pancasila',
    element: 'Pancasila',
    summary:
      'Membangun kecakapan literasi digital, verifikasi informasi, keamanan data pribadi, dan etika berkomunikasi di ruang digital berdasarkan nilai Pancasila.',
    pendahuluan: {
      salamDoa:
        'Selamat pagi generasi digital yang bijak! Mari kita awali kelas hari ini dengan berdoa agar kita selalu diberi kebijaksanaan dalam berpikir dan bertindak.',
      apersepsi:
        'Berapa jam rata-rata kalian menggunakan ponsel dan media sosial setiap hari? Pernahkah kalian melihat berita heboh yang ternyata belakangan terbukti hoaks?',
      motivasi:
        'Jempol kita di layar ponsel punya kekuatan besar: bisa membangun semangat dan inspirasi, atau justru menyakiti dan memecah belah. Mari gunakan secara Pancasila!',
      tujuan:
        'Peserta didik mampu menerapkan prinsip literasi digital (cek fakta, jaga privasi, etika berkomunikasi) berlandaskan nilai-nilai Pancasila.',
    },
    inti: {
      fokusPengamatan:
        'Perhatikan jejak digital kita: setiap komentar, unggahan, dan pesan yang kita kirim mencerminkan karakter diri kita di hadapan publik.',
      materiPoin: [
        {
          judul: 'Empat Pilar Literasi Digital Pelajar',
          uraian:
            'Literasi digital mencakup kecakapan digital (digital skills), etika digital (digital ethics), budaya digital (digital culture), dan keamanan digital (digital safety) untuk melindungi diri dan orang lain.',
        },
        {
          judul: 'Melawan Hoaks dengan Prinsip Saring Sebelum Sharing',
          uraian:
            'Sebelum meneruskan informasi, periksa sumber berita, cek tanggal dan konteks foto/video, bandingkan dengan media kredibel, dan waspadai judul provokatif yang memancing emosi.',
        },
        {
          judul: 'Etika Bermedia Sosial Sesuai Nilai Pancasila',
          uraian:
            'Menolak cyberbullying dan ujaran kebencian (Sila ke-2 & ke-3), menjaga data pribadi, menghargai hak cipta karya orang lain, dan menyampaikan kritik secara sopan serta konstruktif (Sila ke-4).',
        },
      ],
      intiPemahaman:
        'Ruang digital adalah perpanjangan dari ruang sosial nyata; di balik setiap layar akun ada manusia nyata yang berhak dihormati martabatnya.',
      contohNyata: [
        {
          konteks: 'Di Grup WhatsApp Kelas (Verifikasi Informasi)',
          uraian:
            'Saat beredar pesan berantai tentang jadwal libur mendadak atau tautan hadiah mencurigakan, siswa mengonfirmasi terlebih dahulu kepada wali kelas sebelum meneruskannya.',
        },
        {
          konteks: 'Di Media Sosial (Anti-Cyberbullying)',
          uraian:
            'Tidak ikut menulis komentar mengejek fisik atau kesalahan orang lain, dan berani melaporkan akun perundung serta memberi dukungan positif kepada korban.',
        },
        {
          konteks: 'Keamanan Pribadi & Tugas Sekolah (Jaga Privasi & Hak Cipta)',
          uraian:
            'Tidak sembarangan mengunggah foto kartu pelajar, alamat rumah, atau kata sandi, serta selalu mencantumkan sumber saat mengutip materi dari internet.',
        },
      ],
      diskusiSokratik:
        'Mengapa banyak orang berani menulis komentar kasar di internet padahal mereka tidak berani mengucapkannya secara langsung bertatap muka? Bagaimana cara menjaga empati kita di dunia maya?',
      praktikSingkat:
        'Dalam kelompok, periksa 1 contoh pesan berantai yang meragukan lalu tuliskan 4 langkah cek fakta cepat untuk memastikan kebenarannya.',
      presentasiKelompok:
        'Bagikan 4 langkah cek fakta kelompok kalian dan rumuskan 1 slogan pendek tentang "Jempol Pancasila, Ruang Digital Damai".',
    },
    penutup: {
      kesimpulan:
        'Literasi digital dan etika bermedia sosial berlandaskan Pancasila menuntut kita cakap teknologi, kritis terhadap hoaks, aman menjaga data pribadi, dan santun berinteraksi.',
      refleksi:
        'Kebiasaan digital apa yang ingin kalian perbaiki mulai hari ini agar penggunaan gawai kalian lebih bermanfaat dan positif?',
      evaluasiLisan: [
        'Sebutkan 3 cara sederhana membedakan berita fakta dan berita hoaks di media sosial!',
        'Bagaimana penerapan Sila ke-2 Pancasila saat kita berkomentar di media sosial?',
      ],
      doaPenutup:
        'Mari kita tutup pembelajaran hari ini dengan doa bersama. Gunakan teknologi untuk belajar, berkarya, dan menebar kebaikan.',
    },
  },

  // ===================== KELAS 9 — SEMESTER 1 =====================
  {
    id: 'k9-bab1',
    grade: 9,
    semester: 1,
    chapterNumber: 1,
    title: 'Hubungan Pancasila dengan UUD NRI 1945, Bhinneka Tunggal Ika, dan NKRI',
    element: 'Pancasila',
    summary:
      'Menganalisis keterkaitan utuh dan harmonis antara empat konsensus kebangsaan: Pancasila, UUD NRI Tahun 1945, Bhinneka Tunggal Ika, dan NKRI.',
    pendahuluan: {
      salamDoa:
        'Assalamu’alaikum warahmatullahi wabarakatuh, selamat pagi kakak-kakak kelas 9. Mari kita awali kelas dengan doa agar diberi kekuatan dan fokus belajar.',
      apersepsi:
        'Bayangkan sebuah bangunan megah: ada fondasi, ada kerangka hukum dindingnya, ada perekat bata-batanya, dan ada bentuk gedung utuhnya. Bagaimana kaitan keempat unsur tersebut dengan negara Indonesia?',
      motivasi:
        'Sebagai pelajar tingkat akhir SMP, memahami keterpaduan empat konsensus kebangsaan membuat wawasan kebangsaan kalian semakin matang dan utuh.',
      tujuan:
        'Peserta didik mampu menjelaskan keterkaitan erat antara Pancasila, UUD NRI Tahun 1945, Bhinneka Tunggal Ika, dan NKRI sebagai satu sistem kebangsaan.',
    },
    inti: {
      fokusPengamatan:
        'Amati bagaimana keempat pilar kebangsaan saling menopang: jika satu pilar melemah, keseluruhan kehidupan berbangsa ikut terganggu.',
      materiPoin: [
        {
          judul: 'Pancasila sebagai Jiwa dan Sumber Nilai UUD NRI 1945',
          uraian:
            'Nilai-nilai luhur Pancasila dijabarkan secara operasional menjadi norma hukum dalam pasal-pasal UUD NRI Tahun 1945, mulai dari sistem pemerintahan, HAM, pendidikan, hingga ekonomi kerakyatan.',
        },
        {
          judul: 'Pancasila dan Bhinneka Tunggal Ika sebagai Perekat Kemajemukan',
          uraian:
            'Bhinneka Tunggal Ika menjadi prinsip sosial yang mengelola keberagaman Indonesia agar tidak memicu perpecahan, dipandu oleh nilai ketuhanan, kemanusiaan, dan persatuan Pancasila.',
        },
        {
          judul: 'NKRI sebagai Wadah Utuh Perwujudan Cita-Cita Bangsa',
          uraian:
            'NKRI adalah rumah besar tempat Pancasila, UUD NRI 1945, dan Bhinneka Tunggal Ika diwujudkan secara nyata untuk melindungi segenap bangsa dan memajukan kesejahteraan umum.',
        },
      ],
      intiPemahaman:
        'Pancasila adalah jiwanya, UUD NRI 1945 adalah aturan mainnya, Bhinneka Tunggal Ika adalah semangat kerukunannya, dan NKRI adalah rumah besarnya.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Pemilihan Pengurus OSIS yang Inklusif)',
          uraian:
            'Pemilihan OSIS dijalankan sesuai aturan sekolah (UUD/konstitusi), terbuka bagi siswa dari segala latar belakang (Bhinneka Tunggal Ika), berlandaskan musyawarah (Pancasila), demi kemajuan bersama seluruh sekolah (NKRI).',
        },
        {
          konteks: 'Di Masyarakat (Gotong Royong Lintas Iman & Suku)',
          uraian:
            'Warga berbagai suku dan agama bahu-membahu menjaga keamanan lingkungan (siskamling) berdasarkan kesepakatan RT/RW demi ketenteraman bersama.',
        },
        {
          konteks: 'Di Ruang Digital (Berdiskusi Sehat Soal Isu Publik)',
          uraian:
            'Menyampaikan pandangan tentang isu sosial secara faktual, menghormati hukum yang berlaku, tidak memecah belah SARA, dan mengutamakan kepentingan bangsa.',
        },
      ],
      diskusiSokratik:
        'Menurut analisis kalian, apa yang bisa terjadi jika sebuah negara memiliki undang-undang yang lengkap, tetapi masyarakatnya kehilangan semangat Bhinneka Tunggal Ika dan nilai Pancasila?',
      praktikSingkat:
        'Buat peta konsep (mind map) 4 pilar kebangsaan dalam kelompok dan tuliskan 1 kata penghubung yang menjelaskan relasi antarpilar secara konkret.',
      presentasiKelompok:
        'Paparkan peta konsep kelompok kalian di depan kelas selama 2 menit menggunakan satu studi kasus kehidupan sehari-hari.',
    },
    penutup: {
      kesimpulan:
        'Pancasila, UUD NRI 1945, Bhinneka Tunggal Ika, dan NKRI merupakan satu kesatuan utuh yang saling memperkuat demi tercapainya keadilan dan persatuan Indonesia.',
      refleksi:
        'Setelah memahami keterkaitan keempat pilar ini, peran apa yang paling siap kalian jalankan sebagai teladan bagi adik-adik kelas 7 dan 8?',
      evaluasiLisan: [
        'Jelaskan hubungan langsung antara Pancasila dan pasal-pasal dalam UUD NRI Tahun 1945!',
        'Mengapa Bhinneka Tunggal Ika sangat menentukan kokohnya keutuhan NKRI?',
      ],
      doaPenutup:
        'Mari kita akhiri kelas dengan doa syukur. Semoga wawasan kebangsaan kita semakin kokoh dan tercermin dalam tindakan nyata.',
    },
  },
  {
    id: 'k9-bab2',
    grade: 9,
    semester: 1,
    chapterNumber: 2,
    title: 'Hak dan Kewajiban Warga Negara',
    element: 'UUD NRI Tahun 1945',
    summary:
      'Memahami keseimbangan antara hak dan kewajiban warga negara menurut UUD NRI Tahun 1945 serta tanggung jawab pemenuhannya dalam kehidupan sehari-hari.',
    pendahuluan: {
      salamDoa:
        'Selamat pagi anak-anak kelas 9. Mari kita buka pembelajaran hari ini dengan doa bersama agar diberi kelancaran dan keikhlasan dalam belajar.',
      apersepsi:
        'Setiap siswa punya hak mendapatkan ruang kelas yang bersih dan pelajaran yang nyaman. Lalu, siapa yang berkewajiban menjaga kebersihan kelas dan ketenangan saat belajar?',
      motivasi:
        'Menuntut hak tanpa menunaikan kewajiban akan melahirkan ketidakadilan. Warga negara yang dewasa selalu menjaga keseimbangan keduanya.',
      tujuan:
        'Peserta didik mampu menjelaskan contoh hak dan kewajiban warga negara dalam UUD NRI 1945 serta menerapkannya secara seimbang.',
    },
    inti: {
      fokusPengamatan:
        'Perhatikan prinsip sederhana ini: kewajiban yang kita tunaikan hari ini sering kali menjadi hak yang dinikmati oleh orang lain, dan sebaliknya.',
      materiPoin: [
        {
          judul: 'Pengertian dan Keterkaitan Hak serta Kewajiban',
          uraian:
            'Hak adalah segala sesuatu yang layak diterima atau dimiliki warga negara, sedangkan kewajiban adalah tanggung jawab yang harus dilaksanakan. Keduanya tidak dapat dipisahkan dan harus berjalan seimbang.',
        },
        {
          judul: 'Jaminan Hak Warga Negara dalam UUD NRI Tahun 1945',
          uraian:
            'Meliputi hak persamaan di hadapan hukum (Pasal 27 Ayat 1), hak pekerjaan dan penghidupan layak (Pasal 27 Ayat 2), hak kebebasan beragama (Pasal 29), hak pendidikan (Pasal 31), dan hak asasi manusia (Pasal 28A–28J).',
        },
        {
          judul: 'Kewajiban Warga Negara dalam UUD NRI Tahun 1945',
          uraian:
            'Meliputi kewajiban menjunjung hukum dan pemerintahan (Pasal 27 Ayat 1), ikut serta dalam upaya bela negara (Pasal 27 Ayat 3), menghormati HAM orang lain (Pasal 28J), serta mengikuti pendidikan dasar (Pasal 31 Ayat 2).',
        },
      ],
      intiPemahaman:
        'Kebebasan dan hak kita selalu dibatasi oleh kewajiban menghormati hak orang lain serta menaati hukum yang berlaku.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Hak Belajar & Kewajiban Disiplin)',
          uraian:
            'Menerima bimbingan guru dan fasilitas laboratorium (hak), diimbangi dengan hadir tepat waktu, mengerjakan tugas jujur, dan merawat fasilitas sekolah (kewajiban).',
        },
        {
          konteks: 'Di Rumah (Hak Kasih Sayang & Kewajiban Membantu)',
          uraian:
            'Mendapat perlindungan dan dukungan belajar dari orang tua (hak), diimbangi dengan menghormati orang tua dan menjaga kerapian kamar serta rumah (kewajiban).',
        },
        {
          konteks: 'Di Masyarakat (Hak Lingkungan Aman & Kewajiban Menjaga)',
          uraian:
            'Menikmati taman kota, trotoar, dan udara bersih (hak), diimbangi dengan tidak mencoret-coret fasilitas umum (vandalisme) dan membuang sampah pada tempatnya (kewajiban).',
        },
      ],
      diskusiSokratik:
        'Sering muncul perdebatan: mana yang seharusnya didahulukan, menuntut hak atau melaksanakan kewajiban? Bagaimana kalian menyikapi kasus fasilitas sekolah yang rusak akibat ulah siswa sendiri?',
      praktikSingkat:
        'Dalam kelompok, buat tabel "Neraca Hak & Kewajiban Pelajar" berisi 3 hak utama siswa SMP dan 3 kewajiban pasangan yang harus dipenuhi agar hak tersebut terwujud.',
      presentasiKelompok:
        'Presentasikan Neraca Hak & Kewajiban kelompok kalian dan jelaskan akibatnya jika salah satu sisi diabaikan.',
    },
    penutup: {
      kesimpulan:
        'Hak dan kewajiban warga negara dijamin dalam UUD NRI Tahun 1945 dan harus dijalankan secara seimbang agar tercipta keadilan sosial serta ketertiban bersama.',
      refleksi:
        'Kewajiban apa sebagai pelajar dan anak di rumah yang ingin kalian tingkatkan kedisiplinannya mulai hari ini?',
      evaluasiLisan: [
        'Sebutkan masing-masing dua contoh hak dan kewajiban warga negara yang diatur dalam UUD NRI Tahun 1945!',
        'Mengapa pengingkaran kewajiban oleh seseorang dapat melanggar hak orang lain? Berikan satu contohnya!',
      ],
      doaPenutup:
        'Mari kita tutup kelas hari ini dengan berdoa bersama. Semoga kita tumbuh menjadi warga negara yang bertanggung jawab dan adil.',
    },
  },
  {
    id: 'k9-bab3',
    grade: 9,
    semester: 1,
    chapterNumber: 3,
    title: 'Kemerdekaan Berpendapat Warga Negara pada Era Keterbukaan Informasi',
    element: 'UUD NRI Tahun 1945',
    summary:
      'Memahami hak kemerdekaan mengemukakan pendapat secara lisan, tulisan, maupun digital secara bertanggung jawab, beretika, dan sesuai peraturan hukum.',
    pendahuluan: {
      salamDoa:
        'Assalamu’alaikum warahmatullahi wabarakatuh, selamat pagi kelas 9 yang kritis dan santun. Mari kita berdoa bersama sebelum memulai pelajaran.',
      apersepsi:
        'Di era media sosial saat ini, siapa pun bisa menulis pendapat dalam hitungan detik. Apakah "bebas berpendapat" berarti boleh berkata apa saja tanpa batas?',
      motivasi:
        'Kemerdekaan berpendapat adalah oksigen demokrasi—ketika disampaikan dengan data, etika, dan empati, pendapat kita bisa membawa perubahan yang sangat baik.',
      tujuan:
        'Peserta didik mampu menjelaskan dasar hukum, bentuk, serta batasan etis dan hukum dalam menyampaikan pendapat di era keterbukaan informasi.',
    },
    inti: {
      fokusPengamatan:
        'Bandingkan antara "kritik yang membangun berbasis solusi" dengan "hinaan atau fitnah". Mana yang dilindungi oleh semangat demokrasi?',
      materiPoin: [
        {
          judul: 'Jaminan Konstitusional Kemerdekaan Berpendapat',
          uraian:
            'Pasal 28 dan Pasal 28E Ayat 3 UUD NRI Tahun 1945 serta UU No. 9 Tahun 1998 menjamin kebebasan berserikat, berkumpul, dan mengeluarkan pendapat secara lisan maupun tulisan.',
        },
        {
          judul: 'Peluang dan Tantangan Era Keterbukaan Informasi',
          uraian:
            'Keterbukaan informasi (UU KIP) memudahkan masyarakat mengawasi kebijakan publik dan berpartisipasi, tetapi juga membuka risiko misinformasi, polarisasi, dan pencemaran nama baik jika tidak disertai literasi.',
        },
        {
          judul: 'Asas dan Batasan Berpendapat Secara Bertanggung Jawab',
          uraian:
            'Menyampaikan pendapat harus menghormati hak orang lain, menjaga ketertiban umum, menghindari fitnah/hoaks/SARA, mengedepankan data objektif, dan menawarkan solusi konstruktif.',
        },
      ],
      intiPemahaman:
        'Berpendapat yang merdeka bukanlah berbicara paling keras atau paling kasar, melainkan menyampaikan gagasan jujur, berdasar fakta, dan menghormati martabat sesama.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Forum Aspirasi OSIS & Musyawarah Kelas)',
          uraian:
            'Menyampaikan usulan perbaikan fasilitas toilet atau jadwal ekstrakurikuler lewat kotak saran atau rapat perwakilan kelas dengan bahasa yang santun dan alasan yang jelas.',
        },
        {
          konteks: 'Di Ruang Digital (Ulasan & Komentar Publik)',
          uraian:
            'Memberi masukan kritis namun sopan terhadap layanan publik atau konten edukasi, tanpa menyerang pribadi, menyebar data pribadi (doxing), atau memicu keributan.',
        },
        {
          konteks: 'Di Rumah & Lingkungan (Dialog Terbuka)',
          uraian:
            'Mengutarakan pendapat tentang pilihan sekolah SMA/SMK kepada orang tua secara tenang, disertai alasan minat dan rencana masa depan yang matang.',
        },
      ],
      diskusiSokratik:
        'Bagaimana cara kalian membedakan kritik publik yang sehat dengan ujaran kebencian atau fitnah di media sosial? Mengapa batas itu sangat penting bagi demokrasi?',
      praktikSingkat:
        'Dalam kelompok, ubah 1 kalimat keluhan emosional tentang fasilitas sekolah menjadi "Surat Aspirasi Pelajar" 3 kalimat yang santun, faktual, dan menawarkan solusi.',
      presentasiKelompok:
        'Bacakan Surat Aspirasi kelompok kalian di depan kelas dan dengarkan tanggapan teman tentang ketepatan bahasa dan solusinya.',
    },
    penutup: {
      kesimpulan:
        'Kemerdekaan berpendapat adalah hak konstitusional warga negara yang harus dilaksanakan secara jujur, santun, berbasis fakta, dan menghormati hak orang lain.',
      refleksi:
        'Prinsip apa yang akan selalu kalian ingat sebelum mengemukakan pendapat di forum kelas maupun di media sosial?',
      evaluasiLisan: [
        'Sebutkan pasal dalam UUD NRI Tahun 1945 yang menjamin kemerdekaan berpendapat warga negara!',
        'Sebutkan tiga ciri penyampaian pendapat yang bertanggung jawab di era keterbukaan informasi!',
      ],
      doaPenutup:
        'Mari kita tutup pelajaran hari ini dengan doa bersama. Semoga lisan dan tulisan kita selalu membawa kebaikan dan kebijaksanaan.',
    },
  },
  // ===================== KELAS 9 — SEMESTER 2 =====================
  {
    id: 'k9-bab4',
    grade: 9,
    semester: 2,
    chapterNumber: 4,
    title: 'Menjaga dan Melestarikan Tradisi, Kearifan Lokal, serta Budaya dalam Masyarakat Global',
    element: 'Bhinneka Tunggal Ika',
    summary:
      'Memahami kekuatan kearifan lokal Nusantara sebagai kontribusi Indonesia dalam masyarakat global serta peran pelajar merawat tradisi secara adaptif.',
    pendahuluan: {
      salamDoa:
        'Selamat pagi anak-anak kelas 9 yang membanggakan. Mari kita awali kelas dengan doa agar ilmu hari ini menguatkan karakter dan jati diri kita.',
      apersepsi:
        'Pernahkah kalian melihat turis mancanegara justru sangat kagum mempelajari gamelan, subak di Bali, rumah adat Toraja, atau filosofi jamu Nusantara? Mengapa dunia menghargainya?',
      motivasi:
        'Kearifan lokal Indonesia menyimpan solusi berharga tentang kelestarian alam dan kerukunan sosial yang bahkan sangat dibutuhkan masyarakat global saat ini.',
      tujuan:
        'Peserta didik mampu menganalisis nilai luhur tradisi dan kearifan lokal Indonesia serta merumuskan peran aktif menjaganya di tengah masyarakat global.',
    },
    inti: {
      fokusPengamatan:
        'Lihat bagaimana kearifan lokal Nusantara seperti sistem pengairan Subak atau hukum adat Sasi di Maluku sebenarnya sudah mempraktikkan pelestarian lingkungan berabad-abad lalu.',
      materiPoin: [
        {
          judul: 'Makna Tradisi dan Kearifan Lokal Nusantara',
          uraian:
            'Kearifan lokal adalah pandangan hidup, ilmu pengetahuan, dan praktik tradisi masyarakat setempat yang teruji waktu dalam menjaga harmoni manusia dengan Tuhan, sesama, dan alam.',
        },
        {
          judul: 'Posisi Budaya Indonesia dalam Masyarakat Global',
          uraian:
            'Di era masyarakat global yang saling terhubung, budaya Indonesia berfungsi sebagai diplomasi lunak (soft diplomacy) yang memperkenalkan nilai keramahan, toleransi, dan kreativitas bangsa ke dunia.',
        },
        {
          judul: 'Sikap Adaptif dan Selektif Pelajar terhadap Budaya Global',
          uraian:
            'Pelajar menyaring pengaruh global dengan filter Pancasila: mengambil ilmu pengetahuan dan etos kerja modern, sambil tetap berakar kuat pada tradisi dan kearifan lokal.',
        },
      ],
      intiPemahaman:
        'Berpikir global, bertindak dengan akar lokal: semakin kuat kita mengenal jati diri budaya sendiri, semakin percaya diri kita bergaul dengan dunia.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Karya Tulis & Proyek Kearifan Lokal)',
          uraian:
            'Mewawancarai sesepuh atau perajin lokal di sekitar sekolah untuk mendokumentasikan sejarah tradisi atau resep pangan lokal dalam majalah dinding dan blog sekolah.',
        },
        {
          konteks: 'Di Masyarakat (Pelestarian Alam Berbasis Kearifan Lokal)',
          uraian:
            'Mencontoh semangat menjaga hutan adat dan sumber mata air daerah dengan aktif menanam pohon serta mengurangi limbah rumah tangga.',
        },
        {
          konteks: 'Di Ruang Digital Global (Diplomasi Budaya Pelajar)',
          uraian:
            'Menggunakan kemampuan bahasa asing di media sosial atau pertukaran pelajar daring untuk memperkenalkan filosofi batik, wayang, dan kuliner Indonesia kepada teman dari negara lain.',
        },
      ],
      diskusiSokratik:
        'Bagaimana cara kita menjaga agar tradisi dan kearifan lokal tetap relevan dan tidak dianggap "kuno" oleh generasi Z dan Alpha, tanpa menghilangkan makna sakralnya?',
      praktikSingkat:
        'Dalam kelompok, pilih 1 kearifan lokal Indonesia (misalnya Subak Bali, Sasi Maluku, Rumah Adat ramah gempa, atau Jamu) lalu uraikan pesan pentingnya bagi dunia modern.',
      presentasiKelompok:
        'Sampaikan presentasi 2 menit seakan-akan kalian sedang memperkenalkan kearifan lokal tersebut dalam forum pelajar internasional.',
    },
    penutup: {
      kesimpulan:
        'Tradisi dan kearifan lokal merupakan kekayaan intelektual dan moral bangsa yang berperan penting memperkuat jati diri sekaligus memberi kontribusi Indonesia bagi masyarakat global.',
      refleksi:
        'Kearifan lokal apa dari lingkungan sekitar kita yang paling membuat kalian bangga untuk diceritakan kepada dunia?',
      evaluasiLisan: [
        'Apa yang dimaksud dengan kearifan lokal dan berikan satu contohnya di Indonesia!',
        'Bagaimana sikap selektif pelajar Indonesia menghadapi arus budaya global saat ini?',
      ],
      doaPenutup:
        'Mari kita akhiri kelas dengan doa bersama. Teruslah melangkah maju mendunia tanpa pernah melupakan akar budaya Nusantara.',
    },
  },
  {
    id: 'k9-bab5',
    grade: 9,
    semester: 2,
    chapterNumber: 5,
    title: 'Menjaga Keutuhan Wilayah Negara Kesatuan Republik Indonesia',
    element: 'NKRI',
    summary:
      'Memahami komitmen menjaga keutuhan wilayah NKRI, wawasan nusantara, ragam ancaman integrasi nasional, serta wujud bela negara bagi pelajar.',
    pendahuluan: {
      salamDoa:
        'Assalamu’alaikum warahmatullahi wabarakatuh, selamat pagi siswa-siswi kelas 9. Mari kita awali pertemuan dengan berdoa untuk keselamatan dan keutuhan negeri kita.',
      apersepsi:
        'Apakah tugas menjaga keutuhan NKRI dan bela negara hanya menjadi tugas TNI dan Polri di perbatasan? Bagaimana dengan kita yang masih duduk di bangku SMP?',
      motivasi:
        'Bela negara di masa damai tidak selalu mengangkat senjata—prestasi, disiplin, toleransi, dan ketangguhan karakter kalian adalah benteng terkuat Indonesia!',
      tujuan:
        'Peserta didik mampu mengidentifikasi tantangan keutuhan NKRI serta merumuskan wujud nyata bela negara yang sesuai dengan peran pelajar.',
    },
    inti: {
      fokusPengamatan:
        'Amati bagaimana tantangan keutuhan negara masa kini tidak hanya datang dari batas fisik wilayah, tetapi juga dari ruang siber, narkoba, dan perpecahan sosial.',
      materiPoin: [
        {
          judul: 'Komitmen Menjaga Keutuhan Wilayah NKRI',
          uraian:
            'UUD NRI Tahun 1945 Pasal 25A menegaskan Indonesia adalah negara kepulauan berciri Nusantara. Keutuhan darat, laut, udara, serta kedaulatan digital harus dijaga seluruh komponen bangsa.',
        },
        {
          judul: 'Ragam Ancaman terhadap Integrasi Nasional',
          uraian:
            'Ancaman terdiri atas ancaman militer (pelanggaran batas wilayah) dan non-militer (penyebaran hoaks, radikalisme, narkoba, kerusakan lingkungan, serta melemahnya rasa cinta tanah air).',
        },
        {
          judul: 'Wujud Bela Negara Sesuai Peran Pelajar',
          uraian:
            'Sesuai Pasal 27 Ayat 3 dan Pasal 30 UUD 1945, setiap warga berhak dan wajib ikut bela negara. Bagi pelajar, wujudnya adalah belajar sungguh-sungguh, aktif di Pramuka/Paskibra/PMR, menolak narkoba, dan menjaga kerukunan.',
        },
      ],
      intiPemahaman:
        'Keutuhan NKRI dijaga dengan kesadaran wawasan nusantara dan aksi bela negara sehari-hari sesuai profesi serta usia masing-masing.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Upacara Khidmat & Organisasi Pelajar)',
          uraian:
            'Mengikuti upacara bendera dengan tertib, berprestasi di olimpiade atau olahraga, serta aktif melatih kepemimpinan melalui Pramuka, PMR, atau Paskibra.',
        },
        {
          konteks: 'Di Lingkungan Pergaulan (Tolak Narkoba & Jaga Persatuan)',
          uraian:
            'Berani berkata tidak pada rokok, narkoba, dan judi online yang merusak masa depan generasi penerus bangsa.',
        },
        {
          konteks: 'Di Masyarakat & Ekonomi (Cinta Produk Indonesia)',
          uraian:
            'Memprioritaskan produk karya anak bangsa dan UMKM lokal serta menjaga kelestarian alam dan kebersihan fasilitas umum.',
        },
      ],
      diskusiSokratik:
        'Mengapa penyalahgunaan narkoba dan penyebaran berita bohong yang memecah belah masyarakat termasuk ancaman serius terhadap ketahanan dan keutuhan NKRI?',
      praktikSingkat:
        'Dalam kelompok, petakan 3 ancaman non-militer yang paling dekat dengan dunia remaja dan susun 3 aksi bela negara pelajar untuk menangkalnya.',
      presentasiKelompok:
        'Presentasikan peta aksi bela negara kelompok kalian dalam 2 menit dan ajak seluruh kelas menyepakati 1 komitmen bersama.',
    },
    penutup: {
      kesimpulan:
        'Menjaga keutuhan wilayah NKRI adalah tanggung jawab bersama seluruh warga negara; pelajar mewujudkannya melalui prestasi, karakter tangguh, toleransi, dan gaya hidup sehat anti-narkoba.',
      refleksi:
        'Bentuk bela negara sederhana apa yang bisa langsung kalian buktikan mulai minggu ini sebagai pelajar kelas 9?',
      evaluasiLisan: [
        'Sebutkan perbedaan ancaman militer dan ancaman non-militer terhadap keutuhan NKRI!',
        'Berikan tiga contoh nyata sikap bela negara yang dapat dilakukan oleh pelajar SMP!',
      ],
      doaPenutup:
        'Mari kita tutup kelas dengan doa untuk kedamaian, keselamatan, dan kejayaan Negara Kesatuan Republik Indonesia.',
    },
  },
  {
    id: 'k9-bab6',
    grade: 9,
    semester: 2,
    chapterNumber: 6,
    title: 'Praktik Kewarganegaraan Aktif dan Proyek Profil Pelajar Pancasila',
    element: 'Pancasila',
    summary:
      'Mengintegrasikan seluruh pembelajaran Pendidikan Pancasila Fase D menjadi aksi kewarganegaraan aktif dan proyek nyata Profil Pelajar Pancasila.',
    pendahuluan: {
      salamDoa:
        'Assalamu’alaikum warahmatullahi wabarakatuh, selamat pagi para calon pemimpin masa depan. Mari kita berdoa bersama mengawali bab puncak kelas 9 ini.',
      apersepsi:
        'Selama hampir tiga tahun di SMP, kita telah belajar tentang Pancasila, UUD 1945, Bhinneka Tunggal Ika, dan NKRI. Kini saatnya bertanya: masalah nyata apa di sekolah atau sekitar kita yang bisa kita bantu selesaikan?',
      motivasi:
        'Warga negara yang baik tidak hanya mengeluhkan masalah, tetapi turun tangan merancang solusi nyata bersama teman-temannya!',
      tujuan:
        'Peserta didik mampu merancang dan mempresentasikan proyek kewarganegaraan aktif yang mencerminkan 6 dimensi Profil Pelajar Pancasila.',
    },
    inti: {
      fokusPengamatan:
        'Lihat sekeliling sekolah atau lingkungan tempat tinggal kita: pilih satu persoalan nyata yang bisa kita perbaiki lewat aksi kolaboratif pelajar.',
      materiPoin: [
        {
          judul: 'Enam Dimensi Profil Pelajar Pancasila',
          uraian:
            'Pelajar Indonesia yang paripurna menumbuhkan enam dimensi: (1) Beriman, bertakwa kepada Tuhan YME & berakhlak mulia, (2) Berkebinekaan global, (3) Bergotong royong, (4) Mandiri, (5) Bernalar kritis, dan (6) Kreatif.',
        },
        {
          judul: 'Makna Kewarganegaraan Aktif (Active Citizenship)',
          uraian:
            'Kewarganegaraan aktif adalah keterlibatan sadar warga negara dalam memecahkan masalah sosial, menjaga lingkungan, serta membangun budaya demokrasi yang sehat di komunitasnya.',
        },
        {
          judul: 'Langkah Merancang Proyek Kewarganegaraan',
          uraian:
            'Dimulai dari mengidentifikasi masalah nyata, meneliti akar penyebabnya, merancang solusi berbasis nilai Pancasila, melaksanakan aksi bersama, dan merefleksikan dampaknya.',
        },
      ],
      intiPemahaman:
        'Puncak belajar Pendidikan Pancasila bukanlah nilai tinggi di atas kertas semata, melainkan karakter baik dan aksi nyata yang membawa manfaat bagi sesama.',
      contohNyata: [
        {
          konteks: 'Di Sekolah (Kampanye Sekolah Ramah Anak & Bebas Sampah)',
          uraian:
            'Menginisiasi gerakan bank sampah kelas, duta anti-perundungan sebaya, atau sudut baca ramah inklusif bersama OSIS dan guru.',
        },
        {
          konteks: 'Di Masyarakat (Aksi Sosial & Literasi Anak)',
          uraian:
            'Mengadakan kegiatan mendongeng untuk anak-anak di taman baca lingkungan, penanaman bibit pohon di gang rumah, atau bakti sosial bagi warga lansia.',
        },
        {
          konteks: 'Di Ruang Digital (Kampanye Edukasi Publik)',
          uraian:
            'Membangun kampanye digital kreatif tentang etika berlalu lintas, hemat energi, atau toleransi antarumat beragama untuk audiens remaja.',
        },
      ],
      diskusiSokratik:
        'Menurut kalian, mengapa aksi kecil yang konsisten dilakukan bersama di sekolah sering kali memberi dampak lebih besar daripada rencana besar yang tidak pernah dijalankan?',
      praktikSingkat:
        'Rancang "Proposal Mini Proyek Kewarganegaraan" dalam kelompok: tentukan (1) Masalah yang dipilih, (2) Solusi nyata, (3) Dimensi Profil Pelajar Pancasila yang dilatih, dan (4) Langkah aksi pertama.',
      presentasiKelompok:
        'Presentasikan Proposal Mini kelompok kalian selama 3 menit, lalu lakukan sesi tanya jawab singkat untuk menyempurnakan ide proyek.',
    },
    penutup: {
      kesimpulan:
        'Kewarganegaraan aktif dan Proyek Profil Pelajar Pancasila membuktikan bahwa pelajar SMP mampu menjadi agen perubahan positif yang berakhlak, kritis, kreatif, dan bergotong royong.',
      refleksi:
        'Dari seluruh perjalanan belajar Pendidikan Pancasila di SMP, nilai apa yang akan selalu kalian pegang erat saat melangkah ke jenjang SMA/SMK nanti?',
      evaluasiLisan: [
        'Sebutkan 6 dimensi Profil Pelajar Pancasila secara lengkap!',
        'Jelaskan langkah-langkah utama merancang sebuah proyek kewarganegaraan aktif di lingkungan sekolah!',
      ],
      doaPenutup:
        'Mari kita tutup pembelajaran dengan doa syukur dan harapan terbaik bagi masa depan kalian semua. Teruslah menjadi Pelajar Pancasila yang membanggakan Indonesia!',
    },
  },
];

/**
 * Generates the 6 canonical Kurikulum Merdeka Pembelajaran Mendalam (Deep Learning) stages
 * for every Pendidikan Pancasila chapter across Grades 7, 8, and 9:
 * 1. Berkesadaran (Mindful) — Pengantar, tujuan belajar & keterlibatan sadar
 * 2. Video Materi — Tayangan video pembelajaran YouTube
 * 3. Isi Materi Lengkap — Pemaparan lengkap konsep inti, pendalaman & landasan nilai/hukum
 * 4. Bermakna (Meaningful) — Contoh nyata kehidupan siswa & 10 studi kasus kontekstual
 * 5. Menggembirakan (Joyful) — Pembelajaran menyenangkan, interaktif & pengalaman positif
 * 6. Tugas Proyek — Proyek individu & kelompok (Poster Digital, Presentasi Langsung, Video Tugas)
 */
export function buildChapterSlides(chapter: ChapterData): ChapterSlide[] {
  const enrichment = getChapterEnrichment(chapter.id);
  const deepLearning = getChapterDeepLearningProfile(chapter.id);
  const deep0 = enrichment?.pendalamanPoin[0];
  const deep1 = enrichment?.pendalamanPoin[1];
  const deep2 = enrichment?.pendalamanPoin[2];
  const caseStudies = enrichment?.soalStudiKasus ?? [];

  const fullMaterialPoints: SlidePoint[] = [
    {
      index: 1,
      label: 'Konsep Inti 1',
      title: chapter.inti.materiPoin[0].judul,
      content: deep0
        ? `${chapter.inti.materiPoin[0].uraian} ${deep0.uraianTambahan}`
        : chapter.inti.materiPoin[0].uraian,
      detailPoints: deep0?.poinKunci,
      legalOrValueBasis: deep0?.dasarNilaiAtauHukum,
    },
    {
      index: 2,
      label: 'Konsep Inti 2',
      title: chapter.inti.materiPoin[1].judul,
      content: deep1
        ? `${chapter.inti.materiPoin[1].uraian} ${deep1.uraianTambahan}`
        : chapter.inti.materiPoin[1].uraian,
      detailPoints: deep1?.poinKunci,
      legalOrValueBasis: deep1?.dasarNilaiAtauHukum,
    },
    {
      index: 3,
      label: 'Konsep Inti 3',
      title: chapter.inti.materiPoin[2].judul,
      content: deep2
        ? `${chapter.inti.materiPoin[2].uraian} ${deep2.uraianTambahan}`
        : chapter.inti.materiPoin[2].uraian,
      detailPoints: deep2?.poinKunci,
      legalOrValueBasis: deep2?.dasarNilaiAtauHukum,
    },
  ];

  if (enrichment?.materiTambahanSlide2) {
    fullMaterialPoints.push({
      index: fullMaterialPoints.length + 1,
      label: enrichment.materiTambahanSlide2.label,
      title: enrichment.materiTambahanSlide2.title,
      content: enrichment.materiTambahanSlide2.content,
    });
  }

  if (enrichment?.materiTambahanSlide3) {
    fullMaterialPoints.push({
      index: fullMaterialPoints.length + 1,
      label: enrichment.materiTambahanSlide3.label,
      title: enrichment.materiTambahanSlide3.title,
      content: enrichment.materiTambahanSlide3.content,
    });
  }

  fullMaterialPoints.push({
    index: fullMaterialPoints.length + 1,
    label: 'Inti Pemahaman Kurikulum Merdeka',
    title: 'Pesan Utama yang Harus Dipegang',
    content: chapter.inti.intiPemahaman,
  });

  return [
    {
      slideNumber: 1,
      stageTag: 'Tahap 1 · Berkesadaran (Mindful)',
      shortTitle: 'Berkesadaran',
      heading: `Berkesadaran (Mindful) — Bab ${chapter.chapterNumber}: ${chapter.title}`,
      subtitle: `Pengantar & Tujuan Belajar · Kelas ${chapter.grade} SMP · Semester ${chapter.semester} · Elemen ${chapter.element}`,
      points: [
        {
          index: 1,
          label: 'Pengantar Materi',
          title: 'Gambaran Umum Bab',
          content: chapter.summary,
        },
        {
          index: 2,
          label: 'Tujuan Pembelajaran',
          title: 'Memahami Tujuan Belajar Hari Ini',
          content: chapter.pendahuluan.tujuan,
        },
        {
          index: 3,
          label: 'Keterlibatan Sadar (Mindful)',
          title: 'Pemantik Kesadaran & Apersepsi',
          content: `${deepLearning.mindfulReflection} (${chapter.pendahuluan.apersepsi})`,
        },
        {
          index: 4,
          label: 'Fokus Pengamatan Awal',
          title: 'Komitmen Menyimak Secara Sadar',
          content: chapter.inti.fokusPengamatan,
        },
      ],
    },
    {
      slideNumber: 2,
      stageTag: 'Tahap 2 · Video Materi',
      shortTitle: 'Video Materi',
      heading: `Video Materi Pembelajaran — ${chapter.title}`,
      subtitle: `Tayangan Visual Kontekstual · Kelas ${chapter.grade} SMP · Elemen ${chapter.element}`,
      isVideoSlide: true,
      videoMeta: {
        title: `Video Pembelajaran: ${chapter.title} (Kelas ${chapter.grade} SMP)`,
        searchQuery: `Pendidikan Pancasila Kelas ${chapter.grade} SMP ${chapter.title} Kurikulum Merdeka`,
        focusObservation: `Sambil menyimak tayangan video, catat 1 peristiwa atau teladan paling berkesan tentang "${chapter.title}" yang dapat langsung kita praktikkan di SMPN 2 BIAU.`,
        scenes: [
          {
            badge: `Bab ${chapter.chapterNumber} · Kelas ${chapter.grade}`,
            heading: chapter.title,
            caption: chapter.summary,
          },
          {
            badge: 'Konsep Utama 1',
            heading: chapter.inti.materiPoin[0].judul,
            caption: chapter.inti.materiPoin[0].uraian,
          },
          {
            badge: 'Konsep Utama 2',
            heading: chapter.inti.materiPoin[1].judul,
            caption: chapter.inti.materiPoin[1].uraian,
          },
          {
            badge: 'Penerapan Nyata Siswa SMP',
            heading: chapter.inti.contohNyata[0].konteks,
            caption: chapter.inti.contohNyata[0].uraian,
          },
          {
            badge: 'Inti Pemahaman Pancasila',
            heading: `Elemen ${chapter.element}`,
            caption: chapter.inti.intiPemahaman,
          },
        ],
      },
      points: [
        {
          index: 1,
          label: 'Fokus Pengamatan Video',
          title: 'Apa yang Perlu Diamati Siswa',
          content: `Amati hubungan antara konsep "${chapter.title}" dengan perilaku nyata pelajar dalam video pembelajaran ini.`,
        },
        {
          index: 2,
          label: 'Pesan Kunci',
          title: 'Inti Pemahaman yang Dikuatkan',
          content: chapter.inti.intiPemahaman,
        },
      ],
    },
    {
      slideNumber: 3,
      stageTag: 'Tahap 3 · Isi Materi Lengkap',
      shortTitle: 'Materi Lengkap',
      heading: `Isi Materi Lengkap — ${chapter.title}`,
      subtitle: `Pendidikan Pancasila Kelas ${chapter.grade} · Kurikulum Merdeka Fase D · Elemen ${chapter.element}`,
      points: fullMaterialPoints,
    },
    {
      slideNumber: 4,
      stageTag: 'Tahap 4 · Bermakna (Meaningful)',
      shortTitle: 'Bermakna',
      heading: `Bermakna (Meaningful) — Contoh Nyata & Studi Kasus`,
      subtitle: `Menghubungkan ${chapter.title} dengan Kehidupan Sehari-hari Siswa SMP`,
      isMeaningfulSlide: true,
      caseStudies,
      points: chapter.inti.contohNyata.map((contoh, idx) => ({
        index: idx + 1,
        label: `Contoh Nyata ${idx + 1}`,
        title: contoh.konteks,
        content: contoh.uraian,
      })),
    },
    {
      slideNumber: 5,
      stageTag: 'Tahap 5 · Menggembirakan (Joyful)',
      shortTitle: 'Menggembirakan',
      heading: `Menggembirakan (Joyful) — Pembelajaran Interaktif & Positif`,
      subtitle: `Menyenangkan, Kolaboratif & Memberikan Pengalaman Belajar Positif · Bab ${chapter.chapterNumber}`,
      isJoyfulSlide: true,
      joyfulActivity: deepLearning.joyfulActivity,
      points: [
        {
          index: 1,
          label: `Aktivitas Interaktif · ${deepLearning.joyfulActivity.format}`,
          title: deepLearning.joyfulActivity.judul,
          content: deepLearning.joyfulActivity.panduan,
          detailPoints: [`Pengalaman positif: ${deepLearning.joyfulActivity.pengalamanPositif}`],
        },
        {
          index: 2,
          label: 'Diskusi Sokratik Ceria',
          title: 'Ayo Berpikir Kritis & Saling Menghargai',
          content: chapter.inti.diskusiSokratik,
        },
        {
          index: 3,
          label: 'Praktik Singkat Kolaboratif',
          title: 'Aksi Kreatif Bersama di Kelas',
          content: chapter.inti.praktikSingkat,
        },
        {
          index: 4,
          label: 'Berbagi Apresiasi Kelas',
          title: 'Presentasi Singkat & Refleksi Positif',
          content: `${chapter.inti.presentasiKelompok} Refleksi positif: ${chapter.penutup.refleksi}`,
        },
      ],
    },
    {
      slideNumber: 6,
      stageTag: 'Tahap 6 · Tugas Proyek (Individu & Kelompok)',
      shortTitle: 'Tugas Proyek',
      heading: `Tugas Proyek Kreatif — ${chapter.title}`,
      subtitle: `Pilihan Proyek Individu & Kelompok (Poster Digital, Presentasi Langsung, Video Tugas) · Kelas ${chapter.grade} SMP`,
      isProjectSlide: true,
      projectTasks: deepLearning.projectTasks,
      points: deepLearning.projectTasks.map((task, idx) => ({
        index: idx + 1,
        label: `Tugas ${task.mode} · ${task.format} (${task.estimasiWaktu})`,
        title: task.judul,
        content: `${task.deskripsi} Target produk: ${task.targetProduk}.`,
        detailPoints: task.langkahKerja,
      })),
    },
  ];
}

export function getChapterById(id: string): ChapterData {
  return CURRICULUM_CHAPTERS.find((c) => c.id === id) ?? CURRICULUM_CHAPTERS[0];
}
