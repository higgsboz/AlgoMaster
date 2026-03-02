import React, { useState, useCallback } from 'react';
import {
  View, Text, TextInput, ScrollView, FlatList, TouchableOpacity,
  StyleSheet, SafeAreaView,
} from 'react-native';
import { router, useFocusEffect, Redirect } from 'expo-router';
import { Colors, Spacing, Radius } from '@/constants/theme';
import { useAlgorithmSets, useSearchCases } from '@/hooks/use-algorithms';
import { usePracticeList } from '@/hooks/use-practice-list';
import { useSettings } from '@/hooks/use-settings';
import { CaseCard } from '@/components/case-card';
import type { AlgorithmCase } from '@/lib/data/algorithms';

const ALL_FILTER = 'all';

export default function BrowseScreen() {
  const { getSetting, loading: settingsLoading } = useSettings();
  const sets = useAlgorithmSets();
  const [activeSetId, setActiveSetId] = useState(ALL_FILTER);
  const [query, setQuery] = useState('');
  const { isInList, refresh } = usePracticeList();

  // Re-check practice list whenever this tab comes back into focus
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const filteredCases = useSearchCases(query, activeSetId === ALL_FILTER ? undefined : activeSetId);

  const filters = [
    { id: ALL_FILTER, name: 'All' },
    ...sets.map(s => ({ id: s.id, name: s.name })),
  ];

  if (!settingsLoading && getSetting('onboarding_complete') !== 'true') {
    return <Redirect href="/onboarding" />;
  }

  function handleCasePress(c: AlgorithmCase) {
    router.push(`/browse/${c.id}`);
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Algorithms</Text>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search cases…"
          placeholderTextColor={Colors.dark.textSecondary}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
      </View>

      {/* Filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersContainer}
      >
        {filters.map(f => (
          <TouchableOpacity
            key={f.id}
            style={[styles.chip, activeSetId === f.id && styles.chipActive]}
            onPress={() => setActiveSetId(f.id)}
          >
            <Text style={[styles.chipText, activeSetId === f.id && styles.chipTextActive]}>
              {f.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Case list */}
      <FlatList
        data={filteredCases}
        keyExtractor={c => c.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item: c }) => (
          <CaseCard
            algoCase={c}
            inPracticeList={isInList(c.id)}
            onPress={() => handleCasePress(c)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No cases found</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
    paddingHorizontal: Spacing.md,
  },
  header: {
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  title: {
    color: Colors.dark.text,
    fontSize: 28,
    fontWeight: '700',
  },
  searchInput: {
    backgroundColor: Colors.dark.surface,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    color: Colors.dark.text,
    fontSize: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  filtersContainer: {
    flexDirection: 'row',
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignSelf: 'flex-start',
  },
  chipActive: {
    backgroundColor: Colors.dark.tintMuted,
    borderColor: Colors.dark.tint,
  },
  chipText: {
    color: Colors.dark.textSecondary,
    fontSize: 13,
    fontWeight: '500',
    paddingBottom: Spacing.sm,
    lineHeight: 28,
  },
  chipTextActive: {
    color: Colors.dark.tint,
  },
  listContent: {
    paddingBottom: Spacing.xl,
  },
  emptyState: {
    paddingTop: Spacing.xxl,
    alignItems: 'center',
  },
  emptyText: {
    color: Colors.dark.textSecondary,
    fontSize: 15,
  },
});
