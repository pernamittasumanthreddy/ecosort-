export function computeDiversionRate(recyclableCount: number, totalCount: number): number {
  if (totalCount <= 0) return 0;
  return Number(((recyclableCount / totalCount) * 100).toFixed(1));
}
