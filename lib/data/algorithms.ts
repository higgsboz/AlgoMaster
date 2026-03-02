import rawData from '../../data/algorithms.json';

// ---------- Types (mirrors scraper types) ----------

export interface Algorithm {
  id: string;
  moves: string;
  is_default: boolean;
}

export type FaceData =
  | { type: 'top'; us: string; ub: string; uf: string; ul: string; ur: string }
  | { type: 'iso'; fl: string };

export interface AlgorithmCase {
  id: string;
  name: string;
  set_id: string;
  subgroup?: string;
  setup?: string;
  face_data?: FaceData;
  algorithms: Algorithm[];
}

export interface AlgorithmSet {
  id: string;
  name: string;
  description?: string;
  cases: AlgorithmCase[];
}

// ---------- Load and index ----------

const sets: AlgorithmSet[] = rawData as AlgorithmSet[];

// O(1) lookup maps built once at module load
const caseById = new Map<string, AlgorithmCase>();
const setById  = new Map<string, AlgorithmSet>();
const allCases: AlgorithmCase[] = [];

for (const set of sets) {
  setById.set(set.id, set);
  for (const c of set.cases) {
    caseById.set(c.id, c);
    allCases.push(c);
  }
}

// ---------- Public API ----------

export function getAllSets(): AlgorithmSet[] {
  return sets;
}

export function getCaseById(id: string): AlgorithmCase | undefined {
  return caseById.get(id);
}

export function getCasesForSet(setId: string): AlgorithmCase[] {
  return setById.get(setId)?.cases ?? [];
}

export function getDefaultAlg(c: AlgorithmCase): Algorithm | undefined {
  return c.algorithms.find(a => a.is_default) ?? c.algorithms[0];
}

/**
 * Search cases by name/subgroup, optionally filtered to a set.
 * Returns all matching cases sorted by set order then case order.
 */
export function searchCases(query: string, setId?: string): AlgorithmCase[] {
  const q = query.trim().toLowerCase();
  const source = setId ? (setById.get(setId)?.cases ?? []) : allCases;

  if (!q) return source;

  return source.filter(c =>
    c.name.toLowerCase().includes(q) ||
    (c.subgroup?.toLowerCase().includes(q) ?? false)
  );
}

export function getAllCases(): AlgorithmCase[] {
  return allCases;
}
