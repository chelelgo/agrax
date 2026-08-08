import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search, MapPin, ChevronDown } from "lucide-react";
import {
  C, CardSkeleton, display, EmptyState, Eyebrow, ListingCard, MarketFooter,
  pillStyle, Reveal, SellerBand, cardStyle, serifItalic,
} from "@/components/market/market-ui";
import {
  CATEGORIES, COUNTIES, LOCATION_CARDS, TOTAL_LISTINGS, catMeta, listings, type CatKey,
} from "@/lib/market-listings";

type MarketSearch = { category: string; location: string; q: string; sort: string };

export const Route = createFileRoute("/marketplace/")({
  validateSearch: (s: Record<string, unknown>): MarketSearch => ({
    category: typeof s.category === "string" ? s.category : "",
    location: typeof s.location === "string" ? s.location : "",
    q: typeof s.q === "string" ? s.q : "",
    sort: typeof s.sort === "string" ? s.sort : "latest",
  }),
  head: () => ({
    meta: [
      { title: "Agrax Marketplace · Fresh produce from verified Kenyan farms" },
      { name: "description", content: "Buy milk, produce, livestock, seedlings and honey directly from Agrax-verified farms across Kenya. Every listing is backed by real farm production records." },
      { property: "og:title", content: "Agrax Marketplace · Fresh from verified farms" },
      { property: "og:description", content: "Browse verified farm listings across Kenya — dairy, crops, fruits, livestock, poultry, honey, seedlings and farm inputs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MarketplaceIndex,
});

const SORTS = [
  { key: "latest", label: "Latest first" },
  { key: "price-asc", label: "Price: Low to high" },
  { key: "price-desc", label: "Price: High to low" },
  { key: "views", label: "Most viewed" },
  { key: "verified", label: "Verified only" },
];

const selectStyle = {
  appearance: "none" as const,
  background: "transparent",
  border: "none",
  outline: "none",
  fontSize: 14,
  color: C.navy,
  fontWeight: 500,
  paddingRight: 20,
  cursor: "pointer",
};

function MarketplaceIndex() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/marketplace/" });

  const [input, setInput] = useState(search.q);
  const [query, setQuery] = useState(search.q);
  const [visible, setVisible] = useState(12);
  const [loading, setLoading] = useState(true);
  const [fade, setFade] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 450);
    return () => clearTimeout(t);
  }, []);

  // debounce search input (300ms)
  useEffect(() => {
    const t = setTimeout(() => setQuery(input), 300);
    return () => clearTimeout(t);
  }, [input]);

  // fade listings when filters change
  useEffect(() => {
    setFade(true);
    const t = setTimeout(() => setFade(false), 160);
    setVisible(12);
    return () => clearTimeout(t);
  }, [query, search.category, search.location, search.sort]);

  const setSearch = (patch: Partial<MarketSearch>) =>
    navigate({ search: (prev) => ({ ...prev, ...patch }), resetScroll: false });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = listings.filter((l) => {
      if (search.category && l.category !== search.category) return false;
      if (search.location && l.county !== search.location) return false;
      if (q && !(`${l.name} ${l.description} ${l.farm} ${l.tags.join(" ")}`.toLowerCase().includes(q))) return false;
      return true;
    });
    if (search.sort === "price-asc") out = [...out].sort((a, b) => a.price - b.price);
    else if (search.sort === "price-desc") out = [...out].sort((a, b) => b.price - a.price);
    else if (search.sort === "views") out = [...out].sort((a, b) => b.views - a.views);
    else if (search.sort === "verified") out = out.filter((l) => l.verified);
    else out = [...out].sort((a, b) => a.postedDaysAgo - b.postedDaysAgo);
    return out;
  }, [query, search.category, search.location, search.sort]);

  const featured = useMemo(() => listings.filter((l) => l.featured).slice(0, 4), []);
  const shown = filtered.slice(0, visible);

  const reset = () => {
    setInput("");
    navigate({ search: { category: "", location: "", q: "", sort: "latest" }, resetScroll: false });
  };

  return (
    <main>
      {/* ── 1. HERO ─────────────────────────────── */}
      <section style={{ background: C.cream, padding: "48px 5% 40px" }}>
        <div className="mx-auto grid max-w-[1240px] items-center gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div>
            <Eyebrow>Agrax Marketplace · Verified farms</Eyebrow>
            <h1 style={{ ...display, fontSize: "clamp(32px, 4vw, 52px)", color: C.navy, marginTop: 14, lineHeight: 1.05 }}>
              Fresh from verified farms.
            </h1>
            <div style={{ ...serifItalic, color: C.green, fontSize: 22, marginTop: 6 }}>Farm Smarter.</div>
            <p style={{ color: C.gray, fontSize: 16, maxWidth: 480, marginTop: 14 }}>
              Buy directly from Agrax-verified farms across Kenya. Every listing is backed by real production records.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#all-listings" style={pillStyle("green")}>Browse listings</a>
              <Link to="/marketplace/new" style={pillStyle("ghost")}>List your produce →</Link>
            </div>
          </div>

          <div className="relative hidden lg:block" style={{ height: 240 }}>
            <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }} aria-hidden>
              <line x1="22%" y1="26%" x2="62%" y2="52%" stroke={C.green} strokeWidth="1" strokeDasharray="4 5" />
              <line x1="62%" y1="52%" x2="34%" y2="82%" stroke={C.green} strokeWidth="1" strokeDasharray="4 5" />
            </svg>
            <FloatCard style={{ top: 0, left: 0, transform: "rotate(-2.5deg)" }}>
              <div style={{ ...display, color: C.green, fontSize: 26 }}>847</div>
              <div style={{ color: C.gray, fontSize: 12 }}>Active listings</div>
            </FloatCard>
            <FloatCard style={{ top: 84, right: 0, transform: "rotate(2deg)" }}>
              <div style={{ color: C.navy, fontSize: 14, fontWeight: 600 }}>
                <span style={{ color: C.green }}>✓</span> Verified farms only
              </div>
            </FloatCard>
            <FloatCard style={{ bottom: 0, left: "12%", transform: "rotate(-1.5deg)" }}>
              <div style={{ color: C.gray, fontSize: 13, fontWeight: 500 }}>🇰🇪 Kenya → East Africa</div>
            </FloatCard>
          </div>
        </div>
      </section>

      {/* ── 2. CATEGORY ROW ─────────────────────── */}
      <section style={{ padding: "0 5% 20px" }}>
        <div className="mx-auto max-w-[1240px]">
          <div className="agrax-noscroll flex gap-2 overflow-x-auto pb-1">
            <CatPill active={!search.category} onClick={() => setSearch({ category: "" })}>All categories</CatPill>
            {CATEGORIES.map((c) => (
              <CatPill key={c.key} active={search.category === c.key} onClick={() => setSearch({ category: c.key })}>
                {c.emoji} {c.label}
              </CatPill>
            ))}
          </div>
        </div>
      </section>

      {/* ── 3. SEARCH BAR ───────────────────────── */}
      <section style={{ padding: "0 5% 28px" }}>
        <div className="mx-auto max-w-[1240px]">
          <div style={{ ...cardStyle, padding: "16px 20px" }} className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Search size={17} color={C.green} />
              <input
                value={input}
                onChange={(e) => { setInput(e.target.value); setSearch({ q: e.target.value }); }}
                placeholder="Search produce, livestock, seedlings..."
                style={{ border: "none", outline: "none", background: "transparent", fontSize: 14, width: "100%", color: C.navy }}
              />
            </div>
            <div className="hidden md:block" style={{ width: 1, height: 28, background: C.border }} />
            <div className="flex items-center gap-2">
              <MapPin size={16} color={C.navy} />
              <div className="relative flex items-center">
                <select value={search.location} onChange={(e) => setSearch({ location: e.target.value })} style={selectStyle}>
                  <option value="">All Kenya</option>
                  {COUNTIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <ChevronDown size={14} color={C.gray} style={{ position: "absolute", right: 0, pointerEvents: "none" }} />
              </div>
            </div>
            <div className="hidden md:block" style={{ width: 1, height: 28, background: C.border }} />
            <div className="relative flex items-center">
              <select value={search.sort} onChange={(e) => setSearch({ sort: e.target.value })} style={selectStyle}>
                {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
              <ChevronDown size={14} color={C.gray} style={{ position: "absolute", right: 0, pointerEvents: "none" }} />
            </div>
            <a href="#all-listings" style={{ ...pillStyle("green"), width: "100%", maxWidth: 140 }} className="md:w-auto">
              Search
            </a>
          </div>
        </div>
      </section>

      {/* ── 4. TRUST BAR ────────────────────────── */}
      <section style={{ background: "#fff", borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`, padding: "12px 5%" }}>
        <div className="mx-auto flex max-w-[1240px] flex-col items-center gap-3 sm:flex-row sm:justify-center sm:gap-0">
          {[
            ["✅", "Verified sellers only — every listing from an active Agrax subscriber"],
            ["📦", "Production records attached — real farm data behind every listing"],
            ["🤝", "Direct farm to buyer — no middlemen"],
          ].map(([icon, text], i) => (
            <div key={text} className="flex items-center gap-2 sm:px-5" style={{ borderLeft: i > 0 ? `1px solid ${C.border}` : undefined }}>
              <span style={{ fontSize: 14 }} aria-hidden>{icon}</span>
              <span style={{ fontSize: 13, color: C.navy, fontWeight: 500 }}>{text}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── 5. FEATURED ─────────────────────────── */}
      <section style={{ padding: "56px 5% 8px" }}>
        <div className="mx-auto max-w-[1240px]">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
            <div className="min-w-0">
              <Eyebrow>Featured listings</Eyebrow>
              <h2 style={{ ...display, fontSize: 28, color: C.navy, marginTop: 10 }}>Top produce from verified farms.</h2>
            </div>
            <a href="#all-listings" style={{ color: C.green, fontSize: 14, fontWeight: 600 }}>View all →</a>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
              : featured.map((l, i) => (
                  <Reveal key={l.id} delay={i * 0.06}><ListingCard l={l} /></Reveal>
                ))}
          </div>
        </div>
      </section>

      {/* ── 6. LOCATIONS ────────────────────────── */}
      <section style={{ padding: "56px 5% 8px" }}>
        <div className="mx-auto max-w-[1240px]">
          <Eyebrow>Browse by location</Eyebrow>
          <h2 style={{ ...display, fontSize: 28, color: C.navy, marginTop: 10 }}>Find farms near you.</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {LOCATION_CARDS.map((loc, i) => (
              <Reveal key={loc.county} delay={i * 0.04}>
                <LocationCard
                  emoji={loc.emoji}
                  label={loc.label ?? loc.county}
                  count={loc.count}
                  onClick={() => { setSearch({ location: loc.county }); }}
                />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── 7. ALL LISTINGS ─────────────────────── */}
      <section id="all-listings" style={{ padding: "56px 5% 64px", scrollMarginTop: 90 }}>
        <div className="mx-auto max-w-[1240px]">
          <Eyebrow>All listings</Eyebrow>
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
            <div style={{ color: C.gray, fontSize: 13 }} className="min-w-0">
              Showing {Math.min(shown.length, filtered.length)} of {TOTAL_LISTINGS} listings
              {search.category ? ` · ${catMeta(search.category as CatKey).label}` : ""}
              {search.location ? ` · ${search.location}` : ""}
            </div>
            <div className="relative flex shrink-0 items-center" style={{ ...cardStyle, boxShadow: "none", padding: "8px 14px" }}>
              <select value={search.sort} onChange={(e) => setSearch({ sort: e.target.value })} style={{ ...selectStyle, fontSize: 13 }}>
                {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
              <ChevronDown size={14} color={C.gray} style={{ position: "absolute", right: 10, pointerEvents: "none" }} />
            </div>
          </div>

          <div
            className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            style={{ opacity: fade ? 0 : 1, transition: "opacity .16s ease" }}
          >
            {loading
              ? Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)
              : shown.map((l, i) => (
                  <Reveal key={l.id} delay={(i % 12) * 0.05}>
                    <ListingCard l={l} showFeatured={false} />
                  </Reveal>
                ))}
          </div>

          {!loading && filtered.length === 0 && (
            <div className="mt-6"><EmptyState onReset={reset} /></div>
          )}

          {!loading && visible < filtered.length && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setVisible((v) => v + 12)}
                style={{ ...pillStyle("ghost"), width: "100%", maxWidth: 240 }}
              >
                Load more listings →
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ── 8. SELLER CTA BAND ──────────────────── */}
      <SellerBand />
    </main>
  );
}

function FloatCard({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ ...cardStyle, position: "absolute", padding: "14px 18px", minWidth: 170, ...style }}>
      {children}
    </div>
  );
}

function CatPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        flexShrink: 0,
        background: active ? C.green : "#fff",
        color: active ? "#fff" : C.navy,
        border: `1px solid ${active || hover ? C.green : C.border}`,
        borderRadius: 999,
        padding: "10px 18px",
        fontSize: 13,
        fontWeight: active || hover ? 700 : 500,
        cursor: "pointer",
        transition: "background .15s ease, color .15s ease, border-color .15s ease",
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </button>
  );
}

function LocationCard({ emoji, label, count, onClick }: { emoji: string; label: string; count: number; onClick: () => void }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        position: "relative",
        height: 160,
        width: "100%",
        borderRadius: 16,
        border: `1px solid ${C.border}`,
        background: C.cream,
        overflow: "hidden",
        cursor: "pointer",
        transform: hover ? "scale(1.02)" : "none",
        transition: "transform .2s ease",
        textAlign: "left",
      }}
    >
      <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 54, opacity: 0.9 }} aria-hidden>
        {emoji}
      </span>
      <span
        style={{
          position: "absolute", inset: "auto 0 0 0", height: 88,
          background: "linear-gradient(to top, rgba(11,45,78,0.85), rgba(11,45,78,0))",
        }}
      />
      <span style={{ position: "absolute", left: 14, bottom: 14 }}>
        <span style={{ display: "block", color: "#fff", fontWeight: 700, fontSize: 16 }}>{label}</span>
        <span style={{ display: "block", color: "#fff", opacity: 0.7, fontSize: 12 }}>{count} listings</span>
      </span>
    </button>
  );
}
