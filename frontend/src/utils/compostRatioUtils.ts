export type CompostStatus = 'too-nitrogen-rich' | 'balanced' | 'too-carbon-rich';

export function evaluateCompostMix(greenParts: number, brownParts: number): CompostStatus {
  if (greenParts <= 0) return 'too-carbon-rich';
  const ratio = brownParts / greenParts;
  if (ratio < 2) return 'too-nitrogen-rich';
  if (ratio > 4) return 'too-carbon-rich';
  return 'balanced';
}
