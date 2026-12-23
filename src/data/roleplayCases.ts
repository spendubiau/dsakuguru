export interface RoleplayDialogueLine {
  speaker: 'joe' | 'jora';
  roleName: string;
  stageDirection: string;
  text: string;
}

export interface RoleplaySolutionOption {
  id: string;
  label: string;
  isBestPancasila: boolean;
  feedback: string;
}

export interface RoleplayCase {
  id: string;
  grade: 7 | 8 | 9;
  title: string;
  setting: string;
  category: string;
  joeRole: string;
  joraRole: string;
  premise: string;
  script: RoleplayDialogueLine[];
  cliffhangerQuestion: string;
  correctSilas: number[];
  silaExplanation: string;
  solutionOptions: RoleplaySolutionOption[];
  moralLesson: string;
}

export const PANCASILA_SILA_OPTIONS: readonly {
  number: number;
  shortName: string;
  fullName: string;
}[] = [
  { number: 1, shortName: 'Sila 1', fullName: 'Ketuhanan Yang Maha Esa' },
  { number: 2, shortName: 'Sila 2', fullName: 'Kemanusiaan yang Adil dan Beradab' },
  { number: 3, shortName: 'Sila 3', fullName: 'Persatuan Indonesia' },
  { number: 4, shortName: 'Sila 4', fullName: 'Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan/Perwakilan' },
  { number: 5, shortName: 'Sila 5', fullName: 'Keadilan Sosial bagi Seluruh Rakyat Indonesia' },
];

export const ROLEPLAY_PANCASILA_CASES: RoleplayCase[] = [
  // ==================== KELAS 7 ====================
  {
    id: 'rp-k7-piket-ekskul',
    grade: 7,
    title: 'Konflik Piket Kelas vs Latihan Ekskul',
    setting: 'Ruang Kelas 7A — Sepulang Sekolah',
    category: 'Gotong Royong & Tanggung Jawab',
    joeRole: 'Raka (Anggota Piket yang Ingin Cepat Latihan)',
    joraRole: 'Nadia (Ketua Regu Piket Hari Selasa)',
    premise:
      'Bel pulang berbunyi. Raka terburu-buru ingin langsung ikut latihan futsal, padahal lantai kelas masih kotor dan jadwal piketnya hari ini.',
    script: [
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Raka',
        stageDirection: 'Sambil buru-buru menggendong tas',
        text: 'Nadia, aku duluan ya! Pelatih futsal sudah menunggu di lapangan. Kalian berempat saja yang menyapu kelas hari ini.',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Nadia',
        stageDirection: 'Menahan dengan sopan sambil memegang sapu',
        text: 'Tunggu dulu, Raka. Minggu lalu kamu juga pulang cepat. Kalau semua ikut alasan sibuk, kasihan teman-teman lain yang selalu membersihkan sendirian.',
      },
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Raka',
        stageDirection: 'Menggaruk kepala agak kesal',
        text: 'Tapi ini latihan penting untuk lomba antar-SMP se-Kabupaten Buol! Masa aku harus terlambat cuma gara-gara menyapu kelas?',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Nadia',
        stageDirection: 'Menatap ke arah siswa di kelas',
        text: 'Waduh, sama-sama penting nih! Menurut kalian di kelas, keputusan apa yang paling adil buat Raka dan regu piket?',
      },
    ],
    cliffhangerQuestion:
      'Jika kalian menjadi teman sekelas Raka dan Nadia, nilai Pancasila mana yang sedang diuji dan bagaimana jalan keluarnya?',
    correctSilas: [3, 5],
    silaExplanation:
      'Berkaitan erat dengan Sila ke-3 (Persatuan & Gotong Royong menjaga kebersihan kelas bersama) serta Sila ke-5 (Keadilan Sosial: hak dan kewajiban piket dibagi secara adil tanpa merugikan teman lain).',
    solutionOptions: [
      {
        id: 'opt-a',
        label: 'Raka membantu tugas cepat 5 menit (merapikan kursi/buang sampah) atau bertukar jadwal piket secara resmi dengan kesepakatan regu.',
        isBestPancasila: true,
        feedback:
          'Tepat sekali! Raka tetap memenuhi kewajibannya secara adil, gotong royong terjaga, dan ia tetap bisa mengikuti latihan ekskul dengan tenang.',
      },
      {
        id: 'opt-b',
        label: 'Biarkan saja Raka pergi tanpa tugas pengganti karena lomba futsal lebih bergengsi daripada piket.',
        isBestPancasila: false,
        feedback:
          'Kurang tepat. Mengabaikan kewajiban piket merusak rasa keadilan (Sila ke-5) dan memicu kecemburuan sosial dalam kelompok.',
      },
      {
        id: 'opt-c',
        label: 'Nadia memarahi Raka di depan kelas lalu melarangnya ikut futsal selamanya.',
        isBestPancasila: false,
        feedback:
          'Kurang bijak. Amarah justru memecah persatuan kelas. Dialog tenang dan pembagian tugas yang adil jauh lebih mencerminkan Pancasila.',
      },
    ],
    moralLesson:
      'Keseimbangan antara hak berprestasi dan kewajiban bergotong royong adalah wujud nyata Sila ke-3 dan Sila ke-5 di lingkungan SMPN 2 BIAU.',
  },
  {
    id: 'rp-k7-logat-kantin',
    grade: 7,
    title: 'Ejekan Logat Daerah di Kantin Sekolah',
    setting: 'Kantin SMPN 2 BIAU — Jam Istirahat',
    category: 'Bhinneka Tunggal Ika & Anti-Ejekan',
    joeRole: 'Dito (Siswa yang Menirukan Logat Teman Baru)',
    joraRole: 'Sinta (Siswa yang Mengingatkan Dito)',
    premise:
      'Ada siswa pindahan dari luar Sulawesi Tengah yang berbicara dengan logat daerah asalnya saat memesan makanan. Dito menirukan logatnya sambil tertawa.',
    script: [
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Dito',
        stageDirection: 'Tertawa kecil sambil menirukan logat',
        text: 'Hahaha, dengar tadi cara bicara anak baru itu? Logatnya lucu sekali, beda jauh dengan logat kita di Buol!',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Sinta',
        stageDirection: 'Berhenti makan dan menatap Dito dengan lembut',
        text: 'Eh Dito, pelankan suaramu. Lihat deh, dia tadi langsung menunduk dan pindah meja karena merasa ditertawakan.',
      },
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Dito',
        stageDirection: 'Membela diri dengan santai',
        text: 'Ah, aku kan cuma bercanda, Sinta. Tidak ada niat jahat kok. Masa bercanda sedikit saja tidak boleh?',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Sinta',
        stageDirection: 'Mengajak siswa kelas berpikir',
        text: 'Nah teman-teman, menurut kalian, apakah menertawakan logat daerah itu boleh dianggap candaan biasa? Apa yang harus Dito lakukan sekarang?',
      },
    ],
    cliffhangerQuestion:
      'Sila Pancasila apa yang dilanggar oleh ejekan logat daerah, dan sikap apa yang seharusnya ditunjukkan Dito?',
    correctSilas: [2, 3],
    silaExplanation:
      'Mencerminkan Sila ke-2 (Kemanusiaan yang Adil dan Beradab: menghormati martabat serta perasaan sesama) dan Sila ke-3 (Persatuan Indonesia: menghargai keberagaman bahasa & budaya daerah).',
    solutionOptions: [
      {
        id: 'opt-a',
        label: 'Dito menghampiri siswa baru tersebut, meminta maaf dengan tulus, dan mengajaknya makan bersama agar merasa diterima.',
        isBestPancasila: true,
        feedback:
          'Luar biasa! Mengakui kesalahan, meminta maaf, dan merangkul teman baru adalah teladan nyata Sila ke-2 dan semboyan Bhinneka Tunggal Ika.',
      },
      {
        id: 'opt-b',
        label: 'Biarkan saja, nanti juga anak baru itu terbiasa sendiri dengan candaan kelas.',
        isBestPancasila: false,
        feedback:
          'Kurang tepat. Candaan yang melukai perasaan orang lain dapat berkembang menjadi perundungan verbal dan membuat teman baru merasa terasing.',
      },
      {
        id: 'opt-c',
        label: 'Membalas mengejek Dito di depan kantin supaya dia merasakan hal yang sama.',
        isBestPancasila: false,
        feedback:
          'Membalas ejekan dengan ejekan tidak menyelesaikan masalah. Kita perlu menegur dengan santun dan membangun empati.',
      },
    ],
    moralLesson:
      'Keberagaman logat, suku, dan budaya adalah kekayaan bangsa Indonesia. Menghormati teman baru berarti menjaga martabat kemanusiaan dan persatuan.',
  },
  {
    id: 'rp-k7-ibadah-kelompok',
    grade: 7,
    title: 'Menghormati Waktu Ibadah Saat Kerja Kelompok',
    setting: 'Teras Perpustakaan — Sabtu Siang',
    category: 'Toleransi Antarumat Beragama',
    joeRole: 'Bagas (Ketua Kelompok yang Mengejar Deadline)',
    joraRole: 'Putri (Anggota Kelompok yang Mengingatkan Waktu Ibadah)',
    premise:
      'Kelompok sedang mengebut tugas poster Pancasila. Tiba waktunya salah satu teman melaksanakan ibadah, tetapi Bagas ingin menunda istirahat sampai poster selesai.',
    script: [
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Bagas',
        stageDirection: 'Menunjuk jam tangan dengan panik',
        text: 'Ayo jangan berhenti dulu! Tinggal mewarnai sedikit lagi. Ibadahnya ditunda nanti saja di rumah, yang penting tugas kita kelar sekarang!',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Putri',
        stageDirection: 'Meletakkan spidol dan berbicara tenang',
        text: 'Bagas, waktu ibadah teman kita sudah masuk dan tidak lama kok, paling 15 menit. Kita kan bisa jeda sebentar lalu lanjut bersama.',
      },
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Bagas',
        stageDirection: 'Tampak bingung dan ragu',
        text: 'Tapi nanti kalau keburu hujan dan belum selesai bagaimana? Aku takut nilai kelompok kita berkurang.',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Putri',
        stageDirection: 'Menoleh ke arah siswa di kelas',
        text: 'Teman-teman, coba bantu kami! Bagaimana cara menyelesaikan tugas tepat waktu tanpa menghalangi teman menjalankan ibadahnya?',
      },
    ],
    cliffhangerQuestion:
      'Sila Pancasila manakah yang paling utama menjadi pedoman dalam adegan ini, dan apa keputusan terbaik bagi kelompok?',
    correctSilas: [1],
    silaExplanation:
      'Merupakan pengamalan langsung Sila ke-1 (Ketuhanan Yang Maha Esa): memberikan kesempatan dan menghormati kebebasan setiap teman untuk menjalankan ibadah sesuai agamanya.',
    solutionOptions: [
      {
        id: 'opt-a',
        label: 'Memberi jeda 15 menit bagi teman untuk beribadah dengan tenang, sementara anggota lain merapikan alat lalu melanjutkan bersama.',
        isBestPancasila: true,
        feedback:
          'Sangat bijak! Menghormati waktu ibadah teman justru mempererat kekompakan kelompok sehingga pekerjaan selesai dengan hati tenang dan berkah.',
      },
      {
        id: 'opt-b',
        label: 'Melarang teman beribadah dulu agar tugas selesai 10 menit lebih cepat.',
        isBestPancasila: false,
        feedback:
          'Tidak sesuai dengan Sila ke-1. Menjalankan ibadah adalah hak asasi yang wajib dihormati dalam kondisi apa pun.',
      },
      {
        id: 'opt-c',
        label: 'Membubarkan kerja kelompok dan menyerahkan semuanya kepada satu orang saja.',
        isBestPancasila: false,
        feedback:
          'Kurang bertanggung jawab. Tugas kelompok tetap perlu diselesaikan bersama setelah jeda ibadah singkat.',
      },
    ],
    moralLesson:
      'Toleransi beragama dimulai dari hal sederhana di sekolah: memberi ruang dan menghormati waktu ibadah sahabat kita.',
  },

  // ==================== KELAS 8 ====================
  {
    id: 'rp-k8-hoaks-grup-wa',
    grade: 8,
    title: 'Kabar Hoaks Libur Sekolah di Grup Chat Kelas',
    setting: 'Koridor Kelas 8B — Pagi Hari Sebelum Bel',
    category: 'Literasi Digital & Etika Bermedia',
    joeRole: 'Farhan (Siswa yang Terlanjur Meneruskan Pesan Berantai)',
    joraRole: 'Aulia (Sekretaris Kelas yang Mengecek Kebenaran Info)',
    premise:
      'Farhan menyebarkan tangkapan layar pengumuman palsu bahwa sekolah diliburkan besok ke grup WA kelas tanpa mengecek sumber resmi dari sekolah.',
    script: [
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Farhan',
        stageDirection: 'Bersemangat sambil memegang ponsel',
        text: 'Asyik! Baru saja kuteruskan pengumuman ke grup kelas kita: katanya besok sekolah libur mendadak! Cepat banget kan infoku?',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Aulia',
        stageDirection: 'Mengerutkan dahi sambil memeriksa info sekolah',
        text: 'Farhan, tunggu dulu! Aku baru tanya wali kelas dan cek pengumuman resmi SMPN 2 BIAU. Besok tetap masuk seperti biasa, itu pesan hoaks!',
      },
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Farhan',
        stageDirection: 'Kaget dan panik',
        text: 'Hah, serius?! Waduh, pesan itu sudah dibaca hampir semua teman dan beberapa sudah bilang tidak mau belajar untuk ulangan besok. Aku malu kalau harus mengaku salah!',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Aulia',
        stageDirection: 'Mengajak siswa berdiskusi',
        text: 'Nah kelas 8, situasi gawat nih! Apa yang harus segera dilakukan Farhan agar tidak merugikan teman-teman satu kelas?',
      },
    ],
    cliffhangerQuestion:
      'Bagaimana sikap warga digital yang ber-Pancasila saat terlanjur menyebarkan informasi yang ternyata hoaks?',
    correctSilas: [2, 3],
    silaExplanation:
      'Berkaitan dengan Sila ke-2 (tanggung jawab moral dan beradab tidak merugikan orang lain) serta Sila ke-3 (menjaga ketertiban dan persatuan agar tidak muncul kegaduhan akibat hoaks).',
    solutionOptions: [
      {
        id: 'opt-a',
        label: 'Farhan segera meralat di grup kelas, meminta maaf secara jujur, dan membagikan klarifikasi resmi dari wali kelas.',
        isBestPancasila: true,
        feedback:
          'Benar sekali! Berani mengakui kekeliruan dan segera meluruskan informasi adalah ciri pelajar berintegritas dan bijak bermedia digital.',
      },
      {
        id: 'opt-b',
        label: 'Hapus pesan diam-diam lalu pura-pura tidak tahu apa-apa supaya tidak malu.',
        isBestPancasila: false,
        feedback:
          'Kurang bertanggung jawab. Teman-teman yang sudah terlanjur membaca bisa tetap percaya hoaks dan bolos sekolah besok.',
      },
      {
        id: 'opt-c',
        label: 'Menyalahkan grup lain tempat Farhan mendapatkan pesan itu tanpa memberi ralat.',
        isBestPancasila: false,
        feedback:
          'Melempar kesalahan tidak memperbaiki dampak hoaks. Prinsip "Saring Sebelum Sharing" dan tanggung jawab pribadi harus diutamakan.',
      },
    ],
    moralLesson:
      'Saring sebelum sharing! Verifikasi sumber resmi sebelum menyebarkan kabar, dan beranilah segera meralat jika pernah keliru.',
  },
  {
    id: 'rp-k8-musyawarah-ketua',
    grade: 8,
    title: 'Deadlock Musyawarah Pemilihan Program Kelas',
    setting: 'Ruang Kelas 8A — Rapat Wali Kelas',
    category: 'Demokrasi Pancasila & Musyawarah',
    joeRole: 'Bima (Pengusul Lomba E-Sport Kelas)',
    joraRole: 'Tari (Pengusul Taman Baca & Pojok Hijau Kelas)',
    premise:
      'Kelas 8A mendapat dana kas kegiatan. Bima memaksa semua suara ikut usulannya karena kelompoknya bersuara paling keras, sedangkan Tari mengusulkan pojok baca.',
    script: [
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Bima',
        stageDirection: 'Berbicara tegas dengan suara keras',
        text: 'Pokoknya dana kas dipakai buat acara seru-seruan saja! Teman-teman di baris belakang semua setuju denganku, jadi tidak perlu dengar usulan lain lagi!',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Tari',
        stageDirection: 'Mengangkat tangan dengan sopan',
        text: 'Bima, semua siswa di kelas ini punya hak suara yang sama. Baris depan dan tengah juga ingin menyampaikan ide taman baca dan penghijauan kelas.',
      },
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Bima',
        stageDirection: 'Menyilangkan tangan',
        text: 'Kalau semua mau didengar nanti rapatnya tidak selesai-selesai! Yang suaranya paling ramai saja yang menang!',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Tari',
        stageDirection: 'Menatap para siswa di kelas',
        text: 'Teman-teman, benarkah musyawarah ditentukan oleh siapa yang paling keras suaranya? Bagaimana cara mengambil keputusan yang demokratis?',
      },
    ],
    cliffhangerQuestion:
      'Sila Pancasila mana yang menjadi jiwa rapat kelas, dan bagaimana cara menyelesaikan perbedaan usulan Bima dan Tari?',
    correctSilas: [4],
    silaExplanation:
      'Inti dari Sila ke-4 (Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan/Perwakilan): tidak memaksakan kehendak, mendengar semua pendapat, dan mengutamakan mufakat.',
    solutionOptions: [
      {
        id: 'opt-a',
        label: 'Dengarkan kedua usulan secara adil, cari titik temu manfaat terbaik bersama, atau lakukan pemungutan suara yang jujur bila mufakat belum tercapai.',
        isBestPancasila: true,
        feedback:
          'Sempurna! Musyawarah mufakat menghargai setiap suara tanpa intimidasi, dan semua pihak siap melaksanakan keputusan bersama dengan lapang dada.',
      },
      {
        id: 'opt-b',
        label: 'Ikuti saja usulan Bima karena kelompoknya bersuara paling kencang.',
        isBestPancasila: false,
        feedback:
          'Bertentangan dengan Sila ke-4. Memaksakan kehendak kepada orang lain bukan sikap demokratis.',
      },
      {
        id: 'opt-c',
        label: 'Batalkan semua kegiatan dan bekukan kas kelas agar tidak ada yang ribut.',
        isBestPancasila: false,
        feedback:
          'Menghindari dialog tidak melatih kedewasaan berdemokrasi. Perbedaan pendapat justru menjadi latihan musyawarah yang sehat.',
      },
    ],
    moralLesson:
      'Dalam demokrasi Pancasila, kekuatan bukan pada suara yang paling keras, melainkan pada hikmat kebijaksanaan, saling mendengar, dan lapang dada menerima hasil mufakat.',
  },
  {
    id: 'rp-k8-solidaritas-teman',
    grade: 8,
    title: 'Menjenguk Teman yang Sakit & Iuran Sukarela',
    setting: 'Halaman Depan Kelas 8C — Jam Istirahat',
    category: 'Empati & Keadilan Sosial',
    joeRole: 'Reno (Bendahara Kelas)',
    joraRole: 'Dewi (Siswa yang Uang Sakunya Terbatas)',
    premise:
      'Salah satu teman dirawat di RSUD Mokoyurli Buol. Reno ingin mewajibkan iuran Rp20.000 per siswa, padahal tidak semua teman memiliki kemampuan uang saku yang sama.',
    script: [
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Reno',
        stageDirection: 'Mencatat di buku bendahara',
        text: 'Teman-teman, biar cepat terkumpul, setiap anak wajib bayar dua puluh ribu rupiah besok ya. Yang tidak bayar nanti namanya dicatat di papan tulis!',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Dewi',
        stageDirection: 'Berbicara pelan dan sedikit cemas',
        text: 'Reno, aku sangat ingin ikut membantu dan menjenguk teman kita. Tapi dua puluh ribu cukup berat untuk uang sakuku minggu ini. Boleh tidak seikhlasnya saja?',
      },
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Reno',
        stageDirection: 'Tampak bingung menjaga target dana',
        text: 'Wah, kalau seikhlasnya nanti tidak adil dong, ada yang bayar banyak ada yang sedikit. Bagaimana ya?',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Dewi',
        stageDirection: 'Bertanya kepada audiens kelas',
        text: 'Menurut teman-teman di kelas, seperti apa cara menggalang solidaritas yang benar-benar adil dan manusiawi?',
      },
    ],
    cliffhangerQuestion:
      'Nilai Pancasila apa yang perlu diterapkan dalam aksi sosial kelas, dan bagaimana kebijakan iuran yang paling tepat?',
    correctSilas: [2, 5],
    silaExplanation:
      'Mencerminkan Sila ke-2 (empati kemanusiaan tanpa mempermalukan teman) dan Sila ke-5 (keadilan proporsional sesuai kemampuan, bukan pemaksaan yang memberatkan).',
    solutionOptions: [
      {
        id: 'opt-a',
        label: 'Menjadikan donasi bersifat sukarela sesuai kemampuan tanpa mencantumkan nominal di papan tulis, ditambah dukungan doa dan surat semangat.',
        isBestPancasila: true,
        feedback:
          'Sangat menyentuh dan tepat! Kebaikan sosial diukur dari ketulusan hati, bukan paksaan nominal, sambil tetap menjaga kehormatan setiap teman.',
      },
      {
        id: 'opt-b',
        label: 'Tetap mewajibkan Rp20.000 dan menuliskan nama yang belum bayar di papan tulis.',
        isBestPancasila: false,
        feedback:
          'Tidak manusiawi dan melanggar Sila ke-2. Mempermalukan kondisi ekonomi teman bertentangan dengan nilai kemanusiaan.',
      },
      {
        id: 'opt-c',
        label: 'Tidak usah menjenguk sama sekali karena ribet mengurus uangnya.',
        isBestPancasila: false,
        feedback:
          'Kurang tepat. Solidaritas dan kepedulian kepada teman yang sakit adalah praktik luhur gotong royong.',
      },
    ],
    moralLesson:
      'Aksi kemanusiaan yang sejati selalu tulus, sukarela, dan menjaga perasaan serta martabat setiap anggota kelas.',
  },

  // ==================== KELAS 9 ====================
  {
    id: 'rp-k9-anti-bullying',
    grade: 9,
    title: 'Menghadapi Perundungan (Bullying) terhadap Adik Kelas',
    setting: 'Lorong Belakang Sekolah — Jam Istirahat Kedua',
    category: 'Hak Asasi Manusia & Anti-Perundungan',
    joeRole: 'Aldi (Siswa Kelas 9 yang Melihat Kejadian)',
    joraRole: 'Maya (Pengurus OSIS Kelas 9)',
    premise:
      'Aldi dan Maya melihat seorang adik kelas 7 didorong dan diambil bekalnya oleh sekelompok siswa. Aldi ragu ikut campur karena takut ikut dimusuhi.',
    script: [
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Aldi',
        stageDirection: 'Berbisik gugup sambil menarik lengan Maya',
        text: 'Maya, ayo kita jalan cepat saja! Itu kan urusan mereka. Kalau kita ikut campur, nanti malah kita yang dimusuhi di sekolah.',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Maya',
        stageDirection: 'Menatap prihatin ke arah kejadian',
        text: 'Aldi, lihat adik kelas itu sampai ketakutan begitu! Kalau semua orang diam saja, perundungan di sekolah kita tidak akan pernah berhenti.',
      },
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Aldi',
        stageDirection: 'Mulai bimbang',
        text: 'Aku juga kasihan sih, Maya. Tapi jumlah mereka lebih banyak. Kalau kita maju langsung sendirian, takutnya malah jadi ribut.',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Maya',
        stageDirection: 'Menghadap ke siswa kelas 9',
        text: 'Teman-teman kelas 9, sebagai kakak kelas yang berjiwa Pancasila, langkah paling berani sekaligus aman apa yang harus Aldi dan Maya ambil sekarang?',
      },
    ],
    cliffhangerQuestion:
      'Sila Pancasila apa yang wajib dibela dalam kasus perundungan, dan langkah nyata apa yang paling aman dan efektif?',
    correctSilas: [2],
    silaExplanation:
      'Sila ke-2 (Kemanusiaan yang Adil dan Beradab) menegaskan bahwa setiap manusia berhak diperlakukan bermartabat, aman, dan bebas dari kekerasan maupun perundungan.',
    solutionOptions: [
      {
        id: 'opt-a',
        label: 'Segera melapor ke guru piket / guru BK terdekat dan mendampingi adik kelas agar aman, bukan diam atau membalas dengan kekerasan.',
        isBestPancasila: true,
        feedback:
          'Tepat dan cerdas! Menjadi "upstander" (pembela yang bijak) berarti menghentikan perundungan secara aman, tegas, dan melibatkan pihak sekolah.',
      },
      {
        id: 'opt-b',
        label: 'Pura-pura tidak melihat dan merekam diam-diam untuk diunggah ke media sosial.',
        isBestPancasila: false,
        feedback:
          'Sangat keliru. Membiarkan dan memviralkan korban perundungan justru melipatgandakan luka psikologis korban.',
      },
      {
        id: 'opt-c',
        label: 'Mengajak teman-teman lain berkelahi membalas pelaku di luar sekolah.',
        isBestPancasila: false,
        feedback:
          'Kekerasan dibalas kekerasan melanggar hukum dan merusak ketertiban sekolah. Laporkan secara resmi agar pelaku dibina dengan tepat.',
      },
    ],
    moralLesson:
      'Diam saat melihat perundungan berarti membiarkan ketidakadilan. Berani peduli dan melapor dengan aman adalah wujud nyata Sila ke-2.',
  },
  {
    id: 'rp-k9-pentas-budaya',
    grade: 9,
    title: 'Pentas Seni: Budaya Lokal Buol vs Tren Modern',
    setting: 'Aula SMPN 2 BIAU — Persiapan Perpisahan Kelas 9',
    category: 'Pelestarian Budaya & Persatuan',
    joeRole: 'Fikri (Koordinator Musik Modern)',
    joraRole: 'Lestari (Koordinator Tari & Musik Daerah Buol)',
    premise:
      'Menjelang pentas perpisahan kelas 9, Fikri merasa lagu dan busana adat daerah Buol terlalu kuno dan ingin mengganti seluruh acara menjadi musik pop modern.',
    script: [
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Fikri',
        stageDirection: 'Mengecek daftar acara di papan tulis',
        text: 'Lestari, menurutku lagu daerah Buol dan busana adat Songkok Taud serta Haruas terlalu tradisional buat perpisahan. Kita pakai musik pop kekinian saja semuanya biar keren!',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Lestari',
        stageDirection: 'Tersenyum lembut namun mantap',
        text: 'Fikri, musik modern memang asyik, tapi budaya Buol adalah jati diri kita! Kalau bukan generasi muda SMPN 2 BIAU yang bangga melestarikannya, siapa lagi?',
      },
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Fikri',
        stageDirection: 'Mengangguk pelan mulai berpikir',
        text: 'Hmm, benar juga sih. Tapi aku tetap ingin teman-teman merasa acaranya segar dan kekinian. Masa tidak bisa dua-duanya?',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Lestari',
        stageDirection: 'Bertanya kepada kelas dengan antusias',
        text: 'Nah ide menarik tuh! Menurut teman-teman kelas 9, bagaimana kita menyatukan kebanggaan budaya daerah Buol dengan kreativitas modern?',
      },
    ],
    cliffhangerQuestion:
      'Sila Pancasila manakah yang tercermin dalam pelestarian budaya daerah, dan konsep kolaborasi apa yang terbaik?',
    correctSilas: [3, 4],
    silaExplanation:
      'Mencerminkan Sila ke-3 (Persatuan Indonesia: bangga melestarikan kearifan lokal sebagai kekayaan bangsa) dan Sila ke-4 (musyawarah kreatif memadukan aspirasi seluruh panitia).',
    solutionOptions: [
      {
        id: 'opt-a',
        label: 'Mengkolaborasikan pertunjukan: pembukaan tari & musik daerah Buol (seperti Bvuoyo Lripu/Morindo/Gigile) dipadukan dengan aransemen modern dan segmen kreatif siswa.',
        isBestPancasila: true,
        feedback:
          'Brilian! Kolaborasi budaya lokal dan inovasi modern menjaga akar jati diri Kabupaten Buol sekaligus menarik minat generasi muda.',
      },
      {
        id: 'opt-b',
        label: 'Menghapus total seluruh unsur budaya daerah agar terlihat mengikuti tren luar negeri.',
        isBestPancasila: false,
        feedback:
          'Kurang tepat. Melupakan budaya daerah sendiri melemahkan jati diri bangsa di tengah arus globalisasi.',
      },
      {
        id: 'opt-c',
        label: 'Memisahkan panitia menjadi dua acara berbeda agar tidak usah bekerja sama.',
        isBestPancasila: false,
        feedback:
          'Memecah panitia bertentangan dengan semangat persatuan dan gotong royong kelas 9.',
      },
    ],
    moralLesson:
      'Generasi Pancasila siap mendunia tanpa kehilangan akar budaya daerahnya. Mari bangga melestarikan adat dan musik Kabupaten Buol!',
  },
  {
    id: 'rp-k9-integritas-ujian',
    grade: 9,
    title: 'Godaan Mencontek demi Nilai Ujian Kelulusan',
    setting: 'Ruang Kelas 9B — 10 Menit Sebelum Ujian Akhir',
    category: 'Integritas, Kejujuran & Keadilan',
    joeRole: 'Ilham (Siswa yang Semalam Kurang Belajar)',
    joraRole: 'Zahra (Teman Sebangku yang Belajar Tekun)',
    premise:
      'Ilham belum siap menghadapi ujian Pendidikan Pancasila dan meminta Zahra memberinya kode jawaban saat pengawas lengah atas nama "solidaritas teman".',
    script: [
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Ilham',
        stageDirection: 'Berbisik cemas sebelum bel ujian',
        text: 'Zahra, tolong aku ya nanti! Semalam aku ketiduran main game. Kalau kamu sahabat sejati, kasih lihat jawaban pilihan gandamu dong.',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Zahra',
        stageDirection: 'Menatap Ilham dengan serius namun bersahabat',
        text: 'Ilham, aku sayang kamu sebagai sahabat, tapi memberi contekan itu tidak jujur. Itu merugikan kamu sendiri dan tidak adil bagi teman-teman lain yang belajar sungguh-sungguh.',
      },
      {
        speaker: 'joe',
        roleName: 'JOE sebagai Ilham',
        stageDirection: 'Cemberut kecewa',
        text: 'Yah, pelit banget sih! Katanya kita harus gotong royong dan saling membantu sesama teman?',
      },
      {
        speaker: 'jora',
        roleName: 'JORA sebagai Zahra',
        stageDirection: 'Mengajak seluruh kelas menilai',
        text: 'Wah teman-teman, dengar tuh alasan Ilham! Apakah memberi contekan saat ujian termasuk gotong royong yang benar menurut Pancasila?',
      },
    ],
    cliffhangerQuestion:
      'Sila Pancasila apa yang menegaskan integritas dan kejujuran dalam ujian, dan bagaimana cara membantu sahabat yang benar?',
    correctSilas: [1, 5],
    silaExplanation:
      'Mencerminkan Sila ke-1 (kejujuran sebagai akhlak mulia yang diawasi Tuhan Yang Maha Esa) dan Sila ke-5 (keadilan bagi semua peserta ujian yang berjuang secara jujur).',
    solutionOptions: [
      {
        id: 'opt-a',
        label: 'Menolak memberi contekan dengan santun, lalu mengajak Ilham belajar kilat 10 menit sebelum ujian dan belajar bersama untuk ujian berikutnya.',
        isBestPancasila: true,
        feedback:
          'Sangat berintegritas! Sahabat sejati membantu teman menjadi jujur dan mampu mandiri, bukan menjerumuskan pada kecurangan.',
      },
      {
        id: 'opt-b',
        label: 'Memberi contekan diam-diam supaya tetap dianggap sahabat yang kompak.',
        isBestPancasila: false,
        feedback:
          'Salah kaprah! Gotong royong hanya berlaku dalam kebaikan, bukan dalam kecurangan yang merusak kejujuran dan keadilan.',
      },
      {
        id: 'opt-c',
        label: 'Menertawakan Ilham karena malas belajar lalu menjauhinya.',
        isBestPancasila: false,
        feedback:
          'Kurang berempati. Kita perlu tegas menolak kecurangan sambil tetap memotivasi sahabat agar bangkit belajar.',
      },
    ],
    moralLesson:
      'Gotong royong adalah bekerja sama dalam kebaikan. Nilai tinggi tanpa kejujuran tidak bermakna, sedangkan integritas adalah bekal masa depan.',
  },
];

export function findRoleplayCaseByQuery(
  query?: string | null,
  grade?: number | null
): RoleplayCase {
  const q = (query ?? '').trim().toLowerCase();
  if (q) {
    const matched = ROLEPLAY_PANCASILA_CASES.find(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.premise.toLowerCase().includes(q) ||
        c.setting.toLowerCase().includes(q)
    );
    if (matched) return matched;
  }
  if (grade === 7 || grade === 8 || grade === 9) {
    const byGrade = ROLEPLAY_PANCASILA_CASES.find((c) => c.grade === grade);
    if (byGrade) return byGrade;
  }
  return ROLEPLAY_PANCASILA_CASES[0];
}
