import { describe, expect, it } from 'vitest';
import { getTotalPages } from './paginationHelpers';

describe('paginationHelpers', () => {
  it('calculates minimum 1 page', () => {
    expect(getTotalPages(0, 20)).toBe(1);
    expect(getTotalPages(41, 20)).toBe(3);
  });
});
