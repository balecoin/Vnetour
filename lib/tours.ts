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

function normalizeLocal(raw: unknown): Tour[] {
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
    code: typeof t.code === "string" && t.code ? t.code : null,
    intro: typeof t.intro === "string" && t.intro ? t.intro : null,
    itinerary: Array.isArray(t.itinerary)
      ? t.itinerary
          .filter((d) => d && typeof d.day === "string" && typeof d.text === "string")
          .map((d) => ({ day: d.day, text: d.text }))
      : [],
    notes: Array.isArray(t.notes) ? t.notes.filter((n) => typeof n === "string") : [],
  }));
}

/** Nếu có TURSO_DATABASE_URL thì đọc từ Turso, ngược lại dùng data/tours.json kèm theo. */
export async function loadTours(): Promise<ToursResult> {
  const db = getTursoClient();
  if (db) {
    const res = await db.execute(
      "SELECT stt, name, destination, transport, duration, price, price_text, url, program_url, combo, image FROM tours ORDER BY stt ASC"
    );
    const tours: Tour[] = res.rows.map((r) => ({
      stt: Number(r.stt),
      name: String(r.name ?? ""),
      destination: String(r.destination ?? ""),
      transport: String(r.transport ?? ""),
      duration: String(r.duration ?? ""),
      price: r.price === null || r.price === undefined ? null : Number(r.price),
      priceText: String(r.price_text ?? ""),
      url: String(r.url ?? ""),
      programUrl: r.program_url ? String(r.program_url) : null,
      combo: Number(r.combo ?? 0) === 1,
      image: r.image ? String(r.image) : null,
      // Chi tiết (mã tour, giới thiệu, lịch trình, lưu ý) chỉ có trong file local,
      // bảng Turso hiện chưa có các cột này.
      code: null,
      intro: null,
      itinerary: [],
      notes: [],
    }));
    return { tours, source: "turso", count: tours.length };
  }
  const tours = normalizeLocal(localTours);
  return { tours, source: "local", count: tours.length };
}
