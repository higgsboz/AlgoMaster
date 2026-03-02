export interface Algorithm {
  id: string;          // e.g. "oll-1-alg-0"
  moves: string;       // e.g. "R U2 R2 F R F' U2 R' F R F'"
  is_default: boolean;
}

/**
 * Cube face data for rendering in-app.
 *
 * type='top'  — top-down view (OLL/PLL), used with jcube on speedcubedb.
 *   Color chars: y=yellow, b=blue, g=green, r=red, o=orange, w=white, l=neutral/grey
 *   Layout:
 *       [ub 0..2]
 *   [ul 0..2] [us] [ur 0..2]
 *       [uf 0..2]
 *
 * type='iso'  — isometric 3-face view (F2L/AdvF2L), used with icube on speedcubedb.
 *   fl = 45-char string: U(9) + F(9) + R(9) + L(9) + B(9)
 */
export type FaceData =
  | { type: 'top'; us: string; ub: string; uf: string; ul: string; ur: string }
  | { type: 'iso'; fl: string };

export interface AlgorithmCase {
  id: string;          // e.g. "oll-1", "pll-aa", "f2l-1"
  name: string;        // e.g. "OLL 1", "Aa Perm", "F2L 1"
  set_id: string;      // e.g. "oll", "pll", "f2l", "advanced-f2l", "beginner"
  subgroup?: string;   // e.g. "Dot Case", "Free Pairs"
  setup?: string;      // scramble to reach this case from solved
  face_data?: FaceData;
  algorithms: Algorithm[];
}

export interface AlgorithmSet {
  id: string;          // e.g. "oll"
  name: string;        // e.g. "OLL"
  description?: string;
  cases: AlgorithmCase[];
}

export interface ScrapeTarget {
  url: string;
  setId: string;
  setName: string;
  type: 'standard' | 'beginner';
}
