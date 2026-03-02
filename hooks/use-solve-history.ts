import { useCallback } from 'react';
import { eq, asc } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { solveHistory } from '@/lib/db/schema';
import { computeStats, CaseStats } from '@/lib/stats';
import type { SolveHistoryRow } from '@/lib/db/schema';

export function useSolveHistory() {
  const getSolves = useCallback((caseId: string): SolveHistoryRow[] => {
    return db.select().from(solveHistory)
      .where(eq(solveHistory.case_id, caseId))
      .orderBy(asc(solveHistory.created_at))
      .all();
  }, []);

  const getAllSolves = useCallback((): SolveHistoryRow[] => {
    return db.select().from(solveHistory)
      .orderBy(asc(solveHistory.created_at))
      .all();
  }, []);

  const addSolve = useCallback((caseId: string, time_ms: number): SolveHistoryRow => {
    const result = db.insert(solveHistory).values({
      case_id: caseId,
      puzzle_type: '3x3',
      time_ms,
      is_dnf: false,
      created_at: new Date(),
    }).returning().get();
    return result;
  }, []);

  const markDNF = useCallback((id: number) => {
    db.update(solveHistory).set({ is_dnf: true }).where(eq(solveHistory.id, id)).run();
  }, []);

  const deleteSolve = useCallback((id: number) => {
    db.delete(solveHistory).where(eq(solveHistory.id, id)).run();
  }, []);

  const getStats = useCallback((caseId: string): CaseStats => {
    const solves = getSolves(caseId);
    return computeStats(solves);
  }, [getSolves]);

  return { getSolves, getAllSolves, addSolve, markDNF, deleteSolve, getStats };
}
