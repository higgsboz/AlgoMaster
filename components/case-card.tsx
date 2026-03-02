import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Spacing, Radius } from '@/constants/theme';
import { CubeDiagram } from './cube-diagram';
import type { AlgorithmCase } from '@/lib/data/algorithms';
import { IconSymbol } from './ui/icon-symbol';

interface Props {
  algoCase: AlgorithmCase;
  inPracticeList: boolean;
  onPress: () => void;
}

export function CaseCard({ algoCase, inPracticeList, onPress }: Props) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <CubeDiagram faceData={algoCase.face_data} size={64} />
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{algoCase.name}</Text>
        {algoCase.subgroup ? (
          <Text style={styles.subgroup} numberOfLines={1}>{algoCase.subgroup}</Text>
        ) : null}
      </View>
      {inPracticeList && (
        <IconSymbol name="checkmark.circle.fill" size={20} color={Colors.dark.tint} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surface,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: Colors.dark.text,
    fontSize: 15,
    fontWeight: '600',
  },
  subgroup: {
    color: Colors.dark.textSecondary,
    fontSize: 12,
  },
});
