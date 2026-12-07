import { describe, expect, it } from 'vitest';
import { formatMetricRatio } from './modelMetricsFormatters';

describe('modelMetricsFormatters', () => {
  it('formats 0-1 metrics as percentage', () => {
    expect(formatMetricRatio(0.9412)).toBe('94.12%');
  });
});
