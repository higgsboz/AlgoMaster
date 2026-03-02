import { useEffect, useState, useCallback } from 'react';
import { eq, asc } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { practiceList, customAlgorithms, PracticeListRow, CustomAlgorithmRow } from '@/lib/db/schema';

function load(): PracticeListRow[] {
  return db.select().from(practiceList).orderBy(asc(practiceList.sort_order)).all();
}

export function usePracticeList() {
  const [cases, setCases] = useState<PracticeListRow[]>([]);

  const refresh = useCallback(() => setCases(load()), []);

  useEffect(() => { refresh(); }, [refresh]);

  const isInList = useCallback((caseId: string) =>
    cases.some(c => c.case_id === caseId && c.puzzle_type === '3x3'),
    [cases]
  );

  const addCase = useCallback((caseId: string, selectedAlgId?: string) => {
    if (cases.some(c => c.case_id === caseId)) return;
    const maxOrder = cases.reduce((m, c) => Math.max(m, c.sort_order), -1);
    db.insert(practiceList).values({
      case_id: caseId,
      puzzle_type: '3x3',
      selected_alg_id: selectedAlgId ?? null,
      sort_order: maxOrder + 1,
      added_at: new Date(),
    }).run();
    refresh();
  }, [cases, refresh]);

  const removeCase = useCallback((caseId: string) => {
    db.delete(practiceList)
      .where(eq(practiceList.case_id, caseId))
      .run();
    refresh();
  }, [refresh]);

  const setSelectedAlg = useCallback((caseId: string, algId: string) => {
    db.update(practiceList)
      .set({ selected_alg_id: algId })
      .where(eq(practiceList.case_id, caseId))
      .run();
    refresh();
  }, [refresh]);

  const reorderCases = useCallback((orderedIds: string[]) => {
    for (let i = 0; i < orderedIds.length; i++) {
      db.update(practiceList)
        .set({ sort_order: i })
        .where(eq(practiceList.case_id, orderedIds[i]))
        .run();
    }
    refresh();
  }, [refresh]);

  const getSelectedAlgId = useCallback((caseId: string): string | null => {
    return cases.find(c => c.case_id === caseId)?.selected_alg_id ?? null;
  }, [cases]);

  // --- Custom algorithms ---

  const addCustomAlgorithm = useCallback((caseId: string, moves: string, name?: string) => {
    db.insert(customAlgorithms).values({
      case_id: caseId,
      puzzle_type: '3x3',
      moves,
      name: name ?? null,
      created_at: new Date(),
    }).run();
  }, []);

  const getCustomAlgorithms = useCallback((caseId: string): CustomAlgorithmRow[] => {
    return db.select().from(customAlgorithms)
      .where(eq(customAlgorithms.case_id, caseId))
      .all();
  }, []);

  const deleteCustomAlgorithm = useCallback((id: number) => {
    db.delete(customAlgorithms).where(eq(customAlgorithms.id, id)).run();
  }, []);

  return {
    cases,
    refresh,
    isInList,
    addCase,
    removeCase,
    setSelectedAlg,
    reorderCases,
    getSelectedAlgId,
    addCustomAlgorithm,
    getCustomAlgorithms,
    deleteCustomAlgorithm,
  };
}
