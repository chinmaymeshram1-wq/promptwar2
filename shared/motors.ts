/**
 * Nominal full-load efficiency of 4-pole, 50 Hz induction motors by IE class.
 * Source: IEC 60034-30-1 efficiency classes (values rounded to 0.1 percentage point).
 */
export const IE_CLASSES = ['IE1', 'IE2', 'IE3', 'IE4'] as const;
export type IeClass = (typeof IE_CLASSES)[number];

/** [rated kW, IE1, IE2, IE3, IE4] in percent. */
type Row = readonly [kw: number, ie1: number, ie2: number, ie3: number, ie4: number];

const TABLE: readonly [Row, ...Row[]] = [
  [0.75, 72.1, 79.6, 82.5, 85.7],
  [1.1, 75.0, 81.4, 84.1, 87.2],
  [1.5, 77.2, 82.8, 85.3, 88.2],
  [2.2, 79.7, 84.3, 86.7, 89.5],
  [3, 81.5, 85.5, 87.7, 90.4],
  [4, 83.1, 86.6, 88.6, 91.1],
  [5.5, 84.7, 87.7, 89.6, 91.9],
  [7.5, 86.0, 88.7, 90.4, 92.6],
  [11, 87.6, 89.8, 91.4, 93.3],
  [15, 88.7, 90.6, 92.1, 93.9],
  [18.5, 89.3, 91.2, 92.6, 94.2],
  [22, 89.9, 91.6, 93.0, 94.5],
  [30, 90.7, 92.3, 93.6, 94.9],
  [37, 91.2, 92.7, 93.9, 95.2],
  [45, 91.7, 93.1, 94.2, 95.4],
  [55, 92.1, 93.5, 94.6, 95.7],
  [75, 92.7, 94.0, 95.0, 96.0],
  [90, 93.0, 94.2, 95.2, 96.1],
  [110, 93.3, 94.5, 95.4, 96.3],
  [132, 93.5, 94.7, 95.6, 96.4],
  [160, 93.8, 94.9, 95.8, 96.6],
  [200, 94.0, 95.1, 96.0, 96.7],
  [375, 94.0, 95.1, 96.0, 96.7],
];

const CLASS_COLUMN: Record<IeClass, 1 | 2 | 3 | 4> = { IE1: 1, IE2: 2, IE3: 3, IE4: 4 };

export const MOTOR_SOURCE = 'IEC 60034-30-1, 4-pole 50 Hz nominal efficiencies';

/** Efficiency (0-1) of the smallest tabulated motor at or above `ratedKw` (conservative rounding). */
export function motorEfficiency(ratedKw: number, ieClass: IeClass): number {
  // Above the largest tabulated rating, the last (largest) row applies.
  const row = TABLE.find(([kw]) => kw >= ratedKw) ?? TABLE.reduce((_, last) => last);
  return row[CLASS_COLUMN[ieClass]] / 100;
}
