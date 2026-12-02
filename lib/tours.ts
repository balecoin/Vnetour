import localTours from "../data/tours.json";
import { getTursoClient } from "./turso";

export type Tour = {
  stt: number;
  name: string;
  destination: string;
  transport: string;
  duration: string;
  price: number | null;
  priceText: string;
  url: string;
  programUrl: string | null;
  combo: boolean;
  image: string | null;
  code: string | null;
  intro: string | null;
  itinerary: { day: string; text: string }[];
  notes: string[];
};

export type ToursResult = {
  tours: Tour[];
  source: "turso" | "local";
  count: number;
};

/** Cot co ban — dung cho danh sach. */
const BASIC_COLUMNS =
  "stt, name, destination, transport, duration, price, price_text, url, program_url, combo, image";

/** Cot day du — them phan chi tiet (lich trinh ~2MB) chi dung khi mo popup. */
const DETAIL_COLUMNS = `${BASIC_COLUMNS}, code, intro, itinerary, notes`;

/** Parse JSON luu trong cot TEXT (itinerary, notes). */
function parseJsonArray<T>(raw: unknown): T[] {
  if (raw === null || raw === undefined) return [];
  if (Array.isArray(raw)) return raw as T[];
  if (typeof raw !== "string" || !raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function normalizeItinerary(raw: unknown): { day: string; text: string }[] {
  return parseJsonArray<{ day: string; text: string }>(raw)
    .filter((d) => d && typeof d.day === "string" && typeof d.text === "string")
    .map((d) => ({ day: d.day, text: d.text }));
}

function normalizeNotes(raw: unknown): string[] {
  return parseJsonArray<string>(raw).filter((n) => typeof n === "string");
}

/** Chuyen 1 dong cua bang `tours` (Turso) sang kieu Tour. */
function mapRow(row: Record<string, unknown>, withDetails: boolean): Tour {
  return {
    stt: Number(row.stt),
    name: String(row.name ?? ""),
    destination: String(row.destination ?? ""),
    transport: String(row.transport ?? ""),
    duration: String(row.duration ?? ""),
    price: row.price === null || row.price === undefined ? null : Number(row.price),
    priceText: String(row.price_text ?? ""),
    url: String(row.url ?? ""),
    programUrl: row.program_url ? String(row.program_url) : null,
    combo: Number(row.combo ?? 0) === 1,
    image: row.image ? String(row.image) : null,
    code: withDetails && row.code ? String(row.code) : null,
    intro: withDetails && row.intro ? String(row.intro) : null,
    itinerary: withDetails ? normalizeItinerary(row.itinerary) : [],
    notes: withDetails ? normalizeNotes(row.notes) : [],
  };
}

/** Chuyen tour trong data/tours.json sang kieu Tour. */
function normalizeLocal(raw: unknown, withDetails: boolean): Tour[] {
  const arr = raw as Tour[];
  return arr.map((t) => ({
    stt: t.stt,
    name: t.name ?? "",
    destination: t.destination ?? "",
    transport: t.transport ?? "",
    duration: t.duration ?? "",
    price: typeof t.price === "number" ? t.price : null,
    priceText: t.priceText ?? "",
    url: t.url ?? "",
    programUrl: t.programUrl ?? null,
    combo: Boolean(t.combo),
    image: typeof t.image === "string" && t.image ? t.image : null,
    code: withDetails && typeof t.code === "string" && t.code ? t.code : null,
    intro: withDetails && typeof t.intro === "string" && t.intro ? t.intro : null,
    itinerary: withDetails ? normalizeItinerary(t.itinerary) : [],
    notes: withDetails ? normalizeNotes(t.notes) : [],
  }));
}

/**
 * Danh sach tour (khong kem phan chi tiet nang ~2MB).
 * Neu co TURSO_DATABASE_URL thi doc tu Turso, nguoc lai dung data/tours.json kem theo.
 */
export async function loadTours(): Promise<ToursResult> {
  const db = getTursoClient();
  if (db) {
    const res = await db.execute(`SELECT ${BASIC_COLUMNS} FROM tours ORDER BY stt ASC`);
    const tours: Tour[] = res.rows.map((r) =>
      mapRow(r as Record<string, unknown>, false)
    );
    return { tours, source: "turso", count: tours.length };
  }
  const tours = normalizeLocal(localTours, false);
  return { tours, source: "local", count: tours.length };
}

/**
 * Chi tiet 1 tour (ma tour, gioi thieu, lich trinh tung ngay, luu y).
 * Turso: doc dung 1 dong bang WHERE stt = ? — khong ke ca bang ve.
 */
export async function loadTour(stt: number): Promise<Tour | null> {
  const db = getTursoClient();
  if (db) {
    const res = await db.execute(`SELECT ${DETAIL_COLUMNS} FROM tours WHERE stt = ?`, [
      stt,
    ]);
    if (res.rows.length === 0) return null;
    return mapRow(res.rows[0] as Record<string, unknown>, true);
  }
  const arr = localTours as Tour[];
  const found = arr.find((t) => t.stt === stt);
  return found ? normalizeLocal([found], true)[0] : null;
}
