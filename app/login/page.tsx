import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_EMAIL,
  SESSION_COOKIE,
  isAuthConfigured,
  verifySessionToken,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  forbidden: "Tài khoản Google này không phải admin. Chỉ admin mới đăng nhập được.",
  config:
    "Chưa cấu hình Google OAuth (thiếu GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET). Xem hướng dẫn trong README.",
  state: "Phiên đăng nhập hết hạn hoặc không hợp lệ. Thử đăng nhập lại.",
  auth: "Đăng nhập Google thất bại. Thử lại sau.",
};

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.2-2.1 3.7-5.1 3.7-8.8z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5l-3.9 3C3.3 21.3 7.3 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-3.9-3C.5 8.2 0 10 0 12s.5 3.8 1.3 5.4l3.9-3z"
      />
      <path
        fill="#EA4335"
        d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l3.9 3c.9-2.8 3.6-4.9 6.8-4.9z"
      />
    </svg>
  );
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const cookieStore = await cookies();
  const session = await verifySessionToken(
    cookieStore.get(SESSION_COOKIE)?.value
  );
  if (session) redirect("/admin");

  const { error } = await searchParams;
  const errorText = error
    ? (ERRORS[error] ?? ERRORS.auth)
    : !isAuthConfigured()
      ? ERRORS.config
      : null;

  return (
    <main className="container">
      <div className="login-wrap">
        <div className="login-card">
          <h1>Đăng nhập quản trị</h1>
          <p className="login-sub">
            Trang này chỉ dành cho admin của VNExpress Tour.
            <br />
            Admin: <strong>{ADMIN_EMAIL}</strong>
          </p>
          {errorText && <p className="login-error">{errorText}</p>}
          <a className="google-btn" href="/api/auth/google">
            <GoogleIcon />
            Đăng nhập bằng Google
          </a>
          <p className="login-note">
            Tài khoản Google khác sẽ bị từ chối sau khi đăng nhập.
          </p>
          <a className="login-back" href="/">
            ← Về trang tìm tour
          </a>
        </div>
      </div>
    </main>
  );
}
