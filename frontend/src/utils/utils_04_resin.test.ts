import { describe, expect, it } from 'vitest';
import { RESIN_CODES } from './resinCodeLookup';

describe('resinCodeLookup', () => {
  it('includes all 7 SPI resin codes', () => {
    expect(RESIN_CODES).toHaveLength(7);
    expect(RESIN_CODES[0].shortName).toBe('PET');
  });
});
