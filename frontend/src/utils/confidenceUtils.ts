export function formatConfidencePercent(score: number): string {
  const pct = score <= 1 ? score * 100 : score;
  return `${Math.min(100, Math.max(0, pct)).toFixed(1)}%`;
}

export function isHighConfidence(score: number, threshold = 0.75): boolean {
  const normalized = score > 1 ? score / 100 : score;
  return normalized >= threshold;
}
