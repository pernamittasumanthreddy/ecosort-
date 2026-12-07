import { describe, expect, it } from 'vitest';
import { getCategoryColor } from './wasteCategoryColors';

describe('wasteCategoryColors', () => {
  it('returns known hex and fallback', () => {
    expect(getCategoryColor('Plastic')).toBe('#3b82f6');
    expect(getCategoryColor('Unknown')).toBe('#6b7280');
  });
});
