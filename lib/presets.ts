import type { PrintPreset } from '@/types';

/** All export sizes are rendered at 300 PPI. */
export const PPI = 300;

export const PRESETS: PrintPreset[] = [
  { id: '2x6', label: '2 × 6 in — photostrip', width: 600, height: 1800 },
  { id: '4x6', label: '4 × 6 in', width: 1200, height: 1800 },
  { id: '5x7', label: '5 × 7 in', width: 1500, height: 2100 },
  { id: 'a4', label: 'A4', width: 2480, height: 3508 },
  { id: '6x2', label: '6 × 2 in — horizontal strip', width: 1800, height: 600 },
];

export function getPreset(id: string): PrintPreset {
  return PRESETS.find((p) => p.id === id) ?? PRESETS[1];
}
