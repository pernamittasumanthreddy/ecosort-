import type { ClassificationRecord } from '../types';

export function needsAnalystReview(record: ClassificationRecord): boolean {
  return (record.feedback_status ?? 'unreviewed') === 'unreviewed';
}
