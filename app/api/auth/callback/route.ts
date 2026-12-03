import { NextResponse } from "next/server";
import {
  ADMIN_EMAIL,
  SESSION_COOKIE,
  STATE_COOKIE,
  appOrigin,
  createSessionToken,
  isAuthConfigured,
  sessionCookieOptions,
} from "@/lib/auth";

function fail(req: Request, error: string) {
  const res = NextResponse.redirect(new URL(`/login?error=${error}`, req.url));
  res.cookies.delete(STATE_COOKIE);
  return res;
}

export async function GET(req: Request) {
  if (!isAuthConfigured()) return fail(req, "config");

  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = req.headers
    .get("cookie")
    ?.match(new RegExp(`${STATE_COOKIE}=([^;]+)`))?.[1];

  if (!code || !state || state !== cookieState) return fail(req, "state");

  // Đổi code lấy access token.
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: `${appOrigin(req)}/api/auth/callback`,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) return fail(req, "auth");
  const token = await tokenRes.json();

  // Lấy thông tin tài khoản Google.
  const userRes = await fetch(
    "https://openidconnect.googleapis.com/v1/userinfo",
    { headers: { Authorization: `Bearer ${token.access_token}` } }
  );
  if (!userRes.ok) return fail(req, "auth");
  const user = await userRes.json();

  // Chỉ admin mới được vào.
  if (
    user.email_verified !== true ||
    String(user.email ?? "").toLowerCase() !== ADMIN_EMAIL
  ) {
    return fail(req, "forbidden");
  }

  const sessionToken = await createSessionToken({
    email: ADMIN_EMAIL,
    name: String(user.name ?? ADMIN_EMAIL),
    picture: user.picture ? String(user.picture) : null,
  });

  const res = NextResponse.redirect(new URL("/admin", req.url));
  res.cookies.set(SESSION_COOKIE, sessionToken, sessionCookieOptions());
  res.cookies.delete(STATE_COOKIE);
  return res;
}
