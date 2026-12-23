export type RobotFacialMood = 'neutral' | 'smile' | 'serious' | 'thinking';

interface WeightedPattern {
  regex: RegExp;
  weight: number;
}

const SMILE_PATTERNS: WeightedPattern[] = [
  // Cheerful greetings, warmth & Buol welcome
  {
    regex:
      /\b(assalamualaikum|waalaikumsalam|halo\s+utat|tiloduduyaka|selamat\s+(pagi|siang|sore|malam)|apa\s+kabar|terima\s+kasih|sama-sama|sampai\s+jumpa|senang\s+sekali|dengan\s+senang\s+hati)\b/gi,
    weight: 2.0,
  },
  // Praise, enthusiasm & encouragement
  {
    regex:
      /\b(hebat|keren|pintar|cerdas|bagus\s+sekali|bagus|luar\s+biasa|mantap|tepuk\s+tangan|semangat|sukses|benar\s+sekali|tepat\s+sekali|juara|bangga|salut|jempol|bravo|hore|yeay|asyik|asik|seru|gembira|bahagia|ceria|senyum|manis|cakep|gagah|anggun|kompak|keren\s+banget|mantul)\b/gi,
    weight: 2.1,
  },
  // Laughter, jokes & playful banter
  {
    regex:
      /\b(hehe+|haha+|hihi+|wkwk+|lucu|canda|bercanda|ketawa|tertawa|woy|eits|ngumpet|ngecas|dandan|tilang\s+robot|mogok|senyum-senyum|berkilau|nongol)\b/gi,
    weight: 2.4,
  },
  // Friendly positive adjectives
  {
    regex: /\b(ramah|akrab|santai|menyenangkan|indah|cerah|sehat|siap\s+pak|siap\s+membantu)\b/gi,
    weight: 1.2,
  },
];

const SERIOUS_PATTERNS: WeightedPattern[] = [
  // Strict rules, warnings, discipline & law
  {
    regex:
      /\b(penting\s+diingat|perlu\s+diingat|ingat\s+baik-baik|wajib|dilarang|tidak\s+boleh|jangan\s+sampai|peringatan|tegas|serius|disiplin|aturan|peraturan|hukum|sanksi|pelanggaran|melanggar|hukuman|tanggung\s+jawab|kewajiban)\b/gi,
    weight: 2.3,
  },
  // Solemnity, prayer, respect & civic gravity
  {
    regex:
      /\b(khusyuk|berdoa|memimpin\s+doa|hormat|menghormati|konstitusi|undang-undang|uud|kedaulatan|keadilan|hak\s+asasi|kemanusiaan|persatuan|integritas|kejujuran|amanah|prinsip|dasar\s+negara|ideologi|martabat|korupsi|konflik|masalah\s+serius|bahaya|risiko|dampak\s+buruk|akibatnya)\b/gi,
    weight: 2.0,
  },
  // Firm classroom focus, calm correction & honesty checks
  {
    regex:
      /\b(perhatikan|fokus|menyimak|tenang\s+dulu|tertib|hati-hati|harus\s+kita|jangan\s+lupa|belum\s+bergerak|belum\s+mengangkat|masih\s+diam|serius\s+ya|benar-benar)\b/gi,
    weight: 1.7,
  },
];

const THINKING_PATTERNS: WeightedPattern[] = [
  // Explicit pondering & hesitation markers
  {
    regex:
      /\b(hmm+|emm+|ehmm+|coba\s+pikir|pikirkan|kira-kira|tunggu\s+sebentar|sebentar\s+ya|coba\s+kita\s+cek|mari\s+kita\s+(lihat|telaah|pikirkan|analisis|renungkan|bahas))\b/gi,
    weight: 2.5,
  },
  // Analytical & inquiry vocabulary
  {
    regex:
      /\b(menurutmu|menurut\s+kalian|menurut\s+pak|bagaimana|mengapa|kenapa|apakah|siapa\s+yang\s+tahu|analisis|menganalisis|evaluasi|mengevaluasi|studi\s+kasus|bayangkan|seandainya|bandingkan|pertimbangkan|alasannya|sebabnya|faktor|perbedaan|persamaan|solusi|pendapat|pertanyaan|tebak|tebakan|penasaran|menarik\s+sekali|unik\s+ya|mungkin|barangkali)\b/gi,
    weight: 1.8,
  },
];

function scorePatterns(text: string, patterns: WeightedPattern[]): number {
  let score = 0;
  for (const { regex, weight } of patterns) {
    regex.lastIndex = 0;
    const matches = text.match(regex);
    if (matches && matches.length > 0) {
      // Cap repeats of a single pattern so one repeated word doesn't overpower everything
      score += Math.min(matches.length, 3) * weight;
    }
  }
  return score;
}

/**
 * Extracts the newest 1-2 clauses/sentences from a live streaming transcript
 * so the robot's facial expression adapts dynamically mid-speech as tone shifts.
 */
function extractLatestSegment(fullText: string): { latest: string; recent: string } {
  const normalized = fullText.replace(/\s+/g, ' ').trim();
  const recent = normalized.slice(-220);
  const sentences = recent
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length === 0) {
    return { latest: recent, recent };
  }

  const last = sentences[sentences.length - 1];
  // If the very last fragment is still tiny (<18 chars), blend with the previous sentence
  const latest =
    last.length < 18 && sentences.length >= 2
      ? `${sentences[sentences.length - 2]} ${last}`
      : last;

  return { latest, recent };
}

/**
 * Classifies the live spoken Indonesian text into 'smile' | 'serious' | 'thinking' | 'neutral'.
 * Weights the latest sentence 2.2x higher than earlier context for responsive mid-speech shifts.
 */
export function analyzeSpeechSentiment(
  spokenText: string,
  previousMood: RobotFacialMood = 'neutral'
): RobotFacialMood {
  const trimmed = spokenText.trim();
  if (trimmed.length < 4) return previousMood;

  const { latest, recent } = extractLatestSegment(trimmed);

  let smileScore =
    scorePatterns(latest, SMILE_PATTERNS) * 2.2 + scorePatterns(recent, SMILE_PATTERNS) * 0.7;
  let seriousScore =
    scorePatterns(latest, SERIOUS_PATTERNS) * 2.2 + scorePatterns(recent, SERIOUS_PATTERNS) * 0.7;
  let thinkingScore =
    scorePatterns(latest, THINKING_PATTERNS) * 2.2 + scorePatterns(recent, THINKING_PATTERNS) * 0.7;

  // Punctuation nuance on the latest spoken clause
  if (/\?/.test(latest)) {
    thinkingScore += 2.4;
  }
  if (/!/.test(latest) && seriousScore < 2.0) {
    smileScore += 0.75;
  }
  if (/\.\.\.|…/.test(latest)) {
    thinkingScore += 1.1;
  }

  const bestScore = Math.max(smileScore, seriousScore, thinkingScore);
  if (bestScore < 1.8) {
    return previousMood;
  }

  // Slight hysteresis bonus to previous mood so rapid token chunks don't flicker
  const hysteresis = 0.65;
  if (previousMood === 'smile') smileScore += hysteresis;
  if (previousMood === 'serious') seriousScore += hysteresis;
  if (previousMood === 'thinking') thinkingScore += hysteresis;

  if (thinkingScore >= smileScore && thinkingScore >= seriousScore) {
    return 'thinking';
  }
  if (seriousScore >= smileScore && seriousScore >= thinkingScore) {
    return 'serious';
  }
  return 'smile';
}

/**
 * Detects whether Pak Guru Asari or a student just asked a reflective/analytical question
 * so the robot briefly adopts a natural 'thinking' expression while preparing its answer.
 */
export function detectUserQuestionThinking(userText: string): boolean {
  const trimmed = userText.trim();
  if (trimmed.length < 6) return false;
  if (/\?/.test(trimmed)) return true;
  return /\b(mengapa|kenapa|bagaimana|apa\s+arti|apa\s+itu|apa\s+maksud|jelaskan|menurut\s+(kamu|joe|jora)|coba\s+jawab|kira-kira|perbedaan|contoh)\b/i.test(
    trimmed
  );
}
