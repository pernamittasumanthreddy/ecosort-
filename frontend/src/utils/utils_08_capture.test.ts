import { describe, expect, it } from 'vitest';
import { formatCaptureSource } from './captureSourceUtils';

describe('captureSourceUtils', () => {
  it('formats capture modes', () => {
    expect(formatCaptureSource('camera')).toBe('Live Camera');
    expect(formatCaptureSource('upload')).toBe('File Upload');
  });
});
