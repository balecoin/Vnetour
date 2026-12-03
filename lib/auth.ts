// Xác thực admin bằng Google OAuth — chỉ 1 email admin được phép vào /admin.
// Session là cookie httpOnly chứa payload ký HMAC-SHA256 bằng AUTH_SECRET
// (hoặc GOOGLE_CLIENT_SECRET nếu chưa đặt AUTH_SECRET). Không dùng thư viện ngoài.

export const ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL ?? "balv.th@gmail.com"
).toLowerCase();

export const SESSION_COOKIE = "vnetour_admin";
export const STATE_COOKIE = "vnetour_oauth_state";

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 ngày

export type AdminSession = {
  email: string;
  name: string;
  picture: string | null;
  exp: number; // unix seconds
};

function getSecret(): string {
  return process.env.AUTH_SECRET ?? process.env.GOOGLE_CLIENT_SECRET ?? "";
}

function base64UrlEncode(data: string | ArrayBuffer): string {
  const bytes =
    typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecodeToString(data: string): string {
  const bin = atob(data.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function hmac(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );
  return base64UrlEncode(sig);
}

export function isAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      getSecret()
  );
}

export async function createSessionToken(
  user: Omit<AdminSession, "exp">
): Promise<string> {
  const session: AdminSession = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payload = base64UrlEncode(JSON.stringify(session));
  return `${payload}.${await hmac(payload)}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<AdminSession | null> {
  if (!token || !getSecret()) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = await hmac(payload);
  if (sig !== expected) return null;
  try {
    const session = JSON.parse(base64UrlDecodeToString(payload)) as AdminSession;
    if (session.email?.toLowerCase() !== ADMIN_EMAIL) return null;
    if (!session.exp || session.exp < Math.floor(Date.now() / 1000)) return null;
    return session;
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export function appOrigin(req: Request): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin;
}
