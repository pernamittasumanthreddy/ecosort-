import { describe, expect, it } from 'vitest';
import { estimateCo2SavedKg } from './co2SavingsCalc';

describe('co2SavingsCalc', () => {
  it('calculates CO2 savings for metal cans', () => {
    expect(estimateCo2SavedKg('Metal', 5)).toBe(1.4);
  });
});
