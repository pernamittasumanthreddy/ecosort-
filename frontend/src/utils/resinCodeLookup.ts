export interface ResinInfo { code: number; shortName: string; recyclable: boolean; }

export const RESIN_CODES: ResinInfo[] = [
  { code: 1, shortName: 'PET', recyclable: true },
  { code: 2, shortName: 'HDPE', recyclable: true },
  { code: 3, shortName: 'PVC', recyclable: false },
  { code: 4, shortName: 'LDPE', recyclable: false },
  { code: 5, shortName: 'PP', recyclable: true },
  { code: 6, shortName: 'PS', recyclable: false },
  { code: 7, shortName: 'OTHER', recyclable: false },
];
