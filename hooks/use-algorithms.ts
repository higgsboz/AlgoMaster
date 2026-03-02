import { useMemo } from 'react';
import {
  AlgorithmCase,
  AlgorithmSet,
  getAllSets,
  getCasesForSet,
  searchCases,
  getCaseById,
  getAllCases,
} from '@/lib/data/algorithms';

export function useAlgorithmSets(): AlgorithmSet[] {
  return useMemo(() => getAllSets(), []);
}

export function useAlgorithmCase(id: string): AlgorithmCase | undefined {
  return useMemo(() => getCaseById(id), [id]);
}

export function useCasesForSet(setId: string): AlgorithmCase[] {
  return useMemo(() => getCasesForSet(setId), [setId]);
}

export function useSearchCases(query: string, setId?: string): AlgorithmCase[] {
  return useMemo(() => searchCases(query, setId), [query, setId]);
}

export function useAllCases(): AlgorithmCase[] {
  return useMemo(() => getAllCases(), []);
}
