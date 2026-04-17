import React from 'react';
import { View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { StickerColors } from '@/constants/theme';
import type { FaceData } from '@/lib/data/algorithms';

interface Props {
  faceData?: FaceData;
  size?: number; // controls overall diagram size
}

// Edge strip thickness as a fraction of the U-face tile size (TopView only)
const BAR_RATIO = 0.28;

// ─── Sticker primitive (TopView only) ────────────────────────────────────────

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

// ─── 3D isometric SVG renderer — F2L / Advanced F2L ──────────────────────────
// Renders U (top), F (front), R (right) faces using true isometric projection.
// Each sticker is an SVG Polygon (parallelogram/rhombus), giving a proper 3D
// cube-corner appearance. Faces connect exactly along shared edges.
//
// Coordinate system (right-hand, y-up):
//   x = rightward (0–3), y = upward (0–3), z = into screen / back (0–3)
//
// Screen projection: sx = ox + a·cos30·(x−z)
//                    sy = oy + a·(−y + (x+z)·sin30)
//
// fl slices: U=0..8, F=9..17, R=18..26
//   U  fl[row·3 + col]        row 0=back(z↑), col 0=left
//   F  fl[9 + row·3 + col]    row 0=top(y↑),  col 0=left
//   R  fl[18 + row·3 + col]   row 0=top(y↑),  col 0=back(z↑), col 2=front(z↓)

const COS30 = Math.sqrt(3) / 2;
const SIN30 = 0.5;
const BODY_COLOR = '#1A1D1E';

type Pt = [number, number];

function project(x: number, y: number, z: number, a: number, ox: number, oy: number): Pt {
  return [
    ox + a * COS30 * (x - z),
    oy + a * (-y + (x + z) * SIN30),
  ];
}

/** Shrink each corner px pixels toward the polygon centroid. */
function inset(pts: Pt[], px: number): Pt[] {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return pts.map(([x, y]) => {
    const dx = cx - x, dy = cy - y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 0.001) return [x, y] as Pt;
    const f = Math.max(0, 1 - px / dist);
    return [cx - dx * f, cy - dy * f] as Pt;
  });
}

function pts(corners: Pt[]): string {
  return corners.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
}

function Iso3DSvg({ fl, size }: { fl: string; size: number }) {
  // `a` is pixels per cube unit. Height = 6a, width ≈ 5.196a.
  const a   = Math.max(6, Math.floor(size / 6));
  const gap = Math.max(1, Math.round(a * 0.07));
  const ox  = 3 * COS30 * a;   // shift so leftmost x = 0
  const oy  = 3 * a;           // shift so topmost y = 0
  const W   = Math.ceil(6 * COS30 * a) + 1;
  const H   = 6 * a + 1;

  const proj = (x: number, y: number, z: number): Pt =>
    project(x, y, z, a, ox, oy);

  const colorAt = (i: number) =>
    StickerColors[fl[i] ?? 'l'] ?? StickerColors.l;

  // ── Face backgrounds (cube body) ───────────────────────────────────────────
  // U face: y=3 plane, x 0→3, z 0→3
  const uBg = pts([proj(0,3,0), proj(3,3,0), proj(3,3,3), proj(0,3,3)]);
  // F face: z=0 plane, x 0→3, y 0→3
  const fBg = pts([proj(0,3,0), proj(3,3,0), proj(3,0,0), proj(0,0,0)]);
  // R face: x=3 plane, z 0→3, y 0→3
  const rBg = pts([proj(3,3,0), proj(3,3,3), proj(3,0,3), proj(3,0,0)]);

  // ── U stickers ─────────────────────────────────────────────────────────────
  // fl[row·3 + col]: row 0=back → large z, col 0=left → small x
  // 3D cell: y=3, x=[col, col+1], z=[(2−row), (3−row)]
  const uStickers = Array.from({ length: 9 }, (_, i) => {
    const r = Math.floor(i / 3), c = i % 3;
    const z0 = 2 - r, z1 = 3 - r;
    const corners = inset(
      [proj(c, 3, z0), proj(c + 1, 3, z0), proj(c + 1, 3, z1), proj(c, 3, z1)],
      gap,
    );
    return <Polygon key={`u${i}`} points={pts(corners)} fill={colorAt(i)} />;
  });

  // ── F stickers ─────────────────────────────────────────────────────────────
  // fl[9 + row·3 + col]: row 0=top → large y, col 0=left → small x
  // 3D cell: z=0, x=[col, col+1], y=[(2−row), (3−row)]
  const fStickers = Array.from({ length: 9 }, (_, i) => {
    const r = Math.floor(i / 3), c = i % 3;
    const y0 = 2 - r, y1 = 3 - r;
    const corners = inset(
      [proj(c, y1, 0), proj(c + 1, y1, 0), proj(c + 1, y0, 0), proj(c, y0, 0)],
      gap,
    );
    return <Polygon key={`f${i}`} points={pts(corners)} fill={colorAt(9 + i)} />;
  });

  // ── R stickers ─────────────────────────────────────────────────────────────
  // fl[18 + row·3 + col]: row 0=top → large y, col 0=back → large z (col 2=front)
  // 3D cell: x=3, z=[(2−col), (3−col)], y=[(2−row), (3−row)]
  const rStickers = Array.from({ length: 9 }, (_, i) => {
    const r = Math.floor(i / 3), c = i % 3;
    const y0 = 2 - r, y1 = 3 - r;
    const z0 = 2 - c, z1 = 3 - c;
    const corners = inset(
      [proj(3, y1, z0), proj(3, y1, z1), proj(3, y0, z1), proj(3, y0, z0)],
      gap,
    );
    return <Polygon key={`r${i}`} points={pts(corners)} fill={colorAt(18 + i)} />;
  });

  return (
    <Svg width={W} height={H}>
      {/* Draw face bodies first, then stickers on top */}
      <Polygon points={uBg} fill={BODY_COLOR} />
      <Polygon points={fBg} fill={BODY_COLOR} />
      <Polygon points={rBg} fill={BODY_COLOR} />
      {fStickers}
      {rStickers}
      {/* U face last so it reads as the "top" surface */}
      {uStickers}
    </Svg>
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
    <Iso3DSvg fl={faceData.fl} size={size} />
  );
}
