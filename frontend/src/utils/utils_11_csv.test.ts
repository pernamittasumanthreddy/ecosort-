import { describe, expect, it } from 'vitest';
import { escapeCsvCell } from './exportCsvHelpers';

describe('exportCsvHelpers', () => {
  it('quotes cells containing commas', () => {
    expect(escapeCsvCell('a,b')).toBe('"a,b"');
  });
});
