/**
 * "My documents": saved passports kept only in this browser (no server, no account).
 * Everything read back is re-validated, so corrupted or tampered storage cannot break the app.
 */
import { z } from 'zod';
import { BriefSchema, FacilityInputSchema, LIMITS, type Brief, type FacilityInput } from '../shared/schemas';

const STORAGE_KEY = 'carbonpassport.vault.v1';

const SavedDocumentSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(LIMITS.nameMaxChars),
  savedAt: z.string().max(40),
  input: FacilityInputSchema,
  brief: BriefSchema.optional(),
});
export type SavedDocument = z.infer<typeof SavedDocumentSchema>;

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Valid documents only, newest first. Invalid entries are skipped, never thrown. */
export function loadDocuments(store: Storage | null = storage()): SavedDocument[] {
  try {
    const raw: unknown = JSON.parse(store?.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .map((item) => SavedDocumentSchema.safeParse(item))
      .filter((parsed) => parsed.success)
      .map((parsed) => parsed.data);
  } catch {
    return [];
  }
}

function persist(documents: SavedDocument[], store: Storage | null): boolean {
  try {
    store?.setItem(STORAGE_KEY, JSON.stringify(documents));
    return store !== null;
  } catch {
    return false;
  }
}

export interface SaveOutcome {
  ok: boolean;
  documents: SavedDocument[];
}

export function saveDocument(
  name: string,
  input: FacilityInput,
  brief: Brief | undefined,
  store: Storage | null = storage(),
  now: Date = new Date(),
): SaveOutcome {
  const doc = SavedDocumentSchema.parse({
    id: globalThis.crypto.randomUUID(),
    name: name.trim() || input.productName,
    savedAt: now.toISOString(),
    input,
    brief,
  });
  const documents = [doc, ...loadDocuments(store)].slice(0, LIMITS.maxVaultItems);
  return { ok: persist(documents, store), documents };
}

export function deleteDocument(id: string, store: Storage | null = storage()): SavedDocument[] {
  const documents = loadDocuments(store).filter((doc) => doc.id !== id);
  persist(documents, store);
  return documents;
}

export function clearDocuments(store: Storage | null = storage()): void {
  try {
    store?.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable: nothing to clear.
  }
}
