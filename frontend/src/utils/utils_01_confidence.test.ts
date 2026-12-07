import { describe, expect, it } from 'vitest';
import { formatConfidencePercent, isHighConfidence } from './confidenceUtils';

describe('confidenceUtils', () => {
  it('formats and checks thresholds', () => {
    expect(formatConfidencePercent(0.925)).toBe('92.5%');
    expect(isHighConfidence(0.8)).toBe(true);
  });
});
