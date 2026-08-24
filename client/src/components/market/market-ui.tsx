import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Heart, MapPin, ShieldCheck, Star, Menu, X } from "lucide-react";
import agraxLogo from "@/assets/agrax-logo.jpg.asset.json";
import { catMeta, initials, KES, posted, type Listing } from "@/lib/market-listings";

/* ── Agrax brand tokens ─────────────────────────── */
export const C = {
  navy: "#0B2D4E",
  green: "#2E9B3F",
  gold: "#C8861A",
  cream: "#F5F0E8",
  white: "#FFFFFF",
  gray: "#6B7280",
  border: "#E5E7EB",
  greenPale: "#EAF4EC",
};

export const display: CSSProperties = {
  fontFamily: '"Sora", ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: "-0.035em",
};
export const serifItalic: CSSProperties = {
  fontFamily: '"Playfair Display", ui-serif, Georgia, serif',
  fontStyle: "italic",
  fontWeight: 600,
};

export const cardStyle: CSSProperties = {
  background: C.white,
  border: `1px solid ${C.border}`,
  borderRadius: 16,
  boxShadow: "0 4px 24px rgba(11,45,78,0.08)",
};

/* ── Small primitives ───────────────────────────── */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2" style={{ color: C.green }}>
      <span style={{ display: "inline-block", width: 22, height: 2, background: C.green }} />
      <span style={{ fontSize: 12, letterSpacing: "2px", fontWeight: 600, textTransform: "uppercase" }}>
        {children}
      </span>
    </div>
  );
}

type BtnTone = "navy" | "green" | "ghost" | "gold" | "white";
const toneStyle: Record<BtnTone, CSSProperties> = {
  navy: { background: C.navy, color: "#fff", border: `1px solid ${C.navy}` },
  green: { background: C.green, color: "#fff", border: `1px solid ${C.green}` },
  gold: { background: C.gold, color: "#fff", border: `1px solid ${C.gold}` },
  ghost: { background: "transparent", color: C.navy, border: `1px solid ${C.navy}` },
  white: { background: "transparent", color: "#fff", border: "1px solid rgba(255,255,255,0.6)" },
};

export function pillStyle(tone: BtnTone, size: "sm" | "md" | "lg" = "md"): CSSProperties {
  const pad = size === "sm" ? "8px 14px" : size === "lg" ? "14px 28px" : "11px 22px";
  const fs = size === "sm" ? 12 : size === "lg" ? 16 : 14;
  return {
    ...toneStyle[tone],
    borderRadius: 999,
    padding: pad,
    fontSize: fs,
    fontWeight: 600,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    cursor: "pointer",
    transition: "opacity .15s ease, transform .15s ease",
    lineHeight: 1.1,
    whiteSpace: "nowrap",
  };
}

export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) { setShown(true); io.disconnect(); break; }
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? "translateY(0)" : "translateY(20px)",
        transition: `opacity .5s ease ${delay}s, transform .5s ease ${delay}s`,
      }}
    >
      {children}
    </div>
  );
}

/* ── Saved listings (local state, persisted) ────── */
const SAVED_KEY = "agrax.market.saved.v1";
const SAVED_EVT = "agrax-market-saved";

function readSaved(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function useSaved() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    setIds(readSaved());
    const sync = () => setIds(readSaved());
    window.addEventListener(SAVED_EVT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SAVED_EVT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const toggle = (id: string) => {
    const next = readSaved().includes(id) ? readSaved().filter((x) => x !== id) : [...readSaved(), id];
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(SAVED_EVT));
  };
  return { saved: ids, isSaved: (id: string) => ids.includes(id), toggle };
}

/* ── Listing card ───────────────────────────────── */
export function ListingCard({ l, showFeatured = true }: { l: Listing; showFeatured?: boolean }) {
  const [hover, setHover] = useState(false);
  const { isSaved, toggle } = useSaved();
  const meta = catMeta(l.category);
  const saved = isSaved(l.id);

  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        ...cardStyle,
        overflow: "hidden",
        transform: hover ? "translateY(-3px)" : "none",
        borderColor: hover ? C.green : C.border,
        transition: "transform .2s ease, border-color .2s ease",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* image area */}
      <div
        style={{
          position: "relative",
          height: 200,
          background: `linear-gradient(150deg, ${C.greenPale}, ${C.cream})`,
          display: "grid",
          placeItems: "center",
          borderBottom: `1px solid ${C.border}`,
        }}
      >
        <span style={{ fontSize: 64, lineHeight: 1 }} aria-hidden>{meta.emoji}</span>
        <span
          style={{
            position: "absolute", top: 10, left: 10, background: "rgba(255,255,255,0.86)",
            backdropFilter: "blur(4px)", color: C.green, borderRadius: 999, fontSize: 11,
            fontWeight: 600, padding: "4px 10px", border: `1px solid ${C.border}`,
          }}
        >
          {meta.emoji} {meta.label}
        </span>
        {showFeatured && l.featured ? (
          <span
            style={{
              position: "absolute", top: 10, right: 10, background: C.gold, color: "#fff",
              borderRadius: 999, fontSize: 11, fontWeight: 700, padding: "4px 10px",
            }}
          >
            ⭐ Featured
          </span>
        ) : l.verified ? (
          <span
            style={{
              position: "absolute", top: 10, right: 10, background: C.green, color: "#fff",
              borderRadius: 999, fontSize: 11, fontWeight: 700, padding: "4px 10px",
            }}
          >
            ✓ Verified
          </span>
        ) : null}
        <button
          type="button"
          aria-label={saved ? "Remove from saved" : "Save listing"}
          onClick={() => toggle(l.id)}
          style={{
            position: "absolute", bottom: 10, left: 10, width: 32, height: 32, borderRadius: 999,
            background: "#fff", border: `1px solid ${C.border}`, display: "grid", placeItems: "center",
            opacity: hover || saved ? 1 : 0, transition: "opacity .2s ease", cursor: "pointer",
          }}
        >
          <Heart size={15} color={saved ? C.green : C.gray} fill={saved ? C.green : "none"} />
        </button>
      </div>

      {/* body */}
      <div style={{ padding: 16, display: "flex", flexDirection: "column", flex: 1 }}>
        <div className="flex min-w-0 items-center gap-2">
          <div
            style={{
              width: 32, height: 32, borderRadius: 999, background: C.green, color: "#fff",
              display: "grid", placeItems: "center", fontSize: 12, fontWeight: 700, flexShrink: 0,
            }}
          >
            {initials(l.farm)}
          </div>
          <div className="min-w-0">
            <div style={{ fontSize: 13, fontWeight: 600, color: C.navy }} className="truncate">{l.farm}</div>
            <div style={{ fontSize: 12, color: C.gray }} className="flex items-center gap-1 truncate">
              <MapPin size={11} /> {l.town}, {l.county}
            </div>
          </div>
        </div>

        <h3
          style={{ fontSize: 15, fontWeight: 700, color: C.navy, marginTop: 8, lineHeight: 1.3 }}
          className="line-clamp-2"
        >
          {l.name}
        </h3>

        <div className="mt-2 flex flex-wrap items-baseline gap-2">
          <span style={{ color: C.green, fontSize: 18, fontWeight: 700 }}>
            {KES(l.price)} / {l.unit}
          </span>
          {l.negotiable && (
            <span style={{ color: C.gray, fontSize: 12, fontStyle: "italic" }}>(Negotiable)</span>
          )}
        </div>

        <div style={{ fontSize: 12, color: C.gray, marginTop: 4 }}>{l.availability}</div>
        <div style={{ fontSize: 11, color: C.gray, marginTop: 2, textAlign: "right" }}>{posted(l.postedDaysAgo)}</div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <a href={`tel:+254700000000`} style={{ ...pillStyle("green", "sm"), width: "100%" }}>Contact seller</a>
          <Link to="/marketplace/$id" params={{ id: l.id }} style={{ ...pillStyle("ghost", "sm"), width: "100%" }}>
            View details
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ── Skeleton ───────────────────────────────────── */
export function CardSkeleton() {
  return (
    <div style={{ ...cardStyle, overflow: "hidden" }}>
      <div className="animate-pulse" style={{ height: 200, background: C.cream }} />
      <div className="animate-pulse space-y-3 p-4">
        <div style={{ height: 12, width: "55%", background: C.border, borderRadius: 6 }} />
        <div style={{ height: 14, width: "85%", background: C.border, borderRadius: 6 }} />
        <div style={{ height: 18, width: "45%", background: C.border, borderRadius: 6 }} />
        <div style={{ height: 32, background: C.border, borderRadius: 999 }} />
      </div>
    </div>
  );
}

/* ── Empty state ────────────────────────────────── */
export function EmptyState({ onReset }: { onReset?: () => void }) {
  return (
    <div style={{ ...cardStyle, padding: 48, textAlign: "center" }}>
      <div style={{ fontSize: 46 }} aria-hidden>🌿</div>
      <h3 style={{ ...display, fontSize: 22, color: C.navy, marginTop: 10 }}>No listings found in this category yet</h3>
      <p style={{ color: C.gray, fontSize: 14, marginTop: 6 }}>
        Try a different county or clear your filters — new produce is listed every day.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Link to="/marketplace/new" style={pillStyle("green")}>Be the first to list →</Link>
        {onReset && (
          <button type="button" onClick={onReset} style={pillStyle("ghost")}>Clear filters</button>
        )}
      </div>
    </div>
  );
}

/* ── Public marketplace nav + footer ────────────── */
export function MarketNav() {
  const [open, setOpen] = useState(false);
  const links = [
    { to: "/", label: "Home" },
    { to: "/modules", label: "Platform" },
    { to: "/marketplace", label: "Marketplace" },
  ];
  return (
    <nav
      className="sticky top-0 z-50"
      style={{
        background: "rgba(245,240,232,0.92)",
        backdropFilter: "blur(12px)",
        borderBottom: `1px solid ${C.border}`,
      }}
    >
      <div className="mx-auto flex max-w-[1240px] items-center justify-between px-[5%]" style={{ height: 76 }}>
        <Link to="/" className="flex items-center gap-2" aria-label="Agrax home">
          <img src={agraxLogo.url} alt="Agrax logo" style={{ height: 48, width: "auto" }} loading="lazy" />
        </Link>
        <div className="hidden items-center gap-7 md:flex">
          {links.map((l) => (
            <Link key={l.to} to={l.to} style={{ fontSize: 14, color: C.navy, fontWeight: 500 }}>
              {l.label}
            </Link>
          ))}
          <Link to="/auth" style={pillStyle("navy", "sm")}>Join waitlist</Link>
          <Link to="/marketplace/new" style={pillStyle("green", "sm")}>List your produce</Link>
        </div>
        <button type="button" className="md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">
          {open ? <X color={C.navy} /> : <Menu color={C.navy} />}
        </button>
      </div>
      {open && (
        <div className="md:hidden" style={{ borderTop: `1px solid ${C.border}`, background: C.cream, padding: "16px 5%" }}>
          <div className="flex flex-col gap-4">
            {links.map((l) => (
              <Link key={l.to} to={l.to} onClick={() => setOpen(false)} style={{ fontSize: 15, color: C.navy, fontWeight: 500 }}>
                {l.label}
              </Link>
            ))}
            <Link to="/marketplace/new" onClick={() => setOpen(false)} style={{ ...pillStyle("green", "sm"), width: "100%" }}>
              List your produce
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}

export function SellerBand() {
  return (
    <section style={{ background: `linear-gradient(135deg, ${C.green}, ${C.navy})`, padding: "72px 5%" }}>
      <div className="mx-auto max-w-[820px] text-center">
        <h2 style={{ ...serifItalic, fontStyle: "normal", fontSize: 32, color: "#fff", fontWeight: 700 }}>
          Have produce to sell?
        </h2>
        <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 16, marginTop: 12 }}>
          List your farm produce on the Agrax Marketplace and reach thousands of verified buyers across Kenya —
          for free as an Agrax subscriber.
        </p>
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/marketplace/new" style={{ ...pillStyle("gold", "lg"), width: "100%", maxWidth: 260 }}>
            List your produce →
          </Link>
          <Link to="/auth" style={{ ...pillStyle("white", "lg"), width: "100%", maxWidth: 260 }}>
            Become a subscriber
          </Link>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2" style={{ color: "rgba(255,255,255,0.5)", fontSize: 13 }}>
          <span>✓ Free for Agrax subscribers</span>
          <span>✓ Verified badge on all listings</span>
          <span>✓ Production records attached</span>
        </div>
      </div>
    </section>
  );
}

export function MarketFooter() {
  return (
    <footer style={{ background: C.navy, color: "rgba(255,255,255,0.7)", padding: "44px 5%" }}>
      <div className="mx-auto flex max-w-[1240px] flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <div>
          <div style={{ ...display, color: "#fff", fontSize: 20 }}>Agrax Marketplace</div>
          <div style={{ ...serifItalic, color: C.green, fontSize: 18 }}>Farm Smarter.</div>
        </div>
        <div className="flex flex-wrap items-center gap-5" style={{ fontSize: 13 }}>
          <Link to="/" style={{ color: "inherit" }}>Home</Link>
          <Link to="/modules" style={{ color: "inherit" }}>Platform</Link>
          <Link to="/marketplace" search={{ category: "", location: "", q: "", sort: "latest" }} style={{ color: "inherit" }}>Marketplace</Link>
          <Link to="/auth" style={{ color: "inherit" }}>Sign in</Link>
        </div>
      </div>
      <div className="mx-auto mt-6 max-w-[1240px] flex items-center gap-2" style={{ fontSize: 12, color: "rgba(255,255,255,0.45)" }}>
        <ShieldCheck size={14} color={C.green} /> Verified sellers only · © {new Date().getFullYear()} Agrax
      </div>
    </footer>
  );
}

export function RatingChip({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-1" style={{ fontSize: 12, color: C.gray }}>
      <Star size={12} color={C.gold} fill={C.gold} /> {rating.toFixed(1)}
    </span>
  );
}
