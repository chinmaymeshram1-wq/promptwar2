import { useCallback, useMemo, useState } from 'react';
import { assess, type Assessment } from '../../shared/assessment';
import { FacilityInputSchema, type ExtractedFields, type FacilityInput } from '../../shared/schemas';

export type FieldErrors = Record<string, string>;

/** Marker message for empty or non-numeric inputs, translated by the form. */
export const ENTER_NUMBER = 'Enter a number';

/** Flattens Zod issues to `path -> message`, keeping the first message per field. */
export function toFieldErrors(issues: readonly { path: PropertyKey[]; message: string }[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join('.');
    errors[key] ??= /expected number/i.test(issue.message) ? ENTER_NUMBER : issue.message;
  }
  return errors;
}

/** Applies AI-extracted values on top of the current draft; the user still reviews every field. */
export function mergeExtracted(draft: FacilityInput, fields: ExtractedFields): FacilityInput {
  const merged: FacilityInput = { ...draft };
  for (const key of Object.keys(fields) as (keyof ExtractedFields)[]) {
    const value = fields[key];
    if (value !== undefined) Object.assign(merged, { [key]: value });
  }
  return merged;
}

/** Draft facility data, its validation errors and the live assessment (computed in the browser). */
export function useFacility(initial: FacilityInput) {
  const [draft, setDraft] = useState<FacilityInput>(initial);
  const parsed = useMemo(() => FacilityInputSchema.safeParse(draft), [draft]);
  const valid = parsed.success ? parsed.data : null;
  const errors = useMemo(() => (parsed.success ? {} : toFieldErrors(parsed.error.issues)), [parsed]);
  const assessment: Assessment | null = useMemo(() => (valid ? assess(valid) : null), [valid]);

  const update = useCallback(<K extends keyof FacilityInput>(key: K, value: FacilityInput[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  }, []);

  const applyExtracted = useCallback((fields: ExtractedFields) => {
    setDraft((current) => mergeExtracted(current, fields));
  }, []);

  return { draft, setDraft, update, applyExtracted, valid, errors, assessment };
}
