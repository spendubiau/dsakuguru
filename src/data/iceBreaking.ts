export type IceBreakingCategory =
  | 'Fokus & Refleks'
  | 'Tebak-Tebakan'
  | 'Yel-Yel & Kompak'
  | 'Gerak Anti-Ngantuk';

export interface IceBreakingGame {
  id: string;
  number: number;
  title: string;
  category: IceBreakingCategory;
  autoCamera: boolean;
  durationHint: string;
  shortRule: string;
  firstRoundCue: string;
  cameraCheckPrompt?: string;
}

export const ICE_BREAKING_CATEGORIES: IceBreakingCategory[] = [
  'Fokus & Refleks',
  'Tebak-Tebakan',
  'Yel-Yel & Kompak',
  'Gerak Anti-Ngantuk',
];

export const ICE_BREAKING_GAMES: IceBreakingGame[] = [
  {
    id: 'tepuk-waktu',
    number: 1,
    title: 'Tepuk Pagi, Siang, Malam',
    category: 'Fokus & Refleks',
    autoCamera: true,
    durationHint: '3–5 menit',
    shortRule:
      'Pagi = 1 tepuk, Siang = 2 tepuk, Malam = diam tanpa tepuk (hanya mendekatkan telapak tangan).',
    firstRoundCue:
      'Ayo fokus! Aturannya: Pagi satu tepuk, Siang dua tepuk, Malam diam ya. Siap? Ronde pertama: PAGI!',
    cameraCheckPrompt:
      'Amati tangkapan kamera saat ini dengan jujur: apakah siswa sudah bertepuk tangan atau bergerak sesuai aba-aba terakhir? Beri tanggapan singkat, jujur, dan ramah (1–2 kalimat), lalu beri 1 aba-aba ronde berikutnya dan diam menunggu.',
  },
  {
    id: 'pak-guru-berkata',
    number: 2,
    title: 'Pak Guru Berkata (Simon Says)',
    category: 'Fokus & Refleks',
    autoCamera: true,
    durationHint: '4–5 menit',
    shortRule:
      'Ikuti perintah gerak HANYA jika diawali kalimat "Pak Guru berkata...". Jika tidak ada awalan itu, jangan bergerak!',
    firstRoundCue:
      'Kita main Pak Guru Berkata! Lakukan gerakan hanya kalau diawali "Pak Guru berkata". Ronde pertama: Pak Guru berkata, angkat kedua tangan ke atas!',
    cameraCheckPrompt:
      'Periksa tangkapan kamera secara jujur dan objektif: apakah siswa benar-benar melakukan gerakan sesuai perintah terakhir (atau menahan diri jika tanpa "Pak Guru berkata")? Jika belum terlihat melakukannya atau masih diam, tegur santai dengan ramah dan ajak coba lagi; puji hanya jika benar-benar terlihat! Lalu beri 1 perintah baru singkat saja dan diam.',
  },
  {
    id: 'sambung-kata-kilat',
    number: 3,
    title: 'Sambung Kata Kilat',
    category: 'Tebak-Tebakan',
    autoCamera: false,
    durationHint: '3–5 menit',
    shortRule:
      'Siswa menyebutkan kata baru yang dimulai dari suku kata terakhir kata yang diucapkan Pak Guru Asari dalam 3 detik.',
    firstRoundCue:
      'Ayo main Sambung Kata Kilat! Sebutkan kata yang diawali suku kata terakhir dari kataku. Siap? Kata pertama: ME-JA... ayo lanjut dari suku kata JA!',
  },
  {
    id: 'teka-teki-receh',
    number: 4,
    title: 'Teka-Teki Receh & Logika Santai',
    category: 'Tebak-Tebakan',
    autoCamera: false,
    durationHint: '3–5 menit',
    shortRule:
      'Pak Guru melempar satu teka-teki santai atau logika lucu, siswa menebak jawabannya sebelum dibahas bersama.',
    firstRoundCue:
      'Saatnya teka-teki santai biar otak segar! Pertanyaan pertama: Benda apa yang kalau dipotong justru makin tinggi? Ayo tebak!',
  },
  {
    id: 'tebak-lawan-kata',
    number: 5,
    title: 'Tebak Lawan Kata Super Cepat',
    category: 'Tebak-Tebakan',
    autoCamera: false,
    durationHint: '3–4 menit',
    shortRule:
      'Siswa menjawab kebalikan dari kata yang disebut Pak Guru secepat mungkin secara serempak.',
    firstRoundCue:
      'Siapkan konsentrasi untuk Tebak Lawan Kata Super Cepat! Jawab kebalikannya ya. Ronde pertama: PANAS!',
  },
  {
    id: 'hitung-kelipatan-3',
    number: 6,
    title: 'Hitung Cepat Kelipatan 3 "BOOM!"',
    category: 'Fokus & Refleks',
    autoCamera: true,
    durationHint: '3–5 menit',
    shortRule:
      'Setiap hitungan kelipatan 3 (3, 6, 9, dst.), siswa berseru "BOOM!" sambil mengepalkan tangan ke atas.',
    firstRoundCue:
      'Ayo main Hitung Kelipatan 3 BOOM! Setiap angka 3, 6, 9 teriak BOOM sambil angkat kepalan tangan ya. Aku mulai: Satu... Dua... sekarang giliran kalian!',
    cameraCheckPrompt:
      'Amati kamera secara jujur: apakah siswa mengangkat kepalan tangan atau berekspresi antusias saat menyerukan BOOM? Beri tanggapan singkat yang jujur dan ramah, lalu lanjutkan hitungan singkat (misalnya Empat... Lima...) dan diam menunggu giliran siswa.',
  },
  {
    id: 'tebak-benda-hewan',
    number: 7,
    title: 'Tebak Benda atau Hewan (3 Petunjuk)',
    category: 'Tebak-Tebakan',
    autoCamera: false,
    durationHint: '4–5 menit',
    shortRule:
      'Pak Guru memberi petunjuk satu per satu (maksimal 3 petunjuk) dan siswa menebak hewan atau benda yang dimaksud.',
    firstRoundCue:
      'Kita main Tebak Hewan dengan 3 petunjuk! Petunjuk pertama: aku punya kantong di perut dan suka melompat jauh. Hayo, hewan apa aku?',
  },
  {
    id: 'sahut-yel-yel',
    number: 8,
    title: 'Sahut-Sahutan Yel-Yel Semangat',
    category: 'Yel-Yel & Kompak',
    autoCamera: true,
    durationHint: '2–3 menit',
    shortRule:
      'Pak Guru meneriakkan aba-aba, seluruh kelas menyahut serempak penuh semangat sambil mengangkat tangan.',
    firstRoundCue:
      'Ayo bakar semangat kelas! Kalau Pak Guru bilang "Apa kabar kelas hebat?", kalian jawab "Siap! Cerdas! Luar biasa!" sambil angkat tangan kanan. Siap ya: Apa kabar kelas hebat?!',
    cameraCheckPrompt:
      'Lihat kamera secara jujur: apakah siswa tampak bersemangat dan mengangkat tangan saat menyahut yel-yel? Jika masih malu-malu atau belum angkat tangan, semangati dengan ramah agar lebih kompak sekali lagi; jika sudah kompak, beri apresiasi hangat lalu beri 1 yel-yel lanjutan singkat.',
  },
  {
    id: 'gerak-kebalikan',
    number: 9,
    title: 'Gerak Kebalikan / Arah Terbalik',
    category: 'Gerak Anti-Ngantuk',
    autoCamera: true,
    durationHint: '3–5 menit',
    shortRule:
      'Lakukan arah kebalikan dari aba-aba: jika disebut Kanan gerakkan ke Kiri, Atas jadi Bawah, Maju jadi Mundur.',
    firstRoundCue:
      'Kita main Gerak Kebalikan supaya tidak ngantuk! Ingat, lakukan kebalikan arah yang kusebut. Ronde pertama: Tangan ke BAWAH! (ayo berarti gerakkan ke mana?)',
    cameraCheckPrompt:
      'Periksa kamera secara jujur: apakah siswa berhasil menggerakkan tangan atau badan ke arah kebalikan dari aba-aba terakhir? Beri komentar jujur, hangat, dan lucu (1–2 kalimat), lalu beri 1 aba-aba arah baru dan diam menunggu.',
  },
  {
    id: 'senam-peregangan',
    number: 10,
    title: 'Senam Peregangan & Tarik Napas 60 Detik',
    category: 'Gerak Anti-Ngantuk',
    autoCamera: true,
    durationHint: '2–3 menit',
    shortRule:
      'Peregangan bahu, tangan, dan tarik napas dalam secara bertahap satu gerakan per ronde agar tubuh kembali segar.',
    firstRoundCue:
      'Yuk segarkan badan dengan Senam Peregangan! Ronde pertama: rentangkan kedua tangan tinggi-tinggi ke atas lalu tarik napas dalam lewat hidung... ayo lakukan sekarang!',
    cameraCheckPrompt:
      'Amati tangkapan kamera dengan objektif: apakah siswa benar-benar merentangkan tangan atau melakukan gerakan peregangan sesuai arahan? Jika belum bergerak, ajak kembali dengan hangat dan santai; jika sudah terlihat melakukan peregangan, beri apresiasi lalu arahkan 1 gerakan peregangan berikutnya saja.',
  },
];
