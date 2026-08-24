import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X, ArrowRight } from "lucide-react";
import agraxLogo from "@/assets/agrax-logo.jpg.asset.json";

export const Route = createFileRoute("/modules")({
  head: () => ({
    meta: [
      { title: "Platform · Everything inside Agrax" },
      { name: "description", content: "The Agrax platform is organized into six core modules — Dashboard, Tasks & Alerts, Farm, Business, Intelligence and Team. See what's live today and what ships next." },
      { property: "og:title", content: "Platform · Everything inside Agrax" },
      { property: "og:description", content: "Six core modules covering livestock, crops, orchard, poultry, apiary, business, intelligence and team — plus the full phased roadmap." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ModulesPage,
});

const C = {
  navy: "#17314F",
  green: "#2E9E52",
  gold: "#C8891F",
  goldLight: "#E0A94B",
  cream: "#F9F7F2",
  white: "#FFFFFF",
  muted: "#6B7686",
  border: "#E4E0D6",
  greenPale: "#EAF4EC",
  goldPale: "#FAF3E4",
};
const display = { fontFamily: '"Sora", ui-sans-serif, system-ui, sans-serif', fontWeight: 800, letterSpacing: "-0.035em" } as React.CSSProperties;
const script = { fontFamily: '"Caveat", ui-serif, cursive', fontWeight: 600 } as React.CSSProperties;
const sans = { fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif' };

type Status = "available" | "soon";
type Feature = { name: string; status: Status; body: string };
type Group = { group?: string; features: Feature[] };
type Module = { n: string; title: string; blurb: string; groups: Group[] };

const A: Status = "available";
const S: Status = "soon";

const MODULES: Module[] = [
  {
    n: "01", title: "Dashboard", blurb: "The one screen a farm manager opens first every morning.",
    groups: [{ features: [
      { name: "Unified farm performance", status: A, body: "Cross-enterprise KPI cards at a glance." },
      { name: "Live alerts", status: A, body: "System-driven notifications surfaced in one feed." },
    ] }],
  },
  {
    n: "02", title: "Tasks & Alerts", blurb: "Turn every observation into a scheduled action.",
    groups: [{ features: [
      { name: "Task management", status: A, body: "Assign, schedule and close farm work." },
      { name: "Reminders", status: A, body: "Recurring and one-off scheduled prompts." },
      { name: "System alerts", status: A, body: "Automatically triggered from farm data." },
      { name: "AI alerts", status: S, body: "Intelligent, predictive prompts across every module." },
    ] }],
  },
  {
    n: "03", title: "Farm", blurb: "All farming operations, across every enterprise.",
    groups: [
      { group: "Livestock", features: [
        { name: "Animal registry", status: A, body: "EID, breed, and lifecycle stage (Calf → Heifer → Lactating → Dry → Pregnant → Culled)." },
        { name: "Herd & flock groups", status: A, body: "Cohort tracking across the operation." },
        { name: "Health logs", status: A, body: "Vet visits, vaccination reminders, deworming schedules, one-click quarantine, outbreak alerts." },
        { name: "Breeding logs", status: A, body: "Natural/AI service, pregnancy confirmation, calving alerts, lactation curves." },
        { name: "Dairy production", status: A, body: "AM/PM volume, fat %, protein %, SCC with 200,000-threshold alerts." },
        { name: "Medication inventory", status: A, body: "Withdrawal-period tracking baked in." },
      ] },
      { group: "Crops & Acres", features: [
        { name: "Field & plot registry", status: A, body: "GPS boundaries and soil data per plot." },
        { name: "Acre Matrix", status: A, body: "Visual cost-per-acre tracking." },
        { name: "Five-phase crop lifecycle", status: A, body: "Pipeline from land prep to harvest." },
        { name: "Land prep checklist", status: A, body: "Standardized readiness workflow." },
        { name: "Disease logging", status: A, body: "Recorded per plot with treatment plans." },
        { name: "Scan a Crop", status: A, body: "AI-powered photo diagnosis with confidence and urgency." },
        { name: "Treatment plans", status: A, body: "Pre-harvest withdrawal flags built in." },
      ] },
      { group: "Orchard & Nursery", features: [
        { name: "Tree-by-tree registry", status: A, body: "Individual health tracking." },
        { name: "Nursery inventory", status: A, body: "Seed, germination and seedling stock." },
        { name: "Fruit harvest grading", status: A, body: "By size, blemish and market grade." },
        { name: "Seedling dispatch", status: A, body: "Direct sales handling from the nursery." },
      ] },
      { group: "Poultry Lifecycle Engine", features: [
        { name: "Batch flock lifecycle", status: A, body: "Hatching → Brooding → Rearing → Laying → Moulting/Culling." },
        { name: "Egg production matrix", status: A, body: "Structured daily production capture." },
        { name: "Feed-vs-production", status: A, body: "Correlated per batch, per day." },
        { name: "Silent Production Alert", status: A, body: "Early detection of unexplained drops." },
      ] },
      { group: "Apiary Ecosystem", features: [
        { name: "Hive registry", status: A, body: "Type, queen age, temperament score." },
        { name: "Health logs", status: A, body: "Swarm alerts, Varroa treatment, forage calendar." },
        { name: "Multi-extract harvest", status: A, body: "Honey, beeswax, propolis, royal jelly." },
      ] },
      { group: "Feed Inventory", features: [
        { name: "Central feed stock", status: A, body: "One register across enterprises." },
        { name: "Automatic depletion", status: A, body: "Tied to daily production logs." },
        { name: "Burn-rate analytics", status: A, body: "Days-to-stockout projections." },
        { name: "Reorder alerts", status: A, body: "Triggered before you run out." },
      ] },
      { group: "Farm Assets", features: [
        { name: "Machinery & vehicles", status: A, body: "Full asset registry." },
        { name: "Maintenance schedules", status: A, body: "Planned service and inspections." },
        { name: "Depreciation tracking", status: A, body: "Kept in step with the books." },
      ] },
      { group: "Events & Incidents", features: [
        { name: "Farm event log", status: A, body: "Weather, outages, security, visitors — with photo attachments." },
        { name: "Incident timeline", status: A, body: "One chronological record per farm." },
      ] },
      { group: "Harvests", features: [
        { name: "Cross-module harvest register", status: A, body: "Every enterprise, one register." },
        { name: "Filters & export", status: A, body: "By module, date, plot, grade — PDF/CSV." },
      ] },
      { group: "Farm Reports", features: [
        { name: "Per-module reports", status: A, body: "Enterprise-specific performance." },
        { name: "Cross-module farm P&L", status: A, body: "The whole farm on one summary." },
        { name: "Custom filters & PDF export", status: A, body: "Ready for bankers and boards." },
      ] },
    ],
  },
  {
    n: "04", title: "Business", blurb: "Where the farm meets its money.",
    groups: [
      { group: "Sales & Dispatch", features: [
        { name: "B2B/B2C invoicing", status: A, body: "Across milk, meat, wool, crops, seedlings, fruit, honey, eggs." },
        { name: "Dispatch tracking", status: A, body: "From gate to customer." },
        { name: "Customer database", status: A, body: "One record per buyer." },
      ] },
      { group: "Stock & Procurement", features: [
        { name: "Input procurement", status: A, body: "Seeds, fertilizer, chemicals, vet drugs." },
        { name: "Purchase orders", status: A, body: "Structured supplier workflow." },
        { name: "Supplier management", status: A, body: "One source of truth." },
        { name: "Stock valuation & reorder alerts", status: A, body: "Live inventory value." },
      ] },
      { group: "Finances", features: [
        { name: "Automatic revenue capture", status: A, body: "From every sale, everywhere." },
        { name: "Categorized expenses", status: A, body: "Coded once, reported everywhere." },
        { name: "Real-time P&L", status: A, body: "Per farm, per module." },
        { name: "Financial reports", status: A, body: "Exportable for accountants and lenders." },
      ] },
      { group: "Agrax Marketplace", features: [
        { name: "In-app subscriber marketplace", status: A, body: "Listings backed by live farm data." },
        { name: "Public marketplace portal", status: A, body: "External buyers can discover and buy." },
        { name: "On-chain harvest provenance", status: S, body: "Tamper-proof records with QR verification." },
        { name: "On-chain certifications", status: S, body: "Verifiable, portable credentials." },
        { name: "Smart-contract escrow", status: S, body: "Automated payment on delivery conditions." },
        { name: "Portable on-chain agri-credit identity", status: S, body: "Owned by the farm, not the platform." },
        { name: "Tokenized farm assets", status: S, body: "Fractional ownership and financing." },
      ] },
      { group: "Agrax Agri-Finance", features: [
        { name: "Auto-generated credit profiles", status: S, body: "From verified operational data." },
        { name: "In-app loan applications", status: S, body: "Straight from the same data." },
        { name: "Underwriting dashboard", status: S, body: "For partner institutions." },
        { name: "Loan status tracking", status: S, body: "Live for both sides." },
        { name: "Crop insurance products", status: S, body: "Triggered by yield/weather data." },
      ] },
    ],
  },
  {
    n: "05", title: "Intelligence", blurb: "The platform's AI layer — an operator sitting alongside every module.",
    groups: [{ features: [
      { name: "Agrax AI Dashboard", status: S, body: "Consolidated insight panel with composite farm health score." },
      { name: "Priority alerts", status: S, body: "Silent production, disease risk, low stock, calving/hatching." },
      { name: "Agrax AI Assistant", status: S, body: "Conversational plain-language querying of farm data." },
      { name: "Voice input", status: S, body: "Built for field workers, not desks." },
      { name: "Multilingual support", status: S, body: "English and Swahili at launch." },
      { name: "Scan a Crop / Disease", status: S, body: "CV diagnosis with confidence, treatment, urgency and scan history." },
      { name: "Predictive analysis", status: S, body: "Yield forecasting, market timing, feed sufficiency, seasonal forecasts." },
    ] }],
  },
  {
    n: "06", title: "Team", blurb: "The people running the farm — properly managed.",
    groups: [
      { group: "Workers", features: [
        { name: "Worker profiles", status: A, body: "One record per person." },
        { name: "Role-based access", status: A, body: "Owner, Farm Manager, Field Worker, Accountant, Vet." },
        { name: "Document storage", status: A, body: "Contracts and certifications on file." },
      ] },
      { group: "Attendance", features: [
        { name: "Daily register", status: A, body: "Structured daily attendance." },
        { name: "GPS check-in / out", status: A, body: "Verified at the farm boundary." },
        { name: "Monthly summaries", status: A, body: "Feeds directly into payroll." },
        { name: "Leave management", status: A, body: "Requests with approval workflow." },
      ] },
      { group: "Payroll", features: [
        { name: "Salary configuration", status: A, body: "Per worker, per role." },
        { name: "Automatic calculation", status: A, body: "Driven by attendance data." },
        { name: "Kenya statutory compliance", status: A, body: "NSSF, NHIF, PAYE." },
        { name: "Payslip generation", status: A, body: "Downloadable and shareable." },
        { name: "Audit trail", status: A, body: "Full history for auditors." },
      ] },
    ],
  },
];

const PHASES = [
  { n: "01", label: "Phase 1", when: "Current", title: "Foundation", body: "Multi-tenant architecture and every module listed above marked Available — shipping now." },
  { n: "02", label: "Phase 2", when: "Next", title: "Intelligence Layer", body: "AI Assistant, crop and animal disease scans, AI dashboard with predictive alerts, yield/market/feed predictive analysis." },
  { n: "03", label: "Phase 3", when: "Following", title: "Embedded FinTech", body: "Agri-credit scoring engine, Agri-Finance loan/insurance module, WhatsApp/Telegram bot capture, multi-language support." },
  { n: "04", label: "Phase 4", when: "Later", title: "Scale & Ecosystem", body: "Marketplace at scale (in-app + public), B2B data insights product, native mobile app, East Africa expansion — Uganda, Tanzania, Ethiopia." },
  { n: "05", label: "Phase 5", when: "Horizon", title: "Blockchain & Decentralised Trust", body: "On-chain supply-chain provenance, on-chain certifications, smart-contract escrow, portable on-chain agri-credit identity, tokenized farm assets." },
];

function StatusPill({ status }: { status: Status }) {
  const ok = status === "available";
  return (
    <span
      className="shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold"
      style={{
        background: ok ? C.greenPale : C.goldPale,
        color: ok ? "#1D6B39" : "#8A5C11",
        border: `1px solid ${ok ? "rgba(46,158,82,0.25)" : "rgba(200,137,31,0.28)"}`,
        letterSpacing: "0.02em",
      }}
    >
      {ok ? "Available" : "Coming soon"}
    </span>
  );
}

function Nav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <nav
      className="fixed inset-x-0 top-0 z-50"
      style={{
        height: 84,
        background: "rgba(249,247,242,0.88)",
        backdropFilter: "blur(12px)",
        borderBottom: `1px solid ${C.border}`,
        boxShadow: scrolled ? "0 4px 20px rgba(23,49,79,0.05)" : "none",
      }}
    >
      <div className="mx-auto flex h-full max-w-[1240px] items-center justify-between px-[5%]">
        <Link to="/" className="flex items-center gap-2" aria-label="Agrax home">
          <img src={agraxLogo.url} alt="Agrax logo" style={{ height: 56, width: "auto" }} />
        </Link>
        <div className="hidden items-center gap-8 lg:flex">
          <Link to="/" className="text-[14px]" style={{ color: C.navy, opacity: 0.75 }}>Home</Link>
          <span className="text-[14px] font-semibold" style={{ color: C.navy }}>Platform</span>
        </div>
        <div className="hidden items-center gap-3 lg:flex">
          <Link to="/auth" className="rounded-full px-5 py-2.5 text-[14px] font-medium" style={{ border: `1px solid ${C.border}`, background: C.white, color: C.navy }}>Log in</Link>
          <Link to="/auth" className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-medium" style={{ background: C.navy, color: "#fff" }}>
            Start free trial <ArrowRight size={15} />
          </Link>
        </div>
        <button className="inline-flex h-10 w-10 items-center justify-center rounded-md lg:hidden" onClick={() => setOpen(v => !v)} aria-label="Toggle menu" style={{ color: C.navy }}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && (
        <div className="absolute inset-x-0 top-full border-t lg:hidden" style={{ borderColor: C.border, background: C.white }}>
          <div className="flex flex-col gap-1 px-6 py-4">
            <Link to="/" onClick={() => setOpen(false)} className="rounded-md px-3 py-3 text-[15px]" style={{ color: C.navy }}>Home</Link>
            <Link to="/modules" onClick={() => setOpen(false)} className="rounded-md px-3 py-3 text-[15px] font-semibold" style={{ color: C.navy }}>Platform</Link>
            <Link to="/auth" onClick={() => setOpen(false)} className="mt-3 rounded-full px-4 py-3 text-center text-[15px] font-medium" style={{ background: C.navy, color: "#fff" }}>Start free trial</Link>
          </div>
        </div>
      )}
    </nav>
  );
}

function ModulesPage() {
  return (
    <div style={{ ...sans, background: C.cream, color: C.navy }}>
      <Nav />

      {/* Hero */}
      <header style={{ paddingTop: 84 }}>
        <div className="mx-auto max-w-[1240px] px-[5%] py-16 md:py-24">
          <div className="inline-flex items-center gap-2" style={{ color: C.green, fontSize: 11.5, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" }}>
            <span style={{ width: 22, height: 1, background: C.green, display: "inline-block" }} aria-hidden />
            Platform
          </div>
          <h1 className="mt-5 max-w-3xl" style={{ ...display, fontSize: "clamp(38px,5vw,68px)", lineHeight: 1.02 }}>
            Everything inside <span style={{ color: C.green }}>Agrax.</span>
          </h1>
          <p className="mt-6 max-w-2xl" style={{ color: C.muted, fontSize: 16.5, lineHeight: 1.75 }}>
            The platform is organized into six core modules. New capability ships in phases — use the tags below to
            see what's live today and what's coming next.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-2xl border p-5" style={{ borderColor: C.border, background: C.white }}>
            <span style={{ color: C.muted, fontSize: 11.5, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" }}>Legend</span>
            <span className="flex items-center gap-2 text-[13.5px]" style={{ color: C.muted }}>
              <StatusPill status="available" /> Shipping in Phase 1.
            </span>
            <span className="flex items-center gap-2 text-[13.5px]" style={{ color: C.muted }}>
              <StatusPill status="soon" /> On the phased roadmap.
            </span>
          </div>
        </div>
      </header>

      {/* Modules */}
      <main>
        {MODULES.map((m, idx) => (
          <section key={m.n} style={{ background: idx % 2 === 0 ? C.white : C.cream, borderTop: `1px solid ${C.border}` }}>
            <div className="mx-auto max-w-[1240px] px-[5%] py-16 md:py-20">
              <div className="grid gap-10 lg:grid-cols-[300px_minmax(0,1fr)]">
                <div>
                  <div style={{ ...display, fontSize: 56, lineHeight: 1, color: C.border }}>{m.n}</div>
                  <h2 className="mt-3" style={{ ...display, fontSize: "clamp(26px,3vw,38px)", lineHeight: 1.05 }}>{m.title}</h2>
                  <p className="mt-3 max-w-xs" style={{ color: C.muted, fontSize: 14.5, lineHeight: 1.7 }}>{m.blurb}</p>
                </div>

                <div className="space-y-10">
                  {m.groups.map((g, gi) => (
                    <div key={g.group ?? gi}>
                      {g.group && (
                        <h3 className="mb-4 flex items-center gap-3" style={{ ...display, fontSize: 17, letterSpacing: "-0.02em" }}>
                          {g.group}
                          <span className="h-px flex-1" style={{ background: C.border }} aria-hidden />
                        </h3>
                      )}
                      <div className="grid gap-3 sm:grid-cols-2">
                        {g.features.map((f) => (
                          <div key={f.name} className="rounded-xl border p-4" style={{ borderColor: C.border, background: idx % 2 === 0 ? C.cream : C.white }}>
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 text-[14px] font-semibold" style={{ color: C.navy }}>{f.name}</div>
                              <StatusPill status={f.status} />
                            </div>
                            <p className="mt-2" style={{ color: C.muted, fontSize: 13, lineHeight: 1.65 }}>{f.body}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ))}

        {/* Roadmap */}
        <section style={{ background: C.white, borderTop: `1px solid ${C.border}` }}>
          <div className="mx-auto max-w-[1240px] px-[5%] py-16 md:py-24">
            <div className="inline-flex items-center gap-2" style={{ color: C.green, fontSize: 11.5, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" }}>
              <span style={{ width: 22, height: 1, background: C.green, display: "inline-block" }} aria-hidden />
              Full roadmap
            </div>
            <h2 className="mt-4" style={{ ...display, fontSize: "clamp(28px,4vw,48px)", lineHeight: 1.05 }}>Five phases, in order.</h2>
            <div className="mt-12 space-y-0">
              {PHASES.map((p) => (
                <div key={p.n} className="grid gap-4 border-t py-7 md:grid-cols-[80px_220px_minmax(0,1fr)]" style={{ borderColor: C.border }}>
                  <div style={{ ...display, fontSize: 28, color: C.border, lineHeight: 1 }}>{p.n}</div>
                  <div>
                    <div style={{ color: C.muted, fontSize: 12, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase" }}>
                      {p.label} · {p.when}
                    </div>
                    <div className="mt-1.5" style={{ ...display, fontSize: 19, letterSpacing: "-0.02em" }}>{p.title}</div>
                  </div>
                  <p style={{ color: C.muted, fontSize: 14.5, lineHeight: 1.75 }}>{p.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section style={{ background: C.navy }}>
          <div className="mx-auto max-w-3xl px-[5%] py-20 text-center">
            <h2 style={{ ...display, fontSize: "clamp(28px,4vw,48px)", lineHeight: 1.05, color: "#fff" }}>Ready to farm smarter?</h2>
            <p className="mt-4" style={{ color: "rgba(255,255,255,0.72)", fontSize: 16.5, lineHeight: 1.75 }}>
              Every module above, one flat price. Set up your farm in two minutes.
            </p>
            <p className="mt-3" style={{ ...script, fontSize: 28, color: C.goldLight }}>Farm Smarter.</p>
            <Link to="/auth" className="mt-8 inline-flex items-center gap-2 rounded-full px-8 py-4 text-[16px] font-medium" style={{ background: C.green, color: "#fff" }}>
              Start 30-day free trial <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
