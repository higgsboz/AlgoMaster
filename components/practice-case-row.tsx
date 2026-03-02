import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Spacing, Radius } from '@/constants/theme';
import { CubeDiagram } from './cube-diagram';
import { IconSymbol } from './ui/icon-symbol';
import type { AlgorithmCase } from '@/lib/data/algorithms';

interface Props {
  algoCase: AlgorithmCase;
  onRemove: () => void;
  drag: () => void;
  isActive: boolean;
}

export function PracticeCaseRow({ algoCase, onRemove, drag, isActive }: Props) {
  return (
    <View style={[styles.row, isActive && styles.rowActive]}>
      <CubeDiagram faceData={algoCase.face_data} size={48} />
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{algoCase.name}</Text>
        {algoCase.subgroup ? (
          <Text style={styles.sub} numberOfLines={1}>{algoCase.subgroup}</Text>
        ) : null}
      </View>
      <TouchableOpacity onPress={onRemove} hitSlop={8} style={styles.removeBtn}>
        <IconSymbol name="xmark.circle.fill" size={20} color={Colors.dark.textSecondary} />
      </TouchableOpacity>
      <TouchableOpacity onLongPress={drag} hitSlop={8} style={styles.dragHandle}>
        <IconSymbol name="line.3.horizontal" size={20} color={Colors.dark.textSecondary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surface,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  rowActive: {
    backgroundColor: Colors.dark.surfaceElevated,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  info: { flex: 1, gap: 2 },
  name: { color: Colors.dark.text, fontSize: 15, fontWeight: '600' },
  sub: { color: Colors.dark.textSecondary, fontSize: 12 },
  removeBtn: { padding: Spacing.xs },
  dragHandle: { padding: Spacing.xs },
});
