/**
 * Validates a Rubik's cube algorithm notation string.
 * Accepts standard SiGN notation: RLUDFB with modifiers 2/'.
 * Also accepts wide moves (Rw, rw→Rw), slice moves (MES), rotations (xyz).
 */
const MOVE_PATTERN = /^([RLUDFBrludfb]w?|[MES]|[xyz])[2']?$/;

export function validateAlgorithm(input: string): { valid: boolean; error?: string } {
  const trimmed = input.trim();
  if (!trimmed) return { valid: false, error: 'Algorithm cannot be empty.' };

  const tokens = trimmed.split(/\s+/);
  const invalid = tokens.filter(t => !MOVE_PATTERN.test(t));

  if (invalid.length > 0) {
    return {
      valid: false,
      error: `Invalid move${invalid.length > 1 ? 's' : ''}: ${invalid.join(', ')}`,
    };
  }

  return { valid: true };
}

/** Normalises an algorithm string: collapses whitespace */
export function normaliseAlgorithm(input: string): string {
  return input.trim().replace(/\s+/g, ' ');
}
