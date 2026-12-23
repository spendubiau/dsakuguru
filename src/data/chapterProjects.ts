export type ProjectWorkMode = 'Individu' | 'Kelompok';

export type ProjectFormatType =
  | 'Poster Digital'
  | 'Presentasi Langsung'
  | 'Video Tugas'
  | 'Infografis & Pameran'
  | 'Podcast / Wawancara';

export interface ChapterProjectTask {
  id: string;
  mode: ProjectWorkMode;
  format: ProjectFormatType;
  judul: string;
  deskripsi: string;
  targetProduk: string;
  estimasiWaktu: string;
  langkahKerja: string[];
  kriteriaPenilaian: string[];
}

export interface ChapterJoyfulActivity {
  judul: string;
  format: string;
  panduan: string;
  pengalamanPositif: string;
}

export interface ChapterDeepLearningProfile {
  mindfulReflection: string;
  joyfulActivity: ChapterJoyfulActivity;
  projectTasks: ChapterProjectTask[];
}

export const CHAPTER_DEEP_LEARNING_PROFILES: Record<string, ChapterDeepLearningProfile> = {
  // ===================== KELAS 7 =====================
  'k7-bab1': {
    mindfulReflection:
      'Tarik napas sejenak dan bayangkan suasana sidang BPUPKI tahun 1945: para pendiri bangsa dari latar belakang berbeda duduk bersama demi masa depan kita hari ini. Apa satu sikap keteladanan mereka yang paling ingin kamu tumbuhkan selama belajar bab ini?',
    joyfulActivity: {
      judul: 'Estafet Lini Masa & Tebak Tokoh Perumus Pancasila',
      format: 'Permainan Kartu Cepat Berkelompok (10 Menit)',
      panduan:
        'Setiap kelompok berlomba menyusun urutan peristiwa BPUPKI, Panitia Sembilan, Piagam Jakarta, hingga sidang PPKI 18 Agustus 1945 dengan benar lalu meneriakkan yel-yel satu kata nilai Pancasila tercepat.',
      pengalamanPositif:
        'Siswa merasakan serunya belajar sejarah secara aktif, saling mendukung dalam kelompok, dan bangga mengenal jasa para pendiri bangsa.',
    },
    projectTasks: [
      {
        id: 'k7-bab1-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Lini Masa Kelahiran Pancasila',
        deskripsi:
          'Buat poster digital (Canva/PowerPoint atau gambar rapi difoto) yang merangkum perjalanan kelahiran Pancasila dari sidang BPUPKI hingga pengesahan PPKI 18 Agustus 1945 beserta 1 teladan yang kamu terapkan di sekolah.',
        targetProduk: '1 file Poster Digital ukuran A4/Instagram (JPG/PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Catat 4 tanggal penting kelahiran Pancasila beserta tokoh utamanya.',
          'Susun alur kronologis yang mudah dibaca dengan warna dan ilustrasi menarik.',
          'Tambahkan kotak komitmen pribadi: "Cara Saya Meneladani Pendiri Bangsa di SMPN 2 BIAU".',
        ],
        kriteriaPenilaian: [
          'Ketepatan urutan tanggal dan tokoh sejarah kelahiran Pancasila.',
          'Kreativitas tata letak, keterbacaan teks, dan kerapian desain.',
          'Keaslian refleksi sikap teladan dalam kehidupan siswa.',
        ],
      },
      {
        id: 'k7-bab1-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Galeri Nilai Keteladanan Panitia Sembilan',
        deskripsi:
          'Secara berkelompok (4–5 siswa), siapkan presentasi langsung di depan kelas tentang semangat musyawarah, toleransi, dan mengutamakan persatuan saat perubahan sila pertama Piagam Jakarta.',
        targetProduk: 'Presentasi 5 menit di depan kelas + 1 lembar peta konsep karton/slide',
        estimasiWaktu: '2 × 40 Menit (Persiapan & Tampil)',
        langkahKerja: [
          'Bagi peran kelompok: pembuka, pemapar kronologi, penganalisis nilai musyawarah, dan pemandu tanya-jawab.',
          'Hubungkan nilai kompromi luhur pendiri bangsa dengan contoh keputusan musyawarah di kelas.',
          'Tampil bergantian secara percaya diri dan tanggapi 1 pertanyaan teman kelas.',
        ],
        kriteriaPenilaian: [
          'Penguasaan isi materi dan alur penjelasan yang runtut.',
          'Kekompakan pembagian peran seluruh anggota kelompok.',
          'Kesantunan komunikasi dan kepercayaan diri saat presentasi.',
        ],
      },
      {
        id: 'k7-bab1-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Drama Mini "Semangat Musyawarah 1945 di Kelasku"',
        deskripsi:
          'Rekam video berdurasi 1–2 menit yang menampilkan adegan perbandingan semangat musyawarah pendiri bangsa dengan cara siswa SMP menyelesaikan perbedaan pendapat di kelas secara damai.',
        targetProduk: 'Video pendek MP4 (1–2 menit) dengan suara jelas dan teks judul',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Tulis naskah singkat 3 adegan: konflik pendapat, proses musyawarah, dan kesepakatan bersama.',
          'Rekam menggunakan ponsel di area sekolah dengan pencahayaan terang dan suara jernih.',
          'Akhiri video dengan pesan 1 kalimat tentang arti Pancasila bagi generasi muda Buol.',
        ],
        kriteriaPenilaian: [
          'Kesesuaian alur cerita dengan nilai musyawarah dan persatuan Pancasila.',
          'Ekspresi peran, kejelasan audio, dan kreativitas penyuntingan.',
          'Kolaborasi merata di balik dan di depan kamera.',
        ],
      },
    ],
  },

  'k7-bab2': {
    mindfulReflection:
      'Bayangkan jika sehari saja di sekolah atau jalan raya Kota Buol tidak ada aturan sama sekali. Sadarilah bahwa norma hadir bukan untuk membatasi kebebasan kita, melainkan melindungi kenyamanan dan rasa aman kita bersama.',
    joyfulActivity: {
      judul: 'Tebak Norma Kilat & Kartu Solusi Adil',
      format: 'Kuis Interaktif Gerak & Pilihan Cepat (10 Menit)',
      panduan:
        'Guru/robot membacakan 6 situasi harian siswa SMP. Tiap kelompok mengangkat kartu "Agama / Kesusilaan / Kesopanan / Hukum" secara serentak lalu menjelaskan alasan santunnya sambil mendapat poin apresiasi kelas.',
      pengalamanPositif:
        'Suasana kelas menjadi hidup, antusias, dan siswa menyadari norma ada di setiap aktivitas kecil mereka sehari-hari.',
    },
    projectTasks: [
      {
        id: 'k7-bab2-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: 4 Jenis Norma dalam Keseharian Pelajar SMP',
        deskripsi:
          'Rancang poster digital yang menampilkan 4 jenis norma (agama, kesusilaan, kesopanan, hukum) lengkap dengan masing-masing 1 contoh nyata di lingkungan sekolah dan sanksinya.',
        targetProduk: '1 Poster Digital infografis 4 kolom (PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Siapkan 4 blok warna berbeda untuk tiap jenis norma.',
          'Tuliskan pengertian singkat, 1 contoh perilaku nyata di sekolah, dan manfaat mematuhinya.',
          'Tambahkan slogan ajakan disiplin yang positif dan ramah remaja.',
        ],
        kriteriaPenilaian: [
          'Ketepatan pembedaan 4 norma beserta contoh konkretnya.',
          'Kejelasan hierarki visual dan daya tarik desain poster.',
          'Bahasa persuasif yang santun dan bebas kesalahan ejaan.',
        ],
      },
      {
        id: 'k7-bab2-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Piagam Kesepakatan Kelas Berkeadilan',
        deskripsi:
          'Diskusikan dalam kelompok untuk menyusun 5 aturan kesepakatan kelas yang adil, disepakati bersama, serta mencerminkan semangat UUD NRI Tahun 1945, lalu presentasikan untuk dipilih kelas.',
        targetProduk: 'Presentasi langsung + poster/slide Piagam Kesepakatan Kelas',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Identifikasi 3 kendala ketertiban yang sering terjadi di kelas (kebersihan, ketepatan waktu, saling menghormati).',
          'Rumuskan aturan beserta konsekuensi edukatif (bukan hukuman kasar).',
          'Presentasikan di depan kelas dan kumpulkan masukan teman lain secara demokratis.',
        ],
        kriteriaPenilaian: [
          'Keadilan, kelayakan, dan sifat mendidik dari kesepakatan yang dibuat.',
          'Keterkaitan dengan prinsip norma dan aturan konstitusi.',
          'Kemampuan berargumentasi santun saat sesi tanggapan kelas.',
        ],
      },
      {
        id: 'k7-bab2-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Kampanye "Tertib itu Keren!" di Lingkungan Sekolah',
        deskripsi:
          'Buat video kampanye kreatif berdurasi 60–90 detik yang mengajak teman sebaya mematuhi tata tertib sekolah, antre kantin, dan etika berlalu lintas sebagai wujud warga negara taat hukum.',
        targetProduk: 'Video pendek vertikal/lanskap (60–90 detik)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Pilih 3 perilaku tertib di sekolah atau jalan sekitar sekolah sebagai adegan utama.',
          'Tunjukkan perbandingan singkat "Sebelum Tertib vs Sesudah Tertib" dengan gaya ceria.',
          'Sisipkan teks ajakan singkat dan kredit nama seluruh anggota kelompok.',
        ],
        kriteriaPenilaian: [
          'Kejelasan pesan ketaatan norma dan hukum bagi pelajar.',
          'Kreativitas visual, tempo penyampaian, dan kualitas audio.',
          'Partisipasi aktif seluruh anggota kelompok.',
        ],
      },
    ],
  },

  'k7-bab3': {
    mindfulReflection:
      'Lihatlah sekeliling kita di Kabupaten Buol yang indah dengan pesisir, perbukitan, dan keramahannya — lalu bayangkan ribuan wilayah lain dari Sabang sampai Merauke. Mari kita belajar dengan penuh rasa syukur agar memahami mengapa daerah kita dan seluruh Indonesia adalah satu kesatuan yang utuh.',
    joyfulActivity: {
      judul: 'Jelajah Peta Nusantara & Tebak Pesona Daerah',
      format: 'Tantangan Peta Interaktif Berkelompok (10 Menit)',
      panduan:
        'Setiap kelompok memilih 1 kartu wilayah Indonesia (termasuk Sulawesi Tengah & Buol) lalu memeragakan/mendeskripsikan ciri geografis dan keunggulannya dalam 30 detik agar kelompok lain menebak wilayahnya.',
      pengalamanPositif:
        'Menumbuhkan rasa kagum, cinta tanah air, dan kebanggaan terhadap karakteristik daerah sendiri dalam bingkai NKRI.',
    },
    projectTasks: [
      {
        id: 'k7-bab3-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Pesona Karakteristik Daerahku (Kabupaten Buol) dalam NKRI',
        deskripsi:
          'Buat poster digital bergaya majalah wisata edukasi yang memperkenalkan kekhasan geografis, potensi alam, dan peran Kabupaten Buol sebagai bagian tak terpisahkan dari NKRI.',
        targetProduk: '1 Poster Digital promosi daerah edukatif (JPG/PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Kumpulkan 3 fakta menarik tentang kondisi alam, tradisi, atau potensi Kabupaten Buol.',
          'Rancang poster dengan judul mencolok, peta/ikon lokal, dan 3 poin fakta singkat.',
          'Tuliskan 1 kalimat ajakan menjaga kelestarian daerah demi keutuhan NKRI.',
        ],
        kriteriaPenilaian: [
          'Keakuratan informasi karakteristik daerah dan kaitannya dengan NKRI.',
          'Estetika visual, pemilihan warna, dan keterbacaan informasi.',
          'Orisinalitas narasi kebanggaan daerah.',
        ],
      },
      {
        id: 'k7-bab3-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Pameran Mini "Indonesia Satu, Daerah Berdaya"',
        deskripsi:
          'Setiap kelompok mempresentasikan karakteristik satu provinsi/pulau besar di Indonesia beserta kontribusinya bagi persatuan NKRI dalam format presentasi pameran kelas.',
        targetProduk: 'Presentasi langsung 5 menit + lembar fakta/slide peta wilayah',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Pilih 1 wilayah Nusantara yang berbeda antar kelompok.',
          'Rangkum letak geografis, kekayaan sumber daya, budaya khas, dan alasan pentingnya bagi NKRI.',
          'Sajikan secara antusias di depan kelas disertai 1 pertanyaan kuis untuk pendengar.',
        ],
        kriteriaPenilaian: [
          'Kelengkapan dan kebenaran data geografis serta kultural wilayah.',
          'Pengaitan yang kuat dengan semangat persatuan dan kesatuan bangsa.',
          'Interaksi positif dengan audiens kelas saat presentasi.',
        ],
      },
      {
        id: 'k7-bab3-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Vlog Reporter Cilik "Cinta Daerah, Cinta NKRI"',
        deskripsi:
          'Buat video reportase singkat (1–2 menit) bertema pengenalan lingkungan sekitar sekolah/daerah Buol dan komitmen pelajar SMP menjaga persatuan bangsa.',
        targetProduk: 'Video vlog/reportase pendek MP4 (1–2 menit)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Tunjuk 1–2 presenter/reporter, kameramen, dan penulis naskah dalam kelompok.',
          'Rekam pembukaan ceria, 2 informasi keunggulan daerah, serta wawancara singkat dengan 1 teman/guru.',
          'Tutup dengan salam persatuan NKRI secara kompak.',
        ],
        kriteriaPenilaian: [
          'Kejelasan pesan cinta daerah dan semangat kesatuan NKRI.',
          'Kepercayaan diri pembawa acara serta kejernihan gambar dan suara.',
          'Kerja sama tim dalam produksi video.',
        ],
      },
    ],
  },

  'k7-bab4': {
    mindfulReflection:
      'Di ruang kelas kita saja, setiap teman memiliki suku, kebiasaan, bakat, dan latar belakang yang unik. Mari kita buka pikiran dan hati hari ini untuk melihat perbedaan bukan sebagai jarak, melainkan kekayaan yang membuat persahabatan kita jauh lebih berwarna.',
    joyfulActivity: {
      judul: 'Bingo Persahabatan Bhinneka Tunggal Ika',
      format: 'Permainan Saling Mengenal di Kelas (10 Menit)',
      panduan:
        'Siswa mencari teman sekelas yang memiliki keunikan berbeda (makanan daerah favorit, bahasa daerah yang dikuasai, hobi, atau cita-cita berbeda) lalu mengucapkan 1 pujian tulus kepada teman tersebut.',
      pengalamanPositif:
        'Mencairkan sekat pertemanan, membangun empati, dan menumbuhkan kegembiraan dalam merayakan keberagaman di kelas.',
    },
    projectTasks: [
      {
        id: 'k7-bab4-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Kampanye Anti-Ejekan & Sahabat Bhinneka',
        deskripsi:
          'Desain poster digital bertema toleransi keberagaman suku, agama, ras, dan antargolongan (SARA) yang mengajak siswa SMP menolak perundungan serta saling menghargai.',
        targetProduk: '1 Poster Digital kampanye toleransi (PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Tentukan pesan utama poster yang singkat, kuat, dan mudah diingat.',
          'Sertakan 3 aksi nyata menghargai perbedaan di sekolah.',
          'Gunakan ilustrasi keragaman yang inklusif dan warna harmonis.',
        ],
        kriteriaPenilaian: [
          'Ketajaman pesan toleransi dan kesesuaian dengan Bhinneka Tunggal Ika.',
          'Kreativitas visual dan kemudahan dibaca dari jarak jauh.',
          'Kebermaknaan 3 contoh aksi nyata yang dicantumkan.',
        ],
      },
      {
        id: 'k7-bab4-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Parade Mini Keberagaman Nusantara',
        deskripsi:
          'Kelompok menampilkan presentasi kreatif tentang 1 bentuk keberagaman di Indonesia (bahasa daerah, rumah adat, pakaian adat, atau kuliner tradisional) beserta nilai persatuannya.',
        targetProduk: 'Presentasi langsung 5 menit + media visual/alat peraga sederhana',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Riset singkat keunikan budaya yang dipilih dan maknanya bagi masyarakat.',
          'Siapkan 1 ungkapan sapaan ramah dari bahasa daerah tersebut untuk diajarkan ke kelas.',
          'Tutup presentasi dengan kesimpulan cara menjaga keharmonisan dalam keberagaman.',
        ],
        kriteriaPenilaian: [
          'Akurasi dan penghormatan terhadap budaya yang dipresentasikan.',
          'Kreativitas penyampaian yang menghidupkan suasana kelas.',
          'Kerja sama dan kekompakan seluruh anggota kelompok.',
        ],
      },
      {
        id: 'k7-bab4-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Wawancara Harmoni "Beda Itu Indah"',
        deskripsi:
          'Rekam video berdurasi 1–2 menit berisi wawancara singkat dengan teman atau guru tentang pengalaman indah berteman lintas suku/budaya di SMPN 2 BIAU.',
        targetProduk: 'Video dokumenter/wawancara singkat (1–2 menit)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Susun 3 pertanyaan ramah tentang indahnya keberagaman di sekolah.',
          'Lakukan wawancara singkat dengan 2–3 narasumber di lingkungan sekolah secara sopan.',
          'Sunting dengan teks judul, nama narasumber, dan penutup pesan Bhinneka Tunggal Ika.',
        ],
        kriteriaPenilaian: [
          'Kesantunan wawancara dan kekuatan pesan keberagaman.',
          'Kejelasan audio, kestabilan gambar, dan alur video.',
          'Pembagian tugas kelompok yang adil.',
        ],
      },
    ],
  },

  'k7-bab5': {
    mindfulReflection:
      'Coba ingat satu tempat alam atau tradisi budaya lokal di sekitar rumahmu yang membuatmu merasa nyaman dan bangga. Hari ini kita belajar secara sadar bagaimana merawat lingkungan sekitar sekaligus menjaga warisan budaya lokal agar tidak hilang ditelan waktu.',
    joyfulActivity: {
      judul: 'Tebak Tradisi & Misi Hijau 5 Menit',
      format: 'Tantangan Kreatif & Gerakan Peduli Kelas (10 Menit)',
      panduan:
        'Setiap kelompok menebak 3 nama kearifan lokal/kuliner/tradisi daerah dari petunjuk singkat, lalu merancang 1 slogan lucu & keren untuk gerakan kelas bersih tanpa sampah plastik.',
      pengalamanPositif:
        'Menyatukan rasa cinta lingkungan dan bangga budaya lokal dalam aktivitas kolaboratif yang segar dan aplikatif.',
    },
    projectTasks: [
      {
        id: 'k7-bab5-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Jaga Alam & Lestarikan Budaya Lokal Buol',
        deskripsi:
          'Buat poster digital ajakan menjaga kebersihan lingkungan sekitar (pantai, sungai, halaman sekolah) sekaligus mencintai produk dan budaya lokal daerah.',
        targetProduk: '1 Poster Digital resolusi jelas (JPG/PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Pilih 1 fokus lingkungan sekitar dan 1 unsur budaya lokal yang ingin diangkat.',
          'Buat 3 tips praktis pelajar SMP untuk merawat alam dan budaya lokal.',
          'Tata elemen teks dan gambar secara bersih, kontras, dan enak dipandang.',
        ],
        kriteriaPenilaian: [
          'Keterpaduan tema pelestarian lingkungan dan budaya lokal.',
          'Kualitas desain visual dan kejelasan pesan ajakan.',
          'Kepraktisan langkah aksi yang ditawarkan untuk pelajar.',
        ],
      },
      {
        id: 'k7-bab5-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Katalog Kuliner, Seni & Lingkungan Lokal',
        deskripsi:
          'Secara berkelompok, presentasikan 1 tradisi atau makanan khas daerah beserta cara merawat lingkungan alam yang menjadi sumber bahan budayanya.',
        targetProduk: 'Presentasi langsung 5 menit + slide/karton dokumentasi foto',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Wawancarai orang tua atau tokoh sekitar mengenai asal-usul tradisi/kuliner lokal.',
          'Tunjukkan kaitan antara kelestarian alam dengan keberlangsungan tradisi tersebut.',
          'Presentasikan dengan cerita menarik agar teman kelas makin mencintai budaya lokal.',
        ],
        kriteriaPenilaian: [
          'Kedalaman informasi lokal hasil pengamatan/wawancara.',
          'Kemampuan mengaitkan pelestarian alam dengan budaya.',
          'Kekompakan dan kejelasan penyampaian di depan kelas.',
        ],
      },
      {
        id: 'k7-bab5-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Aksi Nyata "Sekolah Hijau & Bangga Budaya Lokal"',
        deskripsi:
          'Rekam video dokumentasi 1–2 menit saat kelompok melakukan aksi nyata merawat lingkungan sekolah (pilah sampah/merawat tanaman) sambil mengenalkan 1 ungkapan/produk lokal.',
        targetProduk: 'Video aksi nyata + narasi singkat (1–2 menit)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Rencanakan aksi nyata sederhana 15 menit di halaman/taman sekolah.',
          'Rekam proses sebelum, saat beraksi bersama, dan hasil akhirnya.',
          'Tambahkan narasi singkat tentang alasan menjaga alam dan budaya lokal adalah wujud cinta tanah air.',
        ],
        kriteriaPenilaian: [
          'Keaslian aksi nyata lingkungan dan muatan budaya lokal.',
          'Kualitas visual, audio narasi, dan kerapian alur video.',
          'Semangat kerja sama seluruh anggota tim.',
        ],
      },
    ],
  },

  'k7-bab6': {
    mindfulReflection:
      'Pekerjaan besar yang terasa berat bila dipikul sendiri akan berubah ringan dan cepat selesai saat dikerjakan bersama dengan hati tulus. Mari kita hayati makna gotong royong sebagai jati diri bangsa yang bisa kita mulai dari ruang kelas hari ini.',
    joyfulActivity: {
      judul: 'Tantangan Menara Kerja Sama (Gotong Royong Tanpa Ego)',
      format: 'Permainan Kolaborasi Tim Cepat (10 Menit)',
      panduan:
        'Setiap kelompok bekerja sama menyusun menara/jembatan kertas sederhana setinggi mungkin dalam 5 menit dengan syarat semua anggota harus memegang peran tanpa saling menyalahkan, lalu refleksi kunci suksesnya.',
      pengalamanPositif:
        'Siswa merasakan langsung bahwa saling mendengar dan membagi peran membuat kerja tim jauh lebih menyenangkan dan berhasil.',
    },
    projectTasks: [
      {
        id: 'k7-bab6-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: 5 Wajah Gotong Royong di Sekolah & Rumah',
        deskripsi:
          'Susun poster digital bergaya komik strip atau infografis yang menggambarkan 5 bentuk gotong royong nyata yang dilakukan siswa SMP di sekolah, rumah, dan lingkungan sekitar.',
        targetProduk: '1 Poster Digital infografis/komik (JPG/PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Pilih 5 contoh gotong royong nyata (piket kelas, membantu orang tua, kerja bakti, belajar kelompok, bakti sosial).',
          'Berikan keterangan singkat manfaat tiap kegiatan bagi kebersamaan.',
          'Tambahkan kutipan penyemangat gotong royong di bagian bawah poster.',
        ],
        kriteriaPenilaian: [
          'Relevansi contoh gotong royong dengan kehidupan siswa SMP.',
          'Kreativitas penyajian visual dan kejelasan teks.',
          'Ketepatan makna gotong royong (sukarela, inklusif, saling membantu).',
        ],
      },
      {
        id: 'k7-bab6-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Rencana Aksi Gotong Royong Kelas',
        deskripsi:
          'Kelompok merancang 1 program kerja sama nyata di kelas/sekolah (mis. Pojok Baca Bersama atau Gerakan Kelas Bersih Jumat) lengkap dengan pembagian tugas adil, lalu dipresentasikan.',
        targetProduk: 'Presentasi langsung + bagan rencana aksi & jadwal peran',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Tentukan kebutuhan nyata di kelas yang bisa dipecahkan lewat kerja sama.',
          'Buat daftar langkah, bahan sederhana, jadwal, dan peran merata tiap anggota.',
          'Presentasikan rencana aksi untuk menerima saran teman sekelas.',
        ],
        kriteriaPenilaian: [
          'Keterlaksanaan dan manfaat nyata program bagi kelas/sekolah.',
          'Keadilan pembagian peran dalam tim.',
          'Kejelasan dan semangat kolaborasi saat presentasi.',
        ],
      },
      {
        id: 'k7-bab6-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Cerita Pendek "Ringan Sama Dijinjing"',
        deskripsi:
          'Buat video berdurasi 1–2 menit yang merekam praktik nyata gotong royong kelompok di sekolah atau lingkungan sekitar beserta refleksi singkat perasaan setelah bekerja sama.',
        targetProduk: 'Video dokumenter singkat MP4 (1–2 menit)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Laksanakan kegiatan gotong royong nyata (merapikan kelas, membantu perpustakaan, atau bersih taman).',
          'Rekam momen kerja sama dan 2 testimoni singkat anggota tentang makna kebersamaan.',
          'Edit rapi dengan judul, musik latar lembut, dan pesan moral penutup.',
        ],
        kriteriaPenilaian: [
          'Keautentikan praktik kerja sama dan semangat sukarela.',
          'Kejelasan pesan gotong royong dan kualitas penyajian video.',
          'Kontribusi aktif setiap anggota tim.',
        ],
      },
    ],
  },

  // ===================== KELAS 8 =====================
  'k8-bab1': {
    mindfulReflection:
      'Setiap pagi kita mengucapkan Pancasila saat upacara, tetapi apakah kelima silanya sudah benar-benar menjadi kompas keputusan kita sehari-hari? Mari kita pelajari kedudukan Pancasila dengan sadar agar tidak sekadar hafal teks, melainkan hidup dalam sikap nyata.',
    joyfulActivity: {
      judul: 'Kompas Sila: Pilih Jalur Keputusan Pelajar Pancasila',
      format: 'Simulasi Pilihan Cepat Interaktif (10 Menit)',
      panduan:
        'Guru/robot membacakan 5 dilema remaja SMP (teman lupa bawa bekal, perdebatan jadwal rapat OSIS, dsb.). Tiap kelompok cepat mengangkat jari 1–5 sesuai sila utama yang diterapkan lalu memaparkan aksi nyatanya dalam 20 detik.',
      pengalamanPositif:
        'Siswa tertantang berpikir cepat, bersemangat berdiskusi, dan melihat Pancasila sebagai panduan praktis yang relevan dengan dunia remaja.',
    },
    projectTasks: [
      {
        id: 'k8-bab1-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Peta Kedudukan Pancasila (Dasar Negara, Pandangan Hidup, Ideologi)',
        deskripsi:
          'Buat poster digital infografis yang membandingkan secara jelas peran Pancasila sebagai dasar negara, pandangan hidup bangsa, dan ideologi negara beserta 1 contoh nyatanya masing-masing.',
        targetProduk: '1 Poster Digital infografis 3 pilar (PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Bedakan makna dasar negara, pandangan hidup, dan ideologi dengan bahasa sendiri yang ringkas.',
          'Sertakan ikon dan 1 contoh penerapan konkret di kehidupan pelajar SMP untuk tiap peran.',
          'Tambahkan rangkuman 1 kalimat mengapa Pancasila menjadi fondasi kehidupan berbangsa.',
        ],
        kriteriaPenilaian: [
          'Ketepatan konsep 3 kedudukan dan fungsi Pancasila.',
          'Kejelasan visual dan kemudahan membandingkan ketiga peran.',
          'Kesesuaian contoh nyata dengan dunia pelajar.',
        ],
      },
      {
        id: 'k8-bab1-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Bedah Kasus Pengamalan 5 Sila di Sekolah',
        deskripsi:
          'Kelompok menganalisis 2 kebiasaan positif dan 2 tantangan penerapan Pancasila di lingkungan sekolah, lalu mempresentasikan rekomendasi aksi pelajar Pancasila di depan kelas.',
        targetProduk: 'Presentasi langsung 5–6 menit + slide/karton analisis',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Amati perilaku keseharian di kelas, kantin, dan ekstrakurikuler yang mencerminkan atau belum mencerminkan Pancasila.',
          'Kelompokkan hasil pengamatan sesuai sila-sila Pancasila dan susun solusi kreatif.',
          'Presentasikan secara interaktif dengan membuka 1–2 tanggapan dari kelas.',
        ],
        kriteriaPenilaian: [
          'Ketajaman analisis keterkaitan kasus sekolah dengan nilai 5 sila.',
          'Kualitas solusi yang realistis dan membangun.',
          'Kekompakan penyampaian dan penguasaan panggung kelompok.',
        ],
      },
      {
        id: 'k8-bab1-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Film Pendek "Sehari Bersama Nilai Pancasila"',
        deskripsi:
          'Produksi video kreatif berdurasi 1,5–2 menit yang menampilkan 5 adegan singkat pengamalan Sila 1 hingga Sila 5 oleh siswa SMP dari pagi hingga pulang sekolah.',
        targetProduk: 'Video pendek MP4 (1,5–2 menit) dengan teks label Sila 1–5',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Rancang 5 adegan pendek (masing-masing 15–20 detik) mewakili Sila 1 sampai Sila 5.',
          'Rekam di area sekolah dengan akting natural dan ekspresi ceria.',
          'Tambahkan teks keterangan tiap sila dan pesan penutup inspiratif.',
        ],
        kriteriaPenilaian: [
          'Ketepatan representasi nilai kelima sila Pancasila dalam adegan.',
          'Kreativitas alur cerita, kualitas gambar, dan kejernihan suara.',
          'Kerja sama tim dari tahap skenario hingga penyuntingan.',
        ],
      },
    ],
  },

  'k8-bab2': {
    mindfulReflection:
      'Setiap sekolah memiliki tata tertib agar kegiatan belajar berjalan adil, demikian pula Indonesia memiliki UUD NRI Tahun 1945 sebagai konstitusi tertinggi. Mari kita pahami secara sadar bagaimana konstitusi melindungi hak kita, termasuk hak memperoleh pendidikan.',
    joyfulActivity: {
      judul: 'Detektif Pembukaan UUD 1945 (Misi 4 Alinea)',
      format: 'Permainan Pecahkan Petunjuk Berkelompok (10 Menit)',
      panduan:
        'Setiap kelompok mencocokkan 4 potongan makna pokok (kemerdekaan sebagai hak segala bangsa, cita-cita merdeka bersatu berdaulat adil makmur, berkat rahmat Tuhan, dan 4 tujuan negara) dengan Alinea 1–4 secepat mungkin.',
      pengalamanPositif:
        'Materi konstitusi yang biasanya terasa berat berubah menjadi permainan teka-teki seru yang mudah diingat siswa.',
    },
    projectTasks: [
      {
        id: 'k8-bab2-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Makna 4 Alinea Pembukaan UUD NRI Tahun 1945',
        deskripsi:
          'Rancang poster digital yang memetakan inti pesan Alinea 1, 2, 3, dan 4 Pembukaan UUD NRI Tahun 1945 beserta hubungannya dengan cita-cita generasi pelajar Indonesia.',
        targetProduk: '1 Poster Digital struktur 4 alinea (JPG/PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Rangkum kata kunci utama dari setiap alinea Pembukaan UUD 1945.',
          'Soroti 4 tujuan negara di Alinea ke-4, khususnya "mencerdaskan kehidupan bangsa".',
          'Tata dengan visual rapi dan beri 1 kotak refleksi peranmu sebagai pelajar.',
        ],
        kriteriaPenilaian: [
          'Ketepatan makna pokok tiap alinea Pembukaan UUD NRI Tahun 1945.',
          'Kejelasan alur baca dan estetika desain.',
          'Kedalaman refleksi peran pelajar terhadap tujuan negara.',
        ],
      },
      {
        id: 'k8-bab2-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Sejarah Pengesahan & Kedudukan UUD 1945',
        deskripsi:
          'Presentasikan secara berkelompok bagaimana UUD NRI Tahun 1945 disahkan PPKI pada 18 Agustus 1945, sifatnya yang supel/terbuka, serta mengapa semua peraturan harus selaras dengannya.',
        targetProduk: 'Presentasi langsung 5 menit + diagram struktur konstitusi',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Susun bagan ringkas proses perumusan hingga pengesahan UUD 1945.',
          'Jelaskan 3 fungsi utama konstitusi bagi rakyat dan penyelenggara negara.',
          'Sampaikan secara bergantian di depan kelas dengan contoh yang dekat dengan siswa.',
        ],
        kriteriaPenilaian: [
          'Akurasi sejarah dan konsep kedudukan UUD NRI Tahun 1945.',
          'Kejelasan diagram dan kemudahan dipahami teman sekelas.',
          'Kekompakan serta kemampuan menjawab pertanyaan audiens.',
        ],
      },
      {
        id: 'k8-bab2-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Edukasi Singkat "Kenapa Pelajar Perlu Tahu UUD 1945?"',
        deskripsi:
          'Buat video penjelasan kreatif (1–2 menit) bergaya konten edukasi remaja yang menjelaskan hak pendidikan (Pasal 31) dan kepatuhan pada konstitusi di lingkungan sekolah.',
        targetProduk: 'Video edukasi kreatif MP4 (1–2 menit)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Buat pembukaan pertanyaan menarik ("Apa hubungannya UUD 1945 dengan seragam dan belajarmu?").',
          'Jelaskan 3 poin inti dengan gaya bahasa ramah remaja dan papan kata kunci.',
          'Tutup dengan ajakan mematuhi aturan sebagai latihan taat konstitusi.',
        ],
        kriteriaPenilaian: [
          'Kebenaran materi konstitusi dan relevansi dengan kehidupan siswa.',
          'Gaya penyampaian komunikatif, kreatif, dan audio jernih.',
          'Sinergi pembagian tugas seluruh anggota kelompok.',
        ],
      },
    ],
  },

  'k8-bab3': {
    mindfulReflection:
      'Pernahkah kamu bertanya mengapa peraturan desa atau peraturan daerah tidak boleh bertentangan dengan Undang-Undang dan UUD 1945? Mari kita pelajari tata urutan peraturan perundang-undangan secara sadar agar kita paham cara hukum menjaga ketertiban yang adil dari pusat sampai daerah.',
    joyfulActivity: {
      judul: 'Susun Piramida Hukum Tercepat (UU No. 12 Tahun 2011)',
      format: 'Lomba Susun Tangga Hierarki Berkelompok (10 Menit)',
      panduan:
        'Setiap kelompok mendapat 7 kartu jenis peraturan perundang-undangan yang diacak dan berlomba menyusun piramida hierarki dari tertinggi (UUD 1945) hingga terendah (Perda Kabupaten/Kota) lalu menyebutkan 1 contoh aturannya.',
      pengalamanPositif:
        'Siswa menghafal dan memahami tata urutan hukum dengan cara bermain aktif, penuh tawa, dan langsung menempel di ingatan.',
    },
    projectTasks: [
      {
        id: 'k8-bab3-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Piramida Tata Urutan Peraturan Perundang-undangan RI',
        deskripsi:
          'Buat poster digital berbentuk piramida/tangga hukum 7 tingkat sesuai UU No. 12 Tahun 2011 lengkap dengan lembaga pembentuknya dan 1 contoh sikap taat hukum siswa.',
        targetProduk: '1 Poster Digital piramida hierarki hukum (PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Susun 7 tingkatan peraturan dari puncak (UUD NRI Tahun 1945) sampai dasar (Perda Kab/Kota).',
          'Cantumkan nama lembaga pembentuk atau pengesah pada tiap tingkatan secara ringkas.',
          'Tambahkan kotak contoh perilaku taat aturan di sekolah dan Kabupaten Buol.',
        ],
        kriteriaPenilaian: [
          'Ketepatan urutan 7 tingkat peraturan perundang-undangan tanpa terbalik.',
          'Keakuratan keterangan lembaga dan asas hierarki hukum.',
          'Kerapian desain visual dan keterbacaan teks.',
        ],
      },
      {
        id: 'k8-bab3-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Simulasi Perumusan Peraturan Sekolah yang Aspiratif',
        deskripsi:
          'Secara berkelompok, peragakan dan presentasikan alur penyusunan aturan (dari usulan masalah, pembahasan bersama, hingga pengesahan) agar kelas memahami proses legislasi secara demokratis.',
        targetProduk: 'Presentasi & simulasi singkat 5–6 menit + draf aturan kelompok',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Pilih 1 tema aturan nyata di sekolah (mis. ketertiban penggunaan gawai atau kebersihan kantin).',
          'Susun alur pembahasan dari aspirasi siswa hingga kesepakatan yang adil dan transparan.',
          'Presentasikan draf aturan beserta alasan mengapa aturan tersebut tidak bertentangan dengan norma lebih tinggi.',
        ],
        kriteriaPenilaian: [
          'Pemahaman alur pembuatan peraturan yang partisipatif dan adil.',
          'Kejelasan argumen dan kesesuaian dengan prinsip asas hukum.',
          'Kolaborasi dan kepercayaan diri kelompok saat tampil.',
        ],
      },
      {
        id: 'k8-bab3-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Berita Mini "Pelajar Buol Melek Aturan & Anti-Pelanggaran"',
        deskripsi:
          'Buat video gaya siaran berita/edukasi berdurasi 1–2 menit tentang pentingnya menaati peraturan lalu lintas, peraturan daerah kebersihan, dan tata tertib sekolah.',
        targetProduk: 'Video edukasi berita mini MP4 (1–2 menit)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Siapkan 1 pembawa berita dan 1–2 reporter lapangan di lingkungan sekolah.',
          'Angkat 2 contoh aturan nyata (Perda/UU Lalu Lintas dan tata tertib sekolah) serta manfaat mematuhinya.',
          'Tutup dengan pesan singkat "Taat Hukum Dimulai dari Diri Sendiri".',
        ],
        kriteriaPenilaian: [
          'Ketepatan contoh peraturan dan pesan kesadaran hukum.',
          'Kreativitas format berita, artikulasi jelas, dan kualitas visual.',
          'Keterlibatan aktif semua anggota kelompok.',
        ],
      },
    ],
  },

  'k8-bab4': {
    mindfulReflection:
      'Di era media sosial yang serba cepat, tarian, pakaian adat seperti Songkok Taud & Haruas, bahasa daerah, dan lagu tradisional membutuhkan tangan anak muda agar tetap hidup. Hari ini mari kita belajar dengan penuh rasa bangga untuk menjadi penjaga sekaligus kreator budaya bangsa.',
    joyfulActivity: {
      judul: 'Tebak Nada & Gerak Budaya Nusantara',
      format: 'Kuis Ceria Seni & Budaya Kelas (10 Menit)',
      panduan:
        'Setiap kelompok bergiliran memperagakan 1 gerakan tari tradisional atau menyanyikan potongan 1 lagu daerah (termasuk budaya Sulawesi Tengah/Buol) untuk ditebak daerah asalnya oleh kelompok lain dengan tepuk tangan meriah.',
      pengalamanPositif:
        'Membangkitkan rasa bangga yang tulus, kreativitas ekspresif, dan kegembiraan bersama terhadap kekayaan budaya Nusantara.',
    },
    projectTasks: [
      {
        id: 'k8-bab4-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Warisan Budaya Kebanggaanku (Lokal & Nusantara)',
        deskripsi:
          'Ciptakan poster digital modern bertema pelestarian budaya bangsa (misal busana adat Buol, tari daerah, alat musik tradisional, atau bahasa ibu) dengan sentuhan desain kekinian agar disukai generasi muda.',
        targetProduk: '1 Poster Digital kampanye budaya modern (JPG/PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Pilih 1 warisan budaya lokal Buol atau Nusantara yang paling kamu kagumi.',
          'Tuliskan sejarah singkat, nilai filosofis, dan 2 cara remaja melestarikannya di era digital.',
          'Desain secara estetis dengan perpaduan motif tradisional dan tipografi modern.',
        ],
        kriteriaPenilaian: [
          'Keakuratan informasi dan penghargaan terhadap nilai filosofis budaya.',
          'Kreativitas memadukan unsur tradisi dan desain modern.',
          'Kekuatan pesan pelestarian untuk generasi muda.',
        ],
      },
      {
        id: 'k8-bab4-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Showcase Budaya Daerah & Nilai Luhurnya',
        deskripsi:
          'Secara berkelompok, sajikan presentasi langsung tentang 1 kesenian atau tradisi adat di Indonesia — boleh disertai demonstrasi singkat (lagu, gerak, pantun, atau kostum/aksesoris sederhana).',
        targetProduk: 'Presentasi langsung 5–6 menit + unjuk karya/visual pendukung',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Kaji makna nilai Pancasila yang terkandung dalam budaya yang dipilih.',
          'Siapkan presentasi visual singkat + 1 menit demonstrasi budaya yang menarik.',
          'Ajak teman kelas mencoba 1 gerakan atau kalimat salam budaya tersebut.',
        ],
        kriteriaPenilaian: [
          'Pemahaman makna dan nilai budaya yang dipaparkan.',
          'Daya tarik demonstrasi serta keterlibatan teman sekelas.',
          'Kekompakan dan semangat apresiasi budaya dalam kelompok.',
        ],
      },
      {
        id: 'k8-bab4-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Konten Kreatif "Bangga Berbudaya Nusantara"',
        deskripsi:
          'Rekam video kreatif (1–2 menit) bergaya Reels/Shorts edukatif yang memperkenalkan 1 budaya daerah (bahasa, pantun, permainan tradisional, atau busana adat Buol) kepada generasi muda.',
        targetProduk: 'Video pendek edukatif budaya (1–2 menit)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Pilih format seru: tutorial permainan tradisional, kamus 5 kata bahasa Buol, atau kisah busana adat.',
          'Rekam dengan pencahayaan baik, teks terjemahan/keterangan yang rapi, dan ekspresi ramah.',
          'Akhiri dengan ajakan melestarikan budaya bangsa tanpa merendahkan budaya lain.',
        ],
        kriteriaPenilaian: [
          'Keaslian konten budaya dan ketepatan informasi.',
          'Kreativitas pengemasan agar menarik bagi pelajar SMP.',
          'Kualitas produksi (gambar, suara, teks) dan kolaborasi tim.',
        ],
      },
    ],
  },

  'k8-bab5': {
    mindfulReflection:
      'Persatuan Indonesia lahir dari pengorbanan panjang Kebangkitan Nasional 1908 dan ikrar Sumpah Pemuda 1928. Hari ini mari kita sadari bahwa menjaga keutuhan bangsa bukan hanya tugas tentara, melainkan dimulai dari cara kita berteman, menolak perpecahan, dan berkarya di sekolah.',
    joyfulActivity: {
      judul: 'Deklamasi Estafet Sumpah Pemuda & Tantangan Solidaritas',
      format: 'Aktivitas Ekspresif & Kuis Tim (10 Menit)',
      panduan:
        'Setiap kelompok menyusun 1 ikrar versi "Pelajar SMPN 2 BIAU Penjaga Keutuhan Bangsa" (3 baris penuh semangat) lalu mendeklamasikannya secara serempak dan energik di depan kelas.',
      pengalamanPositif:
        'Membangkitkan rasa nasionalisme yang hangat, percaya diri, dan semangat solidaritas antarteman sekelas.',
    },
    projectTasks: [
      {
        id: 'k8-bab5-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Semangat Sumpah Pemuda & Pelajar Penjaga NKRI',
        deskripsi:
          'Buat poster digital bertema peran pemuda dari 1908, 1928, 1945 hingga pelajar SMP masa kini dalam merawat keutuhan dan persatuan bangsa Indonesia.',
        targetProduk: '1 Poster Digital infografis kebangsaan (JPG/PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Cantumkan tonggak sejarah persatuan (Budi Utomo 1908, Sumpah Pemuda 1928, Proklamasi 1945).',
          'Tambahkan bagian "Aksi Pelajar Hari Ini" berisi 3 kontribusi nyata menjaga persatuan.',
          'Rancang dengan nuansa merah-putih/nusantara yang elegan dan mudah dibaca.',
        ],
        kriteriaPenilaian: [
          'Ketepatan informasi tonggak sejarah persatuan bangsa.',
          'Relevansi aksi pelajar masa kini dalam merawat keutuhan NKRI.',
          'Kreativitas visual dan kerapian komposisi poster.',
        ],
      },
      {
        id: 'k8-bab5-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Analisis Ancaman Persatuan & Solusi Pelajar',
        deskripsi:
          'Kelompok mengidentifikasi tantangan persatuan di kalangan remaja saat ini (tawuran, adu domba medsos, intoleransi) dan mempresentasikan strategi pencegahannya di sekolah.',
        targetProduk: 'Presentasi langsung 5–6 menit + bagan Masalah–Dampak–Solusi',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Diskusikan 2 tantangan persatuan yang paling dekat dengan kehidupan remaja.',
          'Susun langkah pencegahan konkret berbasis Wawasan Nusantara dan semangat Sumpah Pemuda.',
          'Sampaikan hasil diskusi dengan tenang, runtut, dan terbuka terhadap saran kelas.',
        ],
        kriteriaPenilaian: [
          'Ketajaman analisis masalah dan kelayakan solusi pencegahan.',
          'Keterkaitan kuat dengan nilai persatuan dan bela negara.',
          'Kejelasan komunikasi dan kerja sama kelompok saat presentasi.',
        ],
      },
      {
        id: 'k8-bab5-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Orasi/Puisi Kolaboratif "Satu Nusa, Satu Bangsa"',
        deskripsi:
          'Produksi video inspiratif (1–2 menit) berupa pembacaan puisi/orasi kebangsaan bergantian oleh anggota kelompok disertai cuplikan aktivitas kebersamaan pelajar SMP.',
        targetProduk: 'Video orasi/puisi kolaboratif MP4 (1–2 menit)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Tulis naskah orasi atau puisi singkat bertema merawat keutuhan Indonesia dari Buol.',
          'Rekam tiap anggota membacakan baitnya secara bersemangat di lokasi berbeda di sekolah.',
          'Gabungkan dengan transisi rapi dan teks penutup Sumpah Pemuda.',
        ],
        kriteriaPenilaian: [
          'Kekuatan pesan persatuan dan orisinalitas naskah.',
          'Penghayatan ekspresi, intonasi suara, dan kerapian penyuntingan.',
          'Kekompakan seluruh anggota tim.',
        ],
      },
    ],
  },

  'k8-bab6': {
    mindfulReflection:
      'Setiap hari jempol kita menyentuh layar ponsel — satu klik "bagikan" bisa menyebarkan kebaikan atau justru melukai hati orang lain dan memicu hoaks. Mari belajar dengan sadar hari ini agar kita menjadi warga digital yang cerdas, berempati, dan berlandaskan Pancasila.',
    joyfulActivity: {
      judul: 'Detektif Hoaks: Cek Fakta 60 Detik!',
      format: 'Permainan Investigasi Berkelompok (10 Menit)',
      panduan:
        'Guru/robot menampilkan 4 judul pesan berantai/berita (campuran fakta dan ciri hoaks). Tiap kelompok berperan sebagai "Tim Cek Fakta" yang mengangkat tanda "FAKTA" atau "HOAKS" lalu menyebutkan 1 bukti ciri utamanya.',
      pengalamanPositif:
        'Siswa antusias beradu ketelitian layaknya detektif digital dan langsung terampil menyaring informasi sebelum membagikan.',
    },
    projectTasks: [
      {
        id: 'k8-bab6-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Panduan "Saring Sebelum Sharing" Berlandaskan Pancasila',
        deskripsi:
          'Desain poster digital infografis berisi 5 langkah cek fakta anti-hoaks dan etika berkomentar santun di media sosial bagi pelajar SMP.',
        targetProduk: '1 Poster Digital siap unggah/cetak (JPG/PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Rumuskan 5 langkah praktis sebelum menyebarkan info (cek sumber, baca utuh, cek tanggal, cek foto, pikir dampaknya).',
          'Kaitkan etika digital dengan nilai Pancasila (santun, adil, jaga persatuan).',
          'Gunakan ikon media sosial modern dan tata letak yang bersih serta mudah dipahami.',
        ],
        kriteriaPenilaian: [
          'Ketepatan langkah literasi digital dan etika bermedia sosial.',
          'Kejelasan integrasi nilai Pancasila dalam etika digital.',
          'Estetika visual modern dan keterbacaan teks.',
        ],
      },
      {
        id: 'k8-bab6-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Klinik Anti-Cyberbullying & Jejak Digital Aman',
        deskripsi:
          'Secara berkelompok, presentasikan bahaya perundungan siber (cyberbullying), pencurian data pribadi, serta tips menjaga jejak digital positif bagi pelajar SMP.',
        targetProduk: 'Presentasi langsung 5–6 menit + contoh studi kasus layar/slide',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Kumpulkan 2 contoh risiko dunia digital remaja (komentar kasar, tautan penipuan, sebar privasi).',
          'Susun panduan "Lakukan vs Hindari" (Do & Don\'t) di grup chat dan media sosial.',
          'Presentasikan dengan simulasi singkat cara menegur komentar kasar secara bijak.',
        ],
        kriteriaPenilaian: [
          'Ketepatan edukasi keamanan data, anti-hoaks, dan anti-cyberbullying.',
          'Kejelasan contoh nyata dan solusi praktis bagi siswa.',
          'Penyampaian komunikatif dan pembagian peran merata.',
        ],
      },
      {
        id: 'k8-bab6-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Iklan Layanan Masyarakat "Jempol Cerdas, Medsos Damai"',
        deskripsi:
          'Buat video layanan masyarakat berdurasi 1–2 menit tentang remaja yang hampir menyebarkan berita hoaks/komentar menyakitkan, lalu diingatkan temannya untuk menerapkan etika digital Pancasila.',
        targetProduk: 'Video iklan layanan masyarakat MP4 (1–2 menit)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Susun alur cerita singkat: masalah pesan berantai/komentar → momen sadar & cek fakta → pesan positif.',
          'Rekam dengan akting ekspresif dan tambahkan teks pop-up tips cek fakta.',
          'Tutup dengan slogan kelompok tentang pelajar Indonesia cakap digital.',
        ],
        kriteriaPenilaian: [
          'Kejelasan pesan literasi digital dan nilai kemanusiaan/persatuan.',
          'Kreativitas cerita, teks grafis, dan kualitas audio-visual.',
          'Kerja sama tim selama proses produksi.',
        ],
      },
    ],
  },

  // ===================== KELAS 9 =====================
  'k9-bab1': {
    mindfulReflection:
      'Bayangkan sebuah rumah kokoh yang punya pondasi, tiang, atap, dan ruang bersama yang saling menguatkan. Hari ini kita belajar dengan kesadaran penuh bagaimana Pancasila, UUD NRI 1945, Bhinneka Tunggal Ika, dan NKRI bekerja sebagai satu kesatuan utuh yang menopang bangsa Indonesia.',
    joyfulActivity: {
      judul: 'Puzzle 4 Pilar Kebangsaan: Hubungkan Benang Merahnya!',
      format: 'Tantangan Koneksi Konsep Berkelompok (10 Menit)',
      panduan:
        'Setiap kelompok mendapat 1 isu kehidupan berbangsa (mis. bantuan bencana antarprovinsi atau pemilu damai) dan dalam 3 menit harus menghubungkannya dengan keempat pilar: Pancasila, UUD 1945, Bhinneka Tunggal Ika, dan NKRI.',
      pengalamanPositif:
        'Siswa kelas 9 merasakan kepuasan berpikir tingkat tinggi secara kolaboratif dan melihat gambaran utuh empat pilar bangsa dengan jernih.',
    },
    projectTasks: [
      {
        id: 'k9-bab1-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Peta Keterkaitan 4 Konsensus Dasar Bangsa',
        deskripsi:
          'Rancang poster digital diagram hubungan harmonis antara Pancasila (jiwa/sumber nilai), UUD NRI 1945 (aturan konstitusi), Bhinneka Tunggal Ika (semboyan persatuan), dan NKRI (bentuk negara).',
        targetProduk: '1 Poster Digital peta konsep visual (JPG/PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Gambarkan alur keterkaitan logis antar keempat konsensus dasar bangsa.',
          'Sertakan 1 contoh peristiwa nyata yang membuktikan keempatnya saling menguatkan.',
          'Tambahkan kesimpulan reflektif mengenai tanggung jawab pelajar kelas 9.',
        ],
        kriteriaPenilaian: [
          'Ketepatan penjelasan hubungan fungsional antar empat konsensus.',
          'Kejelasan diagram alur dan daya tarik visual poster.',
          'Kedalaman contoh nyata yang mengintegrasikan keempat pilar.',
        ],
      },
      {
        id: 'k9-bab1-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Diskusi Panel "Satu Jiwa, Empat Pilar"',
        deskripsi:
          'Bentuk panel 4 pembicara dalam kelompok — masing-masing mewakili 1 konsensus dasar — untuk mempresentasikan cara keempatnya menyelesaikan 1 kasus sosial di Indonesia.',
        targetProduk: 'Presentasi panel 6 menit + slide studi kasus terintegrasi',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Pilih 1 tema kasus nyata (pemerataan pendidikan, toleransi antarumat, atau pelestarian lingkungan nasional).',
          'Setiap anggota menjelaskan sudut pandang pilar yang diwakilinya secara saling melengkapi.',
          'Buka sesi tanya-jawab singkat dengan kelas.',
        ],
        kriteriaPenilaian: [
          'Keterpaduan argumen antar keempat pembicara pilar.',
          'Ketepatan rujukan nilai Pancasila dan pasal/semangat UUD 1945.',
          'Kualitas komunikasi panel dan kemampuan merespons pertanyaan.',
        ],
      },
      {
        id: 'k9-bab1-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Explainer Animasi/Kreatif "Rumah Besar Indonesia"',
        deskripsi:
          'Buat video edukasi kreatif (1,5–2 menit) menggunakan papan gambar, slide animasi, atau akting analogi rumah untuk menjelaskan hubungan Pancasila, UUD 1945, Bhinneka Tunggal Ika, dan NKRI.',
        targetProduk: 'Video explainer MP4 (1,5–2 menit)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Siapkan naskah analogi sederhana yang mudah dicerna oleh adik kelas 7–8.',
          'Rekam penjelasan visual (bisa memakai karton properti, motion Canva, atau vlog bersama).',
          'Pastikan suara narator jernih dan tutup dengan rangkuman 1 kalimat kuat.',
        ],
        kriteriaPenilaian: [
          'Kejelasan dan ketepatan konsep hubungan 4 konsensus.',
          'Kreativitas media visual dan alur penjelasan.',
          'Kerja sama tim yang solid.',
        ],
      },
    ],
  },

  'k9-bab2': {
    mindfulReflection:
      'Kita sering cepat menuntut hak kita, tetapi kadang lupa apakah kewajiban kita sudah ditunaikan dengan baik. Mari belajar dengan kesadaran penuh hari ini tentang keseimbangan hak dan kewajiban warga negara agar kehidupan di sekolah, rumah, dan masyarakat berjalan adil dan harmonis.',
    joyfulActivity: {
      judul: 'Timbangan Keadilan: Pasangkan Hak & Kewajiban!',
      format: 'Permainan Keseimbangan Kasus Cepat (10 Menit)',
      panduan:
        'Guru/robot menyebutkan 1 hak warga negara/siswa (mis. ruang kelas bersih, nilai adil, lingkungan aman). Kelompok tercepat harus langsung menyebutkan 2 kewajiban pasangannya agar timbangan keadilan tetap seimbang.',
      pengalamanPositif:
        'Siswa memahami prinsip keseimbangan hak dan kewajiban secara menyenangkan dan langsung reflektif terhadap kebiasaan mereka sendiri.',
    },
    projectTasks: [
      {
        id: 'k9-bab2-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Keseimbangan Hak & Kewajiban Pelajar Sesuai UUD 1945',
        deskripsi:
          'Buat poster digital dua sisi (timbangan) yang menyajikan 4 hak warga negara/pelajar menurut UUD NRI Tahun 1945 berpasangan langsung dengan kewajiban yang wajib dijalankan.',
        targetProduk: '1 Poster Digital infografis keseimbangan (PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Cantumkan rujukan pasal UUD 1945 (seperti Pasal 27, 28, 30, 31) secara ringkas dan tepat.',
          'Pasangkan setiap hak dengan contoh kewajiban nyata di sekolah dan rumah.',
          'Tambahkan pesan kunci tentang bahaya menuntut hak tanpa menjalankan kewajiban.',
        ],
        kriteriaPenilaian: [
          'Ketepatan dasar konstitusional hak dan kewajiban warga negara.',
          'Kesesuaian pasangan hak dan kewajiban dalam konteks siswa SMP.',
          'Kejelasan desain visual dan kerapian bahasa.',
        ],
      },
      {
        id: 'k9-bab2-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Audit Hak & Kewajiban di Lingkungan Sekolah',
        deskripsi:
          'Kelompok melakukan pengamatan singkat di lingkungan SMPN 2 BIAU tentang pelaksanaan hak dan kewajiban siswa, lalu mempresentasikan temuan positif serta usulan perbaikan.',
        targetProduk: 'Presentasi langsung 5–6 menit + tabel temuan & rekomendasi',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Amati 3 area sekolah (ruang kelas, perpustakaan/fasilitas umum, area upacara/kantin).',
          'Catat hak siswa yang sudah terpenuhi dan kewajiban yang masih perlu ditingkatkan.',
          'Presentasikan secara objektif, santun, dan solutif di depan kelas.',
        ],
        kriteriaPenilaian: [
          'Objektivitas dan ketajaman hasil pengamatan lapangan.',
          'Kualitas rekomendasi yang konstruktif dan realistis.',
          'Etika presentasi dan kekompakan kelompok.',
        ],
      },
      {
        id: 'k9-bab2-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Sketsa Reflektif "Tunaikan Kewajiban, Raih Hak dengan Bermartabat"',
        deskripsi:
          'Rekam video drama pendek (1,5–2 menit) yang menggambarkan konflik akibat seseorang hanya menuntut hak, lalu tersadar setelah berdiskusi dan mulai menjalankan kewajibannya.',
        targetProduk: 'Video drama reflektif MP4 (1,5–2 menit)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Pilih latar dekat dengan siswa (kerja kelompok, fasilitas kelas, atau tanggung jawab di rumah).',
          'Tunjukkan perubahan sikap tokoh secara natural dan menyentuh.',
          'Akhiri dengan kutipan singkat tentang keseimbangan hak dan kewajiban.',
        ],
        kriteriaPenilaian: [
          'Kejelasan pesan keseimbangan hak dan kewajiban.',
          'Kualitas akting, alur cerita, dan kejernihan audio-visual.',
          'Pembagian peran kreatif yang merata.',
        ],
      },
    ],
  },

  'k9-bab3': {
    mindfulReflection:
      'Suara dan pendapatmu berharga — konstitusi menjamin kemerdekaan berpendapat setiap warga negara. Namun di era keterbukaan informasi, kebebasan selalu berjalan berdampingan dengan tanggung jawab, etika, dan penghormatan terhadap hak orang lain. Mari kita latih cara berpendapat yang cerdas dan bermartabat hari ini.',
    joyfulActivity: {
      judul: 'Podium 30 Detik: Kritik Santun, Solusi Cerdas!',
      format: 'Latihan Bicara Cepat & Apresiasi Kelas (10 Menit)',
      panduan:
        'Perwakilan tiap kelompok mendapat 1 topik ringan sekolah (mis. antrean kantin atau penggunaan lapangan olahraga) dan diberi 30 detik menyampaikan pendapat menggunakan rumus: Fakta → Pendapat Santun → Solusi, lalu mendapat tepuk tangan apresiasi.',
      pengalamanPositif:
        'Melatih keberanian berbicara di depan umum secara menyenangkan tanpa rasa takut dikritik kasar.',
    },
    projectTasks: [
      {
        id: 'k9-bab3-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Etika Menyampaikan Pendapat di Muka Umum & Ruang Digital',
        deskripsi:
          'Buat poster digital panduan menyampaikan pendapat secara merdeka namun bertanggung jawab sesuai Pasal 28E ayat (3) UUD NRI Tahun 1945 dan UU Kemerdekaan Menyampaikan Pendapat.',
        targetProduk: '1 Poster Digital panduan warga negara demokratis (PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Sertakan landasan hukum kemerdekaan berpendapat (Pasal 28E ayat 3 UUD 1945).',
          'Bedakan secara jelas "Kritik Konstruktif" vs "Ujaran Kebencian/Fitnah".',
          'Tambahkan 4 prinsip berpendapat santun di kelas maupun media sosial.',
        ],
        kriteriaPenilaian: [
          'Ketepatan dasar hukum dan batasan tanggung jawab berpendapat.',
          'Kejelasan pembedaan kritik sehat dan pelanggaran etika.',
          'Kualitas desain visual dan efektivitas komunikasi.',
        ],
      },
      {
        id: 'k9-bab3-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Forum Musyawarah & Aspirasi Siswa',
        deskripsi:
          'Secara berkelompok, gelar presentasi simulasi rapat OSIS/forum kelas untuk merumuskan 1 usulan program positif bagi sekolah melalui penyampaian pendapat yang terbuka, berbasis data, dan saling menghargai.',
        targetProduk: 'Presentasi simulasi forum 6 menit + notula aspirasi kelompok',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Tentukan 1 usulan nyata untuk kemajuan sekolah (mis. lomba literasi, jadwal ekskul, atau taman baca).',
          'Tampilkan 2 pandangan berbeda dalam kelompok yang lalu disatukan lewat musyawarah.',
          'Presentasikan kesepakatan akhir beserta alasan manfaatnya bagi warga sekolah.',
        ],
        kriteriaPenilaian: [
          'Penerapan etika mendengarkan dan menghargai perbedaan pendapat.',
          'Kekuatan data/alasan logis dalam menyampaikan aspirasi.',
          'Kekompakan peran moderator, penyampai usul, dan notulis.',
        ],
      },
      {
        id: 'k9-bab3-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Podcast Mini Pelajar "Bebas Berpendapat, Tetap Beretika"',
        deskripsi:
          'Rekam video obrolan podcast santai (1,5–2 menit) antara 2–3 siswa membahas cara cerdas menanggapi isu viral di internet tanpa terbawa emosi dan tanpa menyebar fitnah.',
        targetProduk: 'Video podcast mini MP4 (1,5–2 menit)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Siapkan 1 host dan 1–2 narasumber teman sekelompok dengan 3 pertanyaan tajam.',
          'Bahas contoh nyata kebebasan berpendapat yang santun dan dampaknya bagi demokrasi.',
          'Rekam dengan audio jernih dan tambahkan teks poin-poin penting di layar.',
        ],
        kriteriaPenilaian: [
          'Kedalaman wawasan tentang kemerdekaan berpendapat yang bertanggung jawab.',
          'Kualitas komunikasi dialogis yang natural dan santun.',
          'Kejernihan suara, framing rapi, dan kolaborasi kelompok.',
        ],
      },
    ],
  },

  'k9-bab4': {
    mindfulReflection:
      'Globalisasi membawa budaya dari seluruh penjuru dunia masuk ke gawai kita setiap detik. Mari kita sadari bahwa menjadi warga dunia yang modern tidak berarti melupakan akar tradisi — justru tradisi dan kearifan lokal kita adalah identitas paling berharga yang membuat Indonesia dihormati dunia.',
    joyfulActivity: {
      judul: 'Adu Inovasi: Tradisi Lokal Go Global!',
      format: 'Curah Gagasan Kreatif Berkelompok (10 Menit)',
      panduan:
        'Setiap kelompok memilih 1 unsur tradisi/kearifan lokal (kain tenun, kuliner, tarian, bahasa, atau nilai gotong royong) dan dalam 4 menit merancang 1 ide kreatif "Agar Disukai Anak Muda Dunia" lalu mempresentasikan pitch singkat 30 detik.',
      pengalamanPositif:
        'Menyalakan imajinasi kewirausahaan budaya, rasa percaya diri identitas bangsa, dan kegembiraan berkreasi bersama.',
    },
    projectTasks: [
      {
        id: 'k9-bab4-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Kearifan Lokal Indonesia di Panggung Masyarakat Global',
        deskripsi:
          'Buat poster digital dwibahasa sederhana (Indonesia + sedikit kosakata Inggris/daerah) yang memperkenalkan 1 tradisi atau kearifan lokal Indonesia/Buol agar dikenal dunia.',
        targetProduk: '1 Poster Digital promosi budaya global (JPG/PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Pilih 1 tradisi/kearifan lokal dan gali nilai luhur yang relevan bagi masyarakat global.',
          'Tulis penjelasan ringkas yang menarik dilengkapi 1 slogan kebanggaan budaya.',
          'Sertakan tips menyaring pengaruh budaya asing secara bijak (selektif, bukan menolak buta).',
        ],
        kriteriaPenilaian: [
          'Kedalaman pengenalan kearifan lokal dan sikap bijak menghadapi globalisasi.',
          'Kreativitas desain bertaraf presentasi modern.',
          'Ketepatan bahasa dan daya tarik pesan.',
        ],
      },
      {
        id: 'k9-bab4-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Pameran Gagasan "Filter Budaya & Diplomasi Lokal"',
        deskripsi:
          'Kelompok mempresentasikan analisis pengaruh positif dan negatif globalisasi terhadap tradisi remaja lokal, serta merancang 1 inovasi pelestarian kearifan lokal di Kabupaten Buol.',
        targetProduk: 'Presentasi langsung 6 menit + papan/slide inovasi budaya',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Identifikasi 2 dampak positif dan 2 tantangan globalisasi terhadap tradisi di sekitar kita.',
          'Rancang 1 ide kegiatan sekolah/komunitas untuk mengangkat kearifan lokal lewat teknologi.',
          'Presentasikan secara inspiratif dan jawab pertanyaan teman kelas.',
        ],
        kriteriaPenilaian: [
          'Keseimbangan analisis kritis terhadap globalisasi.',
          'Orisinalitas dan kelayakan ide pelestarian kearifan lokal.',
          'Kualitas penyajian dan kerja sama tim.',
        ],
      },
      {
        id: 'k9-bab4-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Mini Dokumenter "Akar Lokal, Wawasan Global"',
        deskripsi:
          'Buat video dokumenter pendek (1,5–2 menit) yang menampilkan 1 tradisi, kuliner, atau nilai kearifan lokal di sekitar Buol beserta pesan bagaimana pelajar SMP melestarikannya di era global.',
        targetProduk: 'Video mini dokumenter MP4 (1,5–2 menit)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Dokumentasikan cerita/visual 1 kearifan lokal atau kerajinan/kuliner sekitar rumah atau sekolah.',
          'Sisipkan wawancara singkat (orang tua, pengrajin, guru, atau teman) tentang maknanya.',
          'Sunting dengan narasi yang hangat, teks judul menarik, dan pesan pelestarian.',
        ],
        kriteriaPenilaian: [
          'Keaslian dokumentasi kearifan lokal dan kekuatan narasi.',
          'Kualitas sinematografi sederhana, audio, dan teks pendukung.',
          'Kolaborasi merata seluruh anggota kelompok.',
        ],
      },
    ],
  },

  'k9-bab5': {
    mindfulReflection:
      'Indonesia adalah negara kepulauan yang membentang luas di antara dua benua dan dua samudra, dipersatukan oleh laut dan semangat warga negaranya. Mari kita pelajari konsep keutuhan wilayah NKRI dengan sadar agar tumbuh tanggung jawab menjaga kedaulatan dari hal yang paling dekat dengan kita.',
    joyfulActivity: {
      judul: 'Strategi Penjaga Nusantara (Kuis Peta & Bela Negara Pelajar)',
      format: 'Tantangan Kuis Cepat & Aksi Bela Negara (10 Menit)',
      panduan:
        'Setiap kelompok menjawab 4 tantangan cepat tentang batas wilayah NKRI, Deklarasi Djuanda, dan ancaman non-militer (hoaks, narkoba, kerusakan alam), lalu menyebutkan 1 bentuk bela negara khas pelajar SMP.',
      pengalamanPositif:
        'Siswa kelas 9 bersemangat merasakan peran nyata mereka sebagai generasi penjaga kedaulatan dan persatuan NKRI.',
    },
    projectTasks: [
      {
        id: 'k9-bab5-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Bela Negara Versi Pelajar SMP Penjaga NKRI',
        deskripsi:
          'Desain poster digital yang menjelaskan makna keutuhan wilayah NKRI (darat, laut, udara) dan 5 aksi bela negara non-fisik yang dapat dilakukan pelajar kelas 9 setiap hari.',
        targetProduk: '1 Poster Digital bela negara pelajar (JPG/PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Rangkum singkat prinsip negara kepulauan (Pasal 25A UUD 1945) dan Wawasan Nusantara.',
          'Jabarkan 5 wujud bela negara pelajar (belajar sungguh-sungguh, tolak narkoba/hoaks, jaga alam, cinta produk lokal, jaga persatuan).',
          'Tata dengan visual peta Indonesia yang tegas dan tipografi mudah dibaca.',
        ],
        kriteriaPenilaian: [
          'Ketepatan konsep keutuhan wilayah NKRI dan bela negara.',
          'Relevansi 5 aksi nyata bela negara bagi pelajar SMP.',
          'Kualitas estetika desain dan kejelasan pesan.',
        ],
      },
      {
        id: 'k9-bab5-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Peta Tantangan Keutuhan Wilayah & Peran Generasi Muda',
        deskripsi:
          'Kelompok mempresentasikan 1 tantangan keutuhan NKRI (seperti pencurian ikan di laut, perusakan hutan/pesisir, disinformasi pemecah belah, atau ketimpangan pembangunan) dan solusi peran warga negara.',
        targetProduk: 'Presentasi langsung 6 menit + peta/infografis analisis',
        estimasiWaktu: '2 × 40 Menit',
        langkahKerja: [
          'Pilih 1 fokus tantangan wilayah/kedaulatan yang relevan dengan Indonesia dan pesisir Sulawesi Tengah.',
          'Analisis penyebab, dampak terhadap NKRI, dan upaya pencegahan pemerintah serta masyarakat.',
          'Presentasikan secara meyakinkan dengan sesi tanya-jawab singkat.',
        ],
        kriteriaPenilaian: [
          'Ketajaman analisis tantangan kedaulatan dan keutuhan NKRI.',
          'Kejelasan peran konkret warga negara dan pelajar.',
          'Penguasaan materi dan kerja sama kelompok saat presentasi.',
        ],
      },
      {
        id: 'k9-bab5-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Kampanye "Dari Buol untuk Keutuhan NKRI"',
        deskripsi:
          'Produksi video pendek (1,5–2 menit) berisi pesan kebangsaan dan aksi nyata pelajar SMPN 2 BIAU dalam menjaga lingkungan, kerukunan, dan prestasi sebagai wujud bela negara.',
        targetProduk: 'Video kampanye kebangsaan MP4 (1,5–2 menit)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Rekam cuplikan kegiatan positif pelajar (belajar bersama, olahraga, menjaga kebersihan, bersahabat lintas latar belakang).',
          'Tambahkan narasi kompak tentang komitmen menjaga NKRI dari daerah masing-masing.',
          'Edit rapi dengan teks poin bela negara dan musik instrumental bersemangat.',
        ],
        kriteriaPenilaian: [
          'Kekuatan pesan cinta tanah air dan keutuhan NKRI.',
          'Kreativitas penyuntingan, gambar stabil, dan suara jelas.',
          'Partisipasi aktif seluruh anggota kelompok.',
        ],
      },
    ],
  },

  'k9-bab6': {
    mindfulReflection:
      'Sebagai siswa kelas 9 yang sebentar lagi melangkah ke jenjang berikutnya, seluruh ilmu Pendidikan Pancasila bermuara pada satu hal: menjadi warga negara aktif yang membawa manfaat nyata. Mari rancang kontribusi positif terbaikmu dengan kesadaran, empati, dan semangat berkarya.',
    joyfulActivity: {
      judul: 'Panggung Gagasan 60 Detik: Proyek Perubahan untuk Sekolahku!',
      format: 'Pitching Ide Kreatif & Voting Bintang Kelas (10 Menit)',
      panduan:
        'Setiap kelompok mencetuskan 1 ide aksi kewarganegaraan kecil yang bisa langsung dijalankan di sekolah (pojok literasi, duta anti-sampah, tutor sebaya, atau kampanye ramah teman), lalu menyampaikannya dalam 60 detik untuk mendapat apresiasi bintang dari kelas.',
      pengalamanPositif:
        'Menumbuhkan rasa percaya diri bahwa pelajar SMP mampu menjadi agen perubahan nyata yang membawa kebaikan bagi komunitasnya.',
    },
    projectTasks: [
      {
        id: 'k9-bab6-ind',
        mode: 'Individu',
        format: 'Poster Digital',
        judul: 'Poster Digital: Peta Aksi Profil Pelajar Pancasilaku',
        deskripsi:
          'Susun poster digital portofolio pribadi yang memetakan rencana aksi nyatamu pada 6 dimensi Profil Pelajar Pancasila (beriman, berkebinekaan global, gotong royong, mandiri, bernalar kritis, kreatif) selama dan setelah lulus SMP.',
        targetProduk: '1 Poster Digital peta aksi 6 dimensi (JPG/PNG/PDF)',
        estimasiWaktu: '1 Minggu',
        langkahKerja: [
          'Tulis 1 target kebiasaan baik konkret untuk masing-masing 6 dimensi Profil Pelajar Pancasila.',
          'Sertakan moto hidup pribadimu sebagai warga negara muda Indonesia.',
          'Desain poster secara inspiratif, rapi, dan mencerminkan karaktermu.',
        ],
        kriteriaPenilaian: [
          'Kelengkapan dan ketepatan 6 dimensi Profil Pelajar Pancasila.',
          'Keterukuran serta ketulusan rencana aksi pribadi.',
          'Kreativitas desain dan kerapian tata letak.',
        ],
      },
      {
        id: 'k9-bab6-klp-pres',
        mode: 'Kelompok',
        format: 'Presentasi Langsung',
        judul: 'Presentasi Langsung: Gelar Karya Proyek Kewarganegaraan Aktif (P5)',
        deskripsi:
          'Kelompok melaksanakan 1 proyek aksi kewarganegaraan skala sekolah (mis. kampanye anti-perundungan, bank sampah kelas, atau buku saku etika digital) lalu mempresentasikan hasil dan dampaknya di gelar karya kelas.',
        targetProduk: 'Presentasi gelar karya 6–8 menit + dokumentasi bukti aksi',
        estimasiWaktu: '2 Minggu (Aksi & Gelar Karya)',
        langkahKerja: [
          'Tentukan masalah nyata di sekolah, susun tujuan, jadwal, dan pembagian tugas kelompok.',
          'Laksanakan proyek mini selama 1 minggu dan dokumentasikan foto/catatan hasilnya.',
          'Presentasikan proses, tantangan, dampak positif, dan refleksi tim di depan kelas.',
        ],
        kriteriaPenilaian: [
          'Keaslian dan dampak nyata proyek bagi lingkungan sekolah.',
          'Sistematika laporan proses (rencana, pelaksanaan, evaluasi).',
          'Kualitas presentasi gelar karya dan kekompakan tim.',
        ],
      },
      {
        id: 'k9-bab6-klp-vid',
        mode: 'Kelompok',
        format: 'Video Tugas',
        judul: 'Video Tugas: Aftermovie Proyek Profil Pelajar Pancasila',
        deskripsi:
          'Buat video dokumenter pendek (2 menit) yang merekam perjalanan proyek kewarganegaraan aktif kelompokmu mulai dari diskusi ide, aksi lapangan di sekolah, hingga testimoni manfaatnya.',
        targetProduk: 'Video dokumenter proyek MP4 (1,5–2 menit)',
        estimasiWaktu: '2 Minggu',
        langkahKerja: [
          'Rekam 3 fase penting: persiapan ide, pelaksanaan aksi bersama, dan hasil/tanggapan warga sekolah.',
          'Tambahkan narasi refleksi tentang dimensi Profil Pelajar Pancasila yang paling terasa berkembang.',
          'Sunting dengan judul pembuka, teks poin capaian, dan penutup inspiratif.',
        ],
        kriteriaPenilaian: [
          'Kelengkapan dokumentasi aksi nyata kewarganegaraan aktif.',
          'Kejelasan refleksi nilai Profil Pelajar Pancasila.',
          'Kualitas penyuntingan visual/audio dan kontribusi seluruh anggota.',
        ],
      },
    ],
  },
};

export function getChapterDeepLearningProfile(chapterId: string): ChapterDeepLearningProfile {
  return (
    CHAPTER_DEEP_LEARNING_PROFILES[chapterId] ?? {
      mindfulReflection:
        'Mari tenangkan pikiran sejenak, pahami tujuan belajar hari ini, dan temukan satu nilai Pancasila yang dapat langsung kamu praktikkan dengan penuh kesadaran.',
      joyfulActivity: {
        judul: 'Kuis Cepat & Diskusi Kolaboratif Ceria',
        format: 'Aktivitas Interaktif Berkelompok (10 Menit)',
        panduan:
          'Setiap kelompok menjawab tantangan cepat seputar konsep inti bab lalu berbagi 1 gagasan paling inspiratif di depan kelas.',
        pengalamanPositif:
          'Suasana kelas menjadi aktif, menyenangkan, dan membangun rasa percaya diri siswa.',
      },
      projectTasks: [
        {
          id: `${chapterId}-ind`,
          mode: 'Individu',
          format: 'Poster Digital',
          judul: 'Poster Digital Ringkasan Konsep & Aksi Nyata',
          deskripsi:
            'Buat poster digital yang merangkum konsep utama bab beserta 3 aksi nyata penerapannya di lingkungan sekolah.',
          targetProduk: '1 Poster Digital (JPG/PNG/PDF)',
          estimasiWaktu: '1 Minggu',
          langkahKerja: [
            'Rangkum 3 poin inti materi bab dengan bahasa sendiri.',
            'Tambahkan 3 contoh perilaku nyata di sekolah dan rumah.',
            'Susun desain yang rapi, kontras, dan mudah dibaca.',
          ],
          kriteriaPenilaian: [
            'Ketepatan isi konsep materi.',
            'Kreativitas desain dan keterbacaan.',
            'Kesesuaian contoh aksi nyata.',
          ],
        },
        {
          id: `${chapterId}-klp-pres`,
          mode: 'Kelompok',
          format: 'Presentasi Langsung',
          judul: 'Presentasi Langsung Peta Konsep & Studi Kasus',
          deskripsi:
            'Presentasikan secara berkelompok hasil analisis studi kasus bab beserta solusi berbasis nilai Pancasila.',
          targetProduk: 'Presentasi 5 menit + peta konsep/slide',
          estimasiWaktu: '2 × 40 Menit',
          langkahKerja: [
            'Diskusikan 1 studi kasus nyata yang berkaitan dengan bab.',
            'Susun solusi kolaboratif dan pembagian peran presentasi.',
            'Tampil di depan kelas dan tanggapi masukan teman.',
          ],
          kriteriaPenilaian: [
            'Ketajaman analisis dan kejelasan solusi.',
            'Kekompakan pembagian peran tim.',
            'Kesantunan komunikasi saat presentasi.',
          ],
        },
        {
          id: `${chapterId}-klp-vid`,
          mode: 'Kelompok',
          format: 'Video Tugas',
          judul: 'Video Tugas Kampanye Pelajar Pancasila',
          deskripsi:
            'Buat video pendek berdurasi 1–2 menit tentang penerapan nyata nilai bab ini dalam keseharian pelajar SMP.',
          targetProduk: 'Video pendek MP4 (1–2 menit)',
          estimasiWaktu: '1 Minggu',
          langkahKerja: [
            'Susun naskah singkat dan bagi peran anggota kelompok.',
            'Rekam adegan nyata di lingkungan sekolah dengan audio jelas.',
            'Sunting dengan teks judul dan pesan moral penutup.',
          ],
          kriteriaPenilaian: [
            'Kesesuaian pesan dengan nilai Pancasila pada bab.',
            'Kreativitas visual dan kejernihan audio.',
            'Kerja sama seluruh anggota kelompok.',
          ],
        },
      ],
    }
  );
}
