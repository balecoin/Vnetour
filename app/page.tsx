"use client";

import { useEffect, useMemo, useState } from "react";
import type { Tour } from "@/lib/tours";

type SortKey = "price-asc" | "price-desc" | "name-asc";

const PAGE_SIZE = 12;

function pageNumbers(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set<number>([1, 2, total - 1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) out.push("…");
    out.push(sorted[i]);
  }
  return out;
}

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

function IconInfo() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <line x1="12" y1="11" x2="12" y2="16.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="7.5" r="1.4" fill="currentColor" />
    </svg>
  );
}

function IconExternal() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M14 4h6v6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 4 10 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconDownload() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M12 3v11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="m6 10 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 21h16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const BANNERS = [
  {
    src: "/banner/banner-1.jpg",
    alt: "Vịnh Hạ Long lúc bình minh",
    caption: "Vịnh Hạ Long",
    sub: "Di sản thiên nhiên thế giới",
  },
  {
    src: "/banner/banner-2.jpg",
    alt: "Phố cổ Hội An lúc hoàng hôn với đèn lồng bên sông Hoài",
    caption: "Phố cổ Hội An",
    sub: "Đèn lồng rực rỡ bên sông Hoài",
  },
  {
    src: "/banner/banner-3.jpg",
    alt: "Ruộng bậc thang Sa Pa mùa lúa chín",
    caption: "Sa Pa",
    sub: "Ruộng bậc thang mùa lúa chín vàng",
  },
];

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
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Tour | null>(null);
  const [detailsCache, setDetailsCache] = useState<Record<number, Tour>>({});
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [slide, setSlide] = useState(0);

  // Banner TOP tự chuyển ảnh mỗi 5 giây.
  useEffect(() => {
    const id = setInterval(
      () => setSlide((s) => (s + 1) % BANNERS.length),
      5000
    );
    return () => clearInterval(id);
  }, []);

  // Mở popup và tải chi tiết (giới thiệu, lịch trình, lưu ý) khi chưa có trong bộ nhớ.
  // Lưu ý: tour trong danh sách không có chi tiết, nên khi mở lại tour đã tải
  // phải gộp dữ liệu đã lưu vào, nếu không popup sẽ trống.
  async function openTour(t: Tour) {
    const cached = detailsCache[t.stt];
    if (cached) {
      setSelected({ ...t, ...cached });
      return;
    }
    setSelected(t);
    setDetailsLoading(true);
    try {
      const r = await fetch(`/api/tours/${t.stt}`);
      const d = await r.json();
      if (d.tour) {
        setDetailsCache((c) => ({ ...c, [t.stt]: d.tour }));
        setSelected((prev) =>
          prev && prev.stt === t.stt ? { ...prev, ...d.tour } : prev
        );
      }
    } catch {
      // Lỗi tải chi tiết: popup vẫn mở với thông tin cơ bản và link gốc.
    } finally {
      setDetailsLoading(false);
    }
  }

  // Đóng popup bằng phím Esc, khóa cuộn trang nền khi popup mở.
  useEffect(() => {
    if (!selected) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [selected]);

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

  // Đổi bộ lọc / sắp xếp thì về trang 1.
  useEffect(() => {
    setPage(1);
  }, [query, destination, duration, minPrice, maxPrice, onlyPriced, onlyCombo, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageTours = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function goToPage(p: number) {
    setPage(Math.min(Math.max(1, p), totalPages));
    document.getElementById("list")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function isSectionHeading(line: string): boolean {
    return line.length <= 45 && line === line.toUpperCase() && /[A-ZÀ-Ỹ]/.test(line);
  }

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
        <section className="hero" aria-label="Ảnh du lịch nổi bật">
          {BANNERS.map((b, i) => (
            <img
              key={b.src}
              src={b.src}
              alt={b.alt}
              className={`hero-img${i === slide ? " active" : ""}`}
              loading={i === 0 ? "eager" : "lazy"}
            />
          ))}
          <div className="hero-overlay">
            <h1 id="top">Tìm tour VNExpress Tour</h1>
            <p className="hero-sub">
              275 tour từ vnexpresstour.com — dữ liệu ngày 29/11/2026.{" "}
              {source === "turso"
                ? "Nguồn dữ liệu: Turso."
                : "Nguồn dữ liệu: file kèm theo."}
            </p>
            <p className="hero-caption">
              {BANNERS[slide].caption} — {BANNERS[slide].sub}
            </p>
          </div>
          <button
            type="button"
            className="hero-nav prev"
            aria-label="Ảnh trước"
            onClick={() =>
              setSlide((s) => (s - 1 + BANNERS.length) % BANNERS.length)
            }
          >
            ‹
          </button>
          <button
            type="button"
            className="hero-nav next"
            aria-label="Ảnh sau"
            onClick={() => setSlide((s) => (s + 1) % BANNERS.length)}
          >
            ›
          </button>
          <div className="hero-dots">
            {BANNERS.map((b, i) => (
              <button
                key={b.src}
                type="button"
                className={`dot${i === slide ? " active" : ""}`}
                aria-label={`Xem ảnh ${b.caption}`}
                onClick={() => setSlide(i)}
              />
            ))}
          </div>
        </section>
      </header>

      <section className="filters" id="filters">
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
            : `Tìm thấy ${filtered.length} / ${tours.length} tour — Trang ${safePage}/${totalPages}`}
      </p>

      {!loading && !error && filtered.length === 0 && (
        <p className="empty">Không tìm thấy tour nào phù hợp. Thử nới rộng bộ lọc.</p>
      )}

      <section className="grid" id="list">
        {pageTours.map((t) => (
          <article key={t.stt} className="card">
            <div
              className="thumb"
              role="button"
              tabIndex={0}
              aria-label={`Xem chi tiết tour ${t.name}`}
              onClick={() => openTour(t)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") openTour(t);
              }}
            >
              <span className="thumb-fallback">{t.destination || "VNExpress Tour"}</span>
              {t.image && (
                <img
                  src={t.image}
                  alt={t.name}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}
            </div>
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
              <button
                type="button"
                className="icon-btn"
                aria-label={`Xem chi tiết tour ${t.name}`}
                title="Xem chi tiết"
                onClick={() => openTour(t)}
              >
                <IconInfo />
              </button>
              <a
                className="icon-btn"
                href={t.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Xem tour ${t.name} trên vnexpresstour.com`}
                title="Xem tour"
              >
                <IconExternal />
              </a>
              {t.programUrl && (
                <a
                  className="icon-btn"
                  href={t.programUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Tải chương trình tour ${t.name}`}
                  title="Tải chương trình"
                >
                  <IconDownload />
                </a>
              )}
            </div>
          </article>
        ))}
      </section>

      {!loading && !error && filtered.length > 0 && (
        <nav className="pagination" aria-label="Phân trang danh sách tour">
          <button
            type="button"
            className="page-btn"
            disabled={safePage <= 1}
            onClick={() => goToPage(safePage - 1)}
          >
            ← Trước
          </button>
          {pageNumbers(safePage, totalPages).map((p, i) =>
            p === "…" ? (
              <span key={`gap-${i}`} className="page-gap">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                className={`page-btn${p === safePage ? " active" : ""}`}
                aria-current={p === safePage ? "page" : undefined}
                onClick={() => goToPage(p)}
              >
                {p}
              </button>
            )
          )}
          <button
            type="button"
            className="page-btn"
            disabled={safePage >= totalPages}
            onClick={() => goToPage(safePage + 1)}
          >
            Sau →
          </button>
          <span className="page-info">
            Trang {safePage}/{totalPages} ·{" "}
            {filtered.length === 0
              ? "0"
              : `${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, filtered.length)}`}{" "}
            / {filtered.length} tour
          </span>
        </nav>
      )}

      <footer className="site-footer">
        <div className="footer-grid">
          <div className="footer-col footer-brand">
            <a href="#top" className="footer-logo">
              <img src="/icon.svg" alt="Logo VNExpress Tour" width={44} height={44} />
              <span>VNExpress Tour</span>
            </a>
            <p>
              Tìm kiếm 275 tour từ vnexpresstour.com theo điểm đến, thời gian và
              giá — dữ liệu cập nhật ngày 29/11/2026.
            </p>
            <p>
              Nguồn dữ liệu:{" "}
              {source === "turso" ? "Turso" : "file kèm theo (data/tours.json)"}
            </p>
          </div>

          <nav className="footer-col" aria-label="Khám phá">
            <h3>Khám phá</h3>
            <ul>
              <li>
                <a href="#filters">Tìm tour</a>
              </li>
              <li>
                <a href="#list">Danh sách tour</a>
              </li>
              <li>
                <a href="#top">Về đầu trang</a>
              </li>
              <li>
                <a href="/login">Đăng nhập quản trị</a>
              </li>
            </ul>
          </nav>

          <nav className="footer-col" aria-label="Thông tin và hỗ trợ">
            <h3>Thông tin &amp; hỗ trợ</h3>
            <ul>
              <li>
                <a
                  href="https://vnexpresstour.com"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Website nhà tour gốc
                </a>
              </li>
              <li>
                <a href="/admin">Trang quản trị</a>
              </li>
              <li>
                <a href="#list">Combo &amp; tour có giá</a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="footer-bottom">
          <p>
            © 2026 VNExpress Tour — Dữ liệu: vnexpresstour.com (29/11/2026),
            Google Sheet “VNExpress Tour - Phan tich 29-11-2026”.
          </p>
          <p>
            Giá trên web là giá hiển thị, liên hệ nhà tour để báo giá chính xác.
          </p>
        </div>
      </footer>

      {selected && (
        <div
          className="modal-overlay"
          role="presentation"
          onClick={() => setSelected(null)}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={selected.name}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              aria-label="Đóng"
              onClick={() => setSelected(null)}
            >
              ×
            </button>
            {selected.image && (
              <img className="modal-thumb" src={selected.image} alt={selected.name} />
            )}
            <div className="modal-body">
              <div className="badges">
                {selected.combo && <span className="badge combo">COMBO</span>}
                {selected.price === null && (
                  <span className="badge contact">Liên hệ báo giá</span>
                )}
              </div>
              <h2>{selected.name}</h2>
              <dl className="modal-info">
                {selected.code && (
                  <div>
                    <dt>Mã tour</dt>
                    <dd>{selected.code}</dd>
                  </div>
                )}
                <div>
                  <dt>Điểm đến</dt>
                  <dd>{selected.destination || "—"}</dd>
                </div>
                <div>
                  <dt>Thời gian</dt>
                  <dd>{selected.duration || "—"}</dd>
                </div>
                <div>
                  <dt>Phương tiện</dt>
                  <dd>{selected.transport || "—"}</dd>
                </div>
              </dl>
              <p className="price">{formatPrice(selected.price)}</p>

              {detailsLoading && (
                <p className="modal-text">Đang tải thông tin tour, lịch trình...</p>
              )}

              {selected.intro && (
                <section>
                  <h3>Giới thiệu</h3>
                  {selected.intro.split("\n").map((line, i) => (
                    <p key={i} className="modal-text">
                      {line}
                    </p>
                  ))}
                </section>
              )}

              {(selected.itinerary ?? []).length > 0 && (
                <section>
                  <h3>Lịch trình</h3>
                  {(selected.itinerary ?? []).map((d, i) => (
                    <details key={i} className="day" open={i === 0}>
                      <summary>{d.day}</summary>
                      {d.text.split("\n").map((line, j) => (
                        <p key={j} className="modal-text">
                          {line}
                        </p>
                      ))}
                    </details>
                  ))}
                </section>
              )}

              {(selected.notes ?? []).length > 0 && (
                <section>
                  <h3>Giá tour bao gồm &amp; lưu ý</h3>
                  <ul className="modal-notes">
                    {(selected.notes ?? []).map((n, i) =>
                      isSectionHeading(n) ? (
                        <li key={i} className="notes-heading">
                          {n}
                        </li>
                      ) : (
                        <li key={i}>{n}</li>
                      )
                    )}
                  </ul>
                </section>
              )}

              {(selected.itinerary ?? []).length === 0 &&
                !selected.intro &&
                !detailsLoading && (
                <p className="modal-text">
                  Chưa có lịch trình chi tiết cho tour này. Xem đầy đủ trên trang gốc của
                  nhà tour.
                </p>
              )}

              <div className="actions modal-actions">
                <a
                  className="icon-btn"
                  href={selected.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Xem tour ${selected.name} trên vnexpresstour.com`}
                  title="Xem tour trên vnexpresstour.com"
                >
                  <IconExternal />
                </a>
                {selected.programUrl && (
                  <a
                    className="icon-btn"
                    href={selected.programUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Tải chương trình tour ${selected.name}`}
                    title="Tải chương trình"
                  >
                    <IconDownload />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
