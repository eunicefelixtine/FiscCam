"use server";

import { revalidatePath } from "next/cache";
import {
  clearSessionCookie,
  getActiveTokenHash,
  setSessionCookie,
} from "@/lib/auth/session";
import {
  loginDemoAccount,
  requestOtpChallenge,
  revokeSession,
  switchSessionEstablishment,
  verifyLoginOtpAndCreateSession,
  verifyRegisterOtpAndCreateSession,
} from "@/lib/store/repository";
import {
  otpLoginVerifySchema,
  otpRegisterVerifySchema,
  otpRequestSchema,
  zodToActionResult,
  type ActionResult,
} from "@/lib/validation";

function fail(message: string): ActionResult<never> {
  return { ok: false, errors: {}, message };
}

export async function requestLoginOtpAction(input: unknown): Promise<
  ActionResult<{
    phone: string;
    expiresAt: string;
    sandboxCode?: string;
  }>
> {
  const parsed = otpRequestSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const result = await requestOtpChallenge(parsed.data.phone, "login");
    return {
      ok: true,
      data: {
        phone: parsed.data.phone,
        expiresAt: result.expiresAt,
        sandboxCode: result.sandboxCode,
      },
    };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Envoi OTP impossible.");
  }
}

export async function requestRegisterOtpAction(input: unknown): Promise<
  ActionResult<{
    phone: string;
    expiresAt: string;
    sandboxCode?: string;
  }>
> {
  const parsed = otpRequestSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const result = await requestOtpChallenge(parsed.data.phone, "register");
    return {
      ok: true,
      data: {
        phone: parsed.data.phone,
        expiresAt: result.expiresAt,
        sandboxCode: result.sandboxCode,
      },
    };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Envoi OTP impossible.");
  }
}

export async function verifyLoginOtpAction(input: unknown): Promise<
  ActionResult<{
    userId: string;
    role: string;
  }>
> {
  const parsed = otpLoginVerifySchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const result = await verifyLoginOtpAndCreateSession(parsed.data);
    await setSessionCookie(result.rawToken);
    revalidatePath("/", "layout");
    return {
      ok: true,
      data: {
        userId: result.user.id,
        role: result.user.role,
      },
    };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Vérification OTP impossible.");
  }
}

export async function verifyRegisterOtpAction(input: unknown): Promise<
  ActionResult<{
    userId: string;
    role: string;
    merchantId: string;
  }>
> {
  const parsed = otpRegisterVerifySchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const result = await verifyRegisterOtpAndCreateSession(parsed.data);
    await setSessionCookie(result.rawToken);
    revalidatePath("/", "layout");
    return {
      ok: true,
      data: {
        userId: result.user.id,
        role: result.user.role,
        merchantId: result.merchant.id,
      },
    };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Inscription impossible.");
  }
}

export async function demoSwitchAction(
  userId: string,
): Promise<ActionResult<{ userId: string; role: string }>> {
  try {
    const result = await loginDemoAccount(userId);
    await setSessionCookie(result.rawToken);
    revalidatePath("/", "layout");
    return { ok: true, data: { userId: result.user.id, role: result.user.role } };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Connexion démo impossible.");
  }
}

export async function logoutAction(): Promise<ActionResult> {
  try {
    const { tokenHash } = await clearSessionCookie();
    if (tokenHash) {
      await revokeSession(tokenHash);
    }
    revalidatePath("/", "layout");
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Déconnexion impossible.");
  }
}

export async function switchEstablishmentAction(
  establishmentId: string,
): Promise<ActionResult> {
  try {
    const tokenHash = await getActiveTokenHash();
    if (tokenHash) {
      await switchSessionEstablishment(tokenHash, establishmentId);
      revalidatePath("/", "layout");
    }
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Changement d'établissement impossible.",
    );
  }
}
