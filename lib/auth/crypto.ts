import { createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";

const DEFAULT_DEV_SECRET = "fiscam-dev-session-secret-change-in-prod";

function getSecret(): string {
  return process.env.AUTH_SECRET?.trim() || DEFAULT_DEV_SECRET;
}

export function generateOtpCode(): string {
  return String(randomInt(100_000, 1_000_000));
}

export function generateSalt(): string {
  return randomBytes(16).toString("hex");
}

export function hashOtp(code: string, salt: string): string {
  return scryptSync(code, salt, 32).toString("hex");
}

export function verifyOtpHash(code: string, salt: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashOtp(code, salt), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function generateSessionToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashSessionToken(token: string): string {
  return createHmac("sha256", getSecret()).update(token).digest("hex");
}

export function signCookieToken(token: string): string {
  const sig = createHmac("sha256", getSecret()).update(token).digest("hex");
  return `${token}.${sig}`;
}

export function verifyCookieToken(cookieValue: string): string | null {
  const dot = cookieValue.indexOf(".");
  if (dot <= 0) return null;
  const token = cookieValue.slice(0, dot);
  const sig = cookieValue.slice(dot + 1);
  if (!token || !sig) return null;
  const expectedSig = createHmac("sha256", getSecret()).update(token).digest("hex");
  const actualBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (actualBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(actualBuf, expectedBuf)) return null;
  return token;
}
