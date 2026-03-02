import type { SolveHistoryRow } from './db/schema';

const DNF_TIME = Infinity;

/** Average of n, dropping best + worst. Returns null if not enough solves. */
export function computeAo(n: number, solves: SolveHistoryRow[]): number | null {
  if (solves.length < n) return null;
  const last = solves.slice(-n);
  const times = last.map(s => (s.is_dnf ? DNF_TIME : s.time_ms));

  // ao5/ao12: drop 1 best + 1 worst regardless of n
  const sorted = [...times].sort((a, b) => a - b);
  const trimmed = sorted.slice(1, sorted.length - 1);

  // If any remaining is DNF, the average is DNF (null)
  if (trimmed.some(t => t === DNF_TIME)) return null;

  return Math.round(trimmed.reduce((s, t) => s + t, 0) / trimmed.length);
}

/** Personal best (lowest non-DNF time). Returns null if no valid solves. */
export function computePB(solves: SolveHistoryRow[]): number | null {
  const valid = solves.filter(s => !s.is_dnf).map(s => s.time_ms);
  if (!valid.length) return null;
  return Math.min(...valid);
}

export interface CaseStats {
  pb: number | null;
  ao5: number | null;
  ao12: number | null;
}

export function computeStats(solves: SolveHistoryRow[]): CaseStats {
  return {
    pb: computePB(solves),
    ao5: computeAo(5, solves),
    ao12: computeAo(12, solves),
  };
}

/** Format milliseconds to display string: M:SS.xx or SS.xx */
export function formatTime(ms: number | null): string {
  if (ms === null) return '—';
  const totalSecs = ms / 1000;
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  if (mins > 0) {
    return `${mins}:${secs.toFixed(2).padStart(5, '0')}`;
  }
  return secs.toFixed(2);
}
