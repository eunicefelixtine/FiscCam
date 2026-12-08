import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { hasPermission } from "@/lib/domain/accounts";
import { getSupervisionMetrics } from "@/lib/store/repository";
import { supervisionToCsv } from "@/lib/domain/supervision";

export const dynamic = "force-dynamic";

/**
 * Export CSV du tableau de supervision (BF-44).
 * Réservé à l'administrateur authentifié.
 */
export async function GET() {
  const sessionCtx = await getCurrentSession();
  if (!sessionCtx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(sessionCtx.effectiveRole, "admin.supervision")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const metrics = await getSupervisionMetrics();
  const csv = `\uFEFF${supervisionToCsv(metrics)}`;
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="fiscam-supervision-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
