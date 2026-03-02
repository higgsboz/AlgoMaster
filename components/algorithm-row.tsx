import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import type { Algorithm } from '@/lib/data/algorithms';
import { IconSymbol } from './ui/icon-symbol';

interface Props {
  algorithm: Algorithm;
  isSelected: boolean;
  onSelect: () => void;
  onDelete?: () => void; // only shown for custom algs
  label?: string;        // optional custom name label
}

export function AlgorithmRow({ algorithm, isSelected, onSelect, onDelete, label }: Props) {
  return (
    <TouchableOpacity style={[styles.row, isSelected && styles.rowSelected]} onPress={onSelect} activeOpacity={0.7}>
      {/* Radio indicator */}
      <View style={[styles.radio, isSelected && styles.radioSelected]}>
        {isSelected && <View style={styles.radioDot} />}
      </View>

      <View style={styles.content}>
        {label ? <Text style={styles.label}>{label}</Text> : null}
        <Text style={styles.moves}>{algorithm.moves}</Text>
      </View>

      {onDelete && (
        <TouchableOpacity onPress={onDelete} hitSlop={8} style={styles.deleteBtn}>
          <IconSymbol name="trash" size={16} color={Colors.dark.danger} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surface,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  rowSelected: {
    borderColor: Colors.dark.tint,
    backgroundColor: Colors.dark.surfaceElevated,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Colors.dark.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioSelected: {
    borderColor: Colors.dark.tint,
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.dark.tint,
  },
  content: {
    flex: 1,
    gap: 2,
  },
  label: {
    color: Colors.dark.textSecondary,
    fontSize: 11,
  },
  moves: {
    color: Colors.dark.text,
    fontSize: 14,
    fontFamily: Fonts?.mono,
  },
  deleteBtn: {
    padding: Spacing.xs,
  },
});
