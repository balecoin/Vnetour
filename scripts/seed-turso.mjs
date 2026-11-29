import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createClient } from "@libsql/client";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
if (!url) {
  console.error("Thieu TURSO_DATABASE_URL. Xem .env.example.");
  process.exit(1);
}

const tours = JSON.parse(readFileSync(join(root, "data/tours.json"), "utf-8"));
const schema = readFileSync(join(root, "schema.sql"), "utf-8");

const db = createClient({ url, authToken });

await db.executeMultiple(schema);
console.log(`Da tao bang tours. Nap ${tours.length} tour...`);

const upsert = `INSERT INTO tours
  (stt, name, destination, transport, duration, price, price_text, url, program_url, combo, image)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(stt) DO UPDATE SET
    name=excluded.name, destination=excluded.destination, transport=excluded.transport,
    duration=excluded.duration, price=excluded.price, price_text=excluded.price_text,
    url=excluded.url, program_url=excluded.program_url, combo=excluded.combo,
    image=excluded.image`;

const CHUNK = 25;
for (let i = 0; i < tours.length; i += CHUNK) {
  const chunk = tours.slice(i, i + CHUNK);
  await db.batch(
    chunk.map((t) => ({
      sql: upsert,
      args: [
        t.stt,
        t.name ?? "",
        t.destination ?? "",
        t.transport ?? "",
        t.duration ?? "",
        t.price ?? null,
        t.priceText ?? "",
        t.url ?? "",
        t.programUrl ?? null,
        t.combo ? 1 : 0,
        t.image ?? null,
      ],
    }))
  );
  console.log(`  ... ${Math.min(i + CHUNK, tours.length)}/${tours.length}`);
}

const check = await db.execute("SELECT COUNT(*) AS n FROM tours");
console.log(`Xong. Tong so tour trong Turso: ${check.rows[0].n}`);
