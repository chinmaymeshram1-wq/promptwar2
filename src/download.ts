/** Builds the per-product carbon data sheet (CSV) that an exporter sends to a buyer. */
import type { Assessment } from '../shared/assessment';
import { GRID_FACTOR, SECTOR_LABELS } from '../shared/factors';
import type { FacilityInput } from '../shared/schemas';

/** Quotes a CSV cell and neutralises spreadsheet formula injection (=, +, -, @ at the start). */
export function csvCell(value: string | number): string {
  const text = String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function passportCsv(input: FacilityInput, assessment: Assessment, generatedAt = new Date()): string {
  const { footprint } = assessment;
  const rows: [string, string | number][] = [
    ['Company', input.companyName || '-'],
    ['Product', input.productName],
    ['Sector', SECTOR_LABELS[input.sector]],
    ['Output (t/month)', input.outputTonnesPerMonth],
    ['Direct emissions (t CO2/t product)', footprint.directIntensity],
    ['Indirect emissions (t CO2/t product)', footprint.indirectIntensity],
    ['Total embedded emissions (t CO2/t product)', footprint.totalIntensity],
    ['CBAM chargeable emissions (t CO2/t product)', footprint.chargeableIntensity],
    ['Grid emission factor (kg CO2/kWh)', GRID_FACTOR.kgCo2PerKwh],
    ['Method', 'CarbonPassport estimate from published average factors; not third-party verified'],
    ['Generated', generatedAt.toISOString()],
  ];
  return rows.map(([key, value]) => `${csvCell(key)},${csvCell(value)}`).join('\r\n');
}

export function downloadText(filename: string, text: string, type = 'text/csv'): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
