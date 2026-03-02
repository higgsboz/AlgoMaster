import type { SolveHistoryRow } from './db/schema';

const MS_PER_DAY = 86400_000;
const DAY_SCALE = 0.1;
const DAY_CAP = 3.0;

/**
 * Weight for a case: higher = more likely to be selected.
 * - No solves: max weight (prioritised)
 * - Has solves: avg of last 5 times × recency multiplier (capped at 3×)
 */
function caseWeight(solves: SolveHistoryRow[]): number {
  if (!solves.length) return Number.MAX_VALUE;

  const valid = solves.filter(s => !s.is_dnf);
  if (!valid.length) return Number.MAX_VALUE; // all DNF = unknown skill

  const last5 = valid.slice(-5);
  const avgTime = last5.reduce((s, r) => s + r.time_ms, 0) / last5.length;

  const lastSolve = solves[solves.length - 1];
  const daysSince = (Date.now() - new Date(lastSolve.created_at).getTime()) / MS_PER_DAY;
  const recencyMultiplier = Math.min(DAY_CAP, 1 + daysSince * DAY_SCALE);

  return avgTime * recencyMultiplier;
}

type Mode = 'weighted' | 'random';

/**
 * Select the next case ID from the practice list.
 * - Never repeats lastCaseId back-to-back (unless only 1 case).
 * - Weighted: probability proportional to caseWeight.
 * - Random: uniform random.
 */
export function selectNextCase(
  caseIds: string[],
  solveMap: Map<string, SolveHistoryRow[]>,
  mode: Mode,
  lastCaseId?: string,
): string {
  if (!caseIds.length) throw new Error('No cases to select from');
  if (caseIds.length === 1) return caseIds[0];

  const candidates = lastCaseId
    ? caseIds.filter(id => id !== lastCaseId)
    : caseIds;

  if (mode === 'random') {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  // Weighted selection
  const weights = candidates.map(id => caseWeight(solveMap.get(id) ?? []));

  // Handle any Infinity weights: pick uniformly among max-weight cases
  const hasInfinity = weights.some(w => w === Number.MAX_VALUE);
  const pool = hasInfinity
    ? candidates.filter((_, i) => weights[i] === Number.MAX_VALUE)
    : candidates;

  if (hasInfinity) {
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const total = weights.reduce((s, w) => s + w, 0);
  let rand = Math.random() * total;
  for (let i = 0; i < candidates.length; i++) {
    rand -= weights[i];
    if (rand <= 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}
