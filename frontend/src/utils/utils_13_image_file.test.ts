import { describe, expect, it } from 'vitest';
import { isSupportedImageFile } from './imageFileValidation';

describe('imageFileValidation', () => {
  it('accepts valid PNG within 10MB and rejects PDF', () => {
    expect(isSupportedImageFile('image/png', 1024)).toBe(true);
    expect(isSupportedImageFile('application/pdf', 1024)).toBe(false);
  });
});
