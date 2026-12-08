import { z } from "zod";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date attendue au format AAAA-MM-JJ");

const nonEmpty = (max = 200) => z.string().trim().min(1).max(max);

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
    reelSimplifieRate: z.number().min(0).max(1),
    reelSimplifieMinimum: z.number().int().min(0).max(1_000_000_000),
    tvaRate: z.number().min(0).max(1),
    penalties: z.object({
      monthlyRate: z.number().min(0).max(1),
      maxRate: z.number().min(0).max(1),
      graceDays: z.number().int().min(0).max(365),
    }),
    deadlines: z.object({
      igsAnnual: z.object({ day: z.number().int().min(1).max(31), month: z.number().int().min(1).max(12) }),
      simplifiedQuarterly: z.object({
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
  proofKey: z.string().trim().max(500).optional(),
  proofName: z.string().trim().max(160).optional(),
  clientId: z.string().trim().max(80).optional(),
});

export const paymentUpdateSchema = z.object({
  amount: z.number().int().positive().max(10_000_000_000),
  date: isoDate,
  method: z.enum(["cash", "bank", "mobile_money"]),
  reference: z.string().trim().max(100).optional(),
  proofKey: z.string().trim().max(500).optional(),
  proofName: z.string().trim().max(160).optional(),
});

export const documentInputSchema = z.object({
  type: z.enum(["attestation", "patente", "declaration", "quittance", "other"]),
  name: nonEmpty(160),
  fileKey: nonEmpty(500),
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
