import { NextResponse } from "next/server";
import {
  STATE_COOKIE,
  appOrigin,
  isAuthConfigured,
} from "@/lib/auth";

export async function GET(req: Request) {
  if (!isAuthConfigured()) {
    return NextResponse.redirect(new URL("/login?error=config", req.url));
  }
  const state = crypto.randomUUID();
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: `${appOrigin(req)}/api/auth/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "online",
    prompt: "select_account",
  });
  const res = NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params}`
  );
  res.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 10 * 60,
  });
  return res;
}
