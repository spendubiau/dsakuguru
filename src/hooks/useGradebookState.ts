import { useCallback, useRef, useState } from 'react';
import {
  loadFormativeRecords,
  loadSummativeRecords,
  loadSummativeWeights,
  saveFormativeRecords,
  saveSummativeRecords,
  saveSummativeWeights,
  type FormativeAssessmentRecord,
  type SummativeAssessmentRecord,
  type SummativeWeightConfig,
} from '../data/teacherGradebook';
import {
  auth,
  deleteCloudFormativeAssessment,
  saveCloudFormativeAssessment,
  saveCloudSummativeAssessment,
} from '../lib/firebase';

/**
 * Encapsulates Kurikulum Merdeka Formative & Summative Gradebook state,
 * localStorage persistence, and quota-efficient Cloud Firestore sync.
 */
export function useGradebookState() {
  const [isGradebookOpen, setIsGradebookOpen] = useState<boolean>(false);
  const [gradebookInitialTab, setGradebookInitialTab] = useState<'formatif' | 'sumatif'>(
    'formatif'
  );

  const [formativeRecords, setFormativeRecords] = useState<FormativeAssessmentRecord[]>(() =>
    loadFormativeRecords()
  );
  const formativeRecordsRef = useRef<FormativeAssessmentRecord[]>(formativeRecords);

  const [summativeMap, setSummativeMap] = useState<Record<string, SummativeAssessmentRecord>>(() =>
    loadSummativeRecords()
  );
  const summativeMapRef = useRef<Record<string, SummativeAssessmentRecord>>(summativeMap);

  const [summativeWeights, setSummativeWeights] = useState<SummativeWeightConfig>(() =>
    loadSummativeWeights()
  );

  const summativeCloudDebounceRef = useRef<Record<string, number>>({});

  const handleSaveFormativeRecords = useCallback((incoming: FormativeAssessmentRecord[]) => {
    if (!incoming || incoming.length === 0) return;
    const byId = new Map<string, FormativeAssessmentRecord>();
    for (const r of formativeRecordsRef.current) byId.set(r.id, r);
    for (const r of incoming) byId.set(r.id, r);
    const merged = Array.from(byId.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    formativeRecordsRef.current = merged;
    setFormativeRecords(merged);
    saveFormativeRecords(merged);

    if (auth.currentUser && auth.currentUser.emailVerified) {
      for (const r of incoming) {
        void saveCloudFormativeAssessment(r).catch(() => {});
      }
    }
  }, []);

  const handleDeleteFormativeRecord = useCallback((recordId: string) => {
    const next = formativeRecordsRef.current.filter((r) => r.id !== recordId);
    formativeRecordsRef.current = next;
    setFormativeRecords(next);
    saveFormativeRecords(next);
    if (auth.currentUser && auth.currentUser.emailVerified) {
      void deleteCloudFormativeAssessment(recordId).catch(() => {});
    }
  }, []);

  const handleSaveSummativeRecord = useCallback((record: SummativeAssessmentRecord) => {
    const next = { ...summativeMapRef.current, [record.id]: record };
    summativeMapRef.current = next;
    setSummativeMap(next);
    saveSummativeRecords(next);

    // Debounce Cloud Firestore writes (>= 1.2s) to stay strictly quota-efficient during table typing
    if (auth.currentUser && auth.currentUser.emailVerified) {
      const prevTimer = summativeCloudDebounceRef.current[record.id];
      if (prevTimer) window.clearTimeout(prevTimer);
      summativeCloudDebounceRef.current[record.id] = window.setTimeout(() => {
        delete summativeCloudDebounceRef.current[record.id];
        const latest = summativeMapRef.current[record.id];
        if (latest) {
          void saveCloudSummativeAssessment(latest).catch(() => {});
        }
      }, 1200);
    }
  }, []);

  const handleSaveSummativeWeights = useCallback((weights: SummativeWeightConfig) => {
    setSummativeWeights(weights);
    saveSummativeWeights(weights);
  }, []);

  const handleOpenGradebook = useCallback((tab: 'formatif' | 'sumatif' = 'formatif') => {
    setGradebookInitialTab(tab);
    setIsGradebookOpen(true);
  }, []);

  return {
    isGradebookOpen,
    setIsGradebookOpen,
    gradebookInitialTab,
    setGradebookInitialTab,
    formativeRecords,
    setFormativeRecords,
    formativeRecordsRef,
    summativeMap,
    setSummativeMap,
    summativeMapRef,
    summativeWeights,
    handleSaveFormativeRecords,
    handleDeleteFormativeRecord,
    handleSaveSummativeRecord,
    handleSaveSummativeWeights,
    handleOpenGradebook,
  };
}
