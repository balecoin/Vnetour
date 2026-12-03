import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { loadTours } from "@/lib/tours";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const cookieStore = await cookies();
  const session = await verifySessionToken(
    cookieStore.get(SESSION_COOKIE)?.value
  );
  if (!session) redirect("/login");

  const { tours, source } = await loadTours();
  const priced = tours.filter((t) => t.price !== null).length;
  const combos = tours.filter((t) => t.combo).length;
  const destinations = new Set(tours.map((t) => t.destination).filter(Boolean))
    .size;

  return (
    <main className="container">
      <div className="admin-head">
        <div className="admin-user">
          {session.picture && (
            <img
              className="admin-avatar"
              src={session.picture}
              alt={session.name}
            />
          )}
          <div>
            <h1>Trang quản trị</h1>
            <p className="admin-email">
              {session.name} — {session.email}
            </p>
          </div>
        </div>
        <form action="/api/auth/logout" method="post">
          <button type="submit" className="reset">
            Đăng xuất
          </button>
        </form>
      </div>

      <section className="admin-stats">
        <div className="stat-card">
          <p className="stat-num">{tours.length}</p>
          <p className="stat-label">Tổng số tour</p>
        </div>
        <div className="stat-card">
          <p className="stat-num">{priced}</p>
          <p className="stat-label">Tour có giá</p>
        </div>
        <div className="stat-card">
          <p className="stat-num">{combos}</p>
          <p className="stat-label">Combo</p>
        </div>
        <div className="stat-card">
          <p className="stat-num">{destinations}</p>
          <p className="stat-label">Điểm đến</p>
        </div>
      </section>

      <section className="admin-panel">
        <h2>Thông tin hệ thống</h2>
        <dl className="modal-info">
          <div>
            <dt>Nguồn dữ liệu</dt>
            <dd>{source === "turso" ? "Turso" : "File kèm theo (data/tours.json)"}</dd>
          </div>
          <div>
            <dt>Dữ liệu tour</dt>
            <dd>29/11/2026 — vnexpresstour.com</dd>
          </div>
          <div>
            <dt>Đăng nhập</dt>
            <dd>Google OAuth — chỉ admin {session.email}</dd>
          </div>
        </dl>
        <div className="actions modal-actions">
          <a className="icon-btn" href="/" title="Về trang tìm tour" aria-label="Về trang tìm tour">
            ←
          </a>
        </div>
        <p className="login-note">
          Khu vực quản trị hiện có thống kê tổng quan. Thêm / sửa tour sẽ làm ở
          các bước tiếp theo khi bạn cần.
        </p>
      </section>
    </main>
  );
}
