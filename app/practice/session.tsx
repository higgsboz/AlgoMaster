import React, { useReducer, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView,
} from 'react-native';
import { router, useNavigation } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import { usePracticeList } from '@/hooks/use-practice-list';
import { useSolveHistory } from '@/hooks/use-solve-history';
import { useSettings } from '@/hooks/use-settings';
import { getCaseById, getDefaultAlg } from '@/lib/data/algorithms';
import { CubeDiagram } from '@/components/cube-diagram';
import { TimerDisplay } from '@/components/timer-display';
import { selectNextCase } from '@/lib/weighting';
import { formatTime } from '@/lib/stats';
import type { SolveHistoryRow } from '@/lib/db/schema';
import type { CaseStats } from '@/lib/stats';

// ─── State machine ──────────────────────────────────────────────────────────

type Phase = 'idle' | 'inspection' | 'solving' | 'post_solve';

interface TimerState {
  phase: Phase;
  currentCaseId: string | null;
  lastCaseId: string | null;
  startMs: number;         // when solving started
  elapsedMs: number;       // accumulated solve time (updated in post_solve)
  inspectionStart: number; // when inspection started
  solve: SolveHistoryRow | null;
  stats: CaseStats | null;
  showSolution: boolean;
}

type Action =
  | { type: 'START_INSPECTION'; caseId: string; showSolution: boolean }
  | { type: 'START_SOLVING'; now: number }
  | { type: 'STOP_SOLVING'; now: number; solve: SolveHistoryRow; stats: CaseStats }
  | { type: 'MARK_DNF' }
  | { type: 'DELETE_SOLVE' }
  | { type: 'NEXT_CASE'; caseId: string }
  | { type: 'TOGGLE_SOLUTION' };

function reducer(state: TimerState, action: Action): TimerState {
  switch (action.type) {
    case 'START_INSPECTION':
      return {
        ...state,
        phase: 'inspection',
        currentCaseId: action.caseId,
        inspectionStart: Date.now(),
        showSolution: action.showSolution,
        solve: null,
        stats: null,
        elapsedMs: 0,
      };
    case 'START_SOLVING':
      return { ...state, phase: 'solving', startMs: action.now };
    case 'STOP_SOLVING':
      return {
        ...state,
        phase: 'post_solve',
        elapsedMs: action.now - state.startMs,
        solve: action.solve,
        stats: action.stats,
        lastCaseId: state.currentCaseId,
      };
    case 'MARK_DNF':
      if (!state.solve) return state;
      return { ...state, solve: { ...state.solve, is_dnf: true } };
    case 'DELETE_SOLVE':
      return { ...state, solve: null, stats: null };
    case 'NEXT_CASE':
      return {
        ...state,
        phase: 'idle',
        currentCaseId: action.caseId,
        elapsedMs: 0,
        solve: null,
        stats: null,
        showSolution: false,
      };
    case 'TOGGLE_SOLUTION':
      return { ...state, showSolution: !state.showSolution };
    default:
      return state;
  }
}

const INITIAL: TimerState = {
  phase: 'idle',
  currentCaseId: null,
  lastCaseId: null,
  startMs: 0,
  elapsedMs: 0,
  inspectionStart: 0,
  solve: null,
  stats: null,
  showSolution: false,
};

// ─── Component ──────────────────────────────────────────────────────────────

export default function SessionScreen() {
  const { cases } = usePracticeList();
  const { addSolve, markDNF, deleteSolve, getStats, getAllSolves } = useSolveHistory();
  const { getSetting } = useSettings();
  const navigation = useNavigation();

  // Use a ref so handleTap always reads the latest list even when state hasn't changed
  const caseIdsRef = useRef<string[]>([]);
  caseIdsRef.current = cases.map(r => r.case_id);

  const [state, dispatch] = useReducer(reducer, INITIAL);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [displayMs, setDisplayMs] = React.useState(0);
  const hapticEnabled = getSetting('haptic_feedback') === 'true';
  const inspectionSecs = parseInt(getSetting('inspection_time_seconds'), 10) || 0;
  const showSolutionDefault = getSetting('show_solution_default') === 'true';
  const mode = getSetting('randomization_mode') as 'weighted' | 'random';

  // Stop session button in header
  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => router.back()} style={{ paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs }}>
          <Text style={{ color: Colors.dark.danger, fontSize: 16 }}>Stop</Text>
        </TouchableOpacity>
      ),
      headerTitle: 'Session',
      headerStyle: { backgroundColor: Colors.dark.background },
      headerTintColor: Colors.dark.text,
      headerShadowVisible: false,
      headerShown: true,
    });
  }, [navigation]);

  // Timer tick while solving
  useEffect(() => {
    if (state.phase === 'solving') {
      timerRef.current = setInterval(() => {
        setDisplayMs(Date.now() - state.startMs);
      }, 30);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setDisplayMs(state.elapsedMs);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [state.phase, state.startMs, state.elapsedMs]);

  // Pick initial case once the practice list loads from DB — don't start yet
  const hasAutoStarted = useRef(false);
  useEffect(() => {
    if (hasAutoStarted.current || !cases.length || state.phase !== 'idle' || state.currentCaseId) return;
    hasAutoStarted.current = true;
    const caseId = pickNextCase(undefined);
    if (caseId) dispatch({ type: 'NEXT_CASE', caseId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cases.length]);

  function buildSolveMap() {
    const all = getAllSolves();
    const map = new Map<string, SolveHistoryRow[]>();
    for (const s of all) {
      if (!map.has(s.case_id)) map.set(s.case_id, []);
      map.get(s.case_id)!.push(s);
    }
    return map;
  }

  function pickNextCase(excludeId?: string): string | null {
    const ids = caseIdsRef.current;
    if (!ids.length) return null;
    try {
      return selectNextCase(ids, buildSolveMap(), mode, excludeId);
    } catch {
      return ids[0];
    }
  }

  function haptic(style: Haptics.ImpactFeedbackStyle) {
    if (hapticEnabled) Haptics.impactAsync(style);
  }

  function startInspection(caseId?: string) {
    const id = caseId ?? pickNextCase(state.lastCaseId ?? undefined);
    if (!id) return;
    haptic(Haptics.ImpactFeedbackStyle.Light);
    dispatch({ type: 'START_INSPECTION', caseId: id, showSolution: state.showSolution });
  }

  const handleTap = useCallback(() => {
    const now = Date.now();

    if (state.phase === 'idle') {
      startInspection(state.currentCaseId ?? undefined);
      return;
    }

    if (state.phase === 'inspection') {
      haptic(Haptics.ImpactFeedbackStyle.Medium);
      dispatch({ type: 'START_SOLVING', now });
      return;
    }

    if (state.phase === 'solving') {
      haptic(Haptics.ImpactFeedbackStyle.Heavy);
      const elapsed = now - state.startMs;
      const caseId = state.currentCaseId!;
      const row = addSolve(caseId, elapsed);
      const stats = getStats(caseId);
      dispatch({ type: 'STOP_SOLVING', now, solve: row, stats });
      return;
    }

    if (state.phase === 'post_solve') {
      const next = pickNextCase(state.lastCaseId ?? undefined);
      if (next) {
        haptic(Haptics.ImpactFeedbackStyle.Light);
        dispatch({ type: 'NEXT_CASE', caseId: next });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  function handleDNF() {
    if (!state.solve) return;
    markDNF(state.solve.id);
    dispatch({ type: 'MARK_DNF' });
  }

  function handleDelete() {
    if (!state.solve) return;
    deleteSolve(state.solve.id);
    dispatch({ type: 'DELETE_SOLVE' });
  }

  const currentCase = state.currentCaseId ? getCaseById(state.currentCaseId) : null;
  const selectedAlg = currentCase ? getDefaultAlg(currentCase) : null;
  const pb = state.stats?.pb ?? null;
  const isPB = state.solve && !state.solve.is_dnf && pb !== null && state.elapsedMs <= pb;
  const isDNF = state.solve?.is_dnf ?? false;

  // Inspection countdown
  const [inspectionLeft, setInspectionLeft] = React.useState(inspectionSecs);
  useEffect(() => {
    if (state.phase !== 'inspection' || inspectionSecs === 0) return;
    const interval = setInterval(() => {
      const left = Math.ceil((inspectionSecs * 1000 - (Date.now() - state.inspectionStart)) / 1000);
      setInspectionLeft(Math.max(0, left));
    }, 100);
    return () => clearInterval(interval);
  }, [state.phase, state.inspectionStart, inspectionSecs]);

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity style={styles.tapArea} onPress={handleTap} activeOpacity={1}>
        <ScrollView contentContainerStyle={styles.content} scrollEnabled={state.phase === 'post_solve'}>

          {/* Case info */}
          {currentCase && (
            <View style={styles.caseHeader}>
              <CubeDiagram faceData={currentCase.face_data} size={80} />
              <View style={styles.caseInfo}>
                <Text style={styles.caseName}>{currentCase.name}</Text>
                <Text style={styles.scramble} numberOfLines={2}>
                  {currentCase.setup ?? 'No setup scramble'}
                </Text>
              </View>
            </View>
          )}

          {/* Timer section — flex:1 holds stable center space regardless of what's above/below */}
          <View style={styles.timerSection}>
            <Text style={styles.phaseLabel}>
              {state.phase === 'idle' ? 'Tap to begin' :
                state.phase === 'inspection' ? (inspectionSecs > 0 ? `Inspection: ${inspectionLeft}s` : 'Ready') :
                  state.phase === 'solving' ? 'Solving…' :
                    isDNF ? 'DNF' : 'Solved'}
            </Text>

            <TimerDisplay
              timeMs={state.phase === 'solving' ? displayMs : state.elapsedMs}
              running={state.phase === 'solving'}
              isPB={!isDNF && !!isPB}
            />

            {isPB && !isDNF && (
              <Text style={styles.pbLabel}>🏆 New PB!</Text>
            )}
          </View>

          {/* Solution — always rendered to hold space, invisible while timer runs */}
          {currentCase && (
            <TouchableOpacity
              style={[styles.solutionBox, state.phase === 'solving' && styles.invisible]}
              onPress={() => dispatch({ type: 'TOGGLE_SOLUTION' })}
              activeOpacity={0.7}
              disabled={state.phase === 'solving'}
            >
              {state.showSolution && selectedAlg ? (
                <>
                  <Text style={styles.solutionLabel}>Algorithm — tap to hide</Text>
                  <Text style={styles.solutionMoves}>{selectedAlg.moves}</Text>
                </>
              ) : (
                <Text style={styles.solutionLabel}>Tap to show algorithm</Text>
              )}
            </TouchableOpacity>
          )}

          {/* Post-solve stats + actions — always rendered to hold space, invisible until done */}
          {currentCase && (
            <View
              style={[styles.postSolve, state.phase !== 'post_solve' && styles.invisible]}
              pointerEvents={state.phase !== 'post_solve' ? 'none' : 'auto'}
            >
              <View style={styles.statsRow}>
                {[
                  { label: 'PB', value: formatTime(state.stats?.pb ?? null) },
                  { label: 'ao5', value: formatTime(state.stats?.ao5 ?? null) },
                  { label: 'ao12', value: formatTime(state.stats?.ao12 ?? null) },
                ].map(({ label, value }) => (
                  <View key={label} style={styles.statBox}>
                    <Text style={styles.statLabel}>{label}</Text>
                    <Text style={styles.statValue}>{value}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.actions}>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.dnfBtn, isDNF && styles.actionBtnActive]}
                  onPress={handleDNF}
                  disabled={isDNF}
                >
                  <Text style={styles.actionBtnText}>DNF</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.deleteBtn]}
                  onPress={handleDelete}
                >
                  <Text style={[styles.actionBtnText, { color: Colors.dark.danger }]}>Delete</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.tapHint}>Tap anywhere for next case</Text>
            </View>
          )}
        </ScrollView>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  tapArea: { flex: 1 },
  content: { flexGrow: 1, padding: Spacing.lg, gap: Spacing.lg },

  caseHeader: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center' },
  caseInfo: { flex: 1, gap: Spacing.xs },
  caseName: { color: Colors.dark.text, fontSize: 20, fontWeight: '700' },
  scramble: { color: Colors.dark.textSecondary, fontSize: 13, fontFamily: Fonts?.mono },

  timerSection: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md },
  phaseLabel: { color: Colors.dark.textSecondary, fontSize: 14, fontWeight: '500', textTransform: 'uppercase', letterSpacing: 1 },

  invisible: { opacity: 0 },

  pbLabel: { textAlign: 'center', fontSize: 16, color: Colors.dark.success, fontWeight: '700' },

  solutionBox: {
    backgroundColor: Colors.dark.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  solutionLabel: { color: Colors.dark.textSecondary, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  solutionMoves: { color: Colors.dark.text, fontSize: 16, fontFamily: Fonts?.mono },

  postSolve: { gap: Spacing.md },
  statsRow: { flexDirection: 'row', gap: Spacing.sm },
  statBox: {
    flex: 1, backgroundColor: Colors.dark.surface, borderRadius: Radius.md,
    padding: Spacing.sm, alignItems: 'center', gap: 4,
  },
  statLabel: { color: Colors.dark.textSecondary, fontSize: 11 },
  statValue: { color: Colors.dark.text, fontSize: 18, fontWeight: '700' },

  actions: { flexDirection: 'row', gap: Spacing.sm },
  actionBtn: {
    flex: 1, borderRadius: Radius.md, padding: Spacing.sm,
    alignItems: 'center', backgroundColor: Colors.dark.surface,
    borderWidth: 1, borderColor: Colors.dark.border,
  },
  actionBtnActive: { borderColor: Colors.dark.danger, backgroundColor: Colors.dark.danger + '22' },
  dnfBtn: {},
  deleteBtn: {},
  toggleBtn: {},
  actionBtnText: { color: Colors.dark.text, fontSize: 13, fontWeight: '600' },

  tapHint: { color: Colors.dark.textSecondary, fontSize: 12, textAlign: 'center' },
});
