import { describe, expect, it } from 'vitest';
import { buildClassificationAnnouncement } from './a11yLabels';

describe('a11yLabels', () => {
  it('generates screen-reader friendly summary', () => {
    expect(buildClassificationAnnouncement('Glass', 91.5)).toContain('Glass');
  });
});
