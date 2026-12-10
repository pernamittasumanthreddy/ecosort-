import { describe, expect, it } from 'vitest';
import { computeBatchSuccessRate } from './batchSummaryUtils';

describe('batchSummaryUtils', () => {
  it('computes batch success percentage', () => {
    expect(computeBatchSuccessRate({ total_submitted: 4, processed_count: 3, error_count: 1, category_summary: {}, results: [], errors: [] })).toBe(75);
  });
});
