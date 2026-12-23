import type { ChapterEnrichment } from './chapterEnrichmentTypes';
import type { GradeLevel } from './curriculum';

export type {
  CaseStudyContext,
  CaseStudyQuestion,
  ChapterEnrichment,
  ChapterSummaryNote,
  MaterialDeepeningPoint,
} from './chapterEnrichmentTypes';

// On-demand per-grade cache so only the active grade's enrichment (~70 kB)
// is downloaded and kept in memory instead of all 3 grades (~215 kB) upfront.
export const ALL_CHAPTER_ENRICHMENTS: Record<string, ChapterEnrichment> = {};

const loadedGrades = new Set<GradeLevel>();
const pendingGradeLoads = new Map<GradeLevel, Promise<void>>();
const listeners = new Set<() => void>();

function notifyEnrichmentListeners(): void {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  }
}

export function subscribeChapterEnrichment(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isGradeEnrichmentLoaded(grade: GradeLevel): boolean {
  return loadedGrades.has(grade);
}

export async function loadGradeEnrichment(grade: GradeLevel): Promise<void> {
  if (loadedGrades.has(grade)) return;
  const existing = pendingGradeLoads.get(grade);
  if (existing) return existing;

  const task = (async () => {
    if (grade === 7) {
      const { ENRICHMENT_KELAS_7 } = await import('./chapterEnrichmentKelas7');
      Object.assign(ALL_CHAPTER_ENRICHMENTS, ENRICHMENT_KELAS_7);
    } else if (grade === 8) {
      const { ENRICHMENT_KELAS_8 } = await import('./chapterEnrichmentKelas8');
      Object.assign(ALL_CHAPTER_ENRICHMENTS, ENRICHMENT_KELAS_8);
    } else {
      const { ENRICHMENT_KELAS_9 } = await import('./chapterEnrichmentKelas9');
      Object.assign(ALL_CHAPTER_ENRICHMENTS, ENRICHMENT_KELAS_9);
    }
    loadedGrades.add(grade);
    notifyEnrichmentListeners();
  })().finally(() => {
    pendingGradeLoads.delete(grade);
  });

  pendingGradeLoads.set(grade, task);
  return task;
}

export async function loadAllGradeEnrichments(): Promise<void> {
  await Promise.all([
    loadGradeEnrichment(7),
    loadGradeEnrichment(8),
    loadGradeEnrichment(9),
  ]);
}

export function getChapterEnrichment(chapterId: string): ChapterEnrichment | undefined {
  return ALL_CHAPTER_ENRICHMENTS[chapterId];
}
