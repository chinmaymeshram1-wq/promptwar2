/**
 * AI feature 1: read factory text or an uploaded bill into facility fields for the user to review.
 * Every field is validated on its own; text falls back to the rule-based reader if Gemini is unavailable.
 */
import { readFacilityText } from '../shared/textReader.js';
import {
  EvidenceSchema,
  ExtractedFieldsSchema,
  type ExtractRequest,
  type ExtractResponse,
  type ExtractedFields,
  type TraceStep,
} from '../shared/schemas.js';
import { generateJson } from './gemini.js';
import { EXTRACT_INSTRUCTION, EXTRACT_SCHEMA, wrapUntrusted } from './prompts.js';
import { ServiceError, type ServiceContext } from './serviceContext.js';

const REQUIRED_FIELDS = [
  'productName',
  'sector',
  'outputTonnesPerMonth',
  'electricityKwhPerMonth',
  'destination',
] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Keeps each field that passes validation and drops the rest, so one bad value cannot sink the whole read. */
export function sanitizeFields(raw: unknown): { fields: ExtractedFields; dropped: string[] } {
  const fields: Record<string, unknown> = {};
  const dropped: string[] = [];
  if (!isRecord(raw)) return { fields: {}, dropped };
  const shape = ExtractedFieldsSchema.shape;
  for (const [key, value] of Object.entries(raw)) {
    if (!(key in shape) || value === null || value === undefined) continue;
    const parsed = shape[key as keyof typeof shape].safeParse(value);
    if (parsed.success) fields[key] = parsed.data;
    else dropped.push(key);
  }
  return { fields, dropped };
}

const listOf = <T>(value: unknown, guard: (item: unknown) => T | null, max: number): T[] =>
  (Array.isArray(value) ? value : [])
    .map(guard)
    .filter((item): item is T => item !== null)
    .slice(0, max);

const REQUIRED_MISSING = (fields: ExtractedFields) => REQUIRED_FIELDS.filter((key) => !(key in fields));

function missingStep(fields: ExtractedFields): TraceStep {
  const missing = REQUIRED_MISSING(fields);
  return {
    step: 'Check what is missing',
    detail: missing.length ? `Not found: ${missing.join(', ')}` : 'All essential fields found',
    ok: missing.length === 0,
    durationMs: 0,
  };
}

/** Rule-based answer for text when the model is unavailable, so the user is never left without a result. */
function ruleBasedExtraction(
  text: string,
  reason: string,
  base: Pick<ExtractResponse, 'trace' | 'usage'>,
  latencyMs: number,
): ExtractResponse {
  const { fields, evidence } = readFacilityText(text);
  return {
    fields,
    evidence,
    questions: [],
    source: 'fallback',
    model: null,
    latencyMs,
    usage: base.usage,
    trace: [
      ...base.trace,
      {
        step: 'Rule-based reader',
        detail: `${reason}; ${Object.keys(fields).length} field(s) read by pattern`,
        ok: true,
        durationMs: 0,
      },
      missingStep(fields),
    ],
  };
}

export async function extractFacility(request: ExtractRequest, ctx: ServiceContext): Promise<ExtractResponse> {
  const now = ctx.now ?? (() => performance.now());
  const started = now();
  const trace: TraceStep[] = [
    {
      step: 'Isolate input',
      detail: request.file
        ? `Document (${request.file.mimeType}) and text treated as untrusted data`
        : 'Text wrapped as untrusted data; instructions inside it are ignored',
      ok: true,
      durationMs: 0,
    },
  ];
  const noUsage = { modelCalls: 0, totalTokens: 0 };

  if (!ctx.gemini.client) {
    if (request.file)
      throw new ServiceError(503, 'Reading documents needs the AI service. Describe the bill in words instead.');
    return ruleBasedExtraction(
      request.text,
      'AI not configured',
      { trace, usage: noUsage },
      Math.round(now() - started),
    );
  }

  const t0 = now();
  const result = await generateJson({
    config: { ...ctx.gemini, client: ctx.gemini.client },
    systemInstruction: EXTRACT_INSTRUCTION,
    prompt: wrapUntrusted(request.text || 'Read the attached bill or production document.'),
    file: request.file,
    responseSchema: EXTRACT_SCHEMA,
    accept: (value) => (isRecord(value) ? value : null),
    signal: ctx.signal,
    onError: ctx.onModelError,
  });
  trace.push({
    step: request.file ? 'Gemini reads the document' : 'Gemini reads the text',
    detail: result.model ? `${result.model}, ${result.usage.totalTokens} tokens` : 'All models busy or unavailable',
    ok: result.value !== null,
    durationMs: Math.round(now() - t0),
  });
  if (!result.value) {
    if (request.file || !request.text) {
      throw new ServiceError(
        502,
        'The AI service is busy right now. Try again in a minute, or describe the bill in words.',
      );
    }
    return ruleBasedExtraction(
      request.text,
      'Gemini unavailable',
      { trace, usage: result.usage },
      Math.round(now() - started),
    );
  }

  const { fields, dropped } = sanitizeFields(result.value.fields);
  trace.push({
    step: 'Validate every value',
    detail: `${Object.keys(fields).length} field(s) accepted${dropped.length ? `, rejected: ${dropped.join(', ')}` : ''}`,
    ok: dropped.length === 0,
    durationMs: 0,
  });
  trace.push(missingStep(fields));

  return {
    fields,
    evidence: listOf(
      result.value.evidence,
      (e) => {
        const parsed = EvidenceSchema.safeParse(e);
        return parsed.success ? parsed.data : null;
      },
      20,
    ),
    questions: listOf(result.value.questions, (q) => (typeof q === 'string' && q.length <= 200 ? q : null), 3),
    source: 'gemini',
    model: result.model,
    latencyMs: Math.round(now() - started),
    usage: result.usage,
    trace,
  };
}
