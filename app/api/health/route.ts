import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Sonde de disponibilité utilisée par Docker et la supervision (BF-44). */
export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "fiscam",
      version: process.env.APP_VERSION ?? "dev",
      timestamp: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
