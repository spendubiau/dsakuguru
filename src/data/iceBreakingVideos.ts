export type IceBreakingVideoCategory = 'aerobic' | 'senam_otak' | 'senam_kreasi';

export interface IceBreakingVideoItem {
  number: number;
  id: string;
  youtubeId: string;
  youtubeUrl: string;
  title: string;
  subtitle: string;
  channel: string;
  category: IceBreakingVideoCategory;
  categoryLabel: string;
  keywords: string[];
  /** Bespoke poster color palette (CSS hex values for rich SVG/gradient poster styling) */
  palette: {
    from: string;
    via: string;
    to: string;
    accent: string;
  };
  motif: 'waves' | 'bolts' | 'rings' | 'prism' | 'rays' | 'pulse';
}

export const ICE_BREAKING_VIDEO_CATEGORIES: {
  id: 'all' | IceBreakingVideoCategory;
  label: string;
}[] = [
  { id: 'all', label: 'Semua Video' },
  { id: 'aerobic', label: 'Senam Irama & Aerobic' },
  { id: 'senam_otak', label: 'Senam Otak' },
  { id: 'senam_kreasi', label: 'Senam Kreasi' },
];

export const ICE_BREAKING_VIDEOS: IceBreakingVideoItem[] = [
  {
    number: 1,
    id: 'ibv-01-maumere',
    youtubeId: 'ObA7RzhJZOc',
    youtubeUrl: 'https://youtu.be/ObA7RzhJZOc',
    title: 'Senam Maumere (Gemu Fa Mi Re)',
    subtitle: 'Gerak Irama Nusantara Penuh Semangat',
    channel: 'Olahraga ITB',
    category: 'aerobic',
    categoryLabel: 'Senam Irama',
    keywords: ['1', 'satu', 'maumere', 'gemu', 'famire', 'fa mi re', 'senam maumere'],
    palette: { from: '#9a3412', via: '#c2410c', to: '#1e1b4b', accent: '#fbbf24' },
    motif: 'rays',
  },
  {
    number: 2,
    id: 'ibv-02-clap-snap',
    youtubeId: 'OA7Fv-pG5KE',
    youtubeUrl: 'https://youtu.be/OA7Fv-pG5KE',
    title: 'Clap Snap · Icona Pop',
    subtitle: 'Aerobic Dance Tepuk & Ritme Cepat',
    channel: 'Olahraga ITB',
    category: 'aerobic',
    categoryLabel: 'Aerobic Dance',
    keywords: ['2', 'dua', 'clap', 'snap', 'clap snap', 'icona', 'icona pop', 'tepuk'],
    palette: { from: '#0f766e', via: '#0284c7', to: '#0f172a', accent: '#38bdf8' },
    motif: 'bolts',
  },
  {
    number: 3,
    id: 'ibv-03-banana',
    youtubeId: 'jbq-eqLkUzY',
    youtubeUrl: 'https://youtu.be/jbq-eqLkUzY',
    title: 'Banana (DJ Fle Remix)',
    subtitle: 'Aerobic Dance Ceria & Energik',
    channel: 'Olahraga ITB',
    category: 'aerobic',
    categoryLabel: 'Aerobic Dance',
    keywords: ['3', 'tiga', 'banana', 'shaggy', 'conkarah', 'dj fle', 'pisang'],
    palette: { from: '#a16207', via: '#ca8a04', to: '#1c1917', accent: '#fde047' },
    motif: 'waves',
  },
  {
    number: 4,
    id: 'ibv-04-hati-yang-luka',
    youtubeId: 'WefDLgdTHGY',
    youtubeUrl: 'https://youtu.be/WefDLgdTHGY',
    title: 'DJ Hati Yang Luka (Remix)',
    subtitle: 'Aerobic Dance Kompak Satu Kelas',
    channel: 'Olahraga ITB',
    category: 'aerobic',
    categoryLabel: 'Aerobic Dance',
    keywords: ['4', 'empat', 'hati', 'luka', 'hati yang luka', 'dj hati'],
    palette: { from: '#9f1239', via: '#be123c', to: '#18181b', accent: '#fda4af' },
    motif: 'pulse',
  },
  {
    number: 5,
    id: 'ibv-05-anak-sekolah',
    youtubeId: 'cZdu4BZ_7RQ',
    youtubeUrl: 'https://youtu.be/cZdu4BZ_7RQ',
    title: 'Anak Sekolah · Chrisye',
    subtitle: 'Senam Otak Koordinasi Tangan & Fokus',
    channel: 'Olahraga ITB',
    category: 'senam_otak',
    categoryLabel: 'Senam Otak',
    keywords: ['5', 'lima', 'anak sekolah', 'chrisye', 'sekolah'],
    palette: { from: '#1d4ed8', via: '#2563eb', to: '#0f172a', accent: '#93c5fd' },
    motif: 'rings',
  },
  {
    number: 6,
    id: 'ibv-06-cinta-membara',
    youtubeId: '-lm9DRPAo_g',
    youtubeUrl: 'https://youtu.be/-lm9DRPAo_g',
    title: 'Kalau Cinta Sudah Membara',
    subtitle: 'Senam Otak Irama Remix Penyegar Fokus',
    channel: 'Olahraga ITB',
    category: 'senam_otak',
    categoryLabel: 'Senam Otak',
    keywords: ['6', 'enam', 'kalau cinta', 'cinta', 'membara', 'sudah membara'],
    palette: { from: '#b91c1c', via: '#ea580c', to: '#18181b', accent: '#fdba74' },
    motif: 'rays',
  },
  {
    number: 7,
    id: 'ibv-07-dance-monkey',
    youtubeId: 'XeVnOQ018II',
    youtubeUrl: 'https://youtu.be/XeVnOQ018II',
    title: 'Dance Monkey · Tones and I',
    subtitle: 'Senam Otak Gerak Silang & Konsentrasi',
    channel: 'Olahraga ITB',
    category: 'senam_otak',
    categoryLabel: 'Senam Otak',
    keywords: ['7', 'tujuh', 'dance monkey', 'monkey', 'tones', 'tones and i'],
    palette: { from: '#6d28d9', via: '#4f46e5', to: '#0f172a', accent: '#c4b5fd' },
    motif: 'prism',
  },
  {
    number: 8,
    id: 'ibv-08-its-my-life',
    youtubeId: 'SHjROePXoJM',
    youtubeUrl: 'https://youtu.be/SHjROePXoJM',
    title: "It's My Life · Bon Jovi",
    subtitle: 'Senam Otak Penuh Tenaga & Percaya Diri',
    channel: 'Olahraga ITB',
    category: 'senam_otak',
    categoryLabel: 'Senam Otak',
    keywords: ['8', 'delapan', 'bon jovi', 'its my life', "it's my life", 'my life', 'jovi'],
    palette: { from: '#334155', via: '#0369a1', to: '#090d16', accent: '#7dd3fc' },
    motif: 'bolts',
  },
  {
    number: 9,
    id: 'ibv-09-jena-jena',
    youtubeId: '2lck_3Ci1Xg',
    youtubeUrl: 'https://youtu.be/2lck_3Ci1Xg',
    title: 'Jena Jena',
    subtitle: 'Senam Kreasi Seru & Kompak',
    channel: 'Rybas Sukma',
    category: 'senam_kreasi',
    categoryLabel: 'Senam Kreasi',
    keywords: ['9', 'sembilan', 'jena', 'jena jena', 'rybas'],
    palette: { from: '#047857', via: '#059669', to: '#064e3b', accent: '#6ee7b7' },
    motif: 'waves',
  },
  {
    number: 10,
    id: 'ibv-10-senam-india',
    youtubeId: 'DUcudLDT8go',
    youtubeUrl: 'https://youtu.be/DUcudLDT8go',
    title: 'Senam India · Dil Laga Liya',
    subtitle: 'Gerak Kreasi Irama Bollywood Ceria',
    channel: 'Rybas Sukma',
    category: 'senam_kreasi',
    categoryLabel: 'Senam Kreasi',
    keywords: ['10', 'sepuluh', 'india', 'senam india', 'dil laga', 'laga liya', 'bollywood'],
    palette: { from: '#b45309', via: '#d97706', to: '#451a03', accent: '#fcd34d' },
    motif: 'rings',
  },
  {
    number: 11,
    id: 'ibv-11-goyang-menyala',
    youtubeId: 'A9Jd7TLuM9g',
    youtubeUrl: 'https://youtu.be/A9Jd7TLuM9g',
    title: 'Goyang Menyala-Nyala',
    subtitle: 'Senam Kreasi Bikin Kelas Langsung Semangat',
    channel: 'Rybas Sukma',
    category: 'senam_kreasi',
    categoryLabel: 'Senam Kreasi',
    keywords: ['11', 'sebelas', 'goyang', 'menyala', 'menyala nyala', 'goyang menyala'],
    palette: { from: '#c2410c', via: '#e11d48', to: '#1e1b4b', accent: '#fb923c' },
    motif: 'rays',
  },
  {
    number: 12,
    id: 'ibv-12-astaga-bercanda',
    youtubeId: 'itwOPVFcfuU',
    youtubeUrl: 'https://youtu.be/itwOPVFcfuU',
    title: 'Astaga Bercanda',
    subtitle: 'Senam Kreasi Lucu & Penghilang Kantuk',
    channel: 'Rybas Sukma',
    category: 'senam_kreasi',
    categoryLabel: 'Senam Kreasi',
    keywords: ['12', 'dua belas', 'astaga', 'bercanda', 'astaga bercanda'],
    palette: { from: '#0e7490', via: '#0284c7', to: '#172554', accent: '#67e8f9' },
    motif: 'pulse',
  },
  {
    number: 13,
    id: 'ibv-13-teh-hijau',
    youtubeId: 'erlVDiuejLE',
    youtubeUrl: 'https://youtu.be/erlVDiuejLE',
    title: 'Teh Hijau',
    subtitle: 'Senam Kreasi Segar & Menyenangkan',
    channel: 'Rybas Sukma',
    category: 'senam_kreasi',
    categoryLabel: 'Senam Kreasi',
    keywords: ['13', 'tiga belas', 'teh', 'hijau', 'teh hijau'],
    palette: { from: '#15803d', via: '#16a34a', to: '#052e16', accent: '#86efac' },
    motif: 'prism',
  },
  {
    number: 14,
    id: 'ibv-14-tor-monitor-ketua',
    youtubeId: 'TKlHOt1ljn0',
    youtubeUrl: 'https://youtu.be/TKlHOt1ljn0',
    title: 'Tor Monitor Ketua',
    subtitle: 'Senam Kreasi Viral Favorit Pelajar',
    channel: 'Rybas Sukma',
    category: 'senam_kreasi',
    categoryLabel: 'Senam Kreasi',
    keywords: ['14', 'empat belas', 'tor', 'monitor', 'ketua', 'tor monitor', 'monitor ketua'],
    palette: { from: '#4338ca', via: '#7c3aed', to: '#0f172a', accent: '#a5b4fc' },
    motif: 'bolts',
  },
];

export function getYoutubeThumbnailUrl(youtubeId: string): string {
  return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
}

export function getYoutubeEmbedUrl(youtubeId: string): string {
  return `https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1`;
}

/**
 * Matches a spoken query ("nomor 5", "Maumere", "Tor Monitor Ketua", "Teh Hijau", "Dance Monkey")
 * to one of the 14 Ice Breaking Videos.
 */
export function findIceBreakingVideoByQuery(rawQuery?: string | null): IceBreakingVideoItem | null {
  const q = (rawQuery || '').toLowerCase().trim();
  if (!q) return null;

  // Match explicit number ("nomor 14", "video 7", "3")
  const numMatch = q.match(/(?:nomor|no\.?|urutan|video|angka)?\s*(\d{1,2})\b/);
  if (numMatch) {
    const num = Number(numMatch[1]);
    const byNum = ICE_BREAKING_VIDEOS.find((v) => v.number === num);
    if (byNum) return byNum;
  }

  // Exact or substring match against title or keywords
  const direct = ICE_BREAKING_VIDEOS.find(
    (v) =>
      v.title.toLowerCase().includes(q) ||
      q.includes(v.title.toLowerCase()) ||
      v.keywords.some((kw) => kw.length >= 3 && (q.includes(kw) || kw.includes(q)))
  );
  if (direct) return direct;

  // Indonesian number word fallback
  const wordNumMap: Record<string, number> = {
    pertama: 1,
    satu: 1,
    kedua: 2,
    dua: 2,
    ketiga: 3,
    tiga: 3,
    keempat: 4,
    empat: 4,
    kelima: 5,
    lima: 5,
    keenam: 6,
    enam: 6,
    ketujuh: 7,
    tujuh: 7,
    kedelapan: 8,
    delapan: 8,
    kesembilan: 9,
    sembilan: 9,
    kesepuluh: 10,
    sepuluh: 10,
    sebelas: 11,
    'dua belas': 12,
    'tiga belas': 13,
    'empat belas': 14,
  };
  for (const [word, num] of Object.entries(wordNumMap)) {
    if (q.includes(word)) {
      const found = ICE_BREAKING_VIDEOS.find((v) => v.number === num);
      if (found) return found;
    }
  }

  return null;
}
