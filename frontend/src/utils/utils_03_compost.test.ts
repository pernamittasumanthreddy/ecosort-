import { describe, expect, it } from 'vitest';
import { evaluateCompostMix } from './compostRatioUtils';

describe('compostRatioUtils', () => {
  it('evaluates C:N balance', () => {
    expect(evaluateCompostMix(1, 3)).toBe('balanced');
    expect(evaluateCompostMix(4, 2)).toBe('too-nitrogen-rich');
  });
});
