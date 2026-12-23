export interface DebateDialogueLine {
  speaker: 'joe' | 'jora';
  text: string;
}

export interface DebateMiniCase {
  id: string;
  grade: 7 | 8 | 9;
  title: string;
  category: string;
  silaLabel: string;
  dilemma: string;
  joeStanceTitle: string;
  joeStanceSummary: string;
  joraStanceTitle: string;
  joraStanceSummary: string;
  dialogue: DebateDialogueLine[];
  studentQuestion: string;
  pancasilaResolution: string;
}

export const DEBATE_MINI_CASES: DebateMiniCase[] = [
  {
    id: 'k7-hp-di-kelas',
    grade: 7,
    title: 'Aturan HP di Kelas: Disita Tegas atau Dipakai Belajar?',
    category: 'Norma & Aturan Sekolah',
    silaLabel: 'Sila 4 & Sila 5',
    dilemma:
      'Sebagian siswa Kelas 7 tertangkap membuka media sosial saat jam pelajaran. Pengurus kelas mengusulkan HP dilarang total dibawa ke sekolah, sementara sebagian siswa lain butuh HP untuk mencari referensi tugas dan menghubungi orang tua saat pulang.',
    joeStanceTitle: 'Tegas Terapkan Larangan & Disiplin',
    joeStanceSummary:
      'Aturan yang jelas dan kotak penitipan HP saat pelajaran menjaga fokus belajar serta keadilan bagi seluruh siswa.',
    joraStanceTitle: 'Boleh Bawa dengan Kesepakatan Bijak',
    joraStanceSummary:
      'HP tetap boleh dibawa untuk keamanan pulang sekolah dan tugas digital, asal dimatikan di dalam tas kecuali seizin guru.',
    dialogue: [
      {
        speaker: 'joe',
        text: 'Halo anak-anak! Menurut Joe, kalau sudah ada pelanggaran di kelas, aturan harus ditegakkan secara tegas. HP sebaiknya dikumpulkan di kotak kelas saat jam belajar agar semua fokus dan adil.',
      },
      {
        speaker: 'jora',
        text: 'Eits, tunggu dulu Joe! Jora setuju fokus belajar itu penting, tetapi bagaimana dengan siswa yang rumahnya jauh di Buol dan harus menghubungi orang tua saat pulang? Bukankah lebih bijak membuat kesepakatan kelas daripada melarang total?',
      },
      {
        speaker: 'joe',
        text: 'Justru karena ada kotak penitipan di meja guru, HP tetap aman dan bisa diambil lagi saat bel pulang. Jadi tidak mengganggu pelajaran, tapi tetap bisa dipakai menghubungi orang tua.',
      },
      {
        speaker: 'jora',
        text: 'Nah, kalau begitu anak-anak dilatih tanggung jawab sekaligus bermusyawarah menentukan sanksi jika melanggar. Sekarang Jora dan Joe ingin dengar pendapat kalian di kelas!',
      },
    ],
    studentQuestion:
      'Jika kalian menjadi ketua kelas, aturan mana yang paling adil dan mencerminkan musyawarah Sila ke-4? Jelaskan alasanmu!',
    pancasilaResolution:
      'Sesuai Sila ke-4 (Musyawarah) dan Sila ke-5 (Keadilan), aturan kelas terbaik disusun bersama: HP boleh dibawa untuk keperluan darurat dan belajar seizin guru, namun wajib dititipkan atau dinonaktifkan selama KBM dengan sanksi edukatif yang disepakati bersama.',
  },
  {
    id: 'k7-piket-kelas',
    grade: 7,
    title: 'Teman Sering Kabur Piket: Lapor Guru atau Ajak Bicara?',
    category: 'Gotong Royong',
    silaLabel: 'Sila 3 & Sila 5',
    dilemma:
      'Tiga kali berturut-turut, seorang anggota regu piket langsung pulang sebelum menyapu kelas sehingga teman sekelompoknya harus bekerja lebih berat.',
    joeStanceTitle: 'Catat & Laporkan ke Wali Kelas',
    joeStanceSummary:
      'Keadilan harus ditegakkan agar teman yang rajin tidak dirugikan dan ada tanggung jawab nyata.',
    joraStanceTitle: 'Tanya Alasannya & Ajak Kerja Sama',
    joraStanceSummary:
      'Bisa jadi teman tersebut ada urusan keluarga mendesak; pendekatan kekeluargaan menjaga persatuan kelas.',
    dialogue: [
      {
        speaker: 'joe',
        text: 'Menurut Joe, piket itu kewajiban bersama. Kalau sudah tiga kali kabur tanpa kabar, sebaiknya langsung dicatat dan dilaporkan ke wali kelas supaya adil untuk teman yang rajin.',
      },
      {
        speaker: 'jora',
        text: 'Sabar dulu Joe! Bagaimana kalau teman itu terburu-buru karena membantu orang tuanya atau ketinggalan kendaraan? Jora rasa kita tanya baik-baik dulu alasannya secara kekeluargaan.',
      },
      {
        speaker: 'joe',
        text: 'Boleh ditanya dulu, Jora. Tapi kalau ternyata hanya malas, tetap harus ada jadwal pengganti supaya tidak kebiasaan membebani teman lain.',
      },
      {
        speaker: 'jora',
        text: 'Setuju! Empati tetap jalan, disiplin juga terjaga. Menurut anak-anak di kelas, langkah pertama apa yang paling tepat dilakukan?',
      },
    ],
    studentQuestion:
      'Bagaimana cara menyelesaikan masalah piket ini agar keadilan (Sila 5) dan persatuan kelas (Sila 3) tetap terjaga?',
    pancasilaResolution:
      'Lakukan tabayyun/dialog kekeluargaan terlebih dahulu untuk memahami kendala teman. Jika ada alasan mendesak, tukar jadwal piket secara adil; jika lalai tanpa alasan, terapkan kesepakatan regu piket bersama sebelum melibatkan wali kelas.',
  },
  {
    id: 'k7-keberagaman-ekskul',
    grade: 7,
    title: 'Pentas Budaya Sekolah: Lagu Daerah atau Musik Modern?',
    category: 'Bhinneka Tunggal Ika',
    silaLabel: 'Sila 3',
    dilemma:
      'Untuk acara pentas seni SMPN 2 BIAU, separuh kelas ingin menampilkan tarian dan lagu daerah Buol, sedangkan separuh lainnya ingin menampilkan dance pop modern.',
    joeStanceTitle: 'Utamakan Budaya Daerah Buol',
    joeStanceSummary:
      'Generasi muda wajib menjaga warisan budaya lokal seperti Bvuoyo Lripu dan Morindo agar tidak punah.',
    joraStanceTitle: 'Kolaborasi Tradisional & Modern',
    joraStanceSummary:
      'Menggabungkan unsur musik daerah dengan koreografi modern kreatif membuat semua siswa bersemangat ikut tampil.',
    dialogue: [
      {
        speaker: 'joe',
        text: 'Joe dukung penuh penampilan lagu dan tari daerah Buol! Kalau bukan pelajar SMP di Biau yang melestarikan budaya kita sendiri, siapa lagi?',
      },
      {
        speaker: 'jora',
        text: 'Betul sekali Joe, budaya Buol itu keren! Tapi biar teman-teman yang suka musik modern tidak merasa tersisih, bagaimana kalau kita buat kolaborasi kreatif antara lagu daerah dan gerak modern yang sopan?',
      },
      {
        speaker: 'joe',
        text: 'Wah, ide kolaborasi itu menarik juga, Jora! Asalkan identitas budaya daerahnya tetap menjadi bintang utama dan semua anggota kelas terlibat.',
      },
      {
        speaker: 'jora',
        text: 'Nah, coba anak-anak pilih dan berikan ide pentas terbaik menurut kalian!',
      },
    ],
    studentQuestion:
      'Bagaimana cara menyatukan dua selera berbeda ini agar mencerminkan semangat Bhinneka Tunggal Ika?',
    pancasilaResolution:
      'Perbedaan selera bukan alasan perpecahan. Melalui musyawarah, kelas dapat memadukan identitas budaya lokal Buol dengan kreativitas modern sehingga seluruh siswa bangga melestarikan warisan daerah sekaligus bebas berkarya.',
  },
  {
    id: 'k8-grup-wa-hoaks',
    grade: 8,
    title: 'Kabar Libur Sekolah di Grup WA: Langsung Sebar atau Cek Dulu?',
    category: 'Etika Ruang Digital',
    silaLabel: 'Sila 2 & Sila 3',
    dilemma:
      'Malam hari beredar pesan berantai di grup WhatsApp kelas bahwa besok sekolah diliburkan karena rapat mendadak, namun tidak ada surat resmi dari kepala sekolah maupun wali kelas.',
    joeStanceTitle: 'Tahan & Verifikasi Sumber Resmi',
    joeStanceSummary:
      'Menyebarkan info belum pasti bisa merugikan teman yang akhirnya membolos dan melanggar etika digital.',
    joraStanceTitle: 'Ingatkan Teman dengan Sopan di Grup',
    joraStanceSummary:
      'Selain tidak menyebarkan, siswa perlu aktif meluruskan kabar di grup secara santun agar teman lain tidak terkecoh.',
    dialogue: [
      {
        speaker: 'joe',
        text: 'Hati-hati anak-anak! Kalau tidak ada pengumuman resmi dari Pak Guru atau sekolah, jangan sekali-kali meneruskan pesan itu. Bisa-bisa satu kelas kena alpha massal!',
      },
      {
        speaker: 'jora',
        text: 'Benar Joe! Tapi diam saja kadang belum cukup karena teman lain mungkin sudah telanjur percaya. Jora sarankan langsung konfirmasi sopan ke wali kelas lalu bagikan klarifikasinya di grup.',
      },
      {
        speaker: 'joe',
        text: 'Setuju, Jora! Prinsip saring sebelum sharing itu wujud tanggung jawab warga digital yang cerdas.',
      },
      {
        speaker: 'jora',
        text: 'Menurut kalian, kalau ada teman yang sudah telanjur menyebar hoaks di grup, bagaimana cara menegurnya tanpa mempermalukan?',
      },
    ],
    studentQuestion:
      'Apa langkah konkret kalian malam itu agar tidak ikut menyebar hoaks sekaligus menjaga suasana grup kelas tetap rukun?',
    pancasilaResolution:
      'Menerapkan prinsip "Saring Sebelum Sharing": verifikasi ke wali kelas/pihak sekolah, tidak meneruskan pesan tak jelas, dan mengingatkan pengirim secara santun sesuai nilai kemanusiaan (Sila 2) dan persatuan (Sila 3).',
  },
  {
    id: 'k8-ketua-osis',
    grade: 8,
    title: 'Pemilihan Ketua OSIS: Pilih Teman Dekat atau Program Terbaik?',
    category: 'Demokrasi Pancasila',
    silaLabel: 'Sila 4',
    dilemma:
      'Sahabat akrabmu mencalonkan diri menjadi Ketua OSIS dan memintamu mengajak teman sekelas memilihnya, padahal kandidat lain memiliki program kerja yang jauh lebih jelas untuk kepentingan siswa.',
    joeStanceTitle: 'Pilih Objektif Berdasarkan Visi-Misi',
    joeStanceSummary:
      'Demokrasi sehat menuntut pemilih menilai kemampuan dan program nyata, bukan sekadar kedekatan pribadi.',
    joraStanceTitle: 'Tetap Jaga Persahabatan Saat Berbeda Pilihan',
    joraStanceSummary:
      'Kita tetap bisa jujur mendukung program terbaik sekaligus menyemangati sahabat agar berani berbenah dan sportif.',
    dialogue: [
      {
        speaker: 'joe',
        text: 'Dalam pemilihan OSIS, suara kita menentukan kemajuan sekolah setahun ke depan. Joe tegas memilih calon dengan visi-misi paling masuk akal, bukan karena teman dekat.',
      },
      {
        speaker: 'jora',
        text: 'Betul Joe, tapi anak SMP sering serba salah karena takut dimusuhi sahabatnya. Menurut Jora, hak pilih itu rahasia, dan kita bisa bantu sahabat memperbaiki programnya tanpa memaksa orang lain.',
      },
      {
        speaker: 'joe',
        text: 'Tepat sekali! Persahabatan sejati justru saling menghargai pilihan yang jujur dan demokratis.',
      },
      {
        speaker: 'jora',
        text: 'Nah anak-anak, kalau kalian di posisi ini, apa yang akan kalian katakan kepada sahabat kalian?',
      },
    ],
    studentQuestion:
      'Bagaimana menerapkan asas LUBER JURDIL dalam pemilihan OSIS tanpa merusak persahabatan?',
    pancasilaResolution:
      'Demokrasi Pancasila (Sila 4) menjunjung pilihan rasional demi kepentingan bersama serta sikap jujur dan rahasia. Kita mendukung proses yang sportif dan tetap menjaga persahabatan siapa pun yang terpilih.',
  },
  {
    id: 'k8-ejekan-medsos',
    grade: 8,
    title: 'Komentar Mengejek di Media Sosial: Balas Keras atau Laporkan?',
    category: 'Kemanusiaan & Anti-Perundungan',
    silaLabel: 'Sila 2',
    dilemma:
      'Salah satu siswa mengunggah karya gambarnya di media sosial, lalu beberapa akun anonim menuliskan komentar mengejek yang membuatnya sedih dan enggan masuk sekolah.',
    joeStanceTitle: 'Simpan Bukti & Laporkan ke Guru BK',
    joeStanceSummary:
      'Perundungan siber (cyberbullying) tidak boleh dibiarkan; dokumentasi dan laporan resmi melindungi korban.',
    joraStanceTitle: 'Banjiri Dukungan Positif untuk Korban',
    joraStanceSummary:
      'Teman sekelas harus segera merangkul korban secara langsung dan memberi komentar apresiasi agar mentalnya pulih.',
    dialogue: [
      {
        speaker: 'joe',
        text: 'Cyberbullying itu melanggar nilai kemanusiaan dan aturan hukum! Menurut Joe, jangan dibalas dengan kata kasar. Tangkap layar buktinya, blokir akunnya, dan laporkan ke guru BK.',
      },
      {
        speaker: 'jora',
        text: 'Setuju banget Joe! Dan yang tidak kalah penting, kita sebagai teman sekelas harus segera menyemangati teman kita yang sedih itu supaya dia tahu tidak sendirian.',
      },
      {
        speaker: 'joe',
        text: 'Betul! Melapor melindungi dari pelaku, sedangkan empati teman menguatkan hati korban.',
      },
      {
        speaker: 'jora',
        text: 'Yuk anak-anak, apa aksi nyata pertama yang bisa kalian lakukan jika melihat teman diejek di media sosial?',
      },
    ],
    studentQuestion:
      'Mengapa membalas ejekan dengan ejekan justru memperburuk masalah, dan solusi apa yang sesuai Sila ke-2?',
    pancasilaResolution:
      'Sesuai Sila ke-2 (Kemanusiaan yang Adil dan Beradab), hindari membalas kebencian. Dukung korban dengan empati, dokumentasikan bukti, blokir/laporkan akun pelaku, dan sampaikan ke guru atau orang tua.',
  },
  {
    id: 'k9-sampah-kantin',
    grade: 9,
    title: 'Sampah Plastik di Kantin: Denda Uang atau Aksi Bawa Tumbler?',
    category: 'Tanggung Jawab Warga Negara',
    silaLabel: 'Sila 3 & Sila 5',
    dilemma:
      'Setiap selesai istirahat, halaman sekolah dipenuhi gelas plastik sekali pakai. OSIS mengusulkan denda uang bagi siswa yang membuang sampah sembarangan, sedangkan kelompok pecinta lingkungan mengusulkan wajib bawa botol minum sendiri.',
    joeStanceTitle: 'Terapkan Sanksi Tegas & Pengawasan',
    joeStanceSummary:
      'Kesadaran butuh penegakan aturan nyata agar siswa disiplin membuang sampah pada tempatnya.',
    joraStanceTitle: 'Gerakan Tumbler & Apresiasi Kelas Terbersih',
    joraStanceSummary:
      'Mengurangi plastik dari sumbernya dan memberi penghargaan kelas terbersih menumbuhkan kesadaran jangka panjang.',
    dialogue: [
      {
        speaker: 'joe',
        text: 'Sampah plastik di kantin makin menumpuk setiap hari. Joe menilai perlu aturan tegas dan sanksi mendidik bagi pelanggar supaya semua peduli kebersihan sekolah.',
      },
      {
        speaker: 'jora',
        text: 'Kalau hanya mengandalkan denda, nanti siswa patuh cuma saat diawasi saja, Joe. Lebih keren lagi kalau kita gerakan bawa tumbler dan kotak makan sendiri plus apresiasi kelas terbersih!',
      },
      {
        speaker: 'joe',
        text: 'Kalau gerakan tumbler dijalankan sambil tetap ada sanksi sosial positif seperti kerja bakti bagi pelanggar, pasti sekolah kita jadi super bersih!',
      },
      {
        speaker: 'jora',
        text: 'Bagaimana menurut kakak-kakak Kelas 9? Mana program yang paling efektif diterapkan di sekolah kita?',
      },
    ],
    studentQuestion:
      'Sebagai calon lulusan SMP, program lingkungan seperti apa yang paling adil, mendidik, dan berkelanjutan?',
    pancasilaResolution:
      'Menjaga lingkungan adalah kewajiban warga negara. Kombinasi kebiasaan preventif (bawa tumbler & kurangi plastik) bersama sanksi edukatif (bukan semata denda uang) membentuk kesadaran kolektif yang adil.',
  },
  {
    id: 'k9-kerja-kelompok-nilai',
    grade: 9,
    title: 'Anggota Kelompok Numpang Nama: Tetap Tulis atau Coret?',
    category: 'Keadilan & Integritas',
    silaLabel: 'Sila 1 & Sila 5',
    dilemma:
      'Menjelang pengumpulan proyek akhir Pendidikan Pancasila, satu anggota kelompok sama sekali tidak ikut mengerjakan tugas meski sudah dihubungi, lalu meminta namanya tetap dicantumkan agar mendapat nilai bagus.',
    joeStanceTitle: 'Jujur Laporkan Kontribusi Apa Adanya',
    joeStanceSummary:
      'Mencantumkan nama tanpa kontribusi melatih ketidakjujuran dan tidak adil bagi anggota yang bekerja keras.',
    joraStanceTitle: 'Beri Tugas Akhir Sebelum Tenggat',
    joraStanceSummary:
      'Beri kesempatan terakhir mengerjakan bagian presentasi atau rangkuman agar ia tetap belajar bertanggung jawab.',
    dialogue: [
      {
        speaker: 'joe',
        text: 'Integritas itu penting! Kalau sama sekali tidak ikut bekerja, menuliskan namanya sama saja tidak jujur dan tidak adil bagi teman-teman yang begadang mengerjakan proyek.',
      },
      {
        speaker: 'jora',
        text: 'Iya Joe, tapi sebelum mencoret namanya, bagaimana kalau kita beri kesempatan terakhir dengan porsi tugas yang jelas—misalnya menyiapkan materi presentasi—lalu laporkan pembagian tugas secara transparan ke guru?',
      },
      {
        speaker: 'joe',
        text: 'Bagus sekali! Dengan lembar pembagian peran yang jujur, Pak Guru bisa menilai adil siapa yang berkontribusi penuh dan siapa yang perlu pembinaan.',
      },
      {
        speaker: 'jora',
        text: 'Menurut siswa Kelas 9, keputusan mana yang paling adil sekaligus mendidik?',
      },
    ],
    studentQuestion:
      'Bagaimana cara menyikapi teman yang "numpang nama" agar nilai kejujuran (Sila 1) dan keadilan (Sila 5) tetap tegak?',
    pancasilaResolution:
      'Berikan peringatan dan porsi tugas jelas sebelum tenggat. Saat pengumpulan, lampirkan daftar kontribusi secara jujur kepada guru sehingga penilaian adil dan mendorong tanggung jawab pribadi.',
  },
  {
    id: 'k9-toleransi-ibadah',
    grade: 9,
    title: 'Jadwal Latihan Lomba Bentrok Waktu Ibadah Teman',
    category: 'Toleransi & Kebebasan Beragama',
    silaLabel: 'Sila 1 & Sila 3',
    dilemma:
      'Tim lomba sekolah menjadwalkan latihan intensif pada hari dan jam yang bersamaan dengan jadwal ibadah rutin sebagian anggota tim.',
    joeStanceTitle: 'Geser Jadwal Demi Hak Ibadah',
    joeStanceSummary:
      'Kebebasan beribadah dijamin UUD NRI 1945 Pasal 29; jadwal lomba wajib menghormati waktu ibadah setiap anggota.',
    joraStanceTitle: 'Atur Jadwal Fleksibel & Saling Menjaga',
    joraStanceSummary:
      'Musyawarahkan waktu latihan pengganti agar tidak ada satu pun teman yang terpaksa memilih antara ibadah dan prestasi.',
    dialogue: [
      {
        speaker: 'joe',
        text: 'Di Indonesia, hak beribadah dijamin langsung oleh Pancasila Sila Pertama dan Pasal 29 UUD 1945. Jadi jadwal latihan wajib digeser atau diberi jeda ibadah!',
      },
      {
        speaker: 'jora',
        text: 'Setuju seratus persen, Joe! Tim yang hebat justru tim yang saling menjaga ibadah temannya. Kalau kita musyawarahkan jadwal pengganti bersama, semua jadi tenang dan makin kompak!',
      },
      {
        speaker: 'joe',
        text: 'Toleransi sejati terbukti bukan cuma di teori buku, melainkan dari keputusan kecil seperti mengatur jadwal latihan.',
      },
      {
        speaker: 'jora',
        text: 'Anak-anak, coba ceritakan contoh sikap toleransi lain yang bisa langsung kita praktikkan di lingkungan sekolah!',
      },
    ],
    studentQuestion:
      'Bagaimana jadwal latihan tim seharusnya diatur agar mencerminkan Pasal 29 UUD NRI 1945 dan Sila ke-1 & ke-3?',
    pancasilaResolution:
      'Hormati waktu ibadah setiap anggota tim sebagai hak konstitusional (Pasal 29 UUD NRI 1945). Melalui musyawarah, atur jeda ibadah atau geser jadwal latihan sehingga seluruh anggota dapat berprestasi tanpa mengorbankan keyakinannya.',
  },
];

export function findDebateCaseByQuery(query: string, preferredGrade?: 7 | 8 | 9): DebateMiniCase {
  const q = String(query || '')
    .toLowerCase()
    .trim();
  if (q) {
    const direct = DEBATE_MINI_CASES.find(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.dilemma.toLowerCase().includes(q) ||
        c.silaLabel.toLowerCase().includes(q)
    );
    if (direct) return direct;
    const words = q.split(/\s+/).filter((w) => w.length >= 3);
    if (words.length > 0) {
      let best: DebateMiniCase | null = null;
      let bestScore = 0;
      for (const c of DEBATE_MINI_CASES) {
        const hay = `${c.title} ${c.category} ${c.dilemma} ${c.silaLabel}`.toLowerCase();
        const score = words.reduce((acc, w) => acc + (hay.includes(w) ? 1 : 0), 0);
        if (score > bestScore) {
          bestScore = score;
          best = c;
        }
      }
      if (best) return best;
    }
  }
  const byGrade = preferredGrade
    ? DEBATE_MINI_CASES.filter((c) => c.grade === preferredGrade)
    : DEBATE_MINI_CASES;
  return byGrade[0] ?? DEBATE_MINI_CASES[0];
}
