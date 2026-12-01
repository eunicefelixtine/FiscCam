import { NextResponse } from "next/server";
import { getSupervisionMetrics } from "@/lib/store/repository";
import { supervisionToCsv } from "@/lib/domain/supervision";

export const dynamic = "force-dynamic";

/**
 * Export CSV du tableau de supervision (BF-44).
 * Le BOM UTF-8 garantit l'ouverture correcte dans Excel.
 */
export async function GET() {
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
