import { NextResponse } from "next/server";
import { dispatchRemindersForDate } from "@/lib/store/repository";
import { getCurrentSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * Endpoint cron sécurisé (BF-12, BF-13) pour déclencher les rappels J-7, J-3, J-1 et J+1.
 * Accepte un en-tête `Authorization: Bearer <CRON_SECRET>` ou une session ADMIN / OWNER.
 */
export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization")?.trim();
  const hasValidCronSecret = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  let merchantFilterId: string | undefined;
  if (!hasValidCronSecret) {
    const sessionCtx = await getCurrentSession();
    if (!sessionCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (sessionCtx.effectiveRole !== "ADMIN" && sessionCtx.effectiveRole !== "OWNER") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (sessionCtx.effectiveRole === "OWNER") {
      merchantFilterId = sessionCtx.merchant?.id;
    }
  }

  let asOfDate = new Date();
  try {
    const body = (await request.json()) as { asOfDate?: string };
    if (body?.asOfDate) {
      const parsed = new Date(`${body.asOfDate.slice(0, 10)}T12:00:00Z`);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json({ error: "Invalid asOfDate" }, { status: 400 });
      }
      asOfDate = parsed;
    }
  } catch {
    // Corps optionnel
  }

  const result = await dispatchRemindersForDate(asOfDate, merchantFilterId);
  return NextResponse.json({
    ok: true,
    asOfDate: result.asOfDate,
    candidatesCount: result.candidatesCount,
    sent: result.sent,
    failed: result.failed,
  });
}
