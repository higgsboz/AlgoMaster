import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView,
  Modal, TextInput, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import { useAlgorithmCase } from '@/hooks/use-algorithms';
import { usePracticeList } from '@/hooks/use-practice-list';
import { useSolveHistory } from '@/hooks/use-solve-history';
import { CubeDiagram } from '@/components/cube-diagram';
import { AlgorithmRow } from '@/components/algorithm-row';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { validateAlgorithm, normaliseAlgorithm } from '@/lib/validation';
import { formatTime } from '@/lib/stats';
import type { CustomAlgorithmRow } from '@/lib/db/schema';

export default function CaseDetailScreen() {
  const { caseId } = useLocalSearchParams<{ caseId: string }>();
  const algoCase = useAlgorithmCase(caseId ?? '');
  const {
    isInList, addCase, removeCase, setSelectedAlg, getSelectedAlgId,
    addCustomAlgorithm, getCustomAlgorithms, deleteCustomAlgorithm,
  } = usePracticeList();
  const { getStats } = useSolveHistory();

  const [selectedAlgId, setLocalSelectedAlgId] = useState<string | null>(null);
  const [customAlgs, setCustomAlgs] = useState<CustomAlgorithmRow[]>([]);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [newMoves, setNewMoves] = useState('');
  const [newName, setNewName] = useState('');
  const [movesError, setMovesError] = useState('');

  useEffect(() => {
    if (!algoCase) return;
    const persisted = getSelectedAlgId(algoCase.id);
    setLocalSelectedAlgId(persisted ?? (algoCase.algorithms.find(a => a.is_default)?.id ?? null));
    setCustomAlgs(getCustomAlgorithms(algoCase.id));
  }, [algoCase, getSelectedAlgId, getCustomAlgorithms]);

  if (!algoCase) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.errorText}>Case not found: {caseId}</Text>
      </SafeAreaView>
    );
  }

  // algoCase is guaranteed non-null here (early return above)
  const safeCase = algoCase!;
  const inList = isInList(safeCase.id);
  const stats = getStats(safeCase.id);

  function handleSelectAlg(algId: string) {
    setLocalSelectedAlgId(algId);
    setSelectedAlg(safeCase.id, algId);
  }

  function handleToggleList() {
    if (inList) {
      removeCase(safeCase.id);
    } else {
      addCase(safeCase.id, selectedAlgId ?? undefined);
    }
  }

  function handleMovesChange(v: string) {
    setNewMoves(v);
    if (v.trim()) {
      const result = validateAlgorithm(v);
      setMovesError(result.valid ? '' : (result.error ?? ''));
    } else {
      setMovesError('');
    }
  }

  function handleAddCustomAlg() {
    const { valid, error } = validateAlgorithm(newMoves);
    if (!valid) {
      setMovesError(error ?? 'Invalid algorithm');
      return;
    }
    addCustomAlgorithm(safeCase.id, normaliseAlgorithm(newMoves), newName.trim() || undefined);
    setCustomAlgs(getCustomAlgorithms(safeCase.id));
    setNewMoves('');
    setNewName('');
    setMovesError('');
    setAddModalVisible(false);
  }

  function handleDeleteCustomAlg(id: number) {
    Alert.alert('Delete Algorithm', 'Remove this custom algorithm?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: () => {
          deleteCustomAlgorithm(id);
          setCustomAlgs(getCustomAlgorithms(safeCase.id));
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <IconSymbol name="arrow.left" size={20} color={Colors.dark.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{safeCase.name}</Text>
        <TouchableOpacity
          style={[styles.listBtn, inList && styles.listBtnActive]}
          onPress={handleToggleList}
        >
          <Text style={[styles.listBtnText, inList && styles.listBtnTextActive]}>
            {inList ? 'Remove' : 'Add to List'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Diagram + metadata */}
        <View style={styles.diagRow}>
          <CubeDiagram faceData={safeCase.face_data} size={100} />
          <View style={styles.metaCol}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{safeCase.set_id.toUpperCase()}</Text>
            </View>
            {safeCase.subgroup ? (
              <Text style={styles.subgroup}>{safeCase.subgroup}</Text>
            ) : null}
            {safeCase.setup ? (
              <View style={styles.setupBox}>
                <Text style={styles.setupLabel}>Setup</Text>
                <Text style={styles.setupMoves}>{safeCase.setup}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Statistics</Text>
          <View style={styles.statsRow}>
            {([
              { label: 'PB', value: formatTime(stats.pb) },
              { label: 'ao5', value: formatTime(stats.ao5) },
              { label: 'ao12', value: formatTime(stats.ao12) },
            ] as const).map(({ label, value }) => (
              <View key={label} style={styles.statBox}>
                <Text style={styles.statLabel}>{label}</Text>
                <Text style={styles.statValue}>{value}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Algorithms */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Algorithms</Text>
          {safeCase.algorithms.map(alg => (
            <AlgorithmRow
              key={alg.id}
              algorithm={alg}
              isSelected={alg.id === selectedAlgId}
              onSelect={() => handleSelectAlg(alg.id)}
            />
          ))}
        </View>

        {/* Custom algorithms */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Custom Algorithms</Text>
            <TouchableOpacity style={styles.addBtn} onPress={() => setAddModalVisible(true)}>
              <IconSymbol name="plus" size={14} color={Colors.dark.tint} />
              <Text style={styles.addBtnText}>Add</Text>
            </TouchableOpacity>
          </View>
          {customAlgs.length === 0 ? (
            <Text style={styles.emptyText}>No custom algorithms yet</Text>
          ) : customAlgs.map(ca => (
            <AlgorithmRow
              key={ca.id}
              algorithm={{ id: `custom-${ca.id}`, moves: ca.moves, is_default: false }}
              isSelected={selectedAlgId === `custom-${ca.id}`}
              onSelect={() => handleSelectAlg(`custom-${ca.id}`)}
              onDelete={() => handleDeleteCustomAlg(ca.id)}
              label={ca.name ?? undefined}
            />
          ))}
        </View>
      </ScrollView>

      {/* Add Custom Alg Modal */}
      <Modal
        visible={addModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setAddModalVisible(false)}
      >
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Custom Algorithm</Text>
              <TouchableOpacity onPress={() => setAddModalVisible(false)}>
                <IconSymbol name="xmark" size={20} color={Colors.dark.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Move string *</Text>
            <TextInput
              style={[styles.textInput, movesError ? styles.textInputError : null]}
              placeholder="R U R' U'"
              placeholderTextColor={Colors.dark.textSecondary}
              value={newMoves}
              onChangeText={handleMovesChange}
              autoCapitalize="none"
              autoCorrect={false}
              onBlur={() => newMoves.trim() && handleMovesChange(newMoves)}
            />
            {movesError ? <Text style={styles.errorText}>{movesError}</Text> : null}

            <Text style={styles.inputLabel}>Name (optional)</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. My favourite OLL 1"
              placeholderTextColor={Colors.dark.textSecondary}
              value={newName}
              onChangeText={setNewName}
            />

            <TouchableOpacity
              style={[styles.saveBtn, (!!movesError || !newMoves.trim()) && styles.saveBtnDisabled]}
              onPress={handleAddCustomAlg}
              disabled={!!movesError || !newMoves.trim()}
            >
              <Text style={styles.saveBtnText}>Save Algorithm</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  errorText: { color: Colors.dark.danger, margin: Spacing.lg, fontSize: 12 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  backBtn: { padding: Spacing.xs },
  headerTitle: { flex: 1, color: Colors.dark.text, fontSize: 18, fontWeight: '700' },
  listBtn: {
    backgroundColor: Colors.dark.tintMuted,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  listBtnActive: { backgroundColor: Colors.dark.danger + '33', borderWidth: 1, borderColor: Colors.dark.danger },
  listBtnText: { color: Colors.dark.tint, fontSize: 13, fontWeight: '600' },
  listBtnTextActive: { color: Colors.dark.danger },

  content: { padding: Spacing.md, gap: Spacing.lg, paddingBottom: Spacing.xxl },

  diagRow: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
  metaCol: { flex: 1, gap: Spacing.sm },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.dark.tintMuted,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  badgeText: { color: Colors.dark.tint, fontSize: 11, fontWeight: '700' },
  subgroup: { color: Colors.dark.textSecondary, fontSize: 13 },
  setupBox: { backgroundColor: Colors.dark.surface, borderRadius: Radius.sm, padding: Spacing.sm, gap: 2 },
  setupLabel: { color: Colors.dark.textSecondary, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  setupMoves: { color: Colors.dark.text, fontSize: 13, fontFamily: Fonts?.mono },

  section: { gap: Spacing.sm },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { color: Colors.dark.text, fontSize: 16, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: Spacing.sm },
  statBox: {
    flex: 1, backgroundColor: Colors.dark.surface, borderRadius: Radius.md,
    padding: Spacing.sm, alignItems: 'center', gap: 4,
  },
  statLabel: { color: Colors.dark.textSecondary, fontSize: 11 },
  statValue: { color: Colors.dark.text, fontSize: 18, fontWeight: '700' },

  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: Colors.dark.tintMuted, borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs,
  },
  addBtnText: { color: Colors.dark.tint, fontSize: 12, fontWeight: '600' },
  emptyText: { color: Colors.dark.textSecondary, fontSize: 13 },

  // Modal
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  modalCard: {
    backgroundColor: Colors.dark.surface, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl,
    padding: Spacing.lg, gap: Spacing.sm,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.xs },
  modalTitle: { color: Colors.dark.text, fontSize: 18, fontWeight: '700' },
  inputLabel: { color: Colors.dark.textSecondary, fontSize: 12, fontWeight: '600', textTransform: 'uppercase' },
  textInput: {
    backgroundColor: Colors.dark.surfaceElevated, color: Colors.dark.text,
    borderRadius: Radius.sm, padding: Spacing.sm,
    fontSize: 15, borderWidth: 1, borderColor: Colors.dark.border,
    fontFamily: Fonts?.mono,
  },
  textInputError: { borderColor: Colors.dark.danger },
  saveBtn: { backgroundColor: Colors.dark.tint, borderRadius: Radius.md, padding: Spacing.md, alignItems: 'center', marginTop: Spacing.xs },
  saveBtnDisabled: { opacity: 0.4 },
  saveBtnText: { color: '#000', fontSize: 16, fontWeight: '700' },
});
