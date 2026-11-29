import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tìm tour VNExpress Tour",
  description: "Tìm kiếm 275 tour VNExpress Tour theo điểm đến, thời gian, giá — dữ liệu 29/11/2026.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
