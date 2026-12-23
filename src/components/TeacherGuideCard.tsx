import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Clapperboard,
  ClipboardCheck,
  Copy,
  Gamepad2,
  GraduationCap,
  Keyboard,
  MessageCircleHeart,
  Mic,
  Music,
  Presentation,
  Printer,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Timer,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ChapterData } from '../data/curriculum';
import { printOrFallbackPdf } from '../lib/printDocument';

interface TeacherGuideCardProps {
  chapter: ChapterData;
  isOpen: boolean;
  onClose: () => void;
}

interface VoiceCommandItem {
  label: string;
  say: string;
  note: string;
}

interface HandbookSection {
  id: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
  intro: string;
  highlights?: { title: string; detail: string }[];
  commands?: VoiceCommandItem[];
  tips?: string[];
}

const HANDBOOK_SECTIONS: HandbookSection[] = [
  {
    id: 'identitas_adat',
    title: 'Identitas Robot & Busana Adat Kabupaten Buol',
    shortTitle: 'Adat Buol (Taud & Haruas)',
    subtitle: 'Mengenal JOE & JORA, Songkok Taud, Haruas, dan aturan salam pembuka',
    icon: Sparkles,
    accentClass: 'text-amber-300',
    intro:
      'Aplikasi ini menghadirkan dua Asisten Robot 3D pendamping Pak Guru Asari untuk pembelajaran Pendidikan Pancasila SMPN 2 BIAU (Kelas 7–9, Kurikulum Merdeka Fase D) dengan identitas budaya khas Kabupaten Buol, Sulawesi Tengah.',
    highlights: [
      {
        title: 'JOE — Putra Daerah Kabupaten Buol',
        detail:
          'Robot AI laki-laki bersuara pria dewasa Indonesia hangat & berwibawa. Mengenakan Songkok Taud khas Buol (hitam berhias aksen emas), jas tutup hitam berselempang songket emas, dan sarung tenun kuning emas.',
      },
      {
        title: 'JORA — Putri Daerah Kabupaten Buol',
        detail:
          'Robot AI perempuan bersuara wanita dewasa Indonesia ceria & ramah. Mengenakan Haruas (selendang penutup kepala adat Buol hitam berenda emas), baju adat kuning emas, dan sarung tenun hitam-emas.',
      },
      {
        title: 'Aturan Salam 1 Kali',
        detail:
          'Salam pembuka ("Assalamualaikum, Halo Utat Tiloduduyaka Tandanio, saya JOE/JORA") hanya diucapkan satu kali saat robot pertama kali dipanggil tampil di layar, lalu perintah berikutnya langsung dijawab secara natural tanpa mengulang salam.',
      },
    ],
    commands: [
      {
        label: 'Pakai Busana Adat Buol',
        say: 'JOE, pakai baju adat Buol',
        note: 'Menampilkan Songkok Taud (JOE) dan Haruas (JORA) lengkap dengan busana adat Buol.',
      },
      {
        label: 'Ganti Kostum Robot Modern',
        say: 'Ganti ke kostum robot modern',
        note: 'Mengganti tampilan JOE & JORA ke kostum robot futuristik modern.',
      },
    ],
  },
  {
    id: 'panggil_robot',
    title: 'Memanggil, Berdua, Istirahat & Mode Standby',
    shortTitle: 'Panggil & Atur Robot',
    subtitle: 'Kendali penuh kehadiran JOE dan JORA di panggung 3D',
    icon: Users,
    accentClass: 'text-sky-300',
    intro:
      'Saat aplikasi dibuka, layar tampil bersih tanpa robot agar proyektor rapi. Pak Guru Asari cukup memanggil nama robot yang diinginkan — robot tidak akan menghilang sendiri sebelum diperintahkan secara eksplisit.',
    commands: [
      {
        label: 'Panggil JOE saja',
        say: 'Halo JOE',
        note: 'Juga merespons "JOE keluar" atau "JOE tampil".',
      },
      {
        label: 'Panggil JORA saja',
        say: 'Halo JORA',
        note: 'Juga merespons "JORA", "JORAAA", atau "JORA keluar".',
      },
      {
        label: 'Panggil Rekan (Tampil Berdua)',
        say: 'JOE, panggil JORA',
        note: 'JOE tetap di layar (kiri) sambil memanggil JORA (kanan) dengan candaan ramah. Berlaku juga sebaliknya: "JORA, panggil JOE".',
      },
      {
        label: 'Berbicara ke Salah Satu Robot',
        say: 'JORA, jelaskan contoh nyatanya',
        note: 'Saat tampil berdua, sebut nama JOE atau JORA di awal kalimat agar robot yang dituju langsung menjawab.',
      },
      {
        label: 'Istirahatkan Satu Robot',
        say: 'JOE silakan istirahat',
        note: 'Hanya JOE yang undur diri, sementara JORA tetap tampil mendampingi kelas (atau sebaliknya "JORA silakan istirahat").',
      },
      {
        label: 'Istirahatkan Semua Robot',
        say: 'JOE dan JORA silakan istirahat',
        note: 'Mengosongkan panggung 3D kembali ke latar Tugu Kota Buol.',
      },
      {
        label: 'Balik Menghadap Belakang',
        say: 'JOE balik menghadap belakang',
        note: 'Bisa untuk "JORA balik menghadap belakang" atau "JOE dan JORA balik badan" untuk melihat tampilan belakang kostum.',
      },
      {
        label: 'Menghadap Depan Kembali',
        say: 'JOE menghadap depan lagi',
        note: 'Mengembalikan arah hadap JOE, JORA, atau keduanya menghadap ke depan kelas.',
      },
      {
        label: 'Bertukar Tempat (Kiri ↔ Kanan)',
        say: 'JOE dan JORA bertukar tempat',
        note: 'JOE dan JORA berjalan melengkung dengan halus bertukar posisi kiri dan kanan di panggung.',
      },
      {
        label: 'Izinkan Mode Standby',
        say: 'Iya, silakan standby',
        note: 'Robot diam tenang menyimak saat Pak Guru mengajar. Bangunkan lagi dengan "Halo JOE" atau "Halo JORA".',
      },
    ],
  },
  {
    id: 'keamanan_admin',
    title: 'Verifikasi Suara Pak Guru & Dashboard Admin (Tanpa PIN)',
    shortTitle: 'Suara & Admin',
    subtitle: 'Akses Dashboard Admin otomatis dengan pengenalan suara Pak Guru Asari',
    icon: ShieldCheck,
    accentClass: 'text-emerald-300',
    intro:
      'Dashboard Admin tidak lagi memakai PIN angka, melainkan verifikasi sidik suara Pak Guru Asari. Cukup rekam suara sekali agar perintah membuka Dashboard Admin lewat suara langsung terbuka otomatis.',
    commands: [
      {
        label: 'Rekam Sidik Suara (Pertama Kali)',
        say: 'Buka menu Kenali Suara',
        note: 'Rekam contoh suara Pak Guru Asari sekali saja untuk mengaktifkan pengenalan suara.',
      },
      {
        label: 'Buka Dashboard Admin Langsung',
        say: 'JOE, buka Dashboard Admin',
        note: 'Jika suara dikenali sebagai Pak Guru Asari, Dashboard Admin langsung terbuka tanpa form verifikasi lagi. Jika bukan suara Pak Guru, akses ditolak otomatis.',
      },
      {
        label: 'Tutup Dashboard Admin',
        say: 'Tutup Dashboard Admin',
        note: 'Menutup Dashboard Admin dan kembali ke panggung kelas.',
      },
    ],
    tips: [
      'Jika Dashboard Admin dibuka melalui klik tombol di layar (bukan suara ke robot), form verifikasi suara tetap muncul untuk mencegah siswa membuka pengaturan guru.',
      'Di dalam Dashboard Admin → tab Profil & JOE, Pak Guru dapat mengatur tingkat sensitivitas suara (Longgar / Standar / Ketat) atau merekam ulang sidik suara.',
    ],
  },
  {
    id: 'absensi',
    title: 'Absensi Interaktif & Rekap Bulanan/Semester',
    shortTitle: 'Absensi & Grafik',
    subtitle: 'Presensi panggilan suara satu per satu, grafik per kelas, serta ekspor Excel & PDF',
    icon: ClipboardCheck,
    accentClass: 'text-emerald-300',
    intro:
      'JOE atau JORA memanggil siswa satu per satu sesuai daftar kelas, mencatat status kehadiran secara real-time, lalu menampilkan rekap harian dan grafik kehadiran bulanan/semester di Dashboard Admin.',
    commands: [
      {
        label: 'Mulai Absensi Kelas',
        say: 'JOE, bantu saya absen kelas 7A',
        note: 'Ganti 7A dengan nama kelas lain (7B, 8A, 8B, 9A, dst.).',
      },
      {
        label: 'Catat Status Siswa',
        say: 'Hadir / Izin / Sakit / Alpha',
        note: 'Ucapkan setelah nama siswa dipanggil; kartu nama otomatis pindah ke siswa berikutnya.',
      },
      {
        label: 'Revisi Status saat Rekap Tampil',
        say: 'Ubah status Ahmad menjadi izin',
        note: 'Dipakai jika ada perbaikan sebelum papan rekapan ditutup.',
      },
      {
        label: 'Konfirmasi Tutup Rekapan',
        say: 'Sudah benar, tidak ada perubahan',
        note: 'Papan rekapan absensi hari itu otomatis ditutup setelah konfirmasi Pak Guru.',
      },
      {
        label: 'Buka Rekap Bulanan & Wali Kelas',
        say: 'Buka rekap kehadiran bulanan',
        note: 'Menampilkan laporan bulanan siap cetak PDF dan bagikan ke wali kelas.',
      },
    ],
    tips: [
      'Buka Dashboard Admin → tab Rekap Absensi untuk melihat Grafik Kehadiran Bulanan & Semester per kelas beserta tombol Ekspor Excel (CSV) dan Cetak PDF resmi.',
    ],
  },
  {
    id: 'materi_slide',
    title: 'Materi 18 Bab, Slide Proyektor, Video & LKPD',
    shortTitle: 'Materi, Slide & LKPD',
    subtitle: 'Kurikulum Merdeka Fase D lengkap dengan 7 slide per bab, YouTube, Rangkuman & LKPD',
    icon: Presentation,
    accentClass: 'text-sky-300',
    intro:
      'Tersedia 18 Bab Pendidikan Pancasila (Kelas 7, 8, dan 9 — masing-masing 6 bab). Setiap bab memiliki 7 slide termasuk Slide 5 Video YouTube dan Slide 7 Tugas 10 Soal Studi Kasus.',
    commands: [
      {
        label: 'Buka Materi Berdasarkan Bab',
        say: 'Buka materi kelas 8 bab 2',
        note: 'Bisa juga sebut topik, misal: "Buka materi tentang norma dan keadilan".',
      },
      {
        label: 'Geser & Lompat Slide (6 Tahap Kurikulum Merdeka)',
        say: 'Slide berikutnya / Pindah ke slide 4',
        note: '1=Berkesadaran (Mindful) · 2=Video Materi YouTube · 3=Isi Materi Lengkap · 4=Bermakna (Contoh Nyata & 10 Studi Kasus) · 5=Menggembirakan (Joyful) · 6=Tugas Proyek.',
      },
      {
        label: 'Perbesar Slide Layar Penuh',
        say: 'Perbesar slide layar penuh',
        note: 'Katakan "Kecilkan slide" atau "Keluar layar penuh" untuk kembali.',
      },
      {
        label: 'Putar Video YouTube Fullscreen',
        say: 'Putar video materi YouTube',
        note: 'Otomatis masuk ke Slide 2 (Video Materi), memutar video YouTube layar penuh, dan robot diam agar audio jernih.',
      },
      {
        label: 'Atur Peran Penjelas Materi',
        say: 'JOE jadi asisten slide saja / JORA jelaskan slide ini',
        note: 'Pilih apakah Pak Guru Asari sendiri yang menjelaskan atau robot yang membacakan poin slide.',
      },
      {
        label: 'Rangkuman, LKPD & Progress Fase D',
        say: 'Tampilkan rangkuman materi / Buka generator LKPD / Tampilkan progress kompetensi Fase D',
        note: 'Menampilkan catatan rangkuman siswa, LKPD & rubrik siap cetak, serta grafik capaian 4 elemen Fase D.',
      },
    ],
  },
  {
    id: 'interaksi_kelas',
    title: 'Pemimpin Doa, Pertanyaan Acak (Kamera) & Timer',
    shortTitle: 'Doa, Acak & Timer',
    subtitle: 'Melibatkan seluruh siswa secara adil, interaktif, dan terukur waktu',
    icon: Timer,
    accentClass: 'text-amber-300',
    intro:
      'Gunakan robot untuk menunjuk siswa secara acak yang adil serta mengatur waktu diskusi kelompok langsung di layar proyektor.',
    commands: [
      {
        label: 'Pilih Pemimpin Doa',
        say: 'Pilih satu siswa kelas 7A untuk memimpin doa',
        note: 'Menampilkan kartu sorotan nama & nomor absen siswa di layar.',
      },
      {
        label: 'Pertanyaan Acak + Deteksi Kamera',
        say: 'Pilih satu siswa acak kelas 8A untuk menjawab pertanyaan materi',
        note: 'Kamera kelas otomatis menyala. Robot menunggu siswa terlihat berdiri di depan kelas (atau dikonfirmasi "Sudah di depan") sebelum membacakan pertanyaan.',
      },
      {
        label: 'Timer Hitung Mundur',
        say: 'Nyalakan timer diskusi kelompok 5 menit',
        note: 'Bisa diatur berapa pun menitnya, misalnya 3 menit, 5 menit, atau 10 menit.',
      },
    ],
  },
  {
    id: 'poin_karakter',
    title: 'Poin Keaktifan & Lencana Karakter Pancasila',
    shortTitle: 'Poin & Lencana',
    subtitle: 'Apresiasi langsung siswa aktif untuk 6 dimensi Profil Pelajar Pancasila',
    icon: Award,
    accentClass: 'text-amber-300',
    intro:
      'Berikan poin keaktifan dan 6 lencana karakter (Beriman & Berakhlak Mulia, Berkebinekaan Global, Gotong Royong, Mandiri, Bernalar Kritis, Kreatif) lewat suara maupun klik manual. Data tersimpan otomatis ke Cloud Firestore dan rapor sikap.',
    commands: [
      {
        label: 'Beri Poin & Lencana lewat Suara',
        say: 'Beri 10 poin gotong royong untuk Ahmad karena membantu temannya',
        note: 'Robot langsung mencatat poin, memunculkan kartu selebrasi di layar, dan memuji siswa tersebut.',
      },
      {
        label: 'Contoh Lencana Bernalar Kritis',
        say: 'Kasih 15 poin lencana bernalar kritis untuk Siti',
        note: 'Jumlah poin fleksibel antara 5 hingga 50 poin.',
      },
      {
        label: 'Buka Papan Klasemen Poin',
        say: 'Buka papan poin karakter',
        note: 'Melihat peringkat kelas, riwayat apresiasi, atau memberi poin manual. Rekap cetak PDF & Excel tersedia di Dashboard Admin → tab Karakter & Poin.',
      },
    ],
  },
  {
    id: 'debat_mini',
    title: 'Mode Debat & Studi Kasus Mini (JOE vs JORA)',
    shortTitle: 'Debat JOE vs JORA',
    subtitle: 'Simulasi dua sudut pandang dilema Pancasila dengan polling Suara Kelas',
    icon: Scale,
    accentClass: 'text-sky-300',
    intro:
      'Form debat tampil pas di tengah layar, sementara JOE berdiri di sisi kiri dan JORA di sisi kanan. Keduanya membacakan argumen berbeda untuk melatih nalar kritis siswa, lalu kelas menentukan pilihan lewat voting.',
    commands: [
      {
        label: 'Buka Mode Debat JOE vs JORA',
        say: 'Mulai mode debat JOE vs JORA',
        note: 'Kedua robot otomatis tampil di kiri & kanan form debat di tengah layar.',
      },
      {
        label: 'Buka Topik Kasus Tertentu',
        say: 'Buka studi kasus mini tentang hoaks',
        note: 'Tersedia 9 studi kasus SMP Kelas 7–9 (nyontek, piket, hoaks, tata tertib, perundungan, budaya, pemilu, dll.) serta form "+ Buat Kasus Spontan".',
      },
      {
        label: 'Tutup Mode Debat',
        say: 'Tutup mode debat',
        note: 'Menutup panel debat dan mengembalikan tampilan panggung.',
      },
    ],
    tips: [
      'Gunakan tombol "Putar Debat JOE vs JORA" untuk dialog otomatis bergantian, atau "Bacakan Giliran" untuk mengatur jeda diskusi per argumen.',
      'Catat dukungan siswa pada tombol Tim JOE, Tim JORA, dan Jalan Tengah, lalu buka "Tampilkan Solusi" untuk kesimpulan nilai Pancasila.',
    ],
  },
  {
    id: 'sandiwara_pancasila',
    title: 'Panggung Sandiwara / Roleplay Kasus Pancasila (JOE & JORA Berakting)',
    shortTitle: 'Sandiwara Pancasila',
    subtitle: '9 naskah drama kontekstual SMP + tebak Sila Pancasila & pilih solusi akhir',
    icon: Clapperboard,
    accentClass: 'text-rose-300',
    intro:
      'Panggung Sandiwara tampil di tengah layar dengan JOE di kiri dan JORA di kanan. Keduanya berakting memainkan konflik nyata kehidupan siswa SMP Kelas 7–9, lalu berhenti di titik puncak agar siswa menebak Sila Pancasila yang relevan dan memilih akhir cerita terbaik.',
    commands: [
      {
        label: 'Buka Panggung Sandiwara Pancasila',
        say: 'Mulai sandiwara Pancasila',
        note: 'Otomatis menampilkan JOE & JORA berdampingan bersama naskah drama kelas aktif di tengah layar.',
      },
      {
        label: 'Buka Naskah Kasus Tertentu',
        say: 'Mulai roleplay kasus tentang dompet',
        note: 'Tersedia 9 skenario SMP Kelas 7–9 (dompet terjatuh, jadwal ibadah, ejekan logat, musyawarah kelas, hoaks grup, kerja bakti, bantuan bencana, dll.) plus tombol "+ Buat Naskah Spontan".',
      },
      {
        label: 'Tutup Panggung Sandiwara',
        say: 'Tutup sandiwara Pancasila',
        note: 'Menutup panel sandiwara dan kembali ke tampilan panggung.',
      },
    ],
    tips: [
      'Gunakan tombol "Putar Sandiwara" untuk dialog akting otomatis bergantian, atau "Dialog Berikutnya" agar Pak Guru bisa memberi komentar kelas di tiap baris.',
      'Setelah adegan selesai, ajak siswa menebak Sila 1–5 lalu pilih satu dari 3 skenario penutup agar JOE/JORA membacakan reaksi dan pesan moralnya.',
    ],
  },
  {
    id: 'piagam_teladan',
    title: 'Sertifikat / Piagam Siswa Teladan Pancasila & Penganugerahan',
    shortTitle: 'Piagam Teladan',
    subtitle: 'Peringkat otomatis dari Poin Karakter & kehadiran + cetak PDF A4 + selebrasi JOE & JORA',
    icon: Trophy,
    accentClass: 'text-amber-300',
    intro:
      'Menghitung kandidat Siswa Teladan Pancasila secara otomatis dari akumulasi Poin Karakter & persentase kehadiran di setiap kelas. Dilengkapi pratinjau piagam resmi SMPN 2 BIAU bertanda tangan Pak Guru Asari, unduh PDF A4 lanskap, cetak langsung, serta Penganugerahan Panggung oleh JOE & JORA.',
    commands: [
      {
        label: 'Buka Generator Piagam Teladan',
        say: 'Buka sertifikat siswa teladan',
        note: 'Atau sebut kelas spesifik, mis. "Buka piagam siswa teladan kelas 7A".',
      },
      {
        label: 'Tutup Form Sertifikat',
        say: 'Tutup sertifikat siswa teladan',
        note: 'Menutup modal piagam dan kembali ke kelas.',
      },
    ],
    tips: [
      'Klik tombol "Penganugerahan JOE & JORA" untuk menampilkan kartu penghargaan megah di tengah proyektor disertai musik daerah Buol dan ucapan selamat langsung dari JOE & JORA!',
      'Judul penghargaan, periode, nomor piagam, dan catatan apresiasi bisa diedit bebas sebelum klik "Unduh PDF A4" atau "Cetak Piagam".',
    ],
  },
  {
    id: 'refleksi_jurnal',
    title: 'Refleksi Akhir Pelajaran (2 Menit) & Jurnal Mengajar',
    shortTitle: 'Refleksi & Jurnal',
    subtitle: 'Penutup kelas terstruktur yang otomatis menyusun Jurnal Mengajar Harian',
    icon: MessageCircleHeart,
    accentClass: 'text-indigo-300',
    intro:
      'Pada 2 menit terakhir jam pelajaran, buka Mode Refleksi untuk merekam tingkat pemahaman dan kutipan suara siswa. Saat disimpan, sistem otomatis membentuk Jurnal Mengajar Harian lengkap dengan rekap absensi, siswa aktif, dan topik debat hari itu.',
    commands: [
      {
        label: 'Buka Mode Refleksi 2 Menit',
        say: 'Buka mode refleksi akhir kelas',
        note: 'Menjalankan timer 2 menit, pencatatan pemahaman siswa, dan penyimpanan otomatis ke Jurnal Mengajar.',
      },
    ],
    tips: [
      'Semua jurnal yang terbentuk tersimpan di Dashboard Admin → tab Jurnal Mengajar (tersinkronisasi ke Cloud Firestore, siap cetak PDF resmi maupun ekspor Excel/CSV).',
      'Pak Guru juga bisa menekan tombol "Buat Jurnal Otomatis Hari Ini" langsung di tab Jurnal Mengajar kapan saja.',
    ],
  },
  {
    id: 'musik_joget',
    title: 'Musik Daerah Buol, Lagu Kustom MP3 & Latar Panggung 3D',
    shortTitle: 'Musik & Latar 3D',
    subtitle: '5 lagu Buol + upload lagu MP3 & foto latar panggung kustom + 17 gaya joget',
    icon: Music,
    accentClass: 'text-amber-300',
    intro:
      'Tersedia 5 lagu daerah Kabupaten Buol bawaan (Bvuoyo Lripu 3 versi, Morindo, Gigile) ditambah fitur unggah lagu MP3/WAV/M4A kustom (seperti Mars SMPN 2 BIAU atau lagu nasional) dan unggah foto latar panggung 3D kustom lewat Dashboard Admin → tab Musik & Latar. Selama lagu diputar, JOE & JORA bergoyang dengan 17 variasi gerakan dan otomatis bertukar posisi panggung selama 5 detik sebelum kembali ke posisi semula secara berkala.',
    commands: [
      {
        label: 'Tampilkan Daftar Lagu Berposter',
        say: 'Putar musik',
        note: 'Menampilkan form daftar lagu beserta posternya di tengah antara JOE & JORA, lalu robot menanyakan: "Lagu mana yang akan diputar Pak Guru Asari?".',
      },
      {
        label: 'Putar Lagu Spesifik / Kustom',
        say: 'Putar lagu Gigile',
        note: 'Atau sebut "Morindo", "versi instrumen", "vokal anak", "versi dewasa", nomor urut, atau judul lagu kustom yang telah Pak Guru unggah di Dashboard Admin.',
      },
      {
        label: 'Hentikan Musik',
        say: 'Matikan musik',
        note: 'Menghentikan lagu latar dan mengembalikan robot ke posisi semula.',
      },
    ],
    tips: [
      'Buka Dashboard Admin → tab "Musik & Latar" untuk mengunggah lagu MP3/WAV/M4A tambahan dan mengganti foto latar belakang panggung 3D (mis. foto halaman SMPN 2 BIAU atau aula sekolah) — semua tersimpan permanen di perangkat lokal dan bisa dikembalikan ke Latar Tugu Kota Buol dengan 1 klik.',
      'Saat joget musik aktif, JOE & JORA otomatis menari bertukar tempat di panggung selama 5 detik lalu meluncur balik ke posisi semula secara berulang, dan langsung kembali ke posisi awal ketika musik dihentikan.',
      'PENTING SAAT MUSIK DIPUTAR: Untuk memberi perintah suara saat robot sedang asyik berjoget, cukup KETUK LAYAR 3 KALI dengan cepat agar volume musik mengecil sebentar dan robot langsung mendengarkan instruksi Pak Guru Asari.',
    ],
  },
  {
    id: 'ice_breaking_video',
    title: 'Ice Breaking Video YouTube (14 Poster Keren)',
    shortTitle: 'Ice Breaking Video',
    subtitle: '14 video senam irama, senam otak & senam kreasi berposter + kendali skrol suara',
    icon: Gamepad2,
    accentClass: 'text-amber-300',
    intro:
      'Tersedia 14 video YouTube Ice Breaking pilihan berposter lengkap (Senam Maumere, Clap Snap, Banana, DJ Hati Yang Luka, Anak Sekolah, Kalau Cinta Sudah Membara, Dance Monkey, It\'s My Life, Jena Jena, Senam India, Goyang Menyala-Nyala, Astaga Bercanda, Teh Hijau, dan Tor Monitor Ketua). Dapat dibuka dari tombol "Ice Breaking" di menu atas layar maupun lewat perintah suara JOE/JORA.',
    commands: [
      {
        label: 'Tampilkan Semua Poster Video',
        say: 'Buka ice breaking',
        note: 'Menampilkan seluruh 14 poster video Ice Breaking lengkap dengan nomor urut 01–14 dan judul besar di layar.',
      },
      {
        label: 'Putar Video Berdasarkan Nomor / Judul',
        say: 'Putar ice breaking Maumere',
        note: 'Atau sebut nomor/judul lain: "Putar nomor 7", "Putar Dance Monkey", "Putar Teh Hijau", "Putar Tor Monitor Ketua", "Putar Senam India", dll.',
      },
      {
        label: 'Skrol Daftar Video Ke Bawah / Atas',
        say: 'Skrol ke bawah / Skrol ke atas',
        note: 'Menggeser layar galeri poster video ke bawah atau ke atas tanpa menyentuh laptop.',
      },
      {
        label: 'Kembali ke Daftar / Tutup',
        say: 'Kembali ke daftar video / Tutup ice breaking',
        note: 'Kembali memilih poster lain atau menutup layar Ice Breaking Video.',
      },
    ],
  },
  {
    id: 'kendali_pintasan',
    title: 'Kendali Layar, Remote HP & Pintasan Keyboard/Sentuh',
    shortTitle: 'Layar, Remote & Pintasan',
    subtitle: 'Menjaga layar proyektor tetap bersih dan mengendalikan kelas dari HP',
    icon: Keyboard,
    accentClass: 'text-slate-200',
    intro:
      'Semua menu atas dan panel kontrol bawah bisa ditampilkan atau disembunyikan lewat suara, gestur sentuh, maupun tombol keyboard agar tampilan proyektor tetap lega dan fokus.',
    commands: [
      {
        label: 'Ganti Mode Siang / Mode Malam',
        say: 'Mode siang / Mode malam',
        note: 'Mengubah tampilan aplikasi dan nuansa panggung 3D ke Mode Siang (terang) atau Mode Malam (gelap) secara instan.',
      },
      {
        label: 'Tampilkan / Sembunyikan Semua Menu',
        say: 'Tampilkan semua menu / Sembunyikan semua menu',
        note: 'Bisa juga khusus: "Tampilkan menu atas" atau "Tampilkan tombol kontrol bawah".',
      },
      {
        label: 'Buka Remote HP Guru',
        say: 'Buka remote HP guru',
        note: 'Tampilkan kode pairing / QR agar HP Pak Guru menjadi remote nirkabel kelas.',
      },
      {
        label: 'Kamera & Analisis AI',
        say: 'Nyalakan kamera / Buka analisis AI / Tutup semua panel',
        note: 'Mengontrol kamera kelas, evaluasi pembelajaran AI, atau membersihkan semua panel sekaligus.',
      },
    ],
    highlights: [
      {
        title: 'Pintasan Keyboard (Laptop / PC)',
        detail:
          '1 = Panggil JOE · 2 = Panggil JORA · 3 = JOE & JORA Berdua · 0 = Sembunyikan Robot · B = Ganti Kostum (Adat Buol / Modern) · M = Tampilkan/Sembunyikan Semua Menu · H = Tampilkan/Sembunyikan Kontrol Bawah.',
      },
      {
        title: 'Gestur Layar Sentuh / Proyektor',
        detail:
          'Ketuk 2× area kosong layar = Tampilkan/sembunyikan menu atas · Ketuk 3× layar saat musik diputar = Aktifkan robot untuk mendengar instruksi suara.',
      },
    ],
  },
];

export const TeacherGuideCard: React.FC<TeacherGuideCardProps> = ({
  chapter,
  isOpen,
  onClose,
}) => {
  const [selectedSectionId, setSelectedSectionId] = useState<string>('identitas_adat');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lessonStageTab, setLessonStageTab] = useState<'pendahuluan' | 'penutup'>('pendahuluan');

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    if (!normalizedQuery) return HANDBOOK_SECTIONS;
    return HANDBOOK_SECTIONS.filter((sec) => {
      const hay = [
        sec.title,
        sec.subtitle,
        sec.intro,
        ...(sec.highlights?.flatMap((h) => [h.title, h.detail]) ?? []),
        ...(sec.commands?.flatMap((c) => [c.label, c.say, c.note]) ?? []),
        ...(sec.tips ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(normalizedQuery);
    });
  }, [normalizedQuery]);

  if (!isOpen) return null;

  const activeSection =
    selectedSectionId === 'bab_aktif'
      ? null
      : HANDBOOK_SECTIONS.find((s) => s.id === selectedSectionId) ?? HANDBOOK_SECTIONS[0];

  const handleCopyCommand = (key: string, text: string) => {
    try {
      void navigator.clipboard?.writeText(text);
    } catch {
      // ignore clipboard errors
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handlePrintHandbook = async () => {
    const esc = (v: string) =>
      v
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const sectionsHtml = HANDBOOK_SECTIONS.map(
      (sec, idx) => `
      <div class="sec">
        <h2>${idx + 1}. ${esc(sec.title)}</h2>
        <p class="intro">${esc(sec.intro)}</p>
        ${
          sec.highlights && sec.highlights.length > 0
            ? `<ul>${sec.highlights
                .map((h) => `<li><strong>${esc(h.title)}:</strong> ${esc(h.detail)}</li>`)
                .join('')}</ul>`
            : ''
        }
        ${
          sec.commands && sec.commands.length > 0
            ? `<table>
                <thead><tr><th style="width:24%;">Fungsi</th><th style="width:34%;">Contoh Perintah Suara</th><th>Keterangan</th></tr></thead>
                <tbody>${sec.commands
                  .map(
                    (c) =>
                      `<tr><td><strong>${esc(c.label)}</strong></td><td><em>&ldquo;${esc(c.say)}&rdquo;</em></td><td>${esc(c.note)}</td></tr>`
                  )
                  .join('')}</tbody>
              </table>`
            : ''
        }
        ${
          sec.tips && sec.tips.length > 0
            ? `<div class="tip">${sec.tips.map((t) => `<p>• ${esc(t)}</p>`).join('')}</div>`
            : ''
        }
      </div>`
    ).join('');

    const styles = `
      #pak-guru-print-sheet { font-family: Arial, sans-serif; padding: 20px; color: #0f172a; background: #fff; font-size: 11px; line-height: 1.45; }
      #pak-guru-print-sheet h1 { font-size: 16px; text-align: center; margin: 0 0 4px; }
      #pak-guru-print-sheet .sub { text-align: center; color: #475569; margin: 0 0 16px; font-size: 11px; }
      #pak-guru-print-sheet .sec { margin-bottom: 14px; page-break-inside: avoid; }
      #pak-guru-print-sheet h2 { font-size: 12.5px; color: #0369a1; margin: 0 0 4px; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; }
      #pak-guru-print-sheet .intro { margin: 0 0 6px; color: #334155; }
      #pak-guru-print-sheet ul { margin: 4px 0 8px 18px; padding: 0; }
      #pak-guru-print-sheet li { margin-bottom: 3px; }
      #pak-guru-print-sheet table { width: 100%; border-collapse: collapse; margin: 6px 0; font-size: 10.5px; }
      #pak-guru-print-sheet th, #pak-guru-print-sheet td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; vertical-align: top; }
      #pak-guru-print-sheet th { background: #0f172a; color: #fff; }
      #pak-guru-print-sheet .tip { background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px 8px; border-radius: 6px; margin-top: 6px; }
      #pak-guru-print-sheet .tip p { margin: 2px 0; }
    `;

    const bodyHtml = `
      <h1>PANDUAN LENGKAP APLIKASI ASISTEN ROBOT 3D JOE &amp; JORA</h1>
      <p class="sub">Pendidikan Pancasila SMPN 2 BIAU · Pak Guru Asari · Kurikulum Merdeka Fase D (Songkok Taud &amp; Haruas)</p>
      ${sectionsHtml}
    `;

    await printOrFallbackPdf({
      styles,
      bodyHtml,
      documentTitle: 'Panduan Lengkap Aplikasi JOE & JORA - Pak Guru Asari',
      onFallbackPdf: async () => {
        const doc = new jsPDF();
        doc.setFontSize(13);
        doc.text('PANDUAN LENGKAP PERINTAH ROBOT JOE & JORA', 105, 15, { align: 'center' });
        doc.setFontSize(9);
        doc.text('SMPN 2 BIAU · Pendidikan Pancasila (Songkok Taud & Haruas)', 105, 21, {
          align: 'center',
        });

        const rows: string[][] = [];
        HANDBOOK_SECTIONS.forEach((sec) => {
          (sec.commands ?? []).forEach((c) => {
            rows.push([sec.shortTitle, c.label, `"${c.say}"`, c.note]);
          });
        });

        autoTable(doc, {
          startY: 26,
          head: [['Kategori', 'Fungsi', 'Perintah Suara', 'Keterangan']],
          body: rows,
          styles: { fontSize: 8 },
        });
        const fileName = 'Panduan_Lengkap_Aplikasi_JOE_JORA.pdf';
        doc.save(fileName);
        return { fileName };
      },
    });
  };

  const renderSectionContent = (sec: HandbookSection) => {
    const Icon = sec.icon;
    return (
      <article key={sec.id} className="space-y-5">
        <div className="space-y-1.5 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
              <Icon className={`w-5 h-5 ${sec.accentClass}`} />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold text-white leading-tight">
                {sec.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">{sec.subtitle}</p>
            </div>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed pt-2">{sec.intro}</p>
        </div>

        {/* Highlights / Cultural & Feature Cards */}
        {sec.highlights && sec.highlights.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sec.highlights.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-slate-900/90 border border-slate-800 p-4 space-y-1.5"
              >
                <h3 className="text-xs font-bold text-amber-300">{item.title}</h3>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        )}

        {/* Voice Command Cards */}
        {sec.commands && sec.commands.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Mic className="w-3.5 h-3.5 text-sky-400" />
              <span>Daftar Perintah Suara ke JOE / JORA</span>
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              {sec.commands.map((cmd, idx) => {
                const copyId = `${sec.id}-${idx}`;
                const isCopied = copiedKey === copyId;
                return (
                  <div
                    key={copyId}
                    className="rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="text-xs font-semibold text-slate-400">{cmd.label}</div>
                      <div className="text-sm font-bold text-sky-300 break-words">
                        &ldquo;{cmd.say}&rdquo;
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{cmd.note}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyCommand(copyId, cmd.say)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors shrink-0 self-start sm:self-center cursor-pointer ${
                        isCopied
                          ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                          : 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Practical Tips */}
        {sec.tips && sec.tips.length > 0 && (
          <div className="rounded-xl bg-sky-950/30 border border-sky-500/30 p-4 space-y-2">
            <div className="text-xs font-bold text-sky-300">Catatan Praktis Kelas</div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-slate-200 leading-relaxed list-disc list-inside">
              {sec.tips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>
        )}
      </article>
    );
  };

  return (
    <div
      role="dialog"
      aria-label="Halaman Panduan Lengkap Aplikasi Pak Guru Asari"
      className="fixed inset-0 z-50 bg-slate-950 text-slate-100 flex flex-col overflow-hidden"
    >
      {/* Top Bar */}
      <header className="px-4 sm:px-6 py-3.5 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5 text-amber-300" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold text-white truncate">
              Panduan Lengkap Aplikasi · JOE &amp; JORA
            </h1>
            <p className="text-xs text-slate-400 truncate">
              Perintah Suara, Fitur Kelas, Busana Adat Buol (Songkok Taud &amp; Haruas) &amp; Panduan Bab Aktif
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
          <div className="relative flex-1 sm:w-64 max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari perintah, fitur, Haruas, Taud..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>

          <button
            type="button"
            onClick={() => void handlePrintHandbook()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden sm:inline">Cetak / PDF</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Halaman Panduan"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-xs font-bold text-rose-200 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Tutup</span>
          </button>
        </div>
      </header>

      {/* Main Two-Column Handbook Page */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Table of Contents Navigation */}
        <aside className="lg:w-72 xl:w-80 bg-slate-900/55 border-b lg:border-b-0 lg:border-r border-slate-800 shrink-0 overflow-x-auto lg:overflow-y-auto">
          <nav
            aria-label="Daftar Isi Panduan Aplikasi"
            className="p-2.5 lg:p-3.5 flex lg:flex-col gap-1.5 min-w-max lg:min-w-0"
          >
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedSectionId('bab_aktif');
              }}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors whitespace-nowrap lg:whitespace-normal cursor-pointer border ${
                !normalizedQuery && selectedSectionId === 'bab_aktif'
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-slate-950/70 lg:bg-transparent border-slate-800 lg:border-transparent text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              <GraduationCap className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Panduan Bab Aktif (Kelas {chapter.grade} Bab {chapter.chapterNumber})</span>
            </button>

            <div className="hidden lg:block pt-2 pb-1 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Panduan Fitur &amp; Perintah Suara
            </div>

            {HANDBOOK_SECTIONS.map((sec, idx) => {
              const Icon = sec.icon;
              const isSelected = !normalizedQuery && selectedSectionId === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedSectionId(sec.id);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors whitespace-nowrap lg:whitespace-normal cursor-pointer border ${
                    isSelected
                      ? 'bg-sky-600/20 border-sky-500/50 text-white'
                      : 'bg-slate-950/70 lg:bg-transparent border-slate-800 lg:border-transparent text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${sec.accentClass}`} />
                  <span className="truncate lg:line-clamp-2">
                    {idx + 1}. {sec.shortTitle}
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Content Reading Area */}
        <main className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-8 py-6">
          <div className="max-w-4xl mx-auto space-y-8 pb-10">
            {normalizedQuery ? (
              filteredSections.length > 0 ? (
                <>
                  <div className="text-xs text-slate-400">
                    Menampilkan <strong className="text-white">{filteredSections.length}</strong>{' '}
                    bagian panduan yang cocok dengan &ldquo;{searchQuery}&rdquo;
                  </div>
                  {filteredSections.map((sec) => renderSectionContent(sec))}
                </>
              ) : (
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center space-y-2">
                  <p className="text-sm font-semibold text-white">
                    Tidak ditemukan panduan untuk &ldquo;{searchQuery}&rdquo;
                  </p>
                  <p className="text-xs text-slate-400">
                    Coba kata kunci lain seperti &ldquo;absen&rdquo;, &ldquo;debat&rdquo;,
                    &ldquo;poin&rdquo;, &ldquo;musik&rdquo;, &ldquo;Songkok Taud&rdquo;, atau
                    &ldquo;Haruas&rdquo;.
                  </p>
                </div>
              )
            ) : selectedSectionId === 'bab_aktif' ? (
              <article className="space-y-5">
                <div className="border-b border-slate-800 pb-4 space-y-1.5">
                  <div className="text-xs font-semibold text-amber-300">
                    Panduan Mengajar Guru Asli · Kelas {chapter.grade} · Bab {chapter.chapterNumber}
                  </div>
                  <h2 className="text-xl font-extrabold text-white">{chapter.title}</h2>
                  <p className="text-xs sm:text-sm text-slate-400">
                    Elemen {chapter.element} · Tahap 2 (Inti) disampaikan Pak Guru Asari bersama
                    slide &amp; asisten robot JOE/JORA.
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setLessonStageTab('pendahuluan')}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      lessonStageTab === 'pendahuluan'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    1. Pendahuluan
                  </button>
                  <button
                    type="button"
                    onClick={() => setLessonStageTab('penutup')}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      lessonStageTab === 'penutup'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    3. Penutup &amp; Evaluasi Lisan
                  </button>
                </div>

                {lessonStageTab === 'pendahuluan' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-1.5">
                      <h3 className="text-xs font-bold text-amber-300">Salam &amp; Doa</h3>
                      <p className="text-sm text-slate-200 leading-relaxed">
                        {chapter.pendahuluan.salamDoa}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-1.5">
                      <h3 className="text-xs font-bold text-amber-300">Apersepsi</h3>
                      <p className="text-sm text-slate-200 leading-relaxed">
                        {chapter.pendahuluan.apersepsi}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-1.5">
                      <h3 className="text-xs font-bold text-amber-300">Motivasi</h3>
                      <p className="text-sm text-slate-200 leading-relaxed">
                        {chapter.pendahuluan.motivasi}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-1.5">
                      <h3 className="text-xs font-bold text-amber-300">Tujuan Pembelajaran</h3>
                      <p className="text-sm text-slate-200 leading-relaxed">
                        {chapter.pendahuluan.tujuan}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-1.5">
                        <h3 className="text-xs font-bold text-emerald-300">Kesimpulan</h3>
                        <p className="text-sm text-slate-200 leading-relaxed">
                          {chapter.penutup.kesimpulan}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-1.5">
                        <h3 className="text-xs font-bold text-emerald-300">Refleksi Siswa</h3>
                        <p className="text-sm text-slate-200 leading-relaxed">
                          {chapter.penutup.refleksi}
                        </p>
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-2">
                      <h3 className="text-xs font-bold text-emerald-300">
                        Evaluasi Lisan (2 Pertanyaan)
                      </h3>
                      <ol className="list-decimal list-inside space-y-2 text-sm text-slate-200 leading-relaxed">
                        {chapter.penutup.evaluasiLisan.map((q, idx) => (
                          <li key={idx}>{q}</li>
                        ))}
                      </ol>
                    </div>
                    <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-1.5">
                      <h3 className="text-xs font-bold text-emerald-300">Doa Penutup</h3>
                      <p className="text-sm text-slate-200 leading-relaxed">
                        {chapter.penutup.doaPenutup}
                      </p>
                    </div>
                  </div>
                )}
              </article>
            ) : (
              activeSection && renderSectionContent(activeSection)
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
