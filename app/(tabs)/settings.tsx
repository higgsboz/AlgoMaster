import React, { useState } from 'react';
import {
  View, Text, ScrollView, Switch, TouchableOpacity,
  TextInput, Alert, StyleSheet, SafeAreaView,
} from 'react-native';
import { Colors, Spacing, Radius } from '@/constants/theme';
import { useSettings } from '@/hooks/use-settings';
import { exportData, importData } from '@/lib/export-import';

export default function SettingsScreen() {
  const { getSetting, setSetting, loading } = useSettings();
  const [importing, setImporting] = useState(false);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loadingText}>Loading…</Text>
      </SafeAreaView>
    );
  }

  const randomMode = getSetting('randomization_mode');
  const haptics = getSetting('haptic_feedback') === 'true';
  const showSolution = getSetting('show_solution_default') === 'true';
  const inspectionSecs = getSetting('inspection_time_seconds');

  async function handleImport() {
    setImporting(true);
    const { success, error } = await importData();
    setImporting(false);
    if (success) {
      Alert.alert('Import successful', 'Your data has been restored.');
    } else if (error !== 'Cancelled') {
      Alert.alert('Import failed', error ?? 'Unknown error');
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Practice section */}
        <Text style={styles.sectionLabel}>Practice</Text>
        <View style={styles.card}>
          {/* Randomization mode */}
          <SettingRow label="Case Selection">
            <View style={styles.segmented}>
              {(['weighted', 'random'] as const).map(mode => (
                <TouchableOpacity
                  key={mode}
                  style={[styles.segment, randomMode === mode && styles.segmentActive]}
                  onPress={() => setSetting('randomization_mode', mode)}
                >
                  <Text style={[styles.segmentText, randomMode === mode && styles.segmentTextActive]}>
                    {mode.charAt(0).toUpperCase() + mode.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </SettingRow>

          <Divider />

          {/* Inspection time */}
          <SettingRow label="Inspection Time (s)">
            <TextInput
              style={styles.numberInput}
              keyboardType="number-pad"
              value={inspectionSecs}
              onChangeText={v => {
                const n = parseInt(v, 10);
                if (!isNaN(n) && n >= 0 && n <= 60) {
                  setSetting('inspection_time_seconds', String(n));
                }
              }}
              maxLength={2}
            />
          </SettingRow>

          <Divider />

          {/* Show solution default */}
          <SettingRow label="Show Solution by Default">
            <Switch
              value={showSolution}
              onValueChange={v => setSetting('show_solution_default', String(v))}
              trackColor={{ true: Colors.dark.tint, false: Colors.dark.border }}
              thumbColor={Colors.dark.text}
            />
          </SettingRow>
        </View>

        {/* Feedback section */}
        <Text style={styles.sectionLabel}>Feedback</Text>
        <View style={styles.card}>
          <SettingRow label="Haptic Feedback">
            <Switch
              value={haptics}
              onValueChange={v => setSetting('haptic_feedback', String(v))}
              trackColor={{ true: Colors.dark.tint, false: Colors.dark.border }}
              thumbColor={Colors.dark.text}
            />
          </SettingRow>
        </View>

        {/* Data section */}
        <Text style={styles.sectionLabel}>Data</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.actionRow} onPress={exportData}>
            <Text style={styles.actionText}>Export Backup</Text>
            <Text style={styles.actionSubtext}>Share a JSON backup of all your data</Text>
          </TouchableOpacity>
          <Divider />
          <TouchableOpacity style={styles.actionRow} onPress={handleImport} disabled={importing}>
            <Text style={[styles.actionText, importing && styles.dimmed]}>
              {importing ? 'Importing…' : 'Import Backup'}
            </Text>
            <Text style={styles.actionSubtext}>Restore data from a JSON backup file</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.settingRow}>
      <Text style={styles.settingLabel}>{label}</Text>
      {children}
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  header: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md, paddingBottom: Spacing.xs },
  title: { color: Colors.dark.text, fontSize: 28, fontWeight: '700' },
  loadingText: { color: Colors.dark.textSecondary, margin: Spacing.xl },

  content: { padding: Spacing.md, gap: Spacing.xs, paddingBottom: Spacing.xxl },
  sectionLabel: {
    color: Colors.dark.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
    paddingHorizontal: Spacing.xs,
  },
  card: {
    backgroundColor: Colors.dark.surface,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    gap: Spacing.md,
  },
  settingLabel: { color: Colors.dark.text, fontSize: 15, flex: 1 },
  divider: { height: 1, backgroundColor: Colors.dark.border },

  segmented: {
    flexDirection: 'row',
    backgroundColor: Colors.dark.surfaceElevated,
    borderRadius: Radius.sm,
    overflow: 'hidden',
  },
  segment: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs },
  segmentActive: { backgroundColor: Colors.dark.tintMuted },
  segmentText: { color: Colors.dark.textSecondary, fontSize: 13, fontWeight: '500' },
  segmentTextActive: { color: Colors.dark.tint },

  numberInput: {
    backgroundColor: Colors.dark.surfaceElevated,
    color: Colors.dark.text,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    width: 48,
    textAlign: 'center',
    fontSize: 15,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },

  actionRow: { padding: Spacing.md, gap: 2 },
  actionText: { color: Colors.dark.tint, fontSize: 15, fontWeight: '600' },
  actionSubtext: { color: Colors.dark.textSecondary, fontSize: 12 },
  dimmed: { opacity: 0.5 },
});
