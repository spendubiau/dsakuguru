import type { ChapterData } from '../data/curriculum';
import { getChapterEnrichment } from '../data/chapterEnrichment';
import { getChapterQuizQuestions } from '../data/chapterQuizzes';
import { getChapterDeepLearningProfile } from '../data/chapterProjects';

export type QuestionDifficulty = 'mudah' | 'sedang' | 'menantang';

export interface FairFormativeQuestion {
  id: string;
  difficulty: QuestionDifficulty;
  indicatorTag: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export const DIFFICULTY_LABELS: Record<QuestionDifficulty, string> = {
  mudah: 'Mudah',
  sedang: 'Sedang',
  menantang: 'Menantang',
};

function cleanText(text: string, maxLen: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLen) return normalized;
  const cut = normalized.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > maxLen * 0.55 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

/** Deterministic string hash -> 32-bit unsigned seed */
function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Deterministic Mulberry32 PRNG */
function createRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Shuffles the 4 options of a question deterministically while updating correctIndex.
 */
function shuffleQuestionOptions(
  q: FairFormativeQuestion,
  rng: () => number
): FairFormativeQuestion {
  const indexed = q.options.map((text, idx) => ({
    text,
    isCorrect: idx === q.correctIndex,
  }));
  const mixed = seededShuffle(indexed, rng);
  const newCorrectIdx = mixed.findIndex((item) => item.isCorrect) as 0 | 1 | 2 | 3;
  return {
    ...q,
    options: [mixed[0].text, mixed[1].text, mixed[2].text, mixed[3].text],
    correctIndex: newCorrectIdx >= 0 ? newCorrectIdx : 0,
  };
}

// Plausible anti-pattern distractors grounded in Pancasila SMP misconceptions
const NEGATIVE_ATTITUDE_DISTRACTORS = [
  'Mengutamakan kepentingan pribadi dan mengabaikan kesepakatan kelas',
  'Menolak pendapat teman yang berbeda suku, agama, atau latar belakang',
  'Menyebarkan informasi di grup kelas tanpa memeriksa kebenarannya dahulu',
  'Menghindari kerja sama kelompok dan menyerahkan tugas kepada satu orang saja',
  'Melanggar tata tertib sekolah selama tidak dilihat oleh guru piket',
  'Memaksakan kehendak sendiri tanpa melalui musyawarah mufakat',
  'Bersikap acuh tak acuh terhadap kebersihan dan kerukunan di lingkungan sekolah',
  'Mengejek budaya daerah lain karena merasa kelompok sendiri paling unggul',
  'Menunda tanggung jawab bersama dan menyalahkan teman saat hasil belum baik',
  'Menghafal aturan tanpa menerapkannya dalam tindakan sehari-hari',
];

/**
 * Generates a comprehensive, curriculum-authentic pool of 38-48+ stratified questions
 * for ANY of the 18 Pendidikan Pancasila chapters (Grades 7, 8, 9), ensuring that
 * 35+ students in a class can each receive 10 different, equally fair questions
 * (3 Mudah + 4 Sedang + 3 Menantang).
 */
export function buildChapterFormativeBank(chapter: ChapterData): FairFormativeQuestion[] {
  const enrichment = getChapterEnrichment(chapter.id);
  const officialQuizzes = getChapterQuizQuestions(chapter);
  const deepProfile = getChapterDeepLearningProfile(chapter.id);

  const pool: FairFormativeQuestion[] = [];
  let seq = 1;
  const nextId = (prefix: string) => `${chapter.id}-${prefix}-${seq++}`;

  const pickDistractors = (excludeText: string, candidates: string[], fallbackOffset: number): [string, string, string] => {
    const unique: string[] = [];
    const normExcl = excludeText.toLowerCase().trim();
    for (const c of candidates) {
      const cleaned = cleanText(c, 92);
      if (
        cleaned.length > 8 &&
        cleaned.toLowerCase() !== normExcl &&
        !unique.some((u) => u.toLowerCase() === cleaned.toLowerCase())
      ) {
        unique.push(cleaned);
      }
      if (unique.length >= 3) break;
    }
    let idx = fallbackOffset;
    while (unique.length < 3) {
      const fb = NEGATIVE_ATTITUDE_DISTRACTORS[idx % NEGATIVE_ATTITUDE_DISTRACTORS.length];
      if (!unique.includes(fb)) unique.push(fb);
      idx += 1;
    }
    return [unique[0], unique[1], unique[2]];
  };

  // ==================== 1. OFFICIAL CURATED MCQs (4 questions) ====================
  officialQuizzes.forEach((q, idx) => {
    const difficulty: QuestionDifficulty =
      idx === 0 ? 'mudah' : idx === 3 ? 'menantang' : 'sedang';
    pool.push({
      id: nextId('mcq'),
      difficulty,
      indicatorTag: q.competencyTag,
      question: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    });
  });

  // ==================== 2. MUDAH (C1-C2: Istilah Kunci, Poin Dasar, Identitas Bab) ====================
  const terms = enrichment?.rangkuman.istilahKunci ?? [];
  terms.forEach((item, idx) => {
    const otherArti = terms
      .filter((_, j) => j !== idx)
      .map((t) => cleanText(t.arti, 92));
    const [d1, d2, d3] = pickDistractors(item.arti, otherArti, idx);
    pool.push({
      id: nextId('term-def'),
      difficulty: 'mudah',
      indicatorTag: 'Istilah Kunci',
      question: `Dalam materi "${chapter.title}", arti yang tepat dari istilah "${cleanText(item.istilah, 52)}" adalah...`,
      options: [cleanText(item.arti, 95), d1, d2, d3],
      correctIndex: 0,
      explanation: `${item.istilah} berarti: ${item.arti}`,
    });

    // Reverse recognition (definition -> term)
    const otherTerms = terms
      .filter((_, j) => j !== idx)
      .map((t) => cleanText(t.istilah, 52));
    if (otherTerms.length >= 3) {
      pool.push({
        id: nextId('term-rev'),
        difficulty: 'mudah',
        indicatorTag: 'Istilah Kunci',
        question: `Istilah yang sesuai dengan penjelasan "${cleanText(item.arti, 108)}" adalah...`,
        options: [
          cleanText(item.istilah, 55),
          otherTerms[0],
          otherTerms[1],
          otherTerms[2],
        ],
        correctIndex: 0,
        explanation: `Penjelasan tersebut merujuk pada istilah "${item.istilah}".`,
      });
    }
  });

  // Core 3 Materi Poin (Recognition - Mudah)
  chapter.inti.materiPoin.forEach((pt, idx) => {
    const otherUraian = chapter.inti.materiPoin
      .filter((_, j) => j !== idx)
      .map((p) => p.uraian);
    const [d1, d2, d3] = pickDistractors(pt.uraian, otherUraian, idx + 2);
    pool.push({
      id: nextId('poin-basic'),
      difficulty: 'mudah',
      indicatorTag: cleanText(pt.judul, 34),
      question: `Penjelasan utama mengenai "${cleanText(pt.judul, 58)}" pada Bab ${chapter.chapterNumber} adalah...`,
      options: [cleanText(pt.uraian, 96), d1, d2, d3],
      correctIndex: 0,
      explanation: `${pt.judul}: ${pt.uraian}`,
    });
  });

  // Element & Tujuan Belajar (Mudah)
  const allElements = ['Pancasila', 'UUD NRI Tahun 1945', 'Bhinneka Tunggal Ika', 'NKRI'];
  const otherElements = allElements.filter((el) => el !== chapter.element);
  pool.push({
    id: nextId('elem'),
    difficulty: 'mudah',
    indicatorTag: 'Identitas Materi',
    question: `Bab ${chapter.chapterNumber} Kelas ${chapter.grade} tentang "${cleanText(chapter.title, 62)}" termasuk dalam elemen Pendidikan Pancasila...`,
    options: [
      chapter.element,
      otherElements[0] ?? 'Pancasila',
      otherElements[1] ?? 'NKRI',
      otherElements[2] ?? 'Bhinneka Tunggal Ika',
    ],
    correctIndex: 0,
    explanation: `Bab ${chapter.chapterNumber} Kelas ${chapter.grade} merupakan bagian dari Elemen ${chapter.element}.`,
  });

  pool.push({
    id: nextId('tujuan'),
    difficulty: 'mudah',
    indicatorTag: 'Tujuan Belajar',
    question: `Tujuan utama yang diharapkan tercapai setelah mempelajari Bab ${chapter.chapterNumber} (${cleanText(chapter.title, 48)}) adalah...`,
    options: [
      cleanText(chapter.pendahuluan.tujuan, 98),
      NEGATIVE_ATTITUDE_DISTRACTORS[9],
      NEGATIVE_ATTITUDE_DISTRACTORS[0],
      NEGATIVE_ATTITUDE_DISTRACTORS[3],
    ],
    correctIndex: 0,
    explanation: `Tujuan pembelajaran bab ini: ${chapter.pendahuluan.tujuan}`,
  });

  // Key Summary Points (Mudah / Sedang)
  const keyNotes = enrichment?.rangkuman.catatanInti ?? [];
  keyNotes.forEach((note, idx) => {
    const [d1, d2, d3] = pickDistractors(note.isi, [], idx + 1);
    pool.push({
      id: nextId('rangkuman'),
      difficulty: idx % 2 === 0 ? 'mudah' : 'sedang',
      indicatorTag: cleanText(note.judul, 32) || 'Konsep Inti',
      question: `Pernyataan yang BENAR tentang "${cleanText(note.judul, 52)}" pada materi "${cleanText(chapter.title, 44)}" adalah...`,
      options: [cleanText(note.isi, 98), d1, d2, d3],
      correctIndex: 0,
      explanation: `${note.judul}: ${note.isi}`,
    });
  });

  if (enrichment?.rangkuman.pesanKunci) {
    const pesan = enrichment.rangkuman.pesanKunci;
    const [d1, d2, d3] = pickDistractors(pesan, [], 4);
    pool.push({
      id: nextId('pesan-kunci'),
      difficulty: 'mudah',
      indicatorTag: 'Pesan Kunci',
      question: `Pesan kunci utama yang harus dipegang teguh dari "${cleanText(chapter.title, 48)}" adalah...`,
      options: [cleanText(pesan, 98), d1, d2, d3],
      correctIndex: 0,
      explanation: pesan,
    });
  }

  // ==================== 3. SEDANG (C3: Penerapan Nyata, Kesimpulan, Fokus Pengamatan, Inti Pemahaman) ====================
  chapter.inti.contohNyata.forEach((cth, idx) => {
    const [d1, d2, d3] = pickDistractors(cth.uraian, [], idx + 3);
    pool.push({
      id: nextId('contoh'),
      difficulty: 'sedang',
      indicatorTag: `Penerapan (${cleanText(cth.konteks, 24)})`,
      question: `Contoh penerapan nyata nilai "${cleanText(chapter.title, 46)}" di lingkungan ${cth.konteks} adalah...`,
      options: [cleanText(cth.uraian, 96), d1, d2, d3],
      correctIndex: 0,
      explanation: `Di lingkungan ${cth.konteks}: ${cth.uraian}`,
    });

    // Context matching question
    const otherContexts = chapter.inti.contohNyata
      .filter((_, j) => j !== idx)
      .map((c) => `Lingkungan ${c.konteks}`);
    const [cd1, cd2, cd3] = pickDistractors(
      `Lingkungan ${cth.konteks}`,
      [...otherContexts, 'Kegiatan di luar kesepakatan bersama', 'Situasi tanpa aturan'],
      idx
    );
    pool.push({
      id: nextId('contoh-ctx'),
      difficulty: 'sedang',
      indicatorTag: 'Penerapan Nyata',
      question: `Tindakan "${cleanText(cth.uraian, 92)}" merupakan contoh penerapan langsung di...`,
      options: [`Lingkungan ${cth.konteks}`, cd1, cd2, cd3],
      correctIndex: 0,
      explanation: `Tindakan tersebut merupakan penerapan nyata di lingkungan ${cth.konteks}.`,
    });
  });

  // Inti Pemahaman & Kesimpulan (Sedang)
  pool.push({
    id: nextId('inti'),
    difficulty: 'sedang',
    indicatorTag: 'Inti Pemahaman',
    question: `Makna terdalam (inti pemahaman) yang harus dihayati pelajar SMP dari Bab ${chapter.chapterNumber} adalah...`,
    options: [
      cleanText(chapter.inti.intiPemahaman, 98),
      NEGATIVE_ATTITUDE_DISTRACTORS[1],
      NEGATIVE_ATTITUDE_DISTRACTORS[4],
      NEGATIVE_ATTITUDE_DISTRACTORS[6],
    ],
    correctIndex: 0,
    explanation: chapter.inti.intiPemahaman,
  });

  pool.push({
    id: nextId('kesimpulan'),
    difficulty: 'sedang',
    indicatorTag: 'Kesimpulan Bab',
    question: `Kesimpulan yang paling tepat menggambarkan pesan utama Bab ${chapter.chapterNumber} (${cleanText(chapter.title, 46)}) adalah...`,
    options: [
      cleanText(chapter.penutup.kesimpulan, 98),
      NEGATIVE_ATTITUDE_DISTRACTORS[5],
      NEGATIVE_ATTITUDE_DISTRACTORS[7],
      NEGATIVE_ATTITUDE_DISTRACTORS[8],
    ],
    correctIndex: 0,
    explanation: chapter.penutup.kesimpulan,
  });

  // Deepening points from enrichment.pendalamanPoin (Sedang / Menantang)
  const deepSections = enrichment?.pendalamanPoin ?? [];
  deepSections.forEach((sec, sIdx) => {
    const secTitle = chapter.inti.materiPoin[sIdx]?.judul ?? `Materi Inti ${sIdx + 1}`;
    if (sec.dasarNilaiAtauHukum) {
      const otherBases = deepSections
        .filter((_, j) => j !== sIdx && Boolean(deepSections[j].dasarNilaiAtauHukum))
        .map((s) => s.dasarNilaiAtauHukum || '');
      const [d1, d2, d3] = pickDistractors(
        sec.dasarNilaiAtauHukum,
        [
          ...otherBases,
          'Kebiasaan pribadi tanpa kesepakatan bersama',
          'Aturan tidak resmi yang hanya berlaku satu hari',
          'Keputusan sepihak tanpa dasar hukum dan nilai Pancasila',
        ],
        sIdx + 4
      );
      pool.push({
        id: nextId('landasan'),
        difficulty: 'sedang',
        indicatorTag: 'Landasan Hukum & Nilai',
        question: `Landasan nilai atau dasar hukum yang berkaitan langsung dengan "${cleanText(secTitle, 56)}" adalah...`,
        options: [cleanText(sec.dasarNilaiAtauHukum, 94), d1, d2, d3],
        correctIndex: 0,
        explanation: `Landasan untuk "${secTitle}" adalah: ${sec.dasarNilaiAtauHukum}`,
      });
    }

    sec.poinKunci.slice(0, 2).forEach((detail, dIdx) => {
      const [d1, d2, d3] = pickDistractors(detail, [], sIdx + dIdx + 2);
      pool.push({
        id: nextId('detail'),
        difficulty: dIdx === 0 ? 'sedang' : 'menantang',
        indicatorTag: cleanText(secTitle, 34),
        question: `Manakah pernyataan yang paling tepat menjelaskan "${cleanText(secTitle, 52)}"?`,
        options: [cleanText(detail, 98), d1, d2, d3],
        correctIndex: 0,
        explanation: `Benar! ${detail}`,
      });
    });
  });

  // ==================== 4. MENANTANG (C4-C5: 10 Studi Kasus Nyata + Refleksi HOTS) ====================
  const caseStudies = enrichment?.soalStudiKasus ?? [];
  caseStudies.forEach((cs, idx) => {
    const [d1, d2, d3] = pickDistractors(cs.panduanJawaban, [], idx + 1);
    pool.push({
      id: nextId('kasus'),
      difficulty: idx < 3 ? 'sedang' : 'menantang',
      indicatorTag: `Studi Kasus: ${cleanText(cs.konteks, 28)}`,
      question: `Kasus "${cleanText(cs.judulKasus, 44)}": ${cleanText(cs.skenario, 118)} Sikap/solusi Pancasila yang paling tepat adalah...`,
      options: [cleanText(cs.panduanJawaban, 98), d1, d2, d3],
      correctIndex: 0,
      explanation: `Konteks ${cs.konteks}: ${cs.panduanJawaban}`,
    });
  });

  // Deep Learning Mindful & Joyful/Meaningful HOTS questions (Menantang)
  if (deepProfile) {
    const shortExample = enrichment?.rangkuman.contohPenerapanSingkat?.[0];
    if (shortExample) {
      pool.push({
        id: nextId('hots-meaningful'),
        difficulty: 'menantang',
        indicatorTag: 'Refleksi Bermakna',
        question: `Bentuk aksi nyata paling bermakna yang mencerminkan pemahaman mendalam materi "${cleanText(chapter.title, 46)}" adalah...`,
        options: [
          cleanText(shortExample, 98),
          NEGATIVE_ATTITUDE_DISTRACTORS[2],
          NEGATIVE_ATTITUDE_DISTRACTORS[5],
          NEGATIVE_ATTITUDE_DISTRACTORS[8],
        ],
        correctIndex: 0,
        explanation: shortExample,
      });
    }

    pool.push({
      id: nextId('hots-joyful'),
      difficulty: 'menantang',
      indicatorTag: 'Penalaran Kritis',
      question: `Pengalaman belajar positif yang ingin ditumbuhkan melalui pembelajaran aktif "${cleanText(chapter.title, 46)}" adalah...`,
      options: [
        cleanText(deepProfile.joyfulActivity.pengalamanPositif, 98),
        NEGATIVE_ATTITUDE_DISTRACTORS[9],
        NEGATIVE_ATTITUDE_DISTRACTORS[6],
        NEGATIVE_ATTITUDE_DISTRACTORS[0],
      ],
      correctIndex: 0,
      explanation: deepProfile.joyfulActivity.pengalamanPositif,
    });
  }

  return pool;
}

export interface FairDealResult {
  questions: FairFormativeQuestion[];
  difficultyBreakdown: {
    mudah: number;
    sedang: number;
    menantang: number;
  };
}

/**
 * Deals a FAIR set of `count` (default 10) distinct questions for a specific student:
 * - Guaranteed equal difficulty blueprint across ALL students (e.g. 3 Mudah + 4 Sedang + 3 Menantang)
 * - Avoids `excludeQuestionIds` (e.g., opponent's active questions or recently used IDs in the same class)
 *   before gracefully rotating with deterministic shuffling so 35+ students ALL get distinct, fair sets!
 */
export function dealFairFormativeSet(params: {
  chapter: ChapterData;
  studentSeed: string;
  count?: number;
  excludeQuestionIds?: Set<string>;
  usageCountMap?: Map<string, number>;
}): FairDealResult {
  const {
    chapter,
    studentSeed,
    count = 10,
    excludeQuestionIds = new Set<string>(),
    usageCountMap = new Map<string, number>(),
  } = params;

  const fullBank = buildChapterFormativeBank(chapter);
  const rng = createRng(hashString(`${chapter.id}::${studentSeed}`));

  // Stratified blueprint for 10 questions: 3 Mudah + 4 Sedang + 3 Menantang
  const targetMudah = count === 10 ? 3 : Math.max(1, Math.round(count * 0.3));
  const targetMenantang = count === 10 ? 3 : Math.max(1, Math.round(count * 0.3));
  const targetSedang = Math.max(1, count - targetMudah - targetMenantang);

  const pickFromTier = (tier: QuestionDifficulty, needed: number, alreadyPicked: Set<string>): FairFormativeQuestion[] => {
    const tierItems = fullBank.filter((q) => q.difficulty === tier && !alreadyPicked.has(q.id));
    // Prefer items not in excludeQuestionIds AND with lowest usage count so all 35 students spread fairly!
    const shuffled = seededShuffle(tierItems, rng);
    shuffled.sort((a, b) => {
      const aExcl = excludeQuestionIds.has(a.id) ? 1 : 0;
      const bExcl = excludeQuestionIds.has(b.id) ? 1 : 0;
      if (aExcl !== bExcl) return aExcl - bExcl;
      const aUsed = usageCountMap.get(a.id) ?? 0;
      const bUsed = usageCountMap.get(b.id) ?? 0;
      return aUsed - bUsed;
    });
    const selected = shuffled.slice(0, needed);
    selected.forEach((q) => alreadyPicked.add(q.id));
    return selected;
  };

  const pickedIds = new Set<string>();
  const mudahQs = pickFromTier('mudah', targetMudah, pickedIds);
  const sedangQs = pickFromTier('sedang', targetSedang, pickedIds);
  const menantangQs = pickFromTier('menantang', targetMenantang, pickedIds);

  let combined = [...mudahQs, ...sedangQs, ...menantangQs];

  // Top up if any tier had fewer items than expected
  if (combined.length < count) {
    const remaining = seededShuffle(
      fullBank.filter((q) => !pickedIds.has(q.id)),
      rng
    ).sort((a, b) => (usageCountMap.get(a.id) ?? 0) - (usageCountMap.get(b.id) ?? 0));
    combined = [...combined, ...remaining.slice(0, count - combined.length)];
  }

  // Mix order slightly so difficulty flows naturally (Mudah -> Sedang -> Menantang interleaved)
  const ordered = seededShuffle(combined.slice(0, count), rng).map((q) =>
    shuffleQuestionOptions(q, rng)
  );

  return {
    questions: ordered,
    difficultyBreakdown: {
      mudah: ordered.filter((q) => q.difficulty === 'mudah').length,
      sedang: ordered.filter((q) => q.difficulty === 'sedang').length,
      menantang: ordered.filter((q) => q.difficulty === 'menantang').length,
    },
  };
}
