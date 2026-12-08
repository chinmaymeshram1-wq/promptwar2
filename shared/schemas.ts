/**
 * Zod schemas for every input that crosses a trust boundary: form data, AI output, API bodies and
 * browser storage. Bounds are deliberately generous for real factories but reject absurd values.
 */
import { z } from 'zod';
import { DESTINATIONS, FUELS, LAST_CBAM_YEAR, FIRST_CBAM_YEAR, SECTORS } from './factors.js';
import { IE_CLASSES } from './motors.js';

export const LIMITS = {
  textMaxChars: 2000,
  nameMaxChars: 80,
  maxFuels: 5,
  maxMotors: 20,
  maxVaultItems: 50,
} as const;

const name = z.string().trim().min(1, 'Required').max(LIMITS.nameMaxChars);
const nonNegative = (max: number) => z.number().finite().min(0, 'Must be zero or more').max(max, 'Value is too large');

const MotorSchema = z.object({
  label: name,
  ratedKw: z.number().finite().min(0.37, 'Motor must be at least 0.37 kW').max(375, 'Motor must be at most 375 kW'),
  ieClass: z.enum(IE_CLASSES),
  hoursPerYear: nonNegative(8760),
  loadFactor: z.number().finite().min(0.1).max(1),
  variableLoad: z.boolean(),
});
export type Motor = z.infer<typeof MotorSchema>;

const FuelUseSchema = z.object({
  fuel: z.enum(FUELS),
  quantityPerMonth: nonNegative(1e8),
});
export type FuelUse = z.infer<typeof FuelUseSchema>;

export const FacilityInputSchema = z.object({
  companyName: z.string().trim().max(LIMITS.nameMaxChars).default(''),
  productName: name,
  sector: z.enum(SECTORS),
  outputTonnesPerMonth: z.number().finite().positive('Output must be more than zero').max(1e6),
  electricityKwhPerMonth: nonNegative(1e9),
  fuels: z.array(FuelUseSchema).max(LIMITS.maxFuels),
  motors: z.array(MotorSchema).max(LIMITS.maxMotors),
  destination: z.enum(DESTINATIONS),
  exportTonnesPerYear: nonNegative(1e7),
  tariffInrPerKwh: z.number().finite().min(1).max(50),
});
export type FacilityInput = z.infer<typeof FacilityInputSchema>;

export const DealInputSchema = z.object({
  destination: z.enum(DESTINATIONS),
  sector: z.enum(SECTORS),
  year: z.number().int().min(FIRST_CBAM_YEAR).max(LAST_CBAM_YEAR),
  quantityTonnes: z.number().finite().positive('Quantity must be more than zero').max(1e6),
  sellingPriceInrPerTonne: z.number().finite().positive('Price must be more than zero').max(1e8),
  productionCostInrPerTonne: nonNegative(1e8),
  freightInsuranceInr: nonNegative(1e10),
  otherCostsInr: nonNegative(1e10),
  importDutyPct: nonNegative(100),
  chargeableIntensity: nonNegative(50),
  euEtsPriceEur: nonNegative(1000),
  originCarbonPriceEur: nonNegative(1000),
  eurInr: z.number().finite().min(1).max(1000),
  dutyBorneBy: z.enum(['exporter', 'buyer']),
  carbonBorneBy: z.enum(['exporter', 'buyer']),
  buyerAnnualTonnes: nonNegative(1e7),
  targetMarginPct: z.number().finite().min(0).max(90),
});
export type DealInput = z.infer<typeof DealInputSchema>;

const LANGUAGES = ['en', 'hi'] as const;
export type Language = (typeof LANGUAGES)[number];

/* ---------- API contracts ---------- */

export const FILE_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'] as const;
/** About 3 MB of file once base64-encoded; keeps requests under the 4.5 MB serverless body limit. */
export const MAX_FILE_BASE64_CHARS = 4_000_000;

/** Base64 prefixes of each type's magic bytes (%PDF, PNG, JPEG SOI, RIFF), so a renamed file is rejected. */
const FILE_SIGNATURES: Record<(typeof FILE_TYPES)[number], string> = {
  'application/pdf': 'JVBER',
  'image/png': 'iVBORw0KGgo',
  'image/jpeg': '/9j/',
  'image/webp': 'UklGR',
};

/** True when the file content starts with the signature of its declared type. */
export const matchesSignature = (file: { mimeType: (typeof FILE_TYPES)[number]; dataBase64: string }): boolean =>
  file.dataBase64.startsWith(FILE_SIGNATURES[file.mimeType]);

export const ExtractRequestSchema = z
  .object({
    text: z.string().trim().max(LIMITS.textMaxChars).default(''),
    file: z
      .object({
        mimeType: z.enum(FILE_TYPES, 'Upload a PDF, PNG, JPG or WEBP file.'),
        dataBase64: z
          .string()
          .min(1)
          .max(MAX_FILE_BASE64_CHARS, 'File is too large (max 3 MB).')
          .regex(/^[A-Za-z0-9+/]+={0,2}$/, 'File data is not valid base64.'),
      })
      .refine(matchesSignature, 'File content does not match its type.')
      .optional(),
  })
  .refine((body) => body.file !== undefined || body.text.length >= 20, {
    message: 'Upload a bill or describe your factory in at least 20 characters.',
  });
export type ExtractRequest = z.infer<typeof ExtractRequestSchema>;

/** What Gemini may return. Every field is optional: missing data is reported, never guessed. */
export const ExtractedFieldsSchema = z.object({
  companyName: z.string().max(LIMITS.nameMaxChars).optional(),
  productName: z.string().max(LIMITS.nameMaxChars).optional(),
  sector: z.enum(SECTORS).optional(),
  outputTonnesPerMonth: z.number().finite().positive().max(1e6).optional(),
  electricityKwhPerMonth: nonNegative(1e9).optional(),
  fuels: z.array(FuelUseSchema).max(LIMITS.maxFuels).optional(),
  motors: z.array(MotorSchema).max(LIMITS.maxMotors).optional(),
  destination: z.enum(DESTINATIONS).optional(),
  exportTonnesPerYear: nonNegative(1e7).optional(),
});
export type ExtractedFields = z.infer<typeof ExtractedFieldsSchema>;

export const EvidenceSchema = z.object({
  field: z.string().max(60),
  quote: z.string().max(200),
});

/** AI extraction result: each part is validated separately in server/services.ts. */
interface Extraction {
  fields: ExtractedFields;
  evidence: z.infer<typeof EvidenceSchema>[];
  questions: string[];
}

export const BriefRequestSchema = z.object({
  input: FacilityInputSchema,
  language: z.enum(LANGUAGES),
});
export type BriefRequest = z.infer<typeof BriefRequestSchema>;

export const BriefSchema = z.object({
  headline: z.string().min(1).max(200),
  reasoning: z.array(z.string().min(1).max(300)).min(1).max(6),
  priorities: z.array(z.object({ actionId: z.string().max(40), why: z.string().max(300) })).max(4),
  caution: z.string().max(300),
});
export type Brief = z.infer<typeof BriefSchema>;

export interface TokenUsage {
  modelCalls: number;
  totalTokens: number;
}

export interface TraceStep {
  step: string;
  detail: string;
  ok: boolean;
  durationMs: number;
}

export interface AiMeta {
  /** gemini: model answer; fallback: rule-based answer because the model was unavailable. */
  source: 'gemini' | 'fallback';
  model: string | null;
  latencyMs: number;
  usage: TokenUsage;
  trace: TraceStep[];
  cached?: boolean;
}

export type ExtractResponse = Extraction & AiMeta;
export type BriefResponse = { brief: Brief } & AiMeta;

export interface ApiError {
  error: string;
  retryAfterSeconds?: number;
}
