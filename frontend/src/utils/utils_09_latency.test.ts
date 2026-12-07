import { describe, expect, it } from 'vitest';
import { formatLatencyMs } from './processingTimeUtils';

describe('processingTimeUtils', () => {
  it('formats ms and seconds', () => {
    expect(formatLatencyMs(85)).toBe('85 ms');
    expect(formatLatencyMs(1250)).toBe('1.25 s');
  });
});
