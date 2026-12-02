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

// DB cu tao truoc khi them cot chi tiet -> ALTER TABLE cho tung cot bi thieu.
const extraColumns = [
  ["code", "TEXT"],
  ["intro", "TEXT"],
  ["itinerary", "TEXT"],
  ["notes", "TEXT"],
];
let existing = new Set();
try {
  const info = await db.execute("PRAGMA table_info(tours)");
  existing = new Set(info.rows.map((r) => String(r.name)));
} catch (err) {
  console.warn("Khong doc duoc danh sach cot, bo qua buoc ALTER TABLE:", err.message);
}
for (const [name, type] of extraColumns) {
  if (existing.has(name)) continue;
  try {
    await db.execute(`ALTER TABLE tours ADD COLUMN ${name} ${type}`);
    console.log(`  + them cot moi: ${name} ${type}`);
  } catch (err) {
    console.error(`  ! khong them duoc cot ${name}:`, err.message);
  }
}

const upsert = `INSERT INTO tours
  (stt, name, destination, transport, duration, price, price_text, url, program_url, combo, image, code, intro, itinerary, notes)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(stt) DO UPDATE SET
    name=excluded.name, destination=excluded.destination, transport=excluded.transport,
    duration=excluded.duration, price=excluded.price, price_text=excluded.price_text,
    url=excluded.url, program_url=excluded.program_url, combo=excluded.combo,
    image=excluded.image, code=excluded.code, intro=excluded.intro,
    itinerary=excluded.itinerary, notes=excluded.notes`;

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
        t.code ?? null,
        t.intro ?? null,
        JSON.stringify(t.itinerary ?? []),
        JSON.stringify(t.notes ?? []),
      ],
    }))
  );
  console.log(`  ... ${Math.min(i + CHUNK, tours.length)}/${tours.length}`);
}

const check = await db.execute("SELECT COUNT(*) AS n FROM tours");
console.log(`Xong. Tong so tour trong Turso: ${check.rows[0].n}`);
