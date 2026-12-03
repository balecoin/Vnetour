# Tìm tour VNExpress Tour

Webapp tìm kiếm 275 tour của VNExpress Tour (vnexpresstour.com), dữ liệu thu thập ngày
29/11/2026 — xem thêm trong Google Sheet “VNExpress Tour - Phan tich 29-11-2026”.

- Tìm theo tên tour (gõ không dấu cũng được, vd: `cuu trai cau`)
- Lọc theo điểm đến, thời gian, khoảng giá; chỉ hiện tour có giá; chỉ Combo
- Sắp xếp: giá tăng dần / giảm dần / tên A–Z
- Mỗi tour có link **Xem tour** và link **Tải chương trình** (Google Docs, khi có — 172/275 tour)

## Chạy local

```bash
npm install
npm run dev
```

Mở http://localhost:3000. Không cần Turso: webapp tự dùng dữ liệu kèm theo trong
`data/tours.json` (275 tour).

Build production:

```bash
npm run build
npm start
```

## Dùng Turso (tùy chọn)

1. Tạo database Turso (miễn phí) tại https://turso.tech — tạo xong sẽ có URL dạng
   `libsql://ten-db-username.turso.io` và token.
2. Copy `.env.example` thành `.env.local` và điền:
   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`
3. Nạp dữ liệu:

```bash
npm run seed
# tương đương: node scripts/seed-turso.mjs
```

Seed tạo bảng `tours` (xem `schema.sql`) và upsert đủ 275 dòng, gồm cả phần chi tiết
(`code`, `intro`, `itinerary`, `notes`) nên popup hiển thị đầy đủ như khi dùng file local.
Database đã tạo trước đó sẽ được `ALTER TABLE` bổ sung cột mới. Khi có env Turso,
API `/api/tours` sẽ đọc từ Turso thay vì file local.

## Deploy lên Vercel

1. Push code lên GitHub.
2. Vercel → Add New Project → Import repo GitHub.
3. Environment Variables: thêm `TURSO_DATABASE_URL` và `TURSO_AUTH_TOKEN`
   (bỏ trống cả hai vẫn chạy được, dùng dữ liệu local).
4. Deploy. Không cần cấu hình build gì thêm (`npm run build` mặc định).
5. Sau khi deploy, nếu dùng Turso thì chạy seed một lần ở máy local
   (đã trỏ `.env.local` tới Turso) để nạp dữ liệu.

## Cấu trúc

- `data/tours.json` — 275 tour (tên, điểm đến, phương tiện, thời gian, giá, link tour, link chương trình, combo)
- `app/page.tsx` — giao diện tìm kiếm (lọc phía client)
- `app/api/tours/route.ts` — API `GET /api/tours` trả `{tours, source, count}`
- `app/api/tours/[stt]/route.ts` — API `GET /api/tours/:stt` trả chi tiết 1 tour
- `lib/tours.ts` — đọc Turso nếu có env, ngược lại đọc file local (`loadTours()` cho danh sách, `loadTour(stt)` cho chi tiết)
- `lib/turso.ts` — client Turso (lazy, null khi chưa cấu hình)
- `scripts/seed-turso.mjs` — nạp dữ liệu vào Turso
- `schema.sql` — bảng `tours`

## Trang quản trị (/login, /admin)

Đăng nhập bằng Google, chỉ admin `balv.th@gmail.com` mới vào được `/admin`
(tài khoản Google khác bị từ chối). Cách cấu hình:

1. Google Cloud Console → APIs & Services → Credentials → Create OAuth client ID
   (Web application). Authorized redirect URI:
   - `http://localhost:3000/api/auth/callback` (chạy local)
   - `https://<miền của bạn>/api/auth/callback` (production)
2. Điền vào `.env.local` / Vercel Environment Variables:
   `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `AUTH_SECRET`
   (chuỗi ngẫu nhiên dài để ký cookie phiên), `ADMIN_EMAIL=balv.th@gmail.com`,
   và `NEXT_PUBLIC_APP_URL` = địa chỉ gốc của web khi deploy.
3. Mở `/login` → Đăng nhập bằng Google → chuyển tới `/admin`
   (thống kê tour, nguồn dữ liệu). Phiên đăng nhập giữ 7 ngày, đăng xuất ở /admin.

- `lib/auth.ts` — session cookie ký HMAC, kiểm tra đúng email admin
- `app/api/auth/google/route.ts` — bắt đầu đăng nhập Google
- `app/api/auth/callback/route.ts` — nhận kết quả từ Google, cấp phiên nếu đúng admin
- `app/api/auth/logout/route.ts` — đăng xuất
