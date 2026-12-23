import { useEffect, useState } from 'react';
import type { GradeLevel } from '../data/curriculum';
import {
  loadGradeEnrichment,
  subscribeChapterEnrichment,
} from '../data/chapterEnrichment';

/**
 * Loads only the active grade's enrichment chunk (Kelas 7, 8, or 9) on demand
 * and returns a version counter that triggers slide/enrichment recalculation
 * as soon as the grade chunk finishes loading.
 */
export function useChapterEnrichmentLoader(activeGrade: GradeLevel): number {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const unsubscribe = subscribeChapterEnrichment(() => {
      setVersion((v) => v + 1);
    });
    void loadGradeEnrichment(activeGrade);
    return unsubscribe;
  }, [activeGrade]);

  return version;
}
