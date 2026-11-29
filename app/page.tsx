"use client";

import { useEffect, useMemo, useState } from "react";
import type { Tour } from "@/lib/tours";

type SortKey = "price-asc" | "price-desc" | "name-asc";

function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function formatPrice(price: number | null): string {
  if (price === null || price === undefined) return "Liên hệ";
  return new Intl.NumberFormat("vi-VN").format(price) + " ₫";
}

function durationOrder(d: string): number {
  const m = d.match(/^(\d+)/);
  return m ? parseInt(m[1], 10) : 999;
}

export default function Home() {
  const [tours, setTours] = useState<Tour[]>([]);
  const [source, setSource] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [destination, setDestination] = useState("");
  const [duration, setDuration] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [onlyPriced, setOnlyPriced] = useState(false);
  const [onlyCombo, setOnlyCombo] = useState(false);
  const [sort, setSort] = useState<SortKey>("price-asc");

  useEffect(() => {
    fetch("/api/tours")
      .then((r) => r.json())
      .then((d) => {
        setTours(d.tours ?? []);
        setSource(d.source ?? "local");
        setLoading(false);
      })
      .catch(() => {
        setError("Không tải được danh sách tour. Thử tải lại trang.");
        setLoading(false);
      });
  }, []);

  const destinations = useMemo(
    () =>
      Array.from(new Set(tours.map((t) => t.destination).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b, "vi")
      ),
    [tours]
  );

  const durations = useMemo(
    () =>
      Array.from(new Set(tours.map((t) => t.duration).filter(Boolean))).sort(
        (a, b) => durationOrder(a) - durationOrder(b) || a.localeCompare(b)
      ),
    [tours]
  );

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    let list = tours.filter((t) => {
      if (q && !normalize(t.name).includes(q)) return false;
      if (destination && t.destination !== destination) return false;
      if (duration && t.duration !== duration) return false;
      if (onlyPriced && t.price === null) return false;
      if (onlyCombo && !t.combo) return false;
      if (minPrice !== "" && (t.price === null || t.price < Number(minPrice))) return false;
      if (maxPrice !== "" && (t.price === null || t.price > Number(maxPrice))) return false;
      return true;
    });
    list = [...list].sort((a, b) => {
      if (sort === "name-asc") return a.name.localeCompare(b.name, "vi");
      if (sort === "price-asc")
        return (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER);
      return (b.price ?? -1) - (a.price ?? -1);
    });
    return list;
  }, [tours, query, destination, duration, minPrice, maxPrice, onlyPriced, onlyCombo, sort]);

  function resetFilters() {
    setQuery("");
    setDestination("");
    setDuration("");
    setMinPrice("");
    setMaxPrice("");
    setOnlyPriced(false);
    setOnlyCombo(false);
    setSort("price-asc");
  }

  return (
    <main className="container">
      <header>
        <h1>Tìm tour VNExpress Tour</h1>
        <p className="subtitle">
          275 tour từ vnexpresstour.com — dữ liệu ngày 29/11/2026.{" "}
          {source === "turso" ? "Nguồn dữ liệu: Turso." : "Nguồn dữ liệu: file kèm theo."}
        </p>
      </header>

      <section className="filters">
        <input
          className="search"
          type="search"
          placeholder="Tìm tên tour... (gõ không dấu cũng được, vd: cuu trai cau)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="filter-row">
          <label>
            Điểm đến
            <select value={destination} onChange={(e) => setDestination(e.target.value)}>
              <option value="">Tất cả</option>
              {destinations.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label>
            Thời gian
            <select value={duration} onChange={(e) => setDuration(e.target.value)}>
              <option value="">Tất cả</option>
              {durations.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label>
            Giá từ (₫)
            <input
              type="number"
              min={0}
              placeholder="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
            />
          </label>
          <label>
            Giá đến (₫)
            <input
              type="number"
              min={0}
              placeholder="83.900.000"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
          </label>
          <label>
            Sắp xếp
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="price-asc">Giá tăng dần</option>
              <option value="price-desc">Giá giảm dần</option>
              <option value="name-asc">Tên A–Z</option>
            </select>
          </label>
        </div>
        <div className="filter-row">
          <label className="check">
            <input
              type="checkbox"
              checked={onlyPriced}
              onChange={(e) => setOnlyPriced(e.target.checked)}
            />
            Chỉ hiện tour có giá
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={onlyCombo}
              onChange={(e) => setOnlyCombo(e.target.checked)}
            />
            Chỉ Combo
          </label>
          <button type="button" className="reset" onClick={resetFilters}>
            Xóa bộ lọc
          </button>
        </div>
      </section>

      <p className="count" aria-live="polite">
        {loading
          ? "Đang tải danh sách tour..."
          : error
            ? error
            : `Tìm thấy ${filtered.length} / ${tours.length} tour`}
      </p>

      {!loading && !error && filtered.length === 0 && (
        <p className="empty">Không tìm thấy tour nào phù hợp. Thử nới rộng bộ lọc.</p>
      )}

      <section className="grid">
        {filtered.map((t) => (
          <article key={t.stt} className="card">
            <div className="badges">
              {t.combo && <span className="badge combo">COMBO</span>}
              {t.price === null && <span className="badge contact">Liên hệ báo giá</span>}
            </div>
            <h2>{t.name}</h2>
            <dl>
              <div>
                <dt>Điểm đến</dt>
                <dd>{t.destination || "—"}</dd>
              </div>
              <div>
                <dt>Thời gian</dt>
                <dd>{t.duration || "—"}</dd>
              </div>
              <div>
                <dt>Phương tiện</dt>
                <dd>{t.transport || "—"}</dd>
              </div>
            </dl>
            <p className="price">{formatPrice(t.price)}</p>
            <div className="actions">
              <a href={t.url} target="_blank" rel="noopener noreferrer">
                Xem tour →
              </a>
              {t.programUrl && (
                <a href={t.programUrl} target="_blank" rel="noopener noreferrer">
                  Tải chương trình ↓
                </a>
              )}
            </div>
          </article>
        ))}
      </section>

      <footer>
        Dữ liệu: vnexpresstour.com (29/11/2026) — Google Sheet “VNExpress Tour - Phan tich
        29-11-2026”. Giá trên web là giá hiển thị, liên hệ nhà tour để báo giá chính xác.
      </footer>
    </main>
  );
}
