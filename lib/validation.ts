import { z } from "zod";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date attendue au format AAAA-MM-JJ");

const nonEmpty = (max = 200) => z.string().trim().min(1).max(max);
const MAX_ATTACHMENT_DATA_URL_LENGTH = 3_500_000;
const attachmentKey = z
  .string()
  .trim()
  .max(MAX_ATTACHMENT_DATA_URL_LENGTH)
  .refine(
    (value) =>
      !value.startsWith("data:") ||
      /^data:(?:image\/(?:jpeg|png|webp)|application\/pdf);base64,[A-Za-z0-9+/]+={0,2}$/.test(value),
    "Format de fichier non pris en charge.",
  );

export const bracketSchema = z.object({
  upTo: z.number().int().positive().nullable(),
  amount: z.number().int().min(0).max(1_000_000_000),
  labelFr: nonEmpty(80),
  labelEn: nonEmpty(80),
});

export const ruleSetInputSchema = z
  .object({
    year: z.number().int().min(2020).max(2100),
    source: nonEmpty(200),
    sourceDate: isoDate,
    notesFr: z.string().trim().max(1000).default(""),
    notesEn: z.string().trim().max(1000).default(""),
    igsBrackets: z.array(bracketSchema).min(1).max(12),
    igsCacRate: z.number().min(0).max(1),
    igsCgaReductionRate: z.number().min(0).max(1),
    igsProfessionalTurnoverThreshold: z.number().int().min(0).max(1_000_000_000),
    reelIsRate: z.number().min(0).max(1),
    reelCacRate: z.number().min(0).max(1),
    reelAdvanceRate: z.number().min(0).max(1),
    tvaRate: z.number().min(0).max(1),
    penalties: z.object({
      monthlyRate: z.number().min(0).max(1),
      maxRate: z.number().min(0).max(1),
      graceDays: z.number().int().min(0).max(365),
    }),
    deadlines: z.object({
      igsDeclaration: z.object({ day: z.number().int().min(1).max(31), month: z.number().int().min(1).max(12) }),
      igsQuarterly: z.object({
        day: z.number().int().min(1).max(31),
        month: z.number().int().min(1).max(12),
      }),
      dsfAnnual: z.object({
        day: z.number().int().min(1).max(31),
        month: z.number().int().min(1).max(12),
      }),
    }),
  })
  .refine(
    (value) => value.igsBrackets.filter((bracket) => bracket.upTo === null).length <= 1,
    { message: "Une seule tranche ouverte (sans borne) est autorisée.", path: ["igsBrackets"] },
  )
  .refine(
    (value) => {
      const bounded = value.igsBrackets
        .map((bracket) => bracket.upTo)
        .filter((upTo): upTo is number => upTo !== null);
      return new Set(bounded).size === bounded.length;
    },
    { message: "Les bornes des tranches doivent être uniques.", path: ["igsBrackets"] },
  );

export const saleSchema = z.object({
  date: isoDate,
  label: nonEmpty(120),
  categoryId: nonEmpty(60),
  amount: z.number().int().positive().max(10_000_000_000),
});

export const expenseSchema = saleSchema.extend({
  sourceInvoiceId: z.string().trim().max(80).optional(),
});

export const invoiceLineSchema = z.object({
  description: nonEmpty(160),
  quantity: z.number().positive().max(100_000),
  unitPriceHT: z.number().int().min(0).max(10_000_000_000),
});

export const invoiceInputSchema = z.object({
  clientName: nonEmpty(120),
  clientPhone: z.string().trim().max(30).optional(),
  date: isoDate,
  exempt: z.boolean().default(false),
  lines: z.array(invoiceLineSchema).min(1).max(50),
});

export const offlineBatchSchema = z.object({
  sales: z.array(saleSchema.extend({ clientId: nonEmpty(80) })).max(200).default([]),
  expenses: z
    .array(expenseSchema.extend({ clientId: nonEmpty(80) }))
    .max(200)
    .default([]),
});

export const paymentSchema = z.object({
  obligationId: nonEmpty(80),
  amount: z.number().int().positive().max(10_000_000_000),
  date: isoDate,
  method: z.enum(["cash", "bank", "mobile_money"]),
  reference: z.string().trim().max(100).optional(),
  proofKey: attachmentKey.optional(),
  proofName: z.string().trim().max(160).optional(),
  clientId: z.string().trim().max(80).optional(),
});

export const paymentUpdateSchema = z.object({
  amount: z.number().int().positive().max(10_000_000_000),
  date: isoDate,
  method: z.enum(["cash", "bank", "mobile_money"]),
  reference: z.string().trim().max(100).optional(),
  proofKey: attachmentKey.optional(),
  proofName: z.string().trim().max(160).optional(),
});

export const documentInputSchema = z.object({
  type: z.enum(["attestation", "patente", "declaration", "quittance", "other"]),
  name: nonEmpty(160),
  fileKey: attachmentKey.min(1),
  fileName: nonEmpty(160),
  issuedAt: isoDate.optional(),
  expiresAt: isoDate.optional(),
});

export const paymentFilterSchema = z.object({
  taxType: z.string().trim().max(80).optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
  status: z.enum(["all", "recorded", "cancelled"]).optional(),
  search: z.string().trim().max(120).optional(),
});

export type RuleSetInput = z.infer<typeof ruleSetInputSchema>;
export type SaleInput = z.infer<typeof saleSchema>;
export type ExpenseInput = z.infer<typeof expenseSchema>;
export type InvoiceInput = z.infer<typeof invoiceInputSchema>;
export type PaymentInput = z.infer<typeof paymentSchema>;
export type PaymentUpdateInput = z.infer<typeof paymentUpdateSchema>;
export type DocumentInput = z.infer<typeof documentInputSchema>;
export type PaymentFilterInput = z.infer<typeof paymentFilterSchema>;

/* ------------------------------------------------------------------ */
/* Comptes, profil, obligations, rappels, back-office (lot Wilfried)   */
/* ------------------------------------------------------------------ */

const CAMEROON_MOBILE_REGEX = /^\+237 6[256789]\d \d{2} \d{2} \d{2}$/;
const NIU_REGEX = /^[MP]\d{12}[A-Z]$/;

/** Normalise un numéro camerounais vers `+237 6XX XX XX XX` si possible. */
export function normalizeCameroonPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  let local = digits;
  if (local.startsWith("237") && local.length === 12) {
    local = local.slice(3);
  }
  if (/^6[256789]\d{7}$/.test(local)) {
    return `+237 ${local.slice(0, 3)} ${local.slice(3, 5)} ${local.slice(5, 7)} ${local.slice(7, 9)}`;
  }
  return raw.trim();
}

/** Normalise un NIU camerounais (majuscules, sans espaces ni tirets). */
export function normalizeNiu(raw: string): string {
  return raw.replace(/[\s-]+/g, "").toUpperCase();
}

export const cameroonPhoneSchema = z
  .string()
  .trim()
  .transform(normalizeCameroonPhone)
  .refine((value) => CAMEROON_MOBILE_REGEX.test(value), {
    message: "Numéro camerounais invalide (ex. +237 670 00 00 01).",
  });

export const niuSchema = z
  .string()
  .trim()
  .transform(normalizeNiu)
  .refine((value) => NIU_REGEX.test(value), {
    message: "NIU invalide : format attendu M ou P suivi de 12 chiffres et 1 lettre (ex. P012345678901A).",
  });

export const regimeSchema = z.enum(["IGS", "REEL"]);

export const otpRequestSchema = z.object({
  phone: cameroonPhoneSchema,
});

export const otpLoginVerifySchema = z.object({
  phone: cameroonPhoneSchema,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Le code OTP doit contenir 6 chiffres."),
});

export const otpRegisterVerifySchema = otpLoginVerifySchema.extend({
  fullName: nonEmpty(120),
  businessName: nonEmpty(120),
  niu: niuSchema,
  activity: nonEmpty(120),
  city: nonEmpty(80),
  taxOffice: nonEmpty(120),
  regime: regimeSchema,
  estimatedAnnualTurnover: z.number().int().min(0).max(10_000_000_000).default(0),
});

export const merchantProfileSchema = z.object({
  name: nonEmpty(120),
  niu: niuSchema,
  activity: nonEmpty(120),
  city: nonEmpty(80),
  taxOffice: nonEmpty(120),
  regime: regimeSchema,
  estimatedAnnualTurnover: z.number().int().min(0).max(10_000_000_000),
  cgaMember: z.boolean().default(false),
  isProfessional: z.boolean().default(false),
});

export const establishmentSchema = z.object({
  name: nonEmpty(120),
  code: z.string().trim().max(40).optional(),
  activity: nonEmpty(120),
  city: nonEmpty(80),
  taxOffice: nonEmpty(120),
  address: z.string().trim().max(180).optional(),
  isPrimary: z.boolean().default(false),
});

export const membershipInviteSchema = z.object({
  phone: cameroonPhoneSchema,
  fullName: nonEmpty(120),
  role: z.enum(["OWNER", "ACCOUNTANT", "CASHIER"]),
});

export const manualObligationSchema = z.object({
  establishmentId: nonEmpty(80),
  taxType: z.enum([
    "IGS",
    "REEL_MENSUEL",
    "DSF_ANNUELLE",
    "PATENTE",
    "TAXE_COMMUNALE",
    "AUTRE",
  ]),
  titleFr: nonEmpty(120),
  titleEn: z.string().trim().max(120).optional(),
  periodLabel: nonEmpty(60),
  fiscalYear: z.number().int().min(2020).max(2100),
  dueDate: isoDate,
  estimatedAmount: z.number().int().min(0).max(10_000_000_000),
  notes: z.string().trim().max(500).optional(),
});

export const reminderPreferencesSchema = z.object({
  sms: z.boolean(),
  push: z.boolean(),
  whatsapp: z.boolean(),
  email: z.boolean(),
  whatsappPhone: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? normalizeCameroonPhone(v) : undefined))
    .refine((v) => !v || CAMEROON_MOBILE_REGEX.test(v), {
      message: "Numéro WhatsApp camerounais invalide.",
    }),
  quietHoursStart: z.string().trim().max(5).optional(),
  quietHoursEnd: z.string().trim().max(5).optional(),
});

export const suspendUserSchema = z.object({
  userId: nonEmpty(80),
  status: z.enum(["active", "suspended"]),
  reason: z.string().trim().max(300).optional(),
});

export const broadcastSchema = z.object({
  title: nonEmpty(120),
  body: nonEmpty(1000),
  channels: z.array(z.enum(["in_app", "sms", "push", "email"])).min(1),
  target: z.object({
    scope: z.enum(["all", "regime", "city", "status"]),
    regime: regimeSchema.optional(),
    city: z.string().trim().max(80).optional(),
    status: z.enum(["active", "suspended"]).optional(),
  }),
});

export type OtpRequestInput = z.infer<typeof otpRequestSchema>;
export type OtpLoginVerifyInput = z.infer<typeof otpLoginVerifySchema>;
export type OtpRegisterVerifyInput = z.infer<typeof otpRegisterVerifySchema>;
export type MerchantProfileInput = z.input<typeof merchantProfileSchema>;
export type EstablishmentInput = z.infer<typeof establishmentSchema>;
export type MembershipInviteInput = z.infer<typeof membershipInviteSchema>;
export type ManualObligationInput = z.infer<typeof manualObligationSchema>;
export type ReminderPreferencesInput = z.infer<typeof reminderPreferencesSchema>;
export type SuspendUserInput = z.infer<typeof suspendUserSchema>;
export type BroadcastInput = z.infer<typeof broadcastSchema>;

/** Résultat uniforme des Server Actions, consommé par les formulaires. */
export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; errors: Record<string, string[]>; message: string };

export function zodToActionResult(error: z.ZodError): ActionResult<never> {
  const errors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    errors[key] = [...(errors[key] ?? []), issue.message];
  }
  return { ok: false, errors, message: "Certains champs sont invalides." };
}
