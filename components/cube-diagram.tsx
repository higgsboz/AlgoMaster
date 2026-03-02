import React from 'react';
import { View } from 'react-native';
import { StickerColors } from '@/constants/theme';
import type { FaceData } from '@/lib/data/algorithms';

interface Props {
  faceData?: FaceData;
  size?: number; // controls U-face tile size; overall component is slightly larger
}

// Edge strip thickness as a fraction of the U-face tile size
const BAR_RATIO = 0.28;

// ─── Sticker primitive ────────────────────────────────────────────────────────

function Sticker({ w, h, color }: { w: number; h: number; color: string }) {
  return (
    <View style={{
      width: w,
      height: h,
      backgroundColor: color,
      borderRadius: Math.max(1, Math.min(w, h) * 0.2),
      borderWidth: 0.5,
      borderColor: 'rgba(0,0,0,0.35)',
    }} />
  );
}

// ─── Top-down (jcube) renderer — OLL / PLL ───────────────────────────────────
// Layout:
//   [corner] [B2 bar] [B1 bar] [B0 bar] [corner]   ← thin horizontal strip
//   [L0 bar] [U0]     [U1]     [U2]     [R0 bar]   ← thin vertical strip | U face tiles
//   [L1 bar] [U3]     [U4]     [U5]     [R1 bar]
//   [L2 bar] [U6]     [U7]     [U8]     [R2 bar]
//   [corner] [F0 bar] [F1 bar] [F2 bar] [corner]   ← thin horizontal strip

function TopView({ us, ub, uf, ul, ur, cell, bar, gap }: {
  us: string; ub: string; uf: string; ul: string; ur: string;
  cell: number; bar: number; gap: number;
}) {
  const color = (str: string, idx: number) => StickerColors[str[idx]] ?? StickerColors.l;

  return (
    <View style={{ gap }}>
      {/* B strip (reversed — back face row adjacent to U) */}
      <View style={{ flexDirection: 'row', gap }}>
        <View style={{ width: bar, height: bar }} />
        <Sticker w={cell} h={bar} color={color(ub, 2)} />
        <Sticker w={cell} h={bar} color={color(ub, 1)} />
        <Sticker w={cell} h={bar} color={color(ub, 0)} />
        <View style={{ width: bar, height: bar }} />
      </View>

      {/* U face rows with L / R edge bars */}
      {[0, 1, 2].map(r => (
        <View key={r} style={{ flexDirection: 'row', gap }}>
          <Sticker w={bar} h={cell} color={color(ul, r)} />
          <Sticker w={cell} h={cell} color={color(us, r * 3)} />
          <Sticker w={cell} h={cell} color={color(us, r * 3 + 1)} />
          <Sticker w={cell} h={cell} color={color(us, r * 3 + 2)} />
          <Sticker w={bar} h={cell} color={color(ur, r)} />
        </View>
      ))}

      {/* F strip */}
      <View style={{ flexDirection: 'row', gap }}>
        <View style={{ width: bar, height: bar }} />
        <Sticker w={cell} h={bar} color={color(uf, 0)} />
        <Sticker w={cell} h={bar} color={color(uf, 1)} />
        <Sticker w={cell} h={bar} color={color(uf, 2)} />
        <View style={{ width: bar, height: bar }} />
      </View>
    </View>
  );
}

// ─── Isometric (icube) renderer — F2L / Advanced F2L ─────────────────────────
// Same layout as TopView but using fl data: U(9)+F(9)+R(9)+L(9)+B(9)

function IsoView({ fl, cell, bar, gap }: { fl: string; cell: number; bar: number; gap: number }) {
  const safe = (idx: number) => fl[idx] ?? 'l';
  const color = (idx: number) => StickerColors[safe(idx)] ?? StickerColors.l;

  // fl slices: U=0..8, F=9..17, R=18..26, L=27..35, B=36..44
  const U = (r: number, c: number) => color(r * 3 + c);
  const F = (i: number) => color(9 + i);
  const R = (i: number) => color(18 + i);
  const L = (i: number) => color(27 + i);
  const B = (i: number) => color(36 + i);

  return (
    <View style={{ gap }}>
      {/* B strip (reversed) */}
      <View style={{ flexDirection: 'row', gap }}>
        <View style={{ width: bar, height: bar }} />
        <Sticker w={cell} h={bar} color={B(2)} />
        <Sticker w={cell} h={bar} color={B(1)} />
        <Sticker w={cell} h={bar} color={B(0)} />
        <View style={{ width: bar, height: bar }} />
      </View>

      {[0, 1, 2].map(r => (
        <View key={r} style={{ flexDirection: 'row', gap }}>
          <Sticker w={bar} h={cell} color={L(r)} />
          <Sticker w={cell} h={cell} color={U(r, 0)} />
          <Sticker w={cell} h={cell} color={U(r, 1)} />
          <Sticker w={cell} h={cell} color={U(r, 2)} />
          <Sticker w={bar} h={cell} color={R(r)} />
        </View>
      ))}

      {/* F strip */}
      <View style={{ flexDirection: 'row', gap }}>
        <View style={{ width: bar, height: bar }} />
        <Sticker w={cell} h={bar} color={F(0)} />
        <Sticker w={cell} h={bar} color={F(1)} />
        <Sticker w={cell} h={bar} color={F(2)} />
        <View style={{ width: bar, height: bar }} />
      </View>
    </View>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function CubeDiagram({ faceData, size = 80 }: Props) {
  const cell = Math.floor(size / 5);
  const bar  = Math.max(3, Math.round(cell * BAR_RATIO));
  const gap  = Math.max(1, Math.round(cell * 0.07));

  if (!faceData) {
    const total = 3 * cell + 2 * bar + 4 * gap;
    return (
      <View style={{
        width: total, height: total,
        backgroundColor: '#2C3133',
        borderRadius: 8,
      }} />
    );
  }

  return faceData.type === 'top' ? (
    <TopView {...faceData} cell={cell} bar={bar} gap={gap} />
  ) : (
    <IsoView fl={faceData.fl} cell={cell} bar={bar} gap={gap} />
  );
}
