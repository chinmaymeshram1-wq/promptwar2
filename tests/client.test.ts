import { describe, expect, it, vi } from 'vitest';
import { assess } from '../shared/assessment';
import { ApiRequestError, postJson } from '../src/api';
import { csvCell, passportCsv } from '../src/download';
import { formatInr, formatInrShort, formatMonths } from '../src/format';
import { mergeExtracted, toFieldErrors } from '../src/hooks/useFacility';
import { t } from '../src/i18n';
import { clearDocuments, deleteDocument, loadDocuments, saveDocument } from '../src/vault';
import { facility } from './fixtures';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length() {
    return this.data.size;
  }
  clear() {
    this.data.clear();
  }
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  key(index: number) {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

describe('vault (My documents)', () => {
  it('saves, lists newest first, deletes and clears', () => {
    const store = new MemoryStorage();
    expect(saveDocument('First', facility(), undefined, store).ok).toBe(true);
    const { documents } = saveDocument(' ', facility({ productName: 'Second product' }), undefined, store);
    expect(documents.map((d) => d.name)).toEqual(['Second product', 'First']);
    expect(deleteDocument(documents[0]!.id, store).map((d) => d.name)).toEqual(['First']);
    clearDocuments(store);
    expect(loadDocuments(store)).toEqual([]);
  });

  it('survives corrupted or tampered storage', () => {
    const store = new MemoryStorage();
    store.setItem('carbonpassport.vault.v1', '{not json');
    expect(loadDocuments(store)).toEqual([]);
    store.setItem('carbonpassport.vault.v1', JSON.stringify({ not: 'an array' }));
    expect(loadDocuments(store)).toEqual([]);
    saveDocument('Good', facility(), undefined, store);
    const raw = JSON.parse(store.getItem('carbonpassport.vault.v1')!) as unknown[];
    store.setItem('carbonpassport.vault.v1', JSON.stringify([...raw, { id: 'x', input: { sector: 'evil' } }]));
    expect(loadDocuments(store).map((d) => d.name)).toEqual(['Good']);
  });

  it('reports failure when storage is unavailable', () => {
    expect(saveDocument('No storage', facility(), undefined, null).ok).toBe(false);
    expect(loadDocuments(null)).toEqual([]);
  });

  it('keeps at most 50 documents', () => {
    const store = new MemoryStorage();
    for (let i = 0; i < 52; i++) saveDocument(`Doc ${i}`, facility(), undefined, store);
    expect(loadDocuments(store)).toHaveLength(50);
  });
});

describe('buyer data sheet', () => {
  it('neutralises spreadsheet formula injection and escapes quotes', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('+1')).toBe(`"'+1"`);
    expect(csvCell(0.5)).toBe('"0.5"');
  });

  it('includes per-product intensities from the calculators', () => {
    const csv = passportCsv(facility({ companyName: '@evil' }), assess(facility()), new Date('2026-12-08T00:00:00Z'));
    expect(csv).toContain('"Total embedded emissions (t CO2/t product)","0.122"');
    expect(csv).toContain(`"'@evil"`);
    expect(csv.split('\r\n')).toHaveLength(11);
  });
});

describe('formatting and i18n', () => {
  it('uses Indian grouping and short lakh/crore forms', () => {
    expect(formatInr(1234567)).toBe('₹12,34,567');
    expect(formatInrShort(250000)).toBe('₹2.5 L');
    expect(formatInrShort(-31_000_000)).toBe('-₹3.1 Cr');
    expect(formatInrShort(900)).toBe('₹900');
    expect(formatMonths(null)).toBe('Does not pay back');
    expect(formatMonths(0.4)).toBe('Under 1 month');
    expect(formatMonths(11.6)).toBe('12 months');
  });

  it('translates interface text', () => {
    expect(t('navRules', 'en')).toBe('Rules');
    expect(t('navRules', 'hi')).toBe('नियम');
  });
});

describe('form helpers', () => {
  it('maps validation issues to friendly per-field messages', () => {
    expect(
      toFieldErrors([
        { path: ['outputTonnesPerMonth'], message: 'Invalid input: expected number, received NaN' },
        { path: ['motors', 0, 'ratedKw'], message: 'Too small' },
        { path: ['motors', 0, 'ratedKw'], message: 'Second message ignored' },
      ]),
    ).toEqual({ outputTonnesPerMonth: 'Enter a number', 'motors.0.ratedKw': 'Too small' });
  });

  it('merges AI fields over the draft without wiping the rest', () => {
    const merged = mergeExtracted(facility(), { outputTonnesPerMonth: 380, productName: undefined });
    expect(merged.outputTonnesPerMonth).toBe(380);
    expect(merged.productName).toBe('Steel flanges');
  });
});

describe('postJson', () => {
  const respond = (status: number, body: unknown) =>
    vi.fn<typeof fetch>(() => Promise.resolve(new Response(JSON.stringify(body), { status })));

  it('returns data on success and the server message on failure', async () => {
    await expect(postJson('/x', {}, undefined, respond(200, { ok: 1 }))).resolves.toEqual({ ok: 1 });
    await expect(postJson('/x', {}, undefined, respond(429, { error: 'Slow down' }))).rejects.toMatchObject({
      message: 'Slow down',
      status: 429,
    });
    await expect(postJson('/x', {}, undefined, respond(500, 'html'))).rejects.toThrow('Request failed (500).');
  });

  it('turns network failures into a friendly error but lets aborts through', async () => {
    const offline = vi.fn<typeof fetch>(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(postJson('/x', {}, undefined, offline)).rejects.toBeInstanceOf(ApiRequestError);
    const aborted = vi.fn<typeof fetch>(() => Promise.reject(new DOMException('aborted', 'AbortError')));
    await expect(postJson('/x', {}, undefined, aborted)).rejects.toMatchObject({ name: 'AbortError' });
  });
});
