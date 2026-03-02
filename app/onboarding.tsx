import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { router } from 'expo-router';
import { Colors, Spacing, Radius } from '@/constants/theme';
import { useSettings } from '@/hooks/use-settings';
import { IconSymbol } from '@/components/ui/icon-symbol';

const STEPS = [
  {
    icon: 'books.vertical.fill' as const,
    title: 'Browse Algorithms',
    description: '192 cases across OLL, PLL, F2L and more. Filter, search, and pick your preferred algorithm for each case.',
  },
  {
    icon: 'timer' as const,
    title: 'Drill with the Timer',
    description: 'Add cases to your practice list. The timer serves them up weighted by your slowest recent times — fix your weaknesses first.',
  },
  {
    icon: 'gearshape.fill' as const,
    title: 'Track Your Progress',
    description: 'Every solve is saved locally. View PB, ao5, and ao12 per case. Export and import your data at any time.',
  },
];

export default function OnboardingScreen() {
  const { setSetting } = useSettings();

  function handleGetStarted() {
    setSetting('onboarding_complete', 'true');
    router.replace('/(tabs)/browse');
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.logoRow}>
          <Text style={styles.logoText}>AlgoMaster</Text>
          <View style={styles.logoBadge}>
            <Text style={styles.logoBadgeText}>3×3</Text>
          </View>
        </View>

        <Text style={styles.tagline}>Master every algorithm. One solve at a time.</Text>

        <View style={styles.steps}>
          {STEPS.map((step, i) => (
            <View key={i} style={styles.step}>
              <View style={styles.stepIcon}>
                <IconSymbol name={step.icon} size={24} color={Colors.dark.tint} />
              </View>
              <View style={styles.stepText}>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.stepDesc}>{step.description}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.startBtn} onPress={handleGetStarted}>
          <Text style={styles.startBtnText}>Get Started</Text>
        </TouchableOpacity>
        <Text style={styles.note}>All data stored locally on device. No account required.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  content: { flex: 1, padding: Spacing.xl, justifyContent: 'center', gap: Spacing.xl },

  logoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  logoText: { color: Colors.dark.text, fontSize: 36, fontWeight: '800' },
  logoBadge: {
    backgroundColor: Colors.dark.tintMuted, borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm, paddingVertical: 2, alignSelf: 'flex-start',
  },
  logoBadgeText: { color: Colors.dark.tint, fontSize: 13, fontWeight: '700' },

  tagline: { color: Colors.dark.textSecondary, fontSize: 18, lineHeight: 26 },

  steps: { gap: Spacing.lg },
  step: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
  stepIcon: {
    width: 48, height: 48, borderRadius: Radius.md,
    backgroundColor: Colors.dark.tintMuted,
    justifyContent: 'center', alignItems: 'center',
    flexShrink: 0,
  },
  stepText: { flex: 1, gap: 4 },
  stepTitle: { color: Colors.dark.text, fontSize: 17, fontWeight: '700' },
  stepDesc: { color: Colors.dark.textSecondary, fontSize: 14, lineHeight: 20 },

  footer: { padding: Spacing.xl, gap: Spacing.md },
  startBtn: {
    backgroundColor: Colors.dark.tint, borderRadius: Radius.md,
    padding: Spacing.md, alignItems: 'center',
  },
  startBtnText: { color: '#000', fontSize: 18, fontWeight: '800' },
  note: { color: Colors.dark.textSecondary, fontSize: 12, textAlign: 'center' },
});
