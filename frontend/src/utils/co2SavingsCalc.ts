const CO2_SAVED_KG_PER_ITEM: Record<string, number> = {
  Plastic: 0.12,
  Metal: 0.28,
  Glass: 0.09,
  Paper: 0.07,
  'Organic Waste': 0.05,
};

export function estimateCo2SavedKg(category: string, count = 1): number {
  return Number(((CO2_SAVED_KG_PER_ITEM[category] ?? 0.05) * Math.max(0, count)).toFixed(2));
}
