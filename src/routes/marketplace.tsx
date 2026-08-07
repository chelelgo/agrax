import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Search, ShoppingCart, Star, MapPin, ShieldCheck, Truck, Leaf, Minus, Plus,
  Trash2, MessageCircle, X, SlidersHorizontal, PackageCheck, PhoneCall, ChevronRight,
} from "lucide-react";
import agraxLogo from "@/assets/agrax-logo.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  products, categories, categoryMeta, counties, KES, WHATSAPP_NUMBER,
  type Category, type Product,
} from "@/lib/marketplace-data";
import { useCart, type DetailedLine } from "@/lib/cart-store";

export const Route = createFileRoute("/marketplace")({
  head: () => ({
    meta: [
      { title: "Agrax Marketplace · Buy Farm-Fresh Produce Direct in Kenya" },
      { name: "description", content: "Shop vegetables, fruit, dairy, honey, poultry, grains and seedlings direct from verified Agrax farms. Build your basket and send your order request on WhatsApp." },
      { property: "og:title", content: "Agrax Marketplace · Farm-direct produce" },
      { property: "og:description", content: "Verified Kenyan farms, traceable produce, WhatsApp ordering. Milk, avocado, honey, eggs, maize and more." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MarketplacePage,
});

const C = {
  navy: "#17314F",
  green: "#2E9E52",
  gold: "#C8891F",
  cream: "#F9F7F2",
  white: "#FFFFFF",
  border: "#E4E0D6",
  muted: "#6B7686",
};

type SortKey = "featured" | "price-asc" | "price-desc" | "rating";

function MarketplacePage() {
  const cart = useCart();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<Category | "All">("All");
  const [county, setCounty] = useState("All");
  const [sort, setSort] = useState<SortKey>("featured");
  const [quick, setQuick] = useState<Product | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = products.filter((p) => {
      if (cat !== "All" && p.category !== cat) return false;
      if (county !== "All" && p.county !== county) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.farm.toLowerCase().includes(q) ||
        p.county.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
    list = [...list];
    if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
    if (sort === "rating") list.sort((a, b) => b.rating - a.rating);
    return list;
  }, [query, cat, county, sort]);

  return (
    <div style={{ background: C.cream, color: C.navy }} className="min-h-screen font-sans">
      <ShopNav cart={cart} />

      {/* Hero / search */}
      <header className="pt-[104px]" style={{ background: C.white, borderBottom: `1px solid ${C.border}` }}>
        <div className="mx-auto max-w-[1240px] px-[5%] py-10 md:py-14">
          <div className="grid gap-8 lg:grid-cols-[1.15fr_.85fr] lg:items-center">
            <div>
              <div className="mb-3 flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em]" style={{ color: C.green }}>
                <span className="inline-block h-px w-6" style={{ background: C.green }} />
                Agrax Marketplace
              </div>
              <h1 className="text-[34px] leading-[1.08] font-extrabold tracking-[-0.03em] md:text-[52px]">
                Farm-fresh, farm-direct.
                <br />
                <span style={{ color: C.green }}>No middlemen.</span>
              </h1>
              <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed" style={{ color: C.muted }}>
                Every listing comes from a verified Agrax farm with production records behind it. Build your
                basket, send the order request on WhatsApp, and pay on delivery.
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2" style={{ color: C.muted }} />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search milk, avocado, honey, maize…"
                    aria-label="Search the marketplace"
                    className="h-12 rounded-full pl-11 text-[15px]"
                    style={{ background: C.white, borderColor: C.border }}
                  />
                </div>
                <a
                  href="#catalogue"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-[15px] font-medium text-white"
                  style={{ background: C.green }}
                >
                  Shop all produce <ChevronRight size={16} />
                </a>
              </div>

              <div className="mt-7 grid grid-cols-3 gap-4 border-t pt-5" style={{ borderColor: C.border }}>
                {[
                  { n: `${products.length}+`, l: "Live listings" },
                  { n: `${counties.length}`, l: "Counties served" },
                  { n: "24 hrs", l: "Typical dispatch" },
                ].map((s) => (
                  <div key={s.l}>
                    <div className="text-[20px] font-extrabold tracking-[-0.02em] md:text-[26px]">{s.n}</div>
                    <div className="text-[12px]" style={{ color: C.muted }}>{s.l}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl p-6" style={{ background: C.cream, border: `1px solid ${C.border}` }}>
              <div className="text-[13px] font-semibold uppercase tracking-[0.12em]" style={{ color: C.gold }}>
                How ordering works
              </div>
              <ol className="mt-4 space-y-4">
                {[
                  { i: <ShoppingCart size={16} />, t: "Add to basket", b: "Pick produce and set your quantities." },
                  { i: <MessageCircle size={16} />, t: "Request on WhatsApp", b: "Your itemised order opens in WhatsApp, pre-filled." },
                  { i: <PhoneCall size={16} />, t: "We confirm", b: "An Agrax agent confirms stock, price and delivery window." },
                  { i: <PackageCheck size={16} />, t: "Delivered & paid", b: "Pay on delivery via M-Pesa or bank transfer." },
                ].map((s, idx) => (
                  <li key={s.t} className="flex gap-3">
                    <span
                      className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
                      style={{ background: idx === 1 ? C.green : C.navy }}
                    >
                      {s.i}
                    </span>
                    <div>
                      <div className="text-[14px] font-semibold">{s.t}</div>
                      <div className="text-[13px]" style={{ color: C.muted }}>{s.b}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </header>

      {/* Trust band */}
      <div style={{ background: C.navy }}>
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-[5%] py-4 text-[13px] text-white/85">
          <span className="inline-flex items-center gap-2"><ShieldCheck size={15} /> Verified farms only</span>
          <span className="inline-flex items-center gap-2"><Leaf size={15} /> Traceable to plot, herd or hive</span>
          <span className="inline-flex items-center gap-2"><Truck size={15} /> Countrywide cold-chain delivery</span>
          <span className="inline-flex items-center gap-2"><MessageCircle size={15} /> Order on WhatsApp, pay on delivery</span>
        </div>
      </div>

      {/* Categories */}
      <section className="mx-auto max-w-[1240px] px-[5%] py-12">
        <h2 className="text-[24px] font-extrabold tracking-[-0.02em] md:text-[30px]">Shop by category</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((c) => {
            const count = products.filter((p) => p.category === c).length;
            const active = cat === c;
            return (
              <button
                key={c}
                onClick={() => { setCat(active ? "All" : c); }}
                className="rounded-2xl p-4 text-left transition-transform hover:-translate-y-0.5"
                style={{
                  background: active ? C.navy : C.white,
                  color: active ? "#fff" : C.navy,
                  border: `1px solid ${active ? C.navy : C.border}`,
                }}
                aria-pressed={active}
              >
                <div className="text-[26px]">{categoryMeta[c].emoji}</div>
                <div className="mt-2 text-[14px] font-semibold leading-tight">{c}</div>
                <div className="mt-1 text-[12px]" style={{ color: active ? "rgba(255,255,255,.7)" : C.muted }}>
                  {count} listings · {categoryMeta[c].blurb}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Catalogue */}
      <section id="catalogue" className="mx-auto max-w-[1240px] px-[5%] pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-[24px] font-extrabold tracking-[-0.02em] md:text-[30px]">
              {cat === "All" ? "All produce" : cat}
            </h2>
            <p className="mt-1 text-[13px]" style={{ color: C.muted }}>
              {results.length} {results.length === 1 ? "listing" : "listings"}
              {county !== "All" ? ` in ${county}` : ""}
              {query ? ` matching “${query}”` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setFiltersOpen((v) => !v)}
              className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-medium md:hidden"
              style={{ background: C.white, border: `1px solid ${C.border}` }}
            >
              <SlidersHorizontal size={15} /> Filters
            </button>
            <div className={`${filtersOpen ? "flex" : "hidden"} w-full flex-wrap items-center gap-2 md:flex md:w-auto`}>
              <select
                value={county}
                onChange={(e) => setCounty(e.target.value)}
                aria-label="Filter by county"
                className="h-10 rounded-full px-4 text-[13px]"
                style={{ background: C.white, border: `1px solid ${C.border}`, color: C.navy }}
              >
                <option value="All">All counties</option>
                {counties.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                aria-label="Sort listings"
                className="h-10 rounded-full px-4 text-[13px]"
                style={{ background: C.white, border: `1px solid ${C.border}`, color: C.navy }}
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="rating">Top rated</option>
              </select>
              {(cat !== "All" || county !== "All" || query) && (
                <button
                  onClick={() => { setCat("All"); setCounty("All"); setQuery(""); }}
                  className="inline-flex h-10 items-center gap-1 rounded-full px-4 text-[13px] font-medium"
                  style={{ background: C.white, border: `1px solid ${C.border}`, color: C.muted }}
                >
                  <X size={14} /> Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {results.length === 0 ? (
          <div className="mt-8 rounded-2xl p-10 text-center" style={{ background: C.white, border: `1px solid ${C.border}` }}>
            <div className="text-[32px]">🧺</div>
            <div className="mt-2 text-[16px] font-semibold">Nothing matches that search</div>
            <p className="mt-1 text-[13px]" style={{ color: C.muted }}>Try a different crop, farm or county.</p>
            <Button className="mt-5 rounded-full" style={{ background: C.green }} onClick={() => { setQuery(""); setCat("All"); setCounty("All"); }}>
              Reset filters
            </Button>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {results.map((p) => (
              <ProductCard key={p.id} p={p} onAdd={() => { cart.add(p.id, 1); toast.success(`${p.name} added to basket`); }} onOpen={() => setQuick(p)} />
            ))}
          </div>
        )}
      </section>

      {/* Sell with us */}
      <section style={{ background: C.white, borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}` }}>
        <div className="mx-auto grid max-w-[1240px] gap-8 px-[5%] py-14 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="text-[26px] font-extrabold tracking-[-0.025em] md:text-[34px]">Are you a farmer? Sell here.</h2>
            <p className="mt-3 max-w-[54ch] text-[15px] leading-relaxed" style={{ color: C.muted }}>
              Agrax subscribers list harvested batches straight from their farm records — one switch and your
              produce is in front of verified buyers, with traceability attached to every order.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/auth" className="inline-flex h-11 items-center rounded-full px-6 text-[14px] font-medium text-white" style={{ background: C.navy }}>
                Start selling on Agrax
              </Link>
              <Link to="/modules" className="inline-flex h-11 items-center rounded-full px-6 text-[14px] font-medium" style={{ border: `1px solid ${C.border}`, color: C.navy }}>
                See the platform
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { t: "Zero listing fees", b: "Included in Agrax Complete at $3/month." },
              { t: "Traceable batches", b: "Every listing links to plot, herd or hive records." },
              { t: "Buyer requests", b: "Orders arrive on WhatsApp and in your dispatch hub." },
              { t: "Fair pricing", b: "You set the ask price. No broker margin." },
            ].map((f) => (
              <div key={f.t} className="rounded-2xl p-4" style={{ background: C.cream, border: `1px solid ${C.border}` }}>
                <div className="text-[14px] font-semibold">{f.t}</div>
                <div className="mt-1 text-[12.5px]" style={{ color: C.muted }}>{f.b}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer style={{ background: C.navy }} className="text-white">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-[5%] py-10 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <img src={agraxLogo.url} alt="Agrax" style={{ height: 44, width: "auto" }} />
            <div className="text-[13px] text-white/70">Farm Smarter · Agrax Marketplace</div>
          </div>
          <div className="flex flex-wrap gap-5 text-[13px] text-white/80">
            <Link to="/">Home</Link>
            <Link to="/modules">Platform</Link>
            <Link to="/auth">Log in</Link>
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer">WhatsApp us</a>
          </div>
        </div>
      </footer>

      <QuickView product={quick} onClose={() => setQuick(null)} onAdd={(qty) => { if (quick) { cart.add(quick.id, qty); toast.success(`${quick.name} × ${qty} added to basket`); setQuick(null); } }} />

      {/* Mobile basket bar */}
      {cart.count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 md:hidden" style={{ background: C.navy }}>
          <CartSheet cart={cart} trigger={
            <button className="flex w-full items-center justify-between px-5 py-4 text-white">
              <span className="text-[14px] font-medium">{cart.count} item{cart.count > 1 ? "s" : ""} · {KES(cart.subtotal)}</span>
              <span className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold" style={{ background: C.green }}>
                View basket <ChevronRight size={15} />
              </span>
            </button>
          } />
        </div>
      )}
    </div>
  );
}

/* ── Nav ─────────────────────────────────────────── */
function ShopNav({ cart }: { cart: ReturnType<typeof useCart> }) {
  return (
    <nav
      className="fixed inset-x-0 top-0 z-50"
      style={{
        height: 84,
        background: "rgba(249,247,242,0.9)",
        backdropFilter: "blur(12px)",
        borderBottom: `1px solid ${C.border}`,
      }}
    >
      <div className="mx-auto flex h-full max-w-[1240px] items-center justify-between px-[5%]">
        <Link to="/" className="flex items-center gap-2" aria-label="Agrax home">
          <img src={agraxLogo.url} alt="Agrax logo" style={{ height: 52, width: "auto" }} />
        </Link>
        <div className="hidden items-center gap-8 text-[14px] lg:flex" style={{ color: C.navy }}>
          <Link to="/" className="opacity-75 hover:opacity-100">Home</Link>
          <Link to="/modules" className="opacity-75 hover:opacity-100">Platform</Link>
          <a href="#catalogue" className="opacity-75 hover:opacity-100">Shop</a>
          <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer" className="opacity-75 hover:opacity-100">Help</a>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/auth"
            className="hidden rounded-full px-5 py-2.5 text-[14px] font-medium sm:inline-flex"
            style={{ border: `1px solid ${C.border}`, color: C.navy, background: C.white }}
          >
            Sell on Agrax
          </Link>
          <CartSheet
            cart={cart}
            trigger={
              <button
                className="relative inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px] font-medium text-white"
                style={{ background: C.navy }}
                aria-label={`Open basket, ${cart.count} items`}
              >
                <ShoppingCart size={17} />
                <span className="hidden sm:inline">Basket</span>
                {cart.count > 0 && (
                  <span
                    className="absolute -right-1 -top-1 inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[11px] font-bold text-white"
                    style={{ background: C.green }}
                  >
                    {cart.count}
                  </span>
                )}
              </button>
            }
          />
        </div>
      </div>
    </nav>
  );
}

/* ── Product card ────────────────────────────────── */
function ProductCard({ p, onAdd, onOpen }: { p: Product; onAdd: () => void; onOpen: () => void }) {
  const low = p.stock <= 80;
  return (
    <article
      className="flex flex-col overflow-hidden rounded-2xl transition-transform hover:-translate-y-1"
      style={{ background: C.white, border: `1px solid ${C.border}` }}
    >
      <button onClick={onOpen} className="relative block text-left" aria-label={`View ${p.name}`}>
        <div className="flex h-[130px] items-center justify-center text-[52px] sm:h-[160px] sm:text-[64px]" style={{ background: C.cream }}>
          {p.emoji}
        </div>
        {p.tags[0] && (
          <span
            className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide text-white"
            style={{ background: p.tags[0] === "Premium" ? C.gold : C.green }}
          >
            {p.tags[0]}
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1 text-[11.5px]" style={{ color: C.muted }}>
          <MapPin size={12} /> {p.county}
          {p.verified && <ShieldCheck size={12} style={{ color: C.green }} className="ml-1" />}
        </div>
        <button onClick={onOpen} className="mt-1 text-left text-[14px] font-semibold leading-snug hover:underline">
          {p.name}
        </button>
        <div className="mt-0.5 text-[12px]" style={{ color: C.muted }}>{p.farm}</div>

        <div className="mt-2 flex items-center gap-1 text-[12px]" style={{ color: C.muted }}>
          <Star size={12} fill={C.gold} stroke={C.gold} /> {p.rating.toFixed(1)}
          <span>({p.reviews})</span>
        </div>

        <div className="mt-3 flex items-end justify-between gap-2">
          <div>
            <div className="text-[17px] font-extrabold tracking-[-0.02em]">{KES(p.price)}</div>
            <div className="text-[11.5px]" style={{ color: C.muted }}>per {p.unit}</div>
          </div>
          {low && <Badge variant="outline" className="border-0 bg-amber-100 text-[10.5px] text-amber-800">Low stock</Badge>}
        </div>

        <Button
          onClick={onAdd}
          className="mt-3 h-10 w-full rounded-full text-[13px] font-semibold text-white hover:opacity-90"
          style={{ background: C.green }}
        >
          <Plus size={15} /> Add to basket
        </Button>
      </div>
    </article>
  );
}

/* ── Quick view ──────────────────────────────────── */
function QuickView({ product, onClose, onAdd }: { product: Product | null; onClose: () => void; onAdd: (qty: number) => void }) {
  const [qty, setQty] = useState(1);
  return (
    <Dialog open={!!product} onOpenChange={(o) => { if (!o) { onClose(); setQty(1); } }}>
      <DialogContent className="max-w-[560px]">
        {product && (
          <>
            <DialogHeader>
              <DialogTitle className="text-[20px] font-extrabold tracking-[-0.02em]">{product.name}</DialogTitle>
            </DialogHeader>
            <div className="flex h-[150px] items-center justify-center rounded-xl text-[64px]" style={{ background: C.cream }}>
              {product.emoji}
            </div>
            <div className="text-[13.5px] leading-relaxed" style={{ color: C.muted }}>{product.blurb}</div>
            <dl className="grid grid-cols-2 gap-3 text-[13px]">
              <div><dt style={{ color: C.muted }}>Farm</dt><dd className="font-medium">{product.farm}</dd></div>
              <div><dt style={{ color: C.muted }}>County</dt><dd className="font-medium">{product.county}</dd></div>
              <div><dt style={{ color: C.muted }}>Available</dt><dd className="font-medium">{product.stock.toLocaleString()} {product.unit}s</dd></div>
              <div><dt style={{ color: C.muted }}>Batch ID</dt><dd className="font-mono text-[12px]">{product.id}</dd></div>
            </dl>
            <div className="flex items-center justify-between gap-3 border-t pt-4" style={{ borderColor: C.border }}>
              <div>
                <div className="text-[20px] font-extrabold">{KES(product.price * qty)}</div>
                <div className="text-[12px]" style={{ color: C.muted }}>{qty} × {KES(product.price)} / {product.unit}</div>
              </div>
              <div className="flex items-center gap-2">
                <QtyStepper qty={qty} onChange={(n) => setQty(Math.max(1, n))} />
                <Button className="h-10 rounded-full text-white" style={{ background: C.green }} onClick={() => { onAdd(qty); setQty(1); }}>
                  Add to basket
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function QtyStepper({ qty, onChange }: { qty: number; onChange: (n: number) => void }) {
  return (
    <div className="inline-flex items-center rounded-full" style={{ border: `1px solid ${C.border}`, background: C.white }}>
      <button className="grid h-9 w-9 place-items-center rounded-l-full" onClick={() => onChange(qty - 1)} aria-label="Decrease quantity">
        <Minus size={14} />
      </button>
      <span className="w-9 text-center text-[14px] font-semibold tabular-nums">{qty}</span>
      <button className="grid h-9 w-9 place-items-center rounded-r-full" onClick={() => onChange(qty + 1)} aria-label="Increase quantity">
        <Plus size={14} />
      </button>
    </div>
  );
}

/* ── Cart + WhatsApp checkout ────────────────────── */
function buildWhatsAppMessage(opts: {
  lines: DetailedLine[];
  subtotal: number;
  name: string;
  phone: string;
  county: string;
  notes: string;
}) {
  const ref = `AGX-${Date.now().toString().slice(-6)}`;
  const items = opts.lines
    .map((l, i) => `${i + 1}. ${l.product.name} — ${l.qty} ${l.product.unit}${l.qty > 1 ? "s" : ""} @ ${KES(l.product.price)} = ${KES(l.lineTotal)} (${l.product.farm}, ${l.product.county})`)
    .join("\n");
  return [
    `*New Agrax Marketplace order request*`,
    `Ref: ${ref}`,
    ``,
    `*Items*`,
    items,
    ``,
    `*Estimated total:* ${KES(opts.subtotal)} (excl. delivery)`,
    ``,
    `*Buyer*`,
    `Name: ${opts.name}`,
    `Phone: ${opts.phone}`,
    `Delivery location: ${opts.county}`,
    opts.notes ? `Notes: ${opts.notes}` : ``,
    ``,
    `Please confirm stock, final price and delivery window.`,
  ].filter(Boolean).join("\n");
}

function CartSheet({ cart, trigger }: { cart: ReturnType<typeof useCart>; trigger: React.ReactNode }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [county, setCounty] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = "Enter your full name";
    if (name.trim().length > 80) e.name = "Name is too long";
    if (!/^[0-9+\s-]{9,15}$/.test(phone.trim())) e.phone = "Enter a valid phone number";
    if (county.trim().length < 2) e.county = "Where should we deliver?";
    if (county.trim().length > 80) e.county = "Too long";
    if (notes.length > 400) e.notes = "Keep notes under 400 characters";
    if (cart.lines.length === 0) e.cart = "Your basket is empty";
    setErrors(e);
    if (Object.keys(e).length) return;

    const message = buildWhatsAppMessage({
      lines: cart.lines,
      subtotal: cart.subtotal,
      name: name.trim(),
      phone: phone.trim(),
      county: county.trim(),
      notes: notes.trim(),
    });
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    toast.success("Order request opened in WhatsApp — send the message to confirm.");
  };

  return (
    <Sheet>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-[440px]" style={{ background: C.cream }}>
        <SheetHeader className="px-6 pb-4 pt-6">
          <SheetTitle className="text-[20px] font-extrabold tracking-[-0.02em]" style={{ color: C.navy }}>
            Your basket {cart.count > 0 && <span style={{ color: C.muted }}>({cart.count})</span>}
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 px-6 pb-6">
          {cart.lines.length === 0 ? (
            <div className="rounded-2xl p-8 text-center" style={{ background: C.white, border: `1px solid ${C.border}` }}>
              <div className="text-[34px]">🧺</div>
              <div className="mt-2 text-[15px] font-semibold" style={{ color: C.navy }}>Your basket is empty</div>
              <p className="mt-1 text-[13px]" style={{ color: C.muted }}>Add produce from the catalogue to start an order.</p>
            </div>
          ) : (
            <>
              <ul className="space-y-3">
                {cart.lines.map((l) => (
                  <li key={l.id} className="rounded-2xl p-3" style={{ background: C.white, border: `1px solid ${C.border}` }}>
                    <div className="flex gap-3">
                      <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl text-[26px]" style={{ background: C.cream }}>
                        {l.product.emoji}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13.5px] font-semibold leading-snug" style={{ color: C.navy }}>{l.product.name}</div>
                        <div className="text-[12px]" style={{ color: C.muted }}>
                          {KES(l.product.price)} / {l.product.unit} · {l.product.farm}
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <QtyStepper qty={l.qty} onChange={(n) => cart.setQty(l.id, n)} />
                          <div className="flex items-center gap-2">
                            <span className="text-[14px] font-bold tabular-nums" style={{ color: C.navy }}>{KES(l.lineTotal)}</span>
                            <button onClick={() => cart.remove(l.id)} aria-label={`Remove ${l.product.name}`} style={{ color: C.muted }}>
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: C.white, border: `1px solid ${C.border}` }}>
                <div>
                  <div className="text-[12px]" style={{ color: C.muted }}>Estimated total</div>
                  <div className="text-[19px] font-extrabold" style={{ color: C.navy }}>{KES(cart.subtotal)}</div>
                </div>
                <button className="text-[12.5px] underline" style={{ color: C.muted }} onClick={() => cart.clear()}>Clear basket</button>
              </div>

              <div className="mt-6 space-y-3">
                <div className="text-[13px] font-semibold uppercase tracking-[0.1em]" style={{ color: C.gold }}>Delivery details</div>
                <div>
                  <Label htmlFor="cart-name" className="text-[12.5px]">Full name</Label>
                  <Input id="cart-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Jane Wanjiku" className="mt-1 bg-white" />
                  {errors.name && <p className="mt-1 text-[12px] text-destructive">{errors.name}</p>}
                </div>
                <div>
                  <Label htmlFor="cart-phone" className="text-[12.5px]">Phone (WhatsApp)</Label>
                  <Input id="cart-phone" value={phone} maxLength={15} onChange={(e) => setPhone(e.target.value)} placeholder="+254 712 345 678" className="mt-1 bg-white" />
                  {errors.phone && <p className="mt-1 text-[12px] text-destructive">{errors.phone}</p>}
                </div>
                <div>
                  <Label htmlFor="cart-county" className="text-[12.5px]">Delivery town / county</Label>
                  <Input id="cart-county" value={county} maxLength={80} onChange={(e) => setCounty(e.target.value)} placeholder="Westlands, Nairobi" className="mt-1 bg-white" />
                  {errors.county && <p className="mt-1 text-[12px] text-destructive">{errors.county}</p>}
                </div>
                <div>
                  <Label htmlFor="cart-notes" className="text-[12.5px]">Notes (optional)</Label>
                  <Textarea id="cart-notes" value={notes} maxLength={400} onChange={(e) => setNotes(e.target.value)} placeholder="Preferred delivery day, packaging, invoice details…" className="mt-1 bg-white" rows={3} />
                  {errors.notes && <p className="mt-1 text-[12px] text-destructive">{errors.notes}</p>}
                </div>

                <Button onClick={submit} className="h-12 w-full rounded-full text-[15px] font-semibold text-white hover:opacity-90" style={{ background: C.green }}>
                  <MessageCircle size={17} /> Request order on WhatsApp
                </Button>
                <p className="text-center text-[11.5px]" style={{ color: C.muted }}>
                  Your itemised order opens in WhatsApp. Nothing is charged until an agent confirms.
                </p>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
