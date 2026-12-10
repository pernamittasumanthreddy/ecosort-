import { describe, expect, it } from 'vitest';
import { computeDiversionRate } from './landfillDiversionCalc';

describe('landfillDiversionCalc', () => {
  it('handles zero total cleanly', () => {
    expect(computeDiversionRate(0, 0)).toBe(0);
    expect(computeDiversionRate(9, 12)).toBe(75);
  });
});
