import { describe, expect, it } from 'vitest';
import { formatInstructionSteps } from './recommendationFormatters';

describe('recommendationFormatters', () => {
  it('numbers steps 1-indexed', () => {
    expect(formatInstructionSteps(['Rinse', 'Recycle'])).toEqual(['1. Rinse', '2. Recycle']);
  });
});
