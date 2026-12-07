import { describe, expect, it } from 'vitest';
import { ANALYTICS_RANGE_LABELS } from './dateRangePresets';

describe('dateRangePresets', () => {
  it('provides human-readable labels', () => {
    expect(ANALYTICS_RANGE_LABELS['30d']).toBe('Last 30 Days');
  });
});
