import type { BatchClassificationResponse } from '../types';

export function computeBatchSuccessRate(batch: BatchClassificationResponse): number {
  if (batch.total_submitted <= 0) return 0;
  return Math.round((batch.processed_count / batch.total_submitted) * 100);
}
