import type { ChapterData } from './curriculum';

export interface ChapterQuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  competencyTag: string;
}

const CHAPTER_QUIZ_BANK: Record<string, ChapterQuizQuestion[]> = {
  'k7-bab1': [
    {
      id: 'k7-b1-q1',
      competencyTag: 'Kronologi Sejarah',
      question:
        'Tokoh yang pertama kali memperkenalkan istilah "Pancasila" dalam pidatonya pada sidang pertama BPUPKI tanggal 1 Juni 1945 adalah...',
      options: ['Moh. Yamin', 'Soepomo', 'Ir. Soekarno', 'Drs. Moh. Hatta'],
      correctIndex: 2,
      explanation:
        'Pada tanggal 1 Juni 1945, Ir. Soekarno menyampaikan pidato gagasan dasar negara dan menamakannya "Pancasila", yang kini diperingati sebagai Hari Lahir Pancasila.',
    },
    {
      id: 'k7-b1-q2',
      competencyTag: 'Panitia Sembilan',
      question:
        'Hasil kesepakatan Panitia Sembilan pada tanggal 22 Juni 1945 yang menjadi rancangan Mukadimah hukum dasar dikenal dengan nama...',
      options: [
        'Proklamasi Kemerdekaan',
        'Piagam Jakarta (Jakarta Charter)',
        'Dekrit Presiden',
        'Sumpah Pemuda',
      ],
      correctIndex: 1,
      explanation:
        'Panitia Sembilan berhasil merumuskan Piagam Jakarta (Jakarta Charter) pada 22 Juni 1945 sebagai kompromi luhur antara golongan nasionalis dan golongan agamis.',
    },
    {
      id: 'k7-b1-q3',
      competencyTag: 'Penetapan Pancasila',
      question:
        'Mengapa pada sidang PPKI tanggal 18 Agustus 1945 rumusan sila pertama diubah menjadi "Ketuhanan Yang Maha Esa"?',
      options: [
        'Agar teks pembukaan menjadi lebih singkat',
        'Karena desakan dari pemerintah Jepang',
        'Demi menjaga persatuan dan keutuhan seluruh bangsa Indonesia yang beragam',
        'Untuk menyesuaikan dengan konstitusi negara lain',
      ],
      correctIndex: 2,
      explanation:
        'Para pendiri bangsa menunjukkan kebesaran jiwa dengan menyepakati "Ketuhanan Yang Maha Esa" demi merangkul seluruh wilayah dan keyakinan agar Indonesia tetap bersatu.',
    },
    {
      id: 'k7-b1-q4',
      competencyTag: 'Penerapan Nilai',
      question:
        'Sikap teladan para pendiri bangsa saat merumuskan Pancasila yang paling tepat diterapkan ketika bermusyawarah memilih ketua kelas adalah...',
      options: [
        'Memaksakan calon pilihan sendiri agar langsung menang',
        'Menghargai pendapat teman yang berbeda dan menerima hasil mufakat dengan lapang dada',
        'Keluar dari kelas jika usulan pribadi tidak disetujui',
        'Membiarkan teman lain saja yang memutuskan tanpa ikut berpartisipasi',
      ],
      correctIndex: 1,
      explanation:
        'Semangat musyawarah mufakat, saling menghargai, dan mendahulukan kepentingan bersama adalah warisan utama para pendiri bangsa.',
    },
  ],

  'k7-bab2': [
    {
      id: 'k7-b2-q1',
      competencyTag: 'Macam-Macam Norma',
      question:
        'Norma yang bersumber dari lembaga negara yang berwenang dan memiliki sanksi tegas, nyata, serta bersifat memaksa adalah...',
      options: ['Norma Agama', 'Norma Kesusilaan', 'Norma Kesopanan', 'Norma Hukum'],
      correctIndex: 3,
      explanation:
        'Norma hukum dibuat oleh lembaga negara berwenang (misalnya DPR bersama Presiden) dan disertai sanksi tegas serta memaksa seperti denda atau pidana.',
    },
    {
      id: 'k7-b2-q2',
      competencyTag: 'Norma Kesusilaan',
      question:
        'Ketika seorang siswa tetap jujur tidak menyontek saat ujian meskipun guru sedang tidak mengawasi, norma yang sedang bekerja dalam dirinya adalah...',
      options: ['Norma Kesusilaan', 'Norma Hukum', 'Norma Adat', 'Norma Lalu Lintas'],
      correctIndex: 0,
      explanation:
        'Norma kesusilaan bersumber dari hati nurani manusia sendiri. Sanksinya berupa rasa bersalah atau penyesalan batin apabila melanggar.',
    },
    {
      id: 'k7-b2-q3',
      competencyTag: 'Kedudukan UUD 1945',
      question:
        'Kedudukan UUD NRI Tahun 1945 dalam sistem peraturan perundang-undangan di Indonesia adalah sebagai...',
      options: [
        'Peraturan tambahan yang berlaku sementara',
        'Hukum dasar tertulis tertinggi yang menjadi acuan seluruh peraturan di bawahnya',
        'Tata tertib khusus untuk lembaga eksekutif saja',
        'Peraturan daerah tingkat provinsi',
      ],
      correctIndex: 1,
      explanation:
        'UUD NRI Tahun 1945 adalah konstitusi dan hukum dasar tertulis tertinggi di Indonesia; semua peraturan di bawahnya tidak boleh bertentangan dengannya.',
    },
    {
      id: 'k7-b2-q4',
      competencyTag: 'Penerapan Norma Digital',
      question:
        'Contoh penerapan norma kesopanan sekaligus norma hukum di ruang digital bagi pelajar SMP adalah...',
      options: [
        'Menyebarkan rumor teman di grup kelas agar ramai',
        'Menggunakan bahasa santun, tidak melakukan perundungan siber, dan menyaring informasi sebelum dibagikan',
        'Mengambil foto teman tanpa izin lalu dijadikan bahan ejekan',
        'Mengomentari unggahan orang lain dengan kata-kata kasar',
      ],
      correctIndex: 1,
      explanation:
        'Berbahasa santun mencerminkan norma kesopanan, sedangkan menjauhi hoaks dan perundungan siber mematuhi norma hukum (UU ITE).',
    },
  ],

  'k7-bab3': [
    {
      id: 'k7-b3-q1',
      competencyTag: 'Konsep NKRI',
      question:
        'Ketentuan bahwa "Negara Indonesia ialah Negara Kesatuan, yang berbentuk Republik" tercantum dalam UUD NRI Tahun 1945 pada...',
      options: ['Pasal 1 Ayat (1)', 'Pasal 27 Ayat (1)', 'Pasal 29 Ayat (2)', 'Pasal 33 Ayat (3)'],
      correctIndex: 0,
      explanation:
        'Pasal 1 Ayat (1) UUD NRI Tahun 1945 secara tegas menetapkan bentuk negara kesatuan dan bentuk pemerintahan republik.',
    },
    {
      id: 'k7-b3-q2',
      competencyTag: 'Karakteristik Daerah',
      question:
        'Perbedaan kondisi geografis antara daerah pesisir, dataran rendah, dan pegunungan di Indonesia berdampak positif berupa...',
      options: [
        'Terputusnya hubungan antarprovinsi',
        'Keberagaman mata pencaharian, hasil bumi, dan kekayaan budaya daerah yang saling melengkapi',
        'Persaingan tidak sehat antarwilayah',
        'Keseragaman adat istiadat di seluruh pulau',
      ],
      correctIndex: 1,
      explanation:
        'Karakteristik geografis setiap daerah melahirkan keragaman sumber daya alam dan kearifan lokal yang saling melengkapi dalam bingkai NKRI.',
    },
    {
      id: 'k7-b3-q3',
      competencyTag: 'Batas Wilayah',
      question:
        'Peristiwa bersejarah yang menegaskan bahwa laut di antara pulau-pulau Indonesia bukan pemisah melainkan pemersatu wilayah NKRI adalah...',
      options: ['Deklarasi Djuanda 1957', 'Perjanjian Linggarjati', 'Konferensi Meja Bundar', 'Supersemar'],
      correctIndex: 0,
      explanation:
        'Deklarasi Djuanda pada 13 Desember 1957 menegaskan konsep Negara Kepulauan (Wawasan Nusantara) sehingga lautan menjadi penghubung antar-pulau.',
    },
    {
      id: 'k7-b3-q4',
      competencyTag: 'Cinta Tanah Air',
      question:
        'Sikap pelajar SMP dalam menjaga persatuan sekaligus menghargai karakteristik daerahnya sendiri adalah...',
      options: [
        'Menganggap daerah sendiri jauh lebih unggul dari daerah lain',
        'Mengenal budaya lokal seperti adat daerah sendiri sambil menghormati keunikan daerah lain di Indonesia',
        'Melupakan bahasa daerah karena dianggap kuno',
        'Hanya mau berteman dengan siswa yang berasal dari kecamatan yang sama',
      ],
      correctIndex: 1,
      explanation:
        'Bangga pada kearifan lokal sendiri tanpa merendahkan daerah lain merupakan wujud nyata menjaga kesatuan Indonesia.',
    },
  ],

  'k7-bab4': [
    {
      id: 'k7-b4-q1',
      competencyTag: 'Semboyan Bangsa',
      question:
        'Makna semboyan "Bhinneka Tunggal Ika" yang terdapat pada pita burung Garuda Pancasila adalah...',
      options: [
        'Bersatu kita teguh bercerai kita runtuh',
        'Berbeda-beda tetapi tetap satu jua',
        'Satu nusa satu bahasa satu bangsa',
        'Keadilan sosial bagi seluruh rakyat',
      ],
      correctIndex: 1,
      explanation:
        'Bhinneka Tunggal Ika berarti "berbeda-beda tetapi tetap satu jua", menegaskan persatuan bangsa di tengah keragaman suku, agama, ras, dan antargolongan.',
    },
    {
      id: 'k7-b4-q2',
      competencyTag: 'Toleransi',
      question:
        'Contoh perilaku toleransi beragama yang benar di lingkungan sekolah adalah...',
      options: [
        'Mengganggu teman yang sedang melaksanakan ibadahnya',
        'Menghormati teman yang sedang beribadah dan tetap bekerja sama dalam kegiatan belajar',
        'Membeda-bedakan kelompok piket berdasarkan agama',
        'Mencampuradukkan ajaran semua agama',
      ],
      correctIndex: 1,
      explanation:
        'Toleransi berarti memberi ruang dan menghormati keyakinan orang lain sambil menjalin kerja sama yang rukun dalam kehidupan sosial.',
    },
    {
      id: 'k7-b4-q3',
      competencyTag: 'Kesetaraan Gender',
      question:
        'Penerapan nilai kesetaraan gender dalam kegiatan organisasi kelas atau OSIS ditunjukkan melalui...',
      options: [
        'Siswa laki-laki dan perempuan memperoleh kesempatan yang adil untuk memimpin dan berkontribusi',
        'Hanya siswa laki-laki yang boleh menjadi ketua kelompok',
        'Siswa perempuan tidak diperbolehkan ikut lomba sains atau olahraga',
        'Tugas kebersihan kelas hanya dibebankan kepada satu gender saja',
      ],
      correctIndex: 0,
      explanation:
        'Kesetaraan gender memastikan setiap peserta didik memiliki hak, kesempatan, dan penghargaan yang adil sesuai kemampuan dan tanggung jawabnya.',
    },
    {
      id: 'k7-b4-q4',
      competencyTag: 'Anti-Diskriminasi',
      question:
        'Sikap yang harus dihindari karena dapat merusak persatuan dalam kebinekaan Indonesia adalah...',
      options: [
        'Gotong royong lintas suku',
        'Etnosentrisme (menganggap suku sendiri paling hebat dan merendahkan suku lain)',
        'Mempelajari tarian tradisional dari provinsi lain',
        'Saling membantu ketika ada teman terkena musibah',
      ],
      correctIndex: 1,
      explanation:
        'Etnosentrisme dan sikap diskriminatif memicu perpecahan, sehingga harus diganti dengan sikap inklusif dan saling menghormati.',
    },
  ],

  'k7-bab5': [
    {
      id: 'k7-b5-q1',
      competencyTag: 'Budaya Lokal',
      question:
        'Salah satu cara nyata pelajar SMP melestarikan budaya lokal di era modern adalah...',
      options: [
        'Mempelajari kesenian, lagu daerah, atau bahasa daerah lalu mempromosikannya secara positif',
        'Malu menggunakan busana adat saat peringatan hari besar sekolah',
        'Hanya mengagumi budaya asing dan meninggalkan tradisi sendiri',
        'Menganggap makanan tradisional tidak cocok untuk generasi muda',
      ],
      correctIndex: 0,
      explanation:
        'Mengenal, mempraktikkan, dan memperkenalkan budaya lokal secara kreatif menjaga warisan leluhur agar tetap hidup di generasi muda.',
    },
    {
      id: 'k7-b5-q2',
      competencyTag: 'Lingkungan Sekitar',
      question:
        'Tindakan sederhana di sekolah yang mencerminkan kepedulian terhadap kelestarian lingkungan adalah...',
      options: [
        'Membuang botol plastik di kolong meja kelas',
        'Memilah sampah organik dan anorganik serta membawa botol minum pakai ulang (tumbler)',
        'Membiarkan keran air di kamar mandi terbuka',
        'Menyalakan lampu dan kipas kelas saat ruangan kosong',
      ],
      correctIndex: 1,
      explanation:
        'Pengurangan plastik sekali pakai dan pemilahan sampah membantu menjaga kebersihan lingkungan sekolah dan bumi secara berkelanjutan.',
    },
    {
      id: 'k7-b5-q3',
      competencyTag: 'Produk Lokal',
      question:
        'Mengapa menggunakan produk makanan dan kerajinan buatan warga daerah sendiri sangat bermanfaat?',
      options: [
        'Karena membuat kita tidak perlu belajar ilmu pengetahuan',
        'Menggerakkan ekonomi masyarakat lokal sekaligus melestarikan keahlian tradisional daerah',
        'Agar produk daerah lain tidak boleh masuk',
        'Hanya untuk mengikuti tren sesaat',
      ],
      correctIndex: 1,
      explanation:
        'Mencintai produk lokal memberdayakan UMKM daerah, meningkatkan kesejahteraan masyarakat sekitar, dan mempertahankan identitas budaya.',
    },
    {
      id: 'k7-b5-q4',
      competencyTag: 'Kearifan Lokal',
      question:
        'Kearifan lokal masyarakat Indonesia dalam menjaga alam umumnya mengajarkan prinsip...',
      options: [
        'Mengambil sumber daya alam sebanyak-banyaknya tanpa batas',
        'Hidup selaras dengan alam dan memanfaatkannya secara bijak untuk generasi mendatang',
        'Menebang hutan tanpa melakukan penanaman kembali',
        'Mengabaikan kebersihan sungai dan pantai',
      ],
      correctIndex: 1,
      explanation:
        'Kearifan lokal menekankan keseimbangan antara pemanfaatan alam dan pelestariannya agar tetap lestari bagi anak cucu.',
    },
  ],

  'k7-bab6': [
    {
      id: 'k7-b6-q1',
      competencyTag: 'Makna Gotong Royong',
      question:
        'Nilai utama yang terkandung dalam budaya gotong royong masyarakat Indonesia adalah...',
      options: [
        'Mengharapkan imbalan uang dari setiap bantuan',
        'Kebersamaan, sukarela, tolong-menolong, dan mengutamakan kepentingan bersama',
        'Bekerja sendiri agar mendapat pujian paling besar',
        'Menyerahkan pekerjaan berat hanya kepada satu orang',
      ],
      correctIndex: 1,
      explanation:
        'Gotong royong adalah kerja bersama secara sukarela dan bahu-membahu demi mencapai tujuan bersama yang meringankan beban semua pihak.',
    },
    {
      id: 'k7-b6-q2',
      competencyTag: 'Kerja Sama di Sekolah',
      question:
        'Bentuk kerja sama yang SALAH dan tidak boleh dilakukan oleh peserta didik di sekolah adalah...',
      options: [
        'Bekerja sama membersihkan taman kelas saat kerja bakti',
        'Bekerja sama berdiskusi memecahkan soal latihan kelompok',
        'Bekerja sama saling memberi contekan saat ulangan harian',
        'Bekerja sama mengumpulkan donasi untuk teman yang sakit',
      ],
      correctIndex: 2,
      explanation:
        'Kerja sama harus dilandasi kejujuran dan tujuan baik; menyontek saat ujian melanggar integritas dan merugikan perkembangan diri sendiri.',
    },
    {
      id: 'k7-b6-q3',
      competencyTag: 'Karakter Kerja Tim',
      question:
        'Agar kerja kelompok di kelas berjalan lancar dan adil, langkah pertama yang paling tepat dilakukan adalah...',
      options: [
        'Membagi peran dan tugas secara jelas sesuai kesepakatan bersama semua anggota',
        'Membiarkan ketua kelompok mengerjakan semuanya sendirian',
        'Menunda pekerjaan sampai satu menit sebelum dikumpulkan',
        'Menolak ide teman tanpa mendengarkannya terlebih dahulu',
      ],
      correctIndex: 0,
      explanation:
        'Pembagian peran yang jelas, komunikasi terbuka, dan rasa tanggung jawab membuat kolaborasi kelompok efektif dan menyenangkan.',
    },
    {
      id: 'k7-b6-q4',
      competencyTag: 'Revolusi Mental',
      question:
        'Pelaksanaan gotong royong secara rutin di lingkungan sekolah dan masyarakat akan menumbuhkan...',
      options: [
        'Sikap individualistis dan acuh tak acuh',
        'Rasa persaudaraan, kepedulian sosial, dan persatuan yang kuat',
        'Persaingan tidak sehat antarwarga kelas',
        'Ketergantungan tanpa mau berusaha',
      ],
      correctIndex: 1,
      explanation:
        'Gotong royong mempererat silaturahmi, menumbuhkan empati sosial, dan memperkuat persatuan bangsa.',
    },
  ],

  'k8-bab1': [
    {
      id: 'k8-b1-q1',
      competencyTag: 'Kedudukan Pancasila',
      question:
        'Sebagai dasar negara, Pancasila memiliki fungsi utama bagi penyelenggaraan Negara Kesatuan Republik Indonesia, yaitu...',
      options: [
        'Menjadi sumber dari segala sumber hukum dan fondasi penyelenggaraan negara',
        'Menjadi pedoman khusus bagi organisasi pelajar saja',
        'Menggantikan seluruh peraturan daerah di Indonesia',
        'Menjadi semboyan yang hanya dibaca saat upacara',
      ],
      correctIndex: 0,
      explanation:
        'Pancasila sebagai dasar negara berarti seluruh aturan hukum dan kebijakan pemerintahan harus bersumber serta tidak boleh bertentangan dengan nilai Pancasila.',
    },
    {
      id: 'k8-b1-q2',
      competencyTag: 'Pandangan Hidup',
      question:
        'Fungsi Pancasila sebagai pandangan hidup bangsa (way of life) tampak dalam kehidupan sehari-hari ketika warga negara...',
      options: [
        'Menjadikan lima sila Pancasila sebagai pedoman bersikap, bertutur kata, dan mengambil keputusan',
        'Hanya menghafal urutan sila tanpa mengamalkannya',
        'Menggunakan nilai Pancasila hanya saat berada di gedung pemerintahan',
        'Menghindari kerja sama dengan warga yang berbeda latar belakang',
      ],
      correctIndex: 0,
      explanation:
        'Sebagai pandangan hidup bangsa, Pancasila menjadi kompas moral yang menuntun perilaku setiap warga negara dalam keluarga, sekolah, dan masyarakat.',
    },
    {
      id: 'k8-b1-q3',
      competencyTag: 'Ideologi Terbuka',
      question:
        'Pancasila disebut sebagai ideologi terbuka karena...',
      options: [
        'Nilai dasarnya dapat diganti kapan saja mengikuti tren luar negeri',
        'Nilai dasarnya tetap, tetapi penjabarannya mampu menyesuaikan perkembangan zaman secara dinamis',
        'Tidak memiliki nilai tetap dalam kehidupan berbangsa',
        'Bebas dicampur dengan ideologi yang bertentangan dengan UUD 1945',
      ],
      correctIndex: 1,
      explanation:
        'Ideologi terbuka mempertahankan nilai dasar Pancasila (Ketuhanan, Kemanusiaan, Persatuan, Kerakyatan, Keadilan) sambil luwes menjawab tantangan zaman seperti era digital.',
    },
    {
      id: 'k8-b1-q4',
      competencyTag: 'Pengamalan Sila',
      question:
        'Bersikap adil kepada teman, tidak boros, serta menghargai hasil karya orang lain merupakan pengamalan Pancasila khususnya sila...',
      options: ['Sila Pertama', 'Sila Kedua', 'Sila Ketiga', 'Sila Kelima'],
      correctIndex: 3,
      explanation:
        'Sila Kelima ("Keadilan Sosial bagi Seluruh Rakyat Indonesia") mengajarkan sikap adil, hemat, kerja keras, dan menghargai karya orang lain.',
    },
  ],

  'k8-bab2': [
    {
      id: 'k8-b2-q1',
      competencyTag: 'Pembukaan UUD 1945',
      question:
        'Tujuan Negara Kesatuan Republik Indonesia serta rumusan dasar negara Pancasila secara sah tercantum pada Pembukaan UUD NRI Tahun 1945 alinea...',
      options: ['Alinea Pertama', 'Alinea Kedua', 'Alinea Ketiga', 'Alinea Keempat'],
      correctIndex: 3,
      explanation:
        'Alinea Keempat Pembukaan UUD NRI Tahun 1945 memuat tujuan negara, ketentuan penyusunan UUD, bentuk negara republik berkedaulatan rakyat, serta lima sila Pancasila.',
    },
    {
      id: 'k8-b2-q2',
      competencyTag: 'Sifat Konstitusi',
      question:
        'Mengapa Pembukaan UUD NRI Tahun 1945 tidak boleh diubah oleh siapa pun termasuk MPR?',
      options: [
        'Karena bahasanya terlalu panjang untuk ditulis ulang',
        'Karena mengubah Pembukaan berarti membubarkan negara proklamasi 17 Agustus 1945',
        'Karena tidak memiliki hubungan dengan batang tubuh UUD',
        'Karena hanya berlaku pada masa kemerdekaan saja',
      ],
      correctIndex: 1,
      explanation:
        'Pembukaan UUD NRI Tahun 1945 memuat kaidah fundamental negara (staatsfundamentalnorm), sehingga mengubahnya sama artinya mengubah jati diri negara proklamasi.',
    },
    {
      id: 'k8-b2-q3',
      competencyTag: 'Fungsi UUD 1945',
      question:
        'Salah satu fungsi penting UUD NRI Tahun 1945 sebagai alat kontrol adalah...',
      options: [
        'Menguji apakah aturan hukum yang lebih rendah sudah sesuai dengan ketentuan UUD NRI Tahun 1945',
        'Mengatur jadwal pelajaran di setiap sekolah',
        'Menentukan jenis seragam olahraga siswa',
        'Membatasi hak warga negara untuk belajar',
      ],
      correctIndex: 0,
      explanation:
        'Sebagai alat kontrol, UUD NRI Tahun 1945 menjadi batu uji kesesuaian seluruh peraturan perundang-undangan yang berada di bawahnya.',
    },
    {
      id: 'k8-b2-q4',
      competencyTag: 'Sikap Konstitusional',
      question:
        'Perilaku pelajar SMP yang mencerminkan kepatuhan terhadap semangat UUD NRI Tahun 1945 di sekolah adalah...',
      options: [
        'Mematuhi tata tertib sekolah dengan kesadaran sendiri dan menghargai hak belajar teman',
        'Hanya disiplin ketika ada guru piket di depan kelas',
        'Mengabaikan kesepakatan kelas karena merasa tidak setuju',
        'Merusak fasilitas sekolah yang digunakan bersama',
      ],
      correctIndex: 0,
      explanation:
        'Kesadaran mematuhi aturan bersama dan menghormati hak sesama siswa melatih budaya sadar konstitusi sejak bangku SMP.',
    },
  ],

  'k8-bab3': [
    {
      id: 'k8-b3-q1',
      competencyTag: 'Hierarki Peraturan',
      question:
        'Berdasarkan UU No. 12 Tahun 2011, urutan peraturan perundang-undangan yang tepat dari tingkat paling tinggi adalah...',
      options: [
        'UU → UUD 1945 → Tap MPR → Peraturan Daerah',
        'UUD NRI Tahun 1945 → Ketetapan MPR → UU/Perppu → Peraturan Pemerintah',
        'Peraturan Presiden → Peraturan Pemerintah → UU → UUD 1945',
        'Peraturan Daerah → Peraturan Presiden → Ketetapan MPR → UUD 1945',
      ],
      correctIndex: 1,
      explanation:
        'Hierarki peraturan dimulai dari UUD NRI Tahun 1945, Tap MPR, UU/Perppu, PP, Perpres, Perda Provinsi, hingga Perda Kabupaten/Kota.',
    },
    {
      id: 'k8-b3-q2',
      competencyTag: 'Asas Hukum',
      question:
        'Makna asas "Lex Superior Derogat Legi Inferiori" dalam tata urutan peraturan perundang-undangan adalah...',
      options: [
        'Peraturan yang lebih rendah tidak boleh bertentangan dengan peraturan yang lebih tinggi',
        'Peraturan daerah lebih tinggi kedudukannya daripada undang-undang',
        'Setiap daerah bebas membuat aturan yang bertentangan dengan UUD 1945',
        'Peraturan lama selalu mengalahkan peraturan baru',
      ],
      correctIndex: 0,
      explanation:
        'Asas tersebut menegaskan bahwa peraturan yang lebih tinggi mengesampingkan peraturan di bawahnya apabila terjadi pertentangan.',
    },
    {
      id: 'k8-b3-q3',
      competencyTag: 'Lembaga Pembentuk UU',
      question:
        'Undang-Undang (UU) di Indonesia dibentuk melalui pembahasan dan persetujuan bersama antara...',
      options: [
        'Mahkamah Agung dan Mahkamah Konstitusi',
        'DPR bersama Presiden',
        'BPK bersama Gubernur',
        'Komisi Yudisial bersama Bupati',
      ],
      correctIndex: 1,
      explanation:
        'Sesuai UUD NRI Tahun 1945 Pasal 20, setiap Rancangan Undang-Undang dibahas oleh DPR dan Presiden untuk mendapat persetujuan bersama.',
    },
    {
      id: 'k8-b3-q4',
      competencyTag: 'Budaya Taat Hukum',
      question:
        'Salah satu contoh penerapan budaya taat hukum bagi remaja usia SMP di lingkungan masyarakat adalah...',
      options: [
        'Mengendarai sepeda motor di jalan raya meski belum cukup umur dan belum memiliki SIM',
        'Memakai helm saat dibonceng, tertib menyeberang, dan mematuhi rambu lalu lintas',
        'Mencoret-coret fasilitas umum di lingkungan sekitar',
        'Menerobos antrean layanan umum',
      ],
      correctIndex: 1,
      explanation:
        'Ketaatan pada aturan lalu lintas dan ketertiban umum melindungi keselamatan diri sendiri maupun orang lain.',
    },
  ],

  'k8-bab4': [
    {
      id: 'k8-b4-q1',
      competencyTag: 'Identitas Budaya',
      question:
        'Kebudayaan nasional Indonesia sebagaimana diamanatkan UUD NRI Tahun 1945 dibangun dan diperkaya oleh...',
      options: [
        'Puncak-puncak kebudayaan daerah yang tersebar di seluruh Nusantara',
        'Satu budaya daerah tertentu saja',
        'Penghapusan seluruh adat istiadat tradisional',
        'Peniruan budaya asing secara keseluruhan',
      ],
      correctIndex: 0,
      explanation:
        'Budaya nasional Indonesia berakar dari kekayaan puncak budaya daerah-daerah di Nusantara yang bersatu dalam Bhinneka Tunggal Ika.',
    },
    {
      id: 'k8-b4-q2',
      competencyTag: 'Pelestarian Kreatif',
      question:
        'Cara kreatif pelajar SMP memanfaatkan teknologi digital untuk melestarikan budaya bangsa adalah...',
      options: [
        'Membuat konten video edukatif tentang tarian, lagu, atau kuliner khas daerah sendiri',
        'Mengejek logat bahasa daerah teman di media sosial',
        'Mengganti seluruh tradisi lokal dengan gaya hidup konsumtif',
        'Menyebarkan informasi keliru mengenai adat daerah lain',
      ],
      correctIndex: 0,
      explanation:
        'Teknologi digital menjadi jembatan ampuh bagi generasi muda untuk memperkenalkan seni, bahasa, dan tradisi daerah ke khalayak luas.',
    },
    {
      id: 'k8-b4-q3',
      competencyTag: 'Filter Budaya',
      question:
        'Sikap paling bijak menghadapi arus budaya global agar jati diri bangsa Indonesia tetap terjaga adalah...',
      options: [
        'Menolak seluruh kemajuan ilmu pengetahuan dan teknologi dari luar',
        'Menerima seluruh budaya asing tanpa menyaringnya',
        'Bersikap selektif dengan mengambil hal positif dan menyaringnya menggunakan nilai Pancasila',
        'Menghentikan seluruh kegiatan ekstrakurikuler seni tradisional',
      ],
      correctIndex: 2,
      explanation:
        'Pancasila berperan sebagai penyaring (filter) budaya agar kita dapat maju bersama perkembangan global tanpa kehilangan kepribadian bangsa.',
    },
    {
      id: 'k8-b4-q4',
      competencyTag: 'Warisan Dunia',
      question:
        'Manakah di antara berikut ini yang termasuk warisan budaya Indonesia yang telah diakui UNESCO?',
      options: [
        'Batik, Angklung, Wayang, dan Pencak Silat',
        'Origami dan Kimono',
        'Tango dan Flamenco',
        'Hanbok dan Taekwondo',
      ],
      correctIndex: 0,
      explanation:
        'Batik, Wayang, Angklung, Tari Saman, Pinisi, Pencak Silat, hingga Gamelan adalah sebagian warisan budaya takbenda Indonesia yang diakui UNESCO.',
    },
  ],

  'k8-bab5': [
    {
      id: 'k8-b5-q1',
      competencyTag: 'Kebangkitan Nasional',
      question:
        'Berdirinya organisasi Budi Utomo pada 20 Mei 1908 menandai lahirnya era Kebangkitan Nasional karena...',
      options: [
        'Perjuangan mulai beralih dari perlawanan kedaerahan menjadi perjuangan modern berbasis organisasi dan pendidikan',
        'Indonesia langsung merdeka pada tahun 1908',
        'Perjuangan hanya dilakukan oleh golongan bangsawan saja',
        'Semua negara penjajah langsung meninggalkan Nusantara',
      ],
      correctIndex: 0,
      explanation:
        'Budi Utomo mempelopori perjuangan terorganisir melalui pendidikan dan persatuan nasional, yang diperingati setiap 20 Mei sebagai Hari Kebangkitan Nasional.',
    },
    {
      id: 'k8-b5-q2',
      competencyTag: 'Sumpah Pemuda',
      question:
        'Tiga pilar persatuan yang diikrarkan dalam Sumpah Pemuda 28 Oktober 1928 meliputi...',
      options: [
        'Satu partai, satu ekonomi, dan satu budaya seragam',
        'Bertumpah darah satu Indonesia, berbangsa satu Indonesia, dan menjunjung bahasa persatuan Bahasa Indonesia',
        'Satu adat istiadat untuk seluruh wilayah Nusantara',
        'Satu agama dan satu daerah asal',
      ],
      correctIndex: 1,
      explanation:
        'Sumpah Pemuda menyatukan tekad pemuda lintas daerah dalam satu tanah air, satu bangsa, dan bahasa persatuan Bahasa Indonesia.',
    },
    {
      id: 'k8-b5-q3',
      competencyTag: 'Ancaman Persatuan',
      question:
        'Tindakan yang berpotensi memecah belah keutuhan bangsa di lingkungan sekolah maupun media sosial adalah...',
      options: [
        'Menyebarkan ujaran kebencian bernuansa SARA dan berita bohong (hoaks)',
        'Mengikuti upacara bendera dengan khidmat',
        'Berpartisipasi dalam lomba antarkelas secara sportif',
        'Menghargai perbedaan pendapat saat rapat OSIS',
      ],
      correctIndex: 0,
      explanation:
        'Hoaks dan ujaran kebencian SARA memicu konflik sosial serta mengikis rasa persaudaraan sesama anak bangsa.',
    },
    {
      id: 'k8-b5-q4',
      competencyTag: 'Peran Pelajar',
      question:
        'Wujud nyata merawat keutuhan bangsa yang paling relevan dilakukan pelajar SMP masa kini adalah...',
      options: [
        'Belajar sungguh-sungguh, berprestasi, menjauhi tawuran/perundungan, dan menjaga kerukunan',
        'Membuat kelompok eksklusif yang menolak siswa baru',
        'Mengabaikan pelajaran sejarah perjuangan bangsa',
        'Berdebat kasar di media sosial setiap hari',
      ],
      correctIndex: 0,
      explanation:
        'Merawat keutuhan bangsa dimulai dari kelas: menciptakan sekolah yang aman, rukun, bebas perundungan, dan penuh prestasi.',
    },
  ],

  'k8-bab6': [
    {
      id: 'k8-b6-q1',
      competencyTag: 'Literasi Digital',
      question:
        'Langkah paling tepat saat menerima pesan berantai yang heboh di grup WhatsApp sebelum meneruskannya adalah...',
      options: [
        'Langsung meneruskan ke semua grup agar menjadi yang paling cepat',
        'Memeriksa kebenaran sumber berita terlebih dahulu (saring sebelum sharing)',
        'Menambahkan komentar provokatif agar semakin menarik',
        'Mempercayainya begitu saja karena dikirim oleh teman',
      ],
      correctIndex: 1,
      explanation:
        'Prinsip "Saring sebelum Sharing" mencegah penyebaran hoaks dan fitnah yang dapat merugikan orang lain maupun ketenangan masyarakat.',
    },
    {
      id: 'k8-b6-q2',
      competencyTag: 'Jejak Digital',
      question:
        'Mengapa kita harus berhati-hati menjaga kesantunan dan data pribadi saat bermedia sosial?',
      options: [
        'Karena jejak digital sulit dihapus sepenuhnya dan dapat memengaruhi reputasi serta keamanan diri di masa depan',
        'Karena komentar di internet otomatis hilang dalam satu jam',
        'Karena hukum negara tidak berlaku di dunia maya',
        'Karena media sosial hanya bisa dilihat oleh diri sendiri',
      ],
      correctIndex: 0,
      explanation:
        'Setiap unggahan dan komentar meninggalkan jejak digital permanen; menjaga etika serta privasi melindungi masa depan dan keamanan kita.',
    },
    {
      id: 'k8-b6-q3',
      competencyTag: 'Anti-Cyberbullying',
      question:
        'Apabila melihat teman sekelas menjadi korban perundungan siber (cyberbullying) di media sosial, sikap berlandaskan sila kedua Pancasila adalah...',
      options: [
        'Ikut menertawakan dan membagikan tangkapan layarnya',
        'Membela dengan cara santun, memberi dukungan kepada korban, serta melaporkan kepada guru atau orang tua',
        'Diam saja karena merasa bukan urusan pribadi',
        'Membalas dengan hinaan yang lebih kasar',
      ],
      correctIndex: 1,
      explanation:
        'Kemanusiaan yang adil dan beradab mendorong kita berempati, melindungi korban perundungan, dan melaporkannya kepada pihak yang berwenang.',
    },
    {
      id: 'k8-b6-q4',
      competencyTag: 'Keamanan Data',
      question:
        'Informasi pribadi yang TIDAK BOLEH dibagikan secara sembarangan di ruang publik media sosial meliputi...',
      options: [
        'Hobi membaca buku cerita',
        'Kata sandi akun, kode OTP, alamat rumah lengkap, dan nomor kartu identitas',
        'Poster ajakan menjaga kebersihan sekolah',
        'Karya puisi buatan sendiri untuk lomba',
      ],
      correctIndex: 1,
      explanation:
        'Kode OTP, kata sandi, dan data identitas sangat rawan disalahgunakan untuk penipuan atau pencurian akun.',
    },
  ],

  'k9-bab1': [
    {
      id: 'k9-bab1-q1',
      competencyTag: 'Hubungan 4 Konsensus',
      question:
        'Hubungan erat antara Pancasila dan UUD NRI Tahun 1945 dapat digambarkan secara tepat sebagai...',
      options: [
        'Pancasila adalah dasar filosofis/jiwa negara, sedangkan UUD NRI Tahun 1945 adalah penjabaran konstitusionalnya dalam aturan hukum',
        'Keduanya berdiri sendiri tanpa keterkaitan hukum',
        'UUD NRI Tahun 1945 lebih tinggi daripada nilai-nilai Pancasila',
        'Pancasila hanya berlaku di luar ketentuan UUD NRI Tahun 1945',
      ],
      correctIndex: 0,
      explanation:
        'Pancasila menjadi ruh dan sumber nilai, sementara pasal-pasal UUD NRI Tahun 1945 menerjemahkan nilai tersebut ke dalam norma konstitusi negara.',
    },
    {
      id: 'k9-bab1-q2',
      competencyTag: 'Bhinneka & NKRI',
      question:
        'Peran semboyan Bhinneka Tunggal Ika terhadap keutuhan Negara Kesatuan Republik Indonesia (NKRI) adalah...',
      options: [
        'Menghilangkan semua perbedaan budaya daerah',
        'Menjadi pengikat persatuan yang menghargai keberagaman agar tidak terjadi perpecahan bangsa',
        'Memisahkan wilayah berdasarkan kesamaan suku',
        'Mengutamakan satu golongan di atas golongan lain',
      ],
      correctIndex: 1,
      explanation:
        'Bhinneka Tunggal Ika merawat harmoni dalam keberagaman sehingga seluruh komponen bangsa bersatu menjaga NKRI.',
    },
    {
      id: 'k9-bab1-q3',
      competencyTag: 'Pembukaan UUD 1945',
      question:
        'Empat Pokok Pikiran Pembukaan UUD NRI Tahun 1945 pada hakikatnya merupakan pancaran langsung dari...',
      options: [
        'Peraturan daerah provinsi',
        'Nilai-nilai luhur lima sila Pancasila',
        'Kesepakatan perdagangan internasional',
        'Kebijakan pemerintah sementara',
      ],
      correctIndex: 1,
      explanation:
        'Pokok pikiran Persatuan, Keadilan Sosial, Kedaulatan Rakyat, serta Ketuhanan dan Kemanusiaan memancarkan kelima sila Pancasila.',
    },
    {
      id: 'k9-bab1-q4',
      competencyTag: 'Aplikasi Konsensus',
      question:
        'Contoh sikap siswa kelas 9 yang memadukan semangat Pancasila, UUD 1945, Bhinneka Tunggal Ika, dan NKRI sekaligus adalah...',
      options: [
        'Bekerja sama dalam proyek sekolah lintas latar belakang dengan mematuhi aturan bersama dan menghormati perbedaan',
        'Menolak hasil keputusan musyawarah OSIS karena berbeda pilihan',
        'Mengutamakan kepentingan kelompok sendiri saat kegiatan sekolah',
        'Bersikap apatis terhadap masalah kebersihan lingkungan sekolah',
      ],
      correctIndex: 0,
      explanation:
        'Kerja sama inklusif, taat aturan, dan saling menghormati adalah wujud nyata empat konsensus kebangsaan dalam keseharian pelajar.',
    },
  ],

  'k9-bab2': [
    {
      id: 'k9-b2-q1',
      competencyTag: 'Konsep Hak & Kewajiban',
      question:
        'Hubungan yang seimbang antara hak dan kewajiban warga negara dalam kehidupan bermasyarakat adalah...',
      options: [
        'Menuntut hak sebanyak mungkin tanpa memedulikan kewajiban',
        'Melaksanakan kewajiban dengan penuh tanggung jawab seiring dengan pemenuhan hak secara adil',
        'Hanya menjalankan kewajiban jika ada imbalan langsung',
        'Mengabaikan hak orang lain demi mendapatkan hak sendiri',
      ],
      correctIndex: 1,
      explanation:
        'Hak dan kewajiban bersifat timbal balik dan seimbang; melaksanakan kewajiban turut menjamin terpenuhinya hak orang lain.',
    },
    {
      id: 'k9-b2-q2',
      competencyTag: 'Pasal Pendidikan',
      question:
        'Hak setiap warga negara Indonesia untuk mendapatkan pendidikan dijamin secara konstitusional dalam UUD NRI Tahun 1945 pada...',
      options: ['Pasal 31 Ayat (1)', 'Pasal 18 Ayat (1)', 'Pasal 23 Ayat (1)', 'Pasal 36'],
      correctIndex: 0,
      explanation:
        'Pasal 31 Ayat (1) UUD NRI Tahun 1945 menyatakan bahwa setiap warga negara berhak mendapat pendidikan.',
    },
    {
      id: 'k9-b2-q3',
      competencyTag: 'Kewajiban Pelajar',
      question:
        'Setelah memperoleh hak belajar di ruang kelas yang nyaman, kewajiban utama yang harus dilaksanakan siswa adalah...',
      options: [
        'Menjaga kebersihan kelas, menghormati guru, dan belajar dengan tekun',
        'Meninggalkan sampah setelah jam pelajaran selesai',
        'Mengganggu konsentrasi teman yang sedang menyimak materi',
        'Datang terlambat tanpa alasan yang jelas',
      ],
      correctIndex: 0,
      explanation:
        'Menjaga fasilitas belajar, menghormati guru, dan bersungguh-sungguh belajar adalah kewajiban mendasar setiap peserta didik.',
    },
    {
      id: 'k9-b2-q4',
      competencyTag: 'Kesamaan di Hadapan Hukum',
      question:
        'Pasal 27 Ayat (1) UUD NRI Tahun 1945 menegaskan bahwa segala warga negara bersamaan kedudukannya di dalam hukum dan pemerintahan, yang berarti...',
      options: [
        'Hukum berlaku adil bagi semua warga negara tanpa pandang bulu dan wajib dijunjung tinggi',
        'Pejabat tidak perlu mematuhi peraturan lalu lintas',
        'Aturan hanya berlaku bagi masyarakat tertentu',
        'Warga negara boleh memilih aturan mana yang ingin dipatuhi',
      ],
      correctIndex: 0,
      explanation:
        'Prinsip equality before the law menjamin kesetaraan perlakuan hukum sekaligus kewajiban setiap warga negara menjunjung hukum tanpa pengecualian.',
    },
  ],

  'k9-bab3': [
    {
      id: 'k9-b3-q1',
      competencyTag: 'Jaminan Konstitusi',
      question:
        'Jaminan kemerdekaan berserikat, berkumpul, dan mengeluarkan pikiran dengan lisan serta tulisan tercantum dalam UUD NRI Tahun 1945 khususnya...',
      options: ['Pasal 28 dan Pasal 28E Ayat (3)', 'Pasal 33 Ayat (1)', 'Pasal 34 Ayat (2)', 'Pasal 37 Ayat (1)'],
      correctIndex: 0,
      explanation:
        'Pasal 28 dan Pasal 28E Ayat (3) UUD NRI Tahun 1945 menjamin kebebasan warga negara untuk berserikat, berkumpul, dan menyampaikan pendapat.',
    },
    {
      id: 'k9-b3-q2',
      competencyTag: 'Batas Kebebasan',
      question:
        'Kemerdekaan berpendapat di era keterbukaan informasi tetap memiliki batas tanggung jawab, yaitu...',
      options: [
        'Bebas menghina siapa saja asalkan menggunakan akun anonim',
        'Tidak melanggar hak asasi orang lain, tidak menyebarkan fitnah/hoaks, dan menjaga ketertiban umum',
        'Hanya boleh menyampaikan pendapat yang sama dengan orang lain',
        'Tidak boleh menyampaikan kritik membangun terhadap layanan publik',
      ],
      correctIndex: 1,
      explanation:
        'Sesuai Pasal 28J Ayat (2) UUD NRI Tahun 1945, pelaksanaan kebebasan wajib menghormati hak orang lain, moral, nilai agama, serta ketertiban umum.',
    },
    {
      id: 'k9-b3-q3',
      competencyTag: 'Etika Berpendapat',
      question:
        'Cara menyampaikan kritik atau usulan perbaikan fasilitas sekolah yang demokratis dan beretika adalah...',
      options: [
        'Menulis sindiran kasar di media sosial tanpa solusi',
        'Menyampaikan masukan secara santun berbasis fakta melalui OSIS, kotak saran, atau dialog dengan pihak sekolah',
        'Merusak papan pengumuman sebagai bentuk protes',
        'Mengajak teman membolos pelajaran bersama',
      ],
      correctIndex: 1,
      explanation:
        'Kritik yang santun, objektif, dan disampaikan melalui saluran resmi adalah ciri warga negara muda yang demokratis dan dewasa.',
    },
    {
      id: 'k9-b3-q4',
      competencyTag: 'Keterbukaan Informasi',
      question:
        'Manfaat positif Undang-Undang Keterbukaan Informasi Publik (UU KIP) bagi masyarakat Indonesia adalah...',
      options: [
        'Mendorong transparansi dan akuntabilitas penyelenggaraan pemerintahan serta partisipasi warga',
        'Membolehkan pembocoran data pribadi warga secara bebas',
        'Menghapus seluruh rahasia keamanan negara',
        'Membuat masyarakat tidak perlu memverifikasi kebenaran berita',
      ],
      correctIndex: 0,
      explanation:
        'Keterbukaan informasi publik memungkinkan masyarakat mengawasi kebijakan secara sehat dan berpartisipasi aktif dalam pembangunan.',
    },
  ],

  'k9-bab4': [
    {
      id: 'k9-b4-q1',
      competencyTag: 'Pelestarian Tradisi',
      question:
        'Tantangan utama pelestarian tradisi dan kearifan lokal di tengah masyarakat global saat ini adalah...',
      options: [
        'Memudarnya minat sebagian generasi muda terhadap tradisi lokal karena derasnya budaya populer asing',
        'Semakin banyaknya buku cerita daerah di perpustakaan',
        'Meningkatnya festival budaya Nusantara di sekolah',
        'Kerja sama pertukaran budaya antarsekolah',
      ],
      correctIndex: 0,
      explanation:
        'Globalisasi membawa peluang sekaligus tantangan; diperlukan inovasi agar tradisi lokal tetap menarik dan dicintai generasi muda.',
    },
    {
      id: 'k9-b4-q2',
      competencyTag: 'Diplomasi Budaya',
      question:
        'Upaya memperkenalkan budaya Indonesia di panggung internasional sehingga dihargai bangsa lain dikenal sebagai...',
      options: ['Isolasi budaya', 'Diplomasi budaya', 'Asimilasi paksa', 'Diskriminasi kultural'],
      correctIndex: 1,
      explanation:
        'Diplomasi budaya mempromosikan kekayaan seni, kuliner, dan kearifan lokal Indonesia untuk memperkuat persahabatan dan martabat bangsa di dunia.',
    },
    {
      id: 'k9-b4-q3',
      competencyTag: 'Kearifan Lokal',
      question:
        'Nilai luhur yang umum ditemukan dalam berbagai tradisi lokal daerah di Indonesia (seperti musyawarah adat dan gotong royong panen) adalah...',
      options: [
        'Persaingan bebas tanpa kepedulian',
        'Solidaritas sosial, penghormatan kepada sesama, dan rasa syukur',
        'Sikap tertutup terhadap kemajuan pendidikan',
        'Mengutamakan keuntungan pribadi semata',
      ],
      correctIndex: 1,
      explanation:
        'Tradisi lokal menyimpan modal sosial berupa kekeluargaan, saling menghormati, dan kepedulian yang relevan sepanjang zaman.',
    },
    {
      id: 'k9-b4-q4',
      competencyTag: 'Aksi Nyata Pelajar',
      question:
        'Kegiatan sekolah berikut yang paling efektif menumbuhkan kecintaan siswa terhadap kearifan lokal adalah...',
      options: [
        'Pentas seni daerah, proyek dokumentasi tradisi lokal, dan penggunaan batik/tenun khas daerah',
        'Melarang siswa mengenal sejarah daerahnya sendiri',
        'Menghapus muatan seni budaya dari kegiatan sekolah',
        'Mengutamakan tren luar negeri dalam setiap peringatan hari nasional',
      ],
      correctIndex: 0,
      explanation:
        'Pengalaman langsung melalui pentas seni dan proyek dokumentasi menumbuhkan rasa memiliki terhadap budaya bangsa.',
    },
  ],

  'k9-bab5': [
    {
      id: 'k9-b5-q1',
      competencyTag: 'Bela Negara',
      question:
        'Pasal 27 Ayat (3) UUD NRI Tahun 1945 menyatakan bahwa setiap warga negara berhak dan wajib ikut serta dalam upaya...',
      options: [
        'Pembelaan negara',
        'Pembuatan undang-undang secara langsung',
        'Penentuan pajak daerah',
        'Pembentukan lembaga peradilan',
      ],
      correctIndex: 0,
      explanation:
        'Pasal 27 Ayat (3) UUD NRI Tahun 1945 menegaskan hak dan kewajiban seluruh warga negara dalam upaya bela negara sesuai perannya masing-masing.',
    },
    {
      id: 'k9-b5-q2',
      competencyTag: 'Bela Negara Pelajar',
      question:
        'Bentuk nyata bela negara yang paling sesuai dilaksanakan oleh siswa SMP kelas 9 adalah...',
      options: [
        'Mengikuti pelatihan militer bersenjata berat',
        'Belajar Pendidikan Pancasila dengan sungguh-sungguh, berprestasi, disiplin, dan ikut kegiatan Pramuka/PMR',
        'Menghindari kerja sama dengan teman berbeda daerah',
        'Mengabaikan berita tentang keutuhan wilayah Indonesia',
      ],
      correctIndex: 1,
      explanation:
        'Bagi pelajar, bela negara diwujudkan melalui pendidikan kewarganegaraan, kedisiplinan, prestasi, kepedulian sosial, dan cinta tanah air.',
    },
    {
      id: 'k9-b5-q3',
      competencyTag: 'Sistem Pertahanan',
      question:
        'Sistem pertahanan dan keamanan rakyat semesta (Sishankamrata) menempatkan TNI dan Polri sebagai kekuatan utama, sedangkan rakyat berperan sebagai...',
      options: [
        'Penonton yang tidak terlibat',
        'Kekuatan pendukung yang bersatu menjaga keutuhan NKRI',
        'Pengganti seluruh tugas kepolisian',
        'Pihak yang hanya bertindak di luar negeri',
      ],
      correctIndex: 1,
      explanation:
        'Sesuai Pasal 30 Ayat (2) UUD NRI Tahun 1945, TNI dan Polri adalah kekuatan utama, sedangkan rakyat merupakan kekuatan pendukung dalam Sishankamrata.',
    },
    {
      id: 'k9-b5-q4',
      competencyTag: 'Ancaman Nonmiliter',
      question:
        'Contoh ancaman nonmiliter yang perlu diwaspadai generasi muda demi menjaga keutuhan NKRI adalah...',
      options: [
        'Penyalahgunaan narkoba, radikalisme, dan disinformasi pemecah belah di ruang siber',
        'Pertandingan persahabatan olahraga antarsekolah',
        'Kegiatan bakti sosial penghijauan pantai',
        'Olimpiade sains tingkat nasional',
      ],
      correctIndex: 0,
      explanation:
        'Ancaman nonmiliter seperti narkoba, hoaks pemecah belah, dan intoleransi merusak ketahanan generasi muda jika tidak ditangkal bersama.',
    },
  ],

  'k9-bab6': [
    {
      id: 'k9-b6-q1',
      competencyTag: 'Profil Pelajar Pancasila',
      question:
        'Berikut ini yang termasuk enam dimensi utama Profil Pelajar Pancasila dalam Kurikulum Merdeka adalah...',
      options: [
        'Beriman & berakhlak mulia, berkebinekaan global, bergotong royong, mandiri, bernalar kritis, dan kreatif',
        'Kompetitif sendiri, individualis, dan tertutup pada perubahan',
        'Hanya menghafal teori tanpa praktik di lingkungan sekitar',
        'Mengutamakan nilai angka semata tanpa karakter',
      ],
      correctIndex: 0,
      explanation:
        'Enam dimensi Profil Pelajar Pancasila membentuk pelajar yang berkarakter kuat, kritis, kreatif, mandiri, serta peduli pada sesama dan bangsa.',
    },
    {
      id: 'k9-b6-q2',
      competencyTag: 'Kewarganegaraan Aktif',
      question:
        'Ciri utama warga negara muda yang aktif (active citizen) ketika melihat masalah sampah atau kurangnya minat baca di lingkungan sekolah adalah...',
      options: [
        'Hanya mengeluh tanpa mengusulkan tindakan nyata',
        'Mengidentifikasi akar masalah, berdiskusi dengan teman/guru, lalu merancang aksi nyata bersama',
        'Menyalahkan pihak lain sepenuhnya',
        'Menunggu sampai lulus tanpa melakukan apa pun',
      ],
      correctIndex: 1,
      explanation:
        'Kewarganegaraan aktif diwujudkan dengan inisiatif, kolaborasi, dan solusi konkret untuk kebaikan bersama di lingkungan terdekat.',
    },
    {
      id: 'k9-b6-q3',
      competencyTag: 'Tahapan Proyek',
      question:
        'Urutan langkah yang sistematis dalam menjalankan proyek kewarganegaraan di sekolah adalah...',
      options: [
        'Langsung presentasi tanpa perencanaan dan aksi',
        'Identifikasi masalah → perencanaan solusi → pelaksanaan aksi nyata → refleksi & evaluasi',
        'Evaluasi dulu baru mencari masalahnya',
        'Membeli laporan jadi dari internet',
      ],
      correctIndex: 1,
      explanation:
        'Proyek yang berdampak selalu dimulai dari pengamatan masalah nyata, perencanaan matang, aksi kolaboratif, hingga refleksi perbaikan.',
    },
    {
      id: 'k9-b6-q4',
      competencyTag: 'Refleksi Diri',
      question:
        'Tujuan utama melakukan refleksi setelah menyelesaikan proyek Profil Pelajar Pancasila adalah...',
      options: [
        'Mencari siapa anggota kelompok yang paling bersalah',
        'Menilai manfaat aksi bagi lingkungan, mengenali kekuatan diri, dan merencanakan perbaikan berkelanjutan',
        'Sekadar melengkapi halaman terakhir laporan',
        'Menghentikan kebiasaan baik setelah penilaian selesai',
      ],
      correctIndex: 1,
      explanation:
        'Refleksi membantu peserta didik memaknai pengalaman belajar sehingga nilai-nilai Pancasila benar-benar melekat menjadi kebiasaan hidup.',
    },
  ],
};

export function getChapterQuizQuestions(chapter: ChapterData): ChapterQuizQuestion[] {
  const curated = CHAPTER_QUIZ_BANK[chapter.id];
  if (curated && curated.length > 0) {
    return curated;
  }

  // Fallback builder if a custom chapter is ever introduced
  const [p1, p2, p3] = chapter.inti.materiPoin;
  return [
    {
      id: `${chapter.id}-fallback-1`,
      competencyTag: chapter.element,
      question: `Apa pesan utama yang dipelajari pada Bab ${chapter.chapterNumber} "${chapter.title}"?`,
      options: [
        chapter.inti.intiPemahaman,
        'Mengutamakan kepentingan pribadi di atas kesepakatan bersama',
        'Mengabaikan aturan yang berlaku di sekolah dan masyarakat',
        'Menolak kerja sama dengan teman yang berbeda latar belakang',
      ],
      correctIndex: 0,
      explanation: chapter.penutup.kesimpulan,
    },
    {
      id: `${chapter.id}-fallback-2`,
      competencyTag: 'Konsep Inti',
      question: `Manakah topik berikut yang termasuk bahasan penting dalam "${chapter.title}"?`,
      options: [
        p1.judul,
        'Tata cara mengabaikan norma masyarakat',
        'Penghapusan musyawarah di lingkungan kelas',
        'Persaingan tidak sehat antarsiswa',
      ],
      correctIndex: 0,
      explanation: p1.uraian,
    },
    {
      id: `${chapter.id}-fallback-3`,
      competencyTag: 'Penerapan Nyata',
      question: `Salah satu penguatan materi "${p2.judul}" dan "${p3.judul}" dapat diterapkan di kehidupan sehari-hari melalui...`,
      options: [
        chapter.inti.contohNyata[0]?.uraian ?? chapter.summary,
        'Sikap acuh tak acuh terhadap lingkungan sekitar',
        'Memaksakan pendapat sendiri tanpa berdiskusi',
        'Melanggar kesepakatan kelas secara sengaja',
      ],
      correctIndex: 0,
      explanation: chapter.inti.contohNyata[0]?.uraian ?? chapter.penutup.kesimpulan,
    },
  ];
}
