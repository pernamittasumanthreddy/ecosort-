export const WASTE_CATEGORY_COLORS: Record<string, string> = {
  Glass: '#14b8a6',
  Metal: '#64748b',
  'Organic Waste': '#84cc16',
  Paper: '#f59e0b',
  Plastic: '#3b82f6',
};

export function getCategoryColor(name: string): string {
  return WASTE_CATEGORY_COLORS[name] ?? '#6b7280';
}
