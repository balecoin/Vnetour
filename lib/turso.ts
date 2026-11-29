import { createClient, type Client } from "@libsql/client";

let client: Client | null | undefined;

/** Lazy Turso client. Trả về null khi chưa cấu hình env (dùng dữ liệu local). */
export function getTursoClient(): Client | null {
  if (client !== undefined) return client;
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url) {
    client = null;
    return null;
  }
  client = createClient({ url, authToken });
  return client;
}
