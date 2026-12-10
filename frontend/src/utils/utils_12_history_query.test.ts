import { describe, expect, it } from 'vitest';
import { buildHistoryQuery } from './historyFilterUtils';

describe('historyFilterUtils', () => {
  it('serializes filter query parameters', () => {
    expect(buildHistoryQuery({ category: 'Plastic', page: 2 })).toBe('category=Plastic&page=2');
  });
});
