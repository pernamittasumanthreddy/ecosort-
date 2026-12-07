import { describe, expect, it } from 'vitest';
import type { WasteCategory } from '../types';

describe('WasteCategory contract #23', () => {
  it('validates waste category shape', () => {
    const cat: WasteCategory = { id: 23, name: 'Plastic', slug: 'plastic', description: 'Polymer', color_hex: '#3b82f6', recyclable: true, image_url: '', display_order: 23 };
    expect(cat.recyclable).toBe(true);
  });
});
