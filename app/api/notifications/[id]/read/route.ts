import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { markNotificationRead } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sessionCtx = await getCurrentSession();
  if (!sessionCtx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await markNotificationRead(sessionCtx.user.id, id);
  return NextResponse.json({ ok: true });
}
