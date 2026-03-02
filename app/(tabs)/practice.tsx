import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { router } from 'expo-router';
import DraggableFlatList, { RenderItemParams } from 'react-native-draggable-flatlist';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Colors, Spacing, Radius } from '@/constants/theme';
import { usePracticeList } from '@/hooks/use-practice-list';
import { getCaseById } from '@/lib/data/algorithms';
import { PracticeCaseRow } from '@/components/practice-case-row';
import type { PracticeListRow } from '@/lib/db/schema';

export default function PracticeScreen() {
  const { cases, removeCase, reorderCases } = usePracticeList();

  function handleDragEnd({ data }: { data: PracticeListRow[] }) {
    reorderCases(data.map(r => r.case_id));
  }

  function renderItem({ item, drag, isActive }: RenderItemParams<PracticeListRow>) {
    const algoCase = getCaseById(item.case_id);
    if (!algoCase) return null;
    return (
      <PracticeCaseRow
        algoCase={algoCase}
        onRemove={() => removeCase(item.case_id)}
        drag={drag}
        isActive={isActive}
      />
    );
  }

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Practice</Text>
          {cases.length > 0 && (
            <Text style={styles.caseCount}>{cases.length} case{cases.length !== 1 ? 's' : ''}</Text>
          )}
        </View>

        {cases.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No cases yet</Text>
            <Text style={styles.emptySubtitle}>Add cases from the Browse tab to start practising</Text>
          </View>
        ) : (
          <DraggableFlatList
            data={cases}
            keyExtractor={r => r.case_id}
            renderItem={renderItem}
            onDragEnd={handleDragEnd}
            contentContainerStyle={styles.listContent}
          />
        )}

        {/* Start session button */}
        {cases.length > 0 && (
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.startBtn}
              onPress={() => router.push('/practice/session')}
            >
              <Text style={styles.startBtnText}>Start Session</Text>
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: Colors.dark.background },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
    gap: Spacing.sm,
  },
  title: { color: Colors.dark.text, fontSize: 28, fontWeight: '700' },
  caseCount: { color: Colors.dark.textSecondary, fontSize: 14 },

  listContent: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.xl },

  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: Spacing.sm, padding: Spacing.xl },
  emptyTitle: { color: Colors.dark.text, fontSize: 20, fontWeight: '700' },
  emptySubtitle: { color: Colors.dark.textSecondary, fontSize: 15, textAlign: 'center' },

  footer: { padding: Spacing.md, paddingBottom: Spacing.lg },
  startBtn: {
    backgroundColor: Colors.dark.tint,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
  },
  startBtnText: { color: '#000', fontSize: 17, fontWeight: '700' },
});
