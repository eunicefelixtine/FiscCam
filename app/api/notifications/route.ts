import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { listUserNotifications } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const sessionCtx = await getCurrentSession();
  if (!sessionCtx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const notifications = await listUserNotifications(sessionCtx.user.id, 50);
  return NextResponse.json({ notifications });
}
