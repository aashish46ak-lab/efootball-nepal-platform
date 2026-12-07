import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "efn_admin_session";

export function getAdminCredentials() {
  return {
    email: (process.env.ADMIN_EMAIL || "efootballnepal87@gmail.com").trim().toLowerCase(),
    password: (process.env.ADMIN_PASSWORD || "efootballnepal87@gmail.com").trim(),
  };
}

function getSecret() {
  return process.env.ADMIN_SESSION_SECRET || "efootball-nepal-super-secret-signing-key-2026";
}

export function signAdminToken(email: string): string {
  const payload = JSON.stringify({
    email,
    role: "admin",
    iat: Date.now(),
  });
  const encoded = Buffer.from(payload).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAdminToken(token?: string | null): boolean {
  if (!token || !token.includes(".")) return false;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return false;
  const expectedSig = crypto.createHmac("sha256", getSecret()).update(encoded).digest("base64url");
  try {
    const validSig = crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
    if (!validSig) return false;
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    return parsed?.role === "admin" && parsed?.email === getAdminCredentials().email;
  } catch {
    return false;
  }
}

export async function isAuthenticatedAdmin(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}
