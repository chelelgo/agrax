import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import agraxLogo from "@/assets/agrax-logo.jpg.asset.json";
import {
  Leaf, Rocket, Check, Mic, Brain, Camera, CreditCard, Building2, Globe2,
  Star, Route as RouteIcon, ShoppingCart, ShieldCheck, MapPin, Users,
  Mail, Phone, Send, Tag, MessageCircle, Menu, X, AlertTriangle, TrendingUp,
  Sparkles, Twitter, Linkedin, Facebook, ChevronRight,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Agrax · Farm Smarter — Africa's Agritech Cloud ERP" },
      { name: "description", content: "Agrax is Africa's most complete farm operating system. Livestock, crops, orchard, poultry, apiary, finances and team — one intelligent platform. Start your 30-day free trial." },
      { property: "og:title", content: "Agrax · Farm Smarter" },
      { property: "og:description", content: "One platform for every acre and every animal. Voice-first, AI-powered, built for African commercial agriculture." },
    ],
  }),
  component: Landing,
});

/* ────────────────────────────────────────────
   Brand tokens (kept local to this page)
   ──────────────────────────────────────────── */
const C = {
  navy: "#0B2D4E",
  green: "#2E9B3F",
  gold: "#C8861A",
  goldLight: "#F5C96B",
  cream: "#F9F6F0",
  sand: "#EDE8DF",
  white: "#FFFFFF",
  muted: "#6B7280",
  border: "#E5E7EB",
  greenPale: "#E8F5EB",
  goldPale: "#FDF3DC",
  navyTint: "rgba(11,45,78,0.08)",
  soil: "#1A0A00",
};

const serif = { fontFamily: '"Playfair Display", ui-serif, Georgia, serif' };
const sans = { fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif' };

/* ────────────────────────────────────────────
   Reveal-on-scroll wrapper
   ──────────────────────────────────────────── */
function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) { setShown(true); io.disconnect(); break; }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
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
        transform: shown ? "translateY(0)" : "translateY(24px)",
        transition: `opacity .6s ease ${delay}s, transform .6s ease ${delay}s`,
      }}
    >
      {children}
    </div>
  );
}

/* ────────────────────────────────────────────
   Page
   ──────────────────────────────────────────── */
function Landing() {
  return (
    <div style={{ ...sans, color: C.navy, background: C.white }}>
      <PageStyles />
      <Nav />
      <Hero />
      <DividerHeroToFeatures />
      <Features />
      <DividerFeaturesToHow />
      <HowItWorks />
      <DividerHowToWalk />
      <ModuleWalk />
      <DividerWalkToTestimonials />
      <Testimonials />
      <DividerTestimonialsToPricing />
      <Pricing />
      <Marketplace />
      <CtaBand />
      <Contact />
      <Footer />
    </div>
  );
}

/* ────────────────────────────────────────────
   Global styles (fonts + keyframes)
   ──────────────────────────────────────────── */
function PageStyles() {
  return (
    <style>{`
      .agrax-float { animation: agraxFloat 4s ease-in-out infinite; }
      @keyframes agraxFloat { 0%,100% { transform: translateY(0);} 50% { transform: translateY(-8px);} }
      .agrax-feat-card { position: relative; }
      .agrax-feat-card::before {
        content:""; position:absolute; top:0; left:0; right:0; height:3px;
        background:${C.green}; transform: scaleX(0); transform-origin: left;
        transition: transform .35s ease; border-radius: 16px 16px 0 0;
      }
      .agrax-feat-card:hover::before { transform: scaleX(1); }
      .agrax-feat-card:hover { transform: translateY(-4px); box-shadow: 0 8px 32px rgba(11,45,78,0.10); }
      .agrax-feat-card { transition: transform .3s ease, box-shadow .3s ease; }
      .agrax-produce-card { transition: transform .3s ease, box-shadow .3s ease; }
      .agrax-produce-card:hover { transform: translateY(-4px); box-shadow: 0 8px 32px rgba(11,45,78,0.10); }
      .agrax-nav a:focus-visible, .agrax-btn:focus-visible, button:focus-visible { outline: 2px solid ${C.green}; outline-offset: 2px; }
      html { scroll-behavior: smooth; }
      .agrax-grain {
        background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 0'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.04'/></svg>");
      }
    `}</style>
  );
}

/* ────────────────────────────────────────────
   Nav
   ──────────────────────────────────────────── */
function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const linkCls = "text-[14px] transition-opacity";
  const links = [
    { href: "#features", label: "Features" },
    { href: "#modules", label: "Modules" },
    { href: "#pricing", label: "Pricing" },
    { href: "#marketplace", label: "Marketplace" },
    { href: "#contact", label: "Contact" },
  ];
  return (
    <nav
      className="agrax-nav fixed inset-x-0 top-0 z-50"
      style={{
        height: 84,
        background: "rgba(255,255,255,0.85)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: `1px solid ${C.border}`,
        boxShadow: scrolled ? "0 4px 20px rgba(11,45,78,0.06)" : "none",
        transition: "box-shadow .2s ease",
      }}
    >
      <div className="mx-auto flex h-full max-w-[1240px] items-center justify-between px-[5%]">
        <a href="#top" className="flex items-center gap-2" aria-label="Agrax home">
          <img src={agraxLogo.url} alt="Agrax logo" style={{ height: 56, width: "auto" }} />
        </a>
        <div className="hidden items-center gap-8 lg:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className={linkCls} style={{ color: C.navy, opacity: 0.75 }}
              onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
              onMouseLeave={(e) => (e.currentTarget.style.opacity = "0.75")}
            >{l.label}</a>
          ))}
        </div>
        <div className="hidden items-center gap-3 lg:flex">
          <Link
            to="/auth"
            className="agrax-btn rounded-lg px-4 py-2 text-[14px] font-medium"
            style={{ border: `1.5px solid ${C.navy}`, color: C.navy }}
          >Log in</Link>
          <Link
            to="/auth"
            className="agrax-btn rounded-lg px-4 py-2 text-[14px] font-medium"
            style={{ background: C.green, color: "#fff" }}
          >Start free trial</Link>
        </div>
        <button
          className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-md"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          style={{ color: C.navy }}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && (
        <div
          className="lg:hidden absolute inset-x-0 top-full border-t bg-white"
          style={{ borderColor: C.border }}
        >
          <div className="flex flex-col gap-1 px-6 py-4">
            {links.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)}
                className="rounded-md px-3 py-3 text-[15px]" style={{ color: C.navy }}>
                {l.label}
              </a>
            ))}
            <Link to="/auth" onClick={() => setOpen(false)}
              className="mt-3 rounded-lg px-4 py-3 text-center text-[15px] font-medium"
              style={{ background: C.green, color: "#fff" }}>
              Start free trial
            </Link>
            <Link to="/auth" onClick={() => setOpen(false)}
              className="rounded-lg px-4 py-3 text-center text-[15px] font-medium"
              style={{ border: `1.5px solid ${C.navy}`, color: C.navy }}>
              Log in
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}

/* ────────────────────────────────────────────
   Hero
   ──────────────────────────────────────────── */
function Hero() {
  return (
    <section
      id="top"
      className="relative overflow-hidden"
      style={{
        minHeight: "100vh",
        paddingTop: 84,
        background: `linear-gradient(135deg, #0F3D6E 0%, ${C.navy} 55%, #0B4D2E 100%)`,
      }}
    >
      <div className="agrax-grain absolute inset-0 pointer-events-none" aria-hidden />
      <div className="relative mx-auto grid max-w-[1240px] items-center gap-16 px-[5%] py-16 md:py-24 lg:grid-cols-2">
        {/* LEFT */}
        <div>
          <span
            className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[13px]"
            style={{ border: `1px solid ${C.gold}`, color: C.gold }}
          >
            <Leaf size={14} /> Africa's most complete farm operating system
          </span>
          <h1 className="mt-6 text-white" style={{ ...serif, fontSize: "clamp(40px,5vw,68px)", lineHeight: 1.05, letterSpacing: "-0.02em" }}>
            The farm of<br />the future<br />starts <span style={{ color: C.goldLight }}>today.</span>
          </h1>
          <p className="mt-4" style={{ ...serif, fontStyle: "italic", fontSize: 20, color: "rgba(255,255,255,0.6)" }}>
            Farm Smarter.
          </p>
          <p className="mt-6 max-w-[480px]" style={{ color: "rgba(255,255,255,0.75)", fontSize: 16, lineHeight: 1.7 }}>
            Agrax brings together every enterprise on your farm — livestock, crops, orchard, poultry, apiary,
            finances, and team — into one intelligent platform built for the realities of African commercial
            agriculture.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/auth"
              className="agrax-btn inline-flex items-center gap-2 font-medium"
              style={{ background: C.gold, color: "#fff", padding: "16px 32px", fontSize: 17, borderRadius: 12, boxShadow: "0 10px 30px rgba(200,134,26,0.25)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#B5740F"; e.currentTarget.style.transform = "translateY(-1px)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = C.gold; e.currentTarget.style.transform = "translateY(0)"; }}
            >
              <Rocket size={18} /> Start 30-day free trial
            </Link>
            <a
              href="#modules"
              className="agrax-btn inline-flex items-center gap-2 font-medium"
              style={{ border: "1px solid rgba(255,255,255,0.4)", color: "#fff", padding: "16px 32px", fontSize: 17, borderRadius: 12 }}
            >
              See how it works <ChevronRight size={16} />
            </a>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2" style={{ color: "rgba(255,255,255,0.5)", fontSize: 13 }}>
            {["No credit card needed", "30 days free", "Cancel anytime"].map((t) => (
              <span key={t} className="inline-flex items-center gap-2">
                <Check size={14} style={{ color: C.green }} /> {t}
              </span>
            ))}
          </div>
        </div>

        {/* RIGHT — floating dashboard preview */}
        <div className="hidden lg:block">
          <div
            className="agrax-float"
            style={{
              background: "rgba(255,255,255,0.07)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 20,
              padding: 28,
              boxShadow: "0 30px 80px rgba(0,0,0,0.35)",
            }}
          >
            <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 11, letterSpacing: 1 }}>
              SUNRISE FARM · LIVE DASHBOARD
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                { v: "348 L", c: "#6EDB7A", l: "Milk today" },
                { v: "KES 184K", c: C.goldLight, l: "Revenue this month" },
                { v: "142", c: "#fff", l: "Animals registered" },
                { v: "6", c: "#6EDB7A", l: "Active crop plots" },
              ].map((s) => (
                <div key={s.l} style={{ background: "rgba(255,255,255,0.06)", borderRadius: 12, padding: 16 }}>
                  <div style={{ ...serif, fontSize: 28, color: s.c, lineHeight: 1 }}>{s.v}</div>
                  <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 12, marginTop: 6 }}>{s.l}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              <div className="flex items-start gap-2" style={{
                background: "rgba(200,134,26,0.15)", border: "1px solid rgba(200,134,26,0.3)",
                borderRadius: 10, padding: "12px 14px", color: C.goldLight, fontSize: 13
              }}>
                <AlertTriangle size={16} /> <span>Cow #A-14: SCC above threshold — vet check needed</span>
              </div>
              <div className="flex items-start gap-2" style={{
                background: "rgba(46,155,63,0.12)", border: "1px solid rgba(46,155,63,0.25)",
                borderRadius: 10, padding: "12px 14px", color: "#8fe89a", fontSize: 13
              }}>
                <TrendingUp size={16} /> <span>Revenue up 22% vs last month</span>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {[
                { l: "Livestock", g: true }, { l: "Crops" }, { l: "Poultry" },
                { l: "Apiary" }, { l: "AI insights", g: true }, { l: "Finance" },
              ].map((c) => (
                <span key={c.l} style={{
                  fontSize: 11, padding: "4px 10px", borderRadius: 20,
                  background: c.g ? "rgba(46,155,63,0.2)" : "rgba(255,255,255,0.08)",
                  color: c.g ? "#a7e4b0" : "rgba(255,255,255,0.8)",
                  border: `1px solid ${c.g ? "rgba(46,155,63,0.3)" : "rgba(255,255,255,0.12)"}`,
                }}>{c.l}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Field horizon */}
      <svg viewBox="0 0 1440 220" className="absolute bottom-0 left-0 w-full" preserveAspectRatio="none" aria-hidden style={{ height: 180 }}>
        <path d="M0,140 C240,80 480,180 720,120 C960,60 1200,180 1440,110 L1440,220 L0,220 Z" fill="rgba(46,155,63,0.08)" />
        <path d="M0,170 C240,120 480,200 720,150 C960,100 1200,200 1440,150 L1440,220 L0,220 Z" fill="rgba(46,155,63,0.10)" />
        <path d="M0,195 C240,170 480,210 720,180 C960,160 1200,210 1440,185 L1440,220 L0,220 Z" fill="rgba(46,155,63,0.15)" />
        {/* wheat stalks */}
        {[40, 90, 1360, 1400].map((x, i) => (
          <g key={i} transform={`translate(${x} 130)`} fill="rgba(200,134,26,0.30)">
            <rect x="-1" y="0" width="2" height="70" />
            <ellipse cx="-4" cy="6" rx="3" ry="7" />
            <ellipse cx="4" cy="6" rx="3" ry="7" />
            <ellipse cx="-5" cy="18" rx="3" ry="7" />
            <ellipse cx="5" cy="18" rx="3" ry="7" />
          </g>
        ))}
      </svg>
    </section>
  );
}

/* ────────────────────────────────────────────
   Dividers
   ──────────────────────────────────────────── */
function Wave({ from, to, flip = false }: { from: string; to: string; flip?: boolean }) {
  return (
    <div style={{ background: from, overflow: "hidden", lineHeight: 0 }}>
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none" style={{ display: "block", width: "100%", height: 80, transform: flip ? "scaleY(-1)" : undefined }}>
        <path d="M0,40 C240,80 480,0 720,30 C960,60 1200,10 1440,40 L1440,80 L0,80 Z" fill={to} />
      </svg>
    </div>
  );
}
const DividerHeroToFeatures = () => <Wave from={C.navy} to={C.white} />;
const DividerFeaturesToHow = () => <Wave from={C.white} to={C.cream} />;
const DividerHowToWalk = () => <Wave from={C.cream} to={C.white} />;
const DividerWalkToTestimonials = () => <Wave from={C.cream} to={C.navy} />;
const DividerTestimonialsToPricing = () => <Wave from={C.navy} to={C.cream} />;

/* ────────────────────────────────────────────
   Section header helper
   ──────────────────────────────────────────── */
function Eyebrow({ icon, label, color = C.green }: { icon: React.ReactNode; label: string; color?: string }) {
  return (
    <div className="inline-flex items-center gap-2" style={{ color, fontSize: 13, fontWeight: 600 }}>
      {icon} <span>{label}</span>
    </div>
  );
}

/* ────────────────────────────────────────────
   Features
   ──────────────────────────────────────────── */
function Features() {
  const items = [
    { icon: <Mic size={22} />, tone: "green", title: "Capture, don't type",
      body: "Voice-to-text field logs, photo-based receipt scanning, and WhatsApp integrations mean your workers log data where they are, in seconds." },
    { icon: <Brain size={22} />, tone: "navy", title: "AI that farms with you",
      body: "Our AI assistant answers questions about your own farm data in plain language. Ask 'which cow is most profitable?' and get a real answer." },
    { icon: <Camera size={22} />, tone: "gold", title: "Scan disease in seconds",
      body: "Point your phone at a diseased leaf or animal. Agrax identifies the condition, severity, and a treatment plan — before it spreads." },
    { icon: <CreditCard size={22} />, tone: "green", title: "Unlock farm credit",
      body: "Your operational data builds a verified credit profile. Apply for input loans or crop insurance directly from the platform." },
    { icon: <Building2 size={22} />, tone: "navy", title: "Multi-farm, one account",
      body: "Run a cooperative with 10 member farms? Manage every location from a single account with clear data separation." },
    { icon: <Globe2 size={22} />, tone: "gold", title: "Sell directly to buyers",
      body: "List your produce on the Agrax Marketplace. Verified farmers sell with production records attached to every listing." },
  ];
  const iconBox = (tone: string) => tone === "green"
    ? { bg: C.greenPale, fg: C.green }
    : tone === "navy" ? { bg: C.navyTint, fg: C.navy }
    : { bg: C.goldPale, fg: C.gold };
  return (
    <section id="features" style={{ background: C.white, padding: "96px 5%" }}>
      <div className="mx-auto max-w-[1240px]">
        <div className="text-center">
          <Eyebrow icon={<Star size={14} />} label="Why Agrax" />
          <h2 className="mt-3 mx-auto max-w-3xl" style={{ ...serif, fontSize: "clamp(28px,4vw,44px)", lineHeight: 1.15, color: C.navy }}>
            Built for every kind of farm.<br />Designed for every kind of farmer.
          </h2>
          <p className="mt-4 mx-auto max-w-xl" style={{ color: C.muted, fontSize: 16, lineHeight: 1.7 }}>
            Agrax replaces spreadsheets, WhatsApp groups, and paper diaries with one clean, intelligent
            surface — designed with commercial farmers, for commercial farmers.
          </p>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((f, i) => {
            const b = iconBox(f.tone);
            return (
              <Reveal key={f.title} delay={(i % 3) * 0.1}>
                <div className="agrax-feat-card h-full" style={{
                  background: C.white, border: `1px solid ${C.border}`, borderRadius: 16, padding: 30,
                }}>
                  <div className="inline-flex items-center justify-center" style={{
                    background: b.bg, color: b.fg, width: 52, height: 52, borderRadius: 12,
                  }}>{f.icon}</div>
                  <h3 className="mt-5" style={{ ...serif, fontSize: 22, color: C.navy, lineHeight: 1.3 }}>{f.title}</h3>
                  <p className="mt-3" style={{ color: C.muted, fontSize: 15, lineHeight: 1.7 }}>{f.body}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ────────────────────────────────────────────
   How it works
   ──────────────────────────────────────────── */
function HowItWorks() {
  const steps = [
    { n: 1, bg: C.green, title: "Sign up & set up your farm", body: "Create your account, add farm locations, and invite your team in minutes. No IT required." },
    { n: 2, bg: C.navy, title: "Register your animals, plots & hives", body: "Add livestock, crop plots, poultry flocks, orchards, and apiary data. Import from a spreadsheet or start fresh." },
    { n: 3, bg: C.gold, title: "Log daily activities", body: "Your team logs milking, harvests, treatments, and purchases. Agrax calculates, alerts, and reports automatically." },
    { n: 4, bg: C.green, title: "Act on intelligence", body: "Receive prescriptive alerts, apply for finance, sell on the marketplace, and watch your farm run itself." },
  ];
  return (
    <section style={{ background: C.cream, padding: "96px 5%" }}>
      <div className="mx-auto max-w-[1240px]">
        <div className="text-center">
          <Eyebrow icon={<RouteIcon size={14} />} label="How it works" />
          <h2 className="mt-3 mx-auto max-w-3xl" style={{ ...serif, fontSize: "clamp(28px,4vw,44px)", lineHeight: 1.15, color: C.navy }}>
            From sign-up to smarter farming in four steps.
          </h2>
        </div>
        <div className="relative mt-16 grid gap-8 md:grid-cols-4">
          <div className="pointer-events-none absolute top-9 left-0 right-0 hidden md:block" style={{
            height: 2, background: `linear-gradient(90deg, ${C.green}, ${C.gold}, ${C.navy})`, opacity: 0.2,
          }} />
          {steps.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.1}>
              <div className="relative text-center">
                <div className="mx-auto flex items-center justify-center" style={{
                  width: 72, height: 72, borderRadius: 999, background: s.bg, color: "#fff",
                  ...serif, fontSize: 24, fontWeight: 700, boxShadow: `0 10px 30px ${s.bg}33`,
                }}>{s.n}</div>
                <h3 className="mt-5" style={{ fontSize: 16, fontWeight: 700, color: C.navy }}>{s.title}</h3>
                <p className="mt-2 mx-auto max-w-[260px]" style={{ color: C.muted, fontSize: 13, lineHeight: 1.6 }}>{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ────────────────────────────────────────────
   Module walk
   ──────────────────────────────────────────── */
function ModuleWalk() {
  return (
    <section id="modules">
      <WalkRow bg={C.white} number="01" reverse={false}
        badge={{ label: "Livestock", emoji: "🐄", tone: "navy" }}
        h2={<>Know every animal.<br />Miss nothing.</>}
        body="Track lifecycle events, milk production, health checks and breeding cycles down to the individual animal. Agrax flags anomalies before they cost you."
        features={[
          "6 sub-modules: Animals · Groups · Health · Breeding · Production · Medication",
          "Daily milking logs with fat %, protein %, and SCC alerts",
          "One-click quarantine toggle — flags milk as market-unsafe",
          "Automated calving alerts and breeding cycle tracking",
          "Vet logs, vaccination schedules, drug withdrawal tracking",
        ]}
        mock={<LivestockMock />}
      />
      <WalkRow bg={C.cream} number="02" reverse
        badge={{ label: "Crops & Acres", emoji: "🌿", tone: "green" }}
        h2={<>From seed to sale.<br />Every plot tracked.</>}
        body="Manage every field with GPS-linked plot registries. Snap a photo of a suspicious leaf and Agrax's AI returns a diagnosis and treatment plan in seconds."
        features={[
          "3 sub-modules: Fields & Plots · Crop Lifecycle · Disease & Treatment",
          "Plot registry with GPS and cost-per-acre tracking",
          "5-stage crop lifecycle: Seedling → Harvest",
          "AI disease scan: photograph a leaf, get a diagnosis",
          "Treatment logs with withdrawal period clearance",
        ]}
        mock={<CropsMock />}
      />
      <FarmSubModules />
      <WalkRow bg={C.white} number="03" reverse={false}
        badge={{ label: "Business", emoji: "💼", tone: "navy" }}
        h2={<>Run the business<br />side of your farm.</>}
        body="Every sale, every expense, every shilling accounted for. Agrax turns your farm operations into clean, exportable financials — ready for tax, investors or credit."
        features={[
          "Sales & Dispatch — invoices, deliveries, buyer records",
          "Revenue — every income stream tagged to a module",
          "Expenses — feed, inputs, labour, veterinary, fuel",
          "Profit & Loss — live P&L per enterprise (dairy / crops / poultry)",
          "Financial reports — export-ready in one click",
        ]}
        mock={<BusinessMock />}
      />
      <WalkRow bg={C.cream} number="04" reverse
        badge={{ label: "Team", emoji: "👥", tone: "green" }}
        h2={<>Your workers.<br />Managed properly.</>}
        body="Register every worker, track attendance in the field, and run payroll with a single click. No more paper registers, no more payday guesswork."
        features={[
          "Workers — full staff registry with roles & documents",
          "Attendance — daily clock-in with photo & GPS proof",
          "Payroll — automated wages from attendance records",
          "Role-based access — each worker sees only their tasks",
        ]}
        mock={<TeamMock />}
      />
      <WalkRow bg={C.white} number="05" reverse={false}
        badge={{ label: "Intelligence", emoji: "🧠", tone: "gold" }}
        h2={<>Your farm's<br />AI co-pilot.</>}
        body="Ask Agrax anything about your farm. It reads your own production data, flags silent problems, and tells you when to sell for the best price."
        features={[
          "Conversational AI — query your own farm data",
          "Silent production alerts: spots drops before you notice",
          "Market timing: tells you when to sell for best price",
          "Predictive feed sufficiency — days to stockout",
        ]}
        mock={<AiMock />}
      />
      <WalkRow bg={C.cream} number="06" reverse
        badge={{ label: "Agri-Finance", emoji: "💳", tone: "navy" }}
        h2={<>Your farm record<br />is your credit score.</>}
        body="Every log you make quietly builds a verified financial profile. Apply for loans, insurance and inputs directly — no branch visits, no paperwork."
        features={[
          "Auto-generated credit score from your own production data",
          "Direct loan applications — no branch visits",
          "Crop insurance linked to yield data and weather events",
          "Partner institution dashboard for fast underwriting",
        ]}
        mock={<FinanceMock />}
      />
    </section>
  );
}

function FarmSubModules() {
  const subs = [
    { emoji: "🌳", name: "Orchard & Nursery", body: "Fruit trees, seedlings, propagation cycles." },
    { emoji: "🐓", name: "Poultry Lifecycle", body: "Chicks → layers/broilers, feed conversion, mortality." },
    { emoji: "🐝", name: "Apiary Ecosystem", body: "Hives, colonies, honey yield, queen tracking." },
    { emoji: "🌾", name: "Feed Inventory", body: "Silage, concentrates, mineral stock and consumption." },
    { emoji: "🚜", name: "Farm Assets", body: "Machinery, buildings, irrigation, depreciation." },
    { emoji: "🧺", name: "Harvests", body: "Every harvest logged, weighed and costed." },
  ];
  return (
    <div style={{ background: C.white, padding: "72px 5%" }}>
      <div className="mx-auto max-w-[1240px]">
        <div className="text-center">
          <Eyebrow icon={<Sparkles size={14} />} label="Also inside the Farm module" />
          <h2 className="mt-3 mx-auto max-w-3xl" style={{ ...serif, fontSize: "clamp(24px,3.2vw,36px)", lineHeight: 1.15, color: C.navy }}>
            Six more enterprises. One farm.
          </h2>
          <p className="mt-3 mx-auto max-w-xl" style={{ color: C.muted, fontSize: 15, lineHeight: 1.7 }}>
            Whatever your farm produces, Agrax has a home for it — with its own logs, KPIs and reports.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subs.map((s, i) => (
            <Reveal key={s.name} delay={(i % 3) * 0.08}>
              <div className="agrax-feat-card h-full" style={{
                background: "#fff", border: `1px solid ${C.border}`, borderRadius: 14, padding: 22,
              }}>
                <div className="flex items-center gap-3">
                  <span className="grid place-items-center" style={{ width: 44, height: 44, borderRadius: 10, background: C.greenPale, fontSize: 22 }}>{s.emoji}</span>
                  <div style={{ color: C.navy, fontWeight: 700, fontSize: 15 }}>{s.name}</div>
                </div>
                <p className="mt-3" style={{ color: C.muted, fontSize: 13.5, lineHeight: 1.6 }}>{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </div>
  );
}

function WalkRow({
  bg, number, reverse, badge, h2, body, features, mock,
}: {
  bg: string; number: string; reverse: boolean;
  badge: { label: string; emoji: string; tone: "green" | "navy" | "gold" };
  h2: React.ReactNode; body: string; features: string[]; mock: React.ReactNode;
}) {
  const badgeStyle = badge.tone === "green"
    ? { bg: C.greenPale, fg: C.green, br: "rgba(46,155,63,0.25)" }
    : badge.tone === "navy" ? { bg: C.navyTint, fg: C.navy, br: "rgba(11,45,78,0.15)" }
    : { bg: C.goldPale, fg: C.gold, br: "rgba(200,134,26,0.3)" };
  return (
    <div style={{ background: bg, padding: "72px 5%" }}>
      <div className={`mx-auto grid max-w-[1240px] items-center gap-16 lg:grid-cols-2 ${reverse ? "lg:[direction:rtl]" : ""}`}>
        <Reveal className="lg:[direction:ltr]">
          <div style={{ ...serif, fontSize: 72, lineHeight: 1, color: C.sand }}>{number}</div>
          <span className="mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-[13px]"
            style={{ background: badgeStyle.bg, color: badgeStyle.fg, border: `1px solid ${badgeStyle.br}` }}>
            <span>{badge.emoji}</span> {badge.label}
          </span>
          <h2 className="mt-4" style={{ ...serif, fontSize: "clamp(28px,4vw,44px)", lineHeight: 1.1, color: C.navy }}>
            {h2}
          </h2>
          <p className="mt-5" style={{ color: C.muted, fontSize: 15, lineHeight: 1.8 }}>{body}</p>
          <ul className="mt-6 space-y-3">
            {features.map((f) => (
              <li key={f} className="flex items-start gap-3">
                <span className="inline-flex items-center justify-center" style={{
                  width: 22, height: 22, borderRadius: 999, background: C.greenPale, color: C.green, flexShrink: 0, marginTop: 2,
                }}><Check size={13} /></span>
                <span style={{ color: C.navy, fontSize: 14, lineHeight: 1.6 }}>{f}</span>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={0.1} className="lg:[direction:ltr]">
          <div style={{
            background: "#fff", border: `1px solid ${C.border}`, borderRadius: 16, padding: 20,
            boxShadow: "0 20px 60px rgba(11,45,78,0.15)",
          }}>{mock}</div>
        </Reveal>
      </div>
    </div>
  );
}

function MockHeader({ title, badge, badgeTone = "green" }: { title: string; badge: string; badgeTone?: "green" | "navy" }) {
  const s = badgeTone === "green"
    ? { bg: C.greenPale, fg: C.green }
    : { bg: C.navyTint, fg: C.navy };
  return (
    <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: C.border }}>
      <div style={{ color: C.navy, fontWeight: 600, fontSize: 14 }}>{title}</div>
      <span style={{ background: s.bg, color: s.fg, fontSize: 11, padding: "3px 10px", borderRadius: 20, fontWeight: 600 }}>{badge}</span>
    </div>
  );
}

function LivestockMock() {
  return (
    <>
      <MockHeader title="Livestock — Animals" badge="142 active" />
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          { v: "348 L", l: "Today's milk", c: C.navy },
          { v: "290K", l: "Avg SCC", c: C.gold },
          { v: "3", l: "Quarantined", c: "#DC2626" },
        ].map((s) => (
          <div key={s.l} style={{ background: C.cream, borderRadius: 10, padding: 10 }}>
            <div style={{ ...serif, fontSize: 18, color: s.c }}>{s.v}</div>
            <div style={{ color: C.muted, fontSize: 11 }}>{s.l}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-start gap-2" style={{ background: C.goldPale, border: `1px solid rgba(200,134,26,0.25)`, borderRadius: 10, padding: 10, fontSize: 12, color: "#8a5c0f" }}>
        <AlertTriangle size={14} /> <span>Cow #A-14 — SCC above 200K. Vet check required.</span>
      </div>
      <div className="mt-3 divide-y" style={{ borderColor: C.border }}>
        {[
          { id: "Cow #A-14", s: "Quarantine", v: "—", c: "#DC2626" },
          { id: "Cow #B-12", s: "Lactating", v: "14.2 L", c: C.green },
          { id: "Cow #C-03", s: "Lactating", v: "12.5 L", c: C.green },
        ].map((r) => (
          <div key={r.id} className="flex items-center justify-between py-2 text-[13px]">
            <span style={{ color: C.navy, fontWeight: 500 }}>{r.id}</span>
            <span style={{ color: r.c }}>{r.s}</span>
            <span style={{ color: C.muted }}>{r.v}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function CropsMock() {
  return (
    <>
      <MockHeader title="Scan crop / disease" badge="AI powered" />
      <div className="mt-4 grid place-items-center rounded-xl border-2 border-dashed p-6 text-center" style={{ borderColor: C.border, background: C.cream }}>
        <Camera size={26} style={{ color: C.green }} />
        <div className="mt-2 text-[13px]" style={{ color: C.muted }}>Photo uploaded: Plot B-2 tomato leaf</div>
      </div>
      <div className="mt-4" style={{ background: C.greenPale, borderRadius: 12, padding: 14 }}>
        <div className="flex items-center gap-2" style={{ color: C.green, fontWeight: 600, fontSize: 13 }}>
          <Sparkles size={14} /> AI Diagnosis
        </div>
        <div className="mt-1" style={{ color: C.navy, fontWeight: 600, fontSize: 15 }}>Early blight (Alternaria solani)</div>
        <div className="mt-1 text-[12px]" style={{ color: C.muted }}>Confidence: 87% · Severity: Moderate</div>
        <div className="mt-2 text-[13px]" style={{ color: C.navy }}>Treat with Mancozeb 80WP at 2g/L. Repeat after 7 days.</div>
      </div>
    </>
  );
}

function AiMock() {
  const user = { bg: C.navy, fg: "#fff", align: "flex-end" as const };
  const ai = { bg: C.greenPale, fg: C.navy, align: "flex-start" as const };
  const bubble = (t: string, kind: typeof user | typeof ai) => (
    <div className="flex" style={{ justifyContent: kind.align }}>
      <div style={{
        background: kind.bg, color: kind.fg, borderRadius: 14,
        padding: "10px 14px", fontSize: 13, maxWidth: "82%", lineHeight: 1.5,
      }}>{t}</div>
    </div>
  );
  return (
    <>
      <MockHeader title="Agrax AI Assistant" badge="Online" />
      <div className="mt-4 space-y-3">
        {bubble("Which cows are most profitable this month?", user)}
        {bubble("Cow #B-12 and Cow #C-03 lead at 14.2L and 12.5L/day with healthy fat scores. Cow #A-14 is quarantined — factor vet costs into her profitability.", ai)}
        {bubble("When should I sell my maize from Plot A-1?", user)}
        {bubble("Plot A-1 is 38 days from harvest. Prices in Eldoret peak in September — hold 2-3 weeks after harvest if storage is available. 📈", ai)}
      </div>
    </>
  );
}

function FinanceMock() {
  return (
    <>
      <MockHeader title="Agrax Agri-Finance" badge="Profile complete" />
      <div className="mt-6 text-center">
        <div style={{ color: C.muted, fontSize: 11, letterSpacing: 1, textTransform: "uppercase" }}>Farm Credit Score</div>
        <div style={{ ...serif, fontSize: 52, color: C.green, fontWeight: 700, lineHeight: 1 }}>82</div>
        <div className="mt-1" style={{ fontSize: 12, color: C.muted }}>
          out of 100 · <span style={{ color: C.green, fontWeight: 600 }}>Good standing</span>
        </div>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-2">
        {[
          { l: "Production", v: 91 }, { l: "Revenue", v: 78 }, { l: "Health records", v: 85 },
        ].map((s) => (
          <div key={s.l} style={{ background: C.cream, borderRadius: 10, padding: 10, textAlign: "center" }}>
            <div style={{ color: C.muted, fontSize: 11 }}>{s.l}</div>
            <div style={{ ...serif, fontSize: 18, color: C.navy, fontWeight: 700 }}>{s.v}</div>
          </div>
        ))}
      </div>
    </>
  );
}

function BusinessMock() {
  const rows = [
    { l: "Dairy sales", v: "KES 184,500", c: C.green },
    { l: "Crop sales", v: "KES 92,300", c: C.green },
    { l: "Feed & inputs", v: "-KES 61,200", c: "#DC2626" },
    { l: "Labour & payroll", v: "-KES 44,000", c: "#DC2626" },
  ];
  return (
    <>
      <MockHeader title="Business — Profit & Loss" badge="This month" />
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          { l: "Revenue", v: "276.8K", c: C.green },
          { l: "Expenses", v: "105.2K", c: "#DC2626" },
          { l: "Net profit", v: "171.6K", c: C.navy },
        ].map((s) => (
          <div key={s.l} style={{ background: C.cream, borderRadius: 10, padding: 10 }}>
            <div style={{ color: C.muted, fontSize: 11 }}>{s.l}</div>
            <div style={{ ...serif, fontSize: 18, color: s.c, fontWeight: 700 }}>{s.v}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 divide-y" style={{ borderColor: C.border }}>
        {rows.map((r) => (
          <div key={r.l} className="flex items-center justify-between py-2 text-[13px]">
            <span style={{ color: C.navy }}>{r.l}</span>
            <span style={{ color: r.c, fontWeight: 600 }}>{r.v}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function TeamMock() {
  const staff = [
    { n: "Wanjiru M.", r: "Herdsman", s: "Clocked in · 06:12", ok: true },
    { n: "Otieno K.", r: "Field lead", s: "Clocked in · 06:34", ok: true },
    { n: "Achieng P.", r: "Milk parlour", s: "Absent", ok: false },
  ];
  return (
    <>
      <MockHeader title="Team — Attendance" badge="Today" />
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          { l: "Workers", v: 14, c: C.navy },
          { l: "Present", v: 12, c: C.green },
          { l: "Payroll due", v: "KES 44K", c: C.gold },
        ].map((s) => (
          <div key={s.l} style={{ background: C.cream, borderRadius: 10, padding: 10 }}>
            <div style={{ color: C.muted, fontSize: 11 }}>{s.l}</div>
            <div style={{ ...serif, fontSize: 18, color: s.c, fontWeight: 700 }}>{s.v}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 divide-y" style={{ borderColor: C.border }}>
        {staff.map((r) => (
          <div key={r.n} className="flex items-center justify-between py-2 text-[13px]">
            <div>
              <div style={{ color: C.navy, fontWeight: 600 }}>{r.n}</div>
              <div style={{ color: C.muted, fontSize: 11 }}>{r.r}</div>
            </div>
            <span style={{ color: r.ok ? C.green : "#DC2626", fontSize: 12 }}>{r.s}</span>
          </div>
        ))}
      </div>
    </>
  );
}


/* ────────────────────────────────────────────
   Testimonials
   ──────────────────────────────────────────── */
function Testimonials() {
  const cards = [
    { init: "JK", color: C.green, name: "James Kipchoge", role: "Dairy farmer · Eldoret · 85 cows",
      quote: "Before Agrax I was running everything on paper and three different WhatsApp groups. Now I see my entire farm on one screen every morning. My vet costs dropped 30%." },
    { init: "GN", color: C.gold, name: "Grace Njoroge", role: "Horticulture farmer · Nakuru · 5 acres",
      quote: "The disease scan is unbelievable. I photographed a tomato plant, got a diagnosis in ten seconds, and saved an entire 2-acre plot from early blight." },
    { init: "PM", color: "#4A78A8", name: "Peter Muriuki", role: "Cooperative manager · Meru · 12 farms",
      quote: "We manage a cooperative of 12 farms. Agrax lets us see all twelve locations from one dashboard and generate consolidated investor reports in minutes." },
  ];
  return (
    <section style={{ background: C.navy, padding: "96px 5%" }}>
      <div className="mx-auto max-w-[1240px]">
        <div className="text-center">
          <Eyebrow icon={<MessageCircle size={14} />} label="What farmers say" color={C.gold} />
          <h2 className="mt-3 text-white" style={{ ...serif, fontSize: "clamp(28px,4vw,44px)" }}>Real farms. Real results.</h2>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {cards.map((t, i) => (
            <Reveal key={t.init} delay={i * 0.1}>
              <div style={{
                background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.10)",
                borderRadius: 16, padding: 30,
              }}>
                <div style={{ color: C.goldLight, letterSpacing: 2, fontSize: 14 }}>★★★★★</div>
                <p className="mt-4" style={{ ...serif, fontStyle: "italic", fontSize: 15, color: "rgba(255,255,255,0.8)", lineHeight: 1.7 }}>
                  “{t.quote}”
                </p>
                <div className="mt-6 flex items-center gap-3">
                  <div className="grid place-items-center" style={{
                    width: 42, height: 42, borderRadius: 999, background: t.color, color: "#fff", fontWeight: 700, fontSize: 14,
                  }}>{t.init}</div>
                  <div>
                    <div style={{ color: "#fff", fontSize: 14, fontWeight: 600 }}>{t.name}</div>
                    <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 12 }}>{t.role}</div>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ────────────────────────────────────────────
   Pricing
   ──────────────────────────────────────────── */
function Pricing() {
  const [period, setPeriod] = useState<"monthly" | "quarterly" | "yearly">("monthly");
  const price =
    period === "monthly" ? { v: "$3.00", note: "billed monthly" }
    : period === "quarterly" ? { v: "$2.70", note: "billed as $8.10/quarter · Save 10%" }
    : { v: "$2.25", note: "billed as $27/year · Save 25%" };

  const Toggle = ({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) => (
    <button
      onClick={onClick}
      className="rounded-full px-4 py-2 text-[13px] font-medium transition"
      style={{
        background: active ? C.navy : "#fff",
        color: active ? "#fff" : C.navy,
        border: `1px solid ${active ? C.navy : C.border}`,
      }}
    >{label}</button>
  );

  const cards: Array<{
    name: string; featured?: boolean; ctaLabel: string; ctaSolid: boolean; note?: string;
    features: string[];
  }> = [
    {
      name: "Starter",
      ctaLabel: "Start free trial", ctaSolid: false, note: "30 days free · No card required",
      features: ["1 farm location", "Up to 3 team members", "Livestock + Crops modules", "Basic reports", "Sales & dispatch", "Email support"],
    },
    {
      name: "Growth", featured: true, ctaLabel: "Start free trial", ctaSolid: true,
      features: ["Up to 5 farm locations", "Unlimited team members", "All farming modules", "AI assistant + disease scan", "Marketplace listing", "Agrax Agri-Finance access", "Priority support"],
    },
    {
      name: "Cooperative", ctaLabel: "Contact us", ctaSolid: false, note: "Custom pricing for large cooperatives",
      features: ["Unlimited farm locations", "Cooperative dashboard", "Everything in Growth", "Consolidated reporting", "Bulk payroll management", "Dedicated account manager", "Investor-ready reports"],
    },
  ];

  return (
    <section id="pricing" style={{ background: C.cream, padding: "96px 5%" }}>
      <div className="mx-auto max-w-[1240px]">
        <div className="text-center">
          <Eyebrow icon={<Tag size={14} />} label="Simple pricing" />
          <h2 className="mt-3 mx-auto max-w-3xl" style={{ ...serif, fontSize: "clamp(28px,4vw,44px)", lineHeight: 1.15, color: C.navy }}>
            One price. Every feature.<br />No surprises.
          </h2>
          <p className="mt-4 mx-auto max-w-xl" style={{ color: C.muted, fontSize: 16, lineHeight: 1.7 }}>
            We believe every farmer deserves the best tools. Agrax starts at just $3/month — less than a cup of coffee — for the full platform.
          </p>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Toggle active={period === "monthly"} onClick={() => setPeriod("monthly")} label="Monthly" />
          <Toggle active={period === "quarterly"} onClick={() => setPeriod("quarterly")} label="Quarterly" />
          <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: C.goldPale, color: C.gold }}>Save 10%</span>
          <Toggle active={period === "yearly"} onClick={() => setPeriod("yearly")} label="Yearly" />
          <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: C.greenPale, color: C.green }}>Save 25%</span>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3 max-w-[1000px] mx-auto">
          {cards.map((c, i) => (
            <Reveal key={c.name} delay={i * 0.1}>
              <div className="relative h-full" style={{
                background: "#fff", borderRadius: 18, padding: 32,
                border: c.featured ? `1.5px solid ${C.green}` : `1px solid ${C.border}`,
                boxShadow: c.featured ? `0 20px 60px rgba(46,155,63,0.15)` : "0 4px 20px rgba(11,45,78,0.04)",
              }}>
                {c.featured && (
                  <div className="absolute left-1/2 -translate-x-1/2" style={{
                    top: -14, background: C.green, color: "#fff", fontSize: 12, fontWeight: 600,
                    padding: "6px 14px", borderRadius: 20,
                  }}>Most Popular</div>
                )}
                <div style={{ color: C.muted, fontSize: 13, fontWeight: 600, letterSpacing: 1, textTransform: "uppercase" }}>{c.name}</div>
                <div className="mt-3 flex items-baseline gap-1">
                  <span style={{ ...serif, fontSize: 48, color: C.navy, fontWeight: 700, lineHeight: 1 }}>{price.v}</span>
                  <span style={{ color: C.muted, fontSize: 14 }}>/month</span>
                </div>
                <div className="mt-1" style={{ color: C.muted, fontSize: 13 }}>{price.note}</div>
                <ul className="mt-6 space-y-3">
                  {c.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-[14px]" style={{ color: C.navy }}>
                      <Check size={16} style={{ color: C.green, marginTop: 3, flexShrink: 0 }} /> <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/auth"
                  className="mt-8 block rounded-lg py-3 text-center text-[14px] font-medium"
                  style={c.ctaSolid
                    ? { background: C.green, color: "#fff" }
                    : { border: `1.5px solid ${C.navy}`, color: C.navy }}
                >{c.ctaLabel}</Link>
                {c.note && <div className="mt-3 text-center" style={{ color: C.muted, fontSize: 12 }}>{c.note}</div>}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ────────────────────────────────────────────
   Marketplace
   ──────────────────────────────────────────── */
function Marketplace() {
  const items = [
    { emoji: "🥛", name: "Fresh Whole Milk — Grade A", farm: "Sunrise Dairy Farm", loc: "Eldoret", price: "KES 65/litre" },
    { emoji: "🍅", name: "Roma Tomatoes — Export Grade", farm: "Njoroge Horticulture", loc: "Nakuru", price: "KES 120/kg" },
    { emoji: "🍯", name: "Raw Wildflower Honey", farm: "Rift Valley Apiary", loc: "Naivasha", price: "KES 850/500g jar" },
    { emoji: "🥚", name: "Free-Range Eggs — Large", farm: "Kiambu Poultry Farm", loc: "Kiambu", price: "KES 18/egg" },
    { emoji: "🌿", name: "Fresh Kale — Farmer's Bundle", farm: "Meru Green Farms", loc: "Meru", price: "KES 80/bundle" },
    { emoji: "🌱", name: "Avocado Seedlings — Hass", farm: "Muriuki Nursery", loc: "Thika", price: "KES 350/seedling" },
  ];
  const strip = (bg: string, br: string, icon: React.ReactNode, iconColor: string, title: string, body: string) => (
    <div className="flex items-start gap-3 rounded-xl p-4" style={{ background: bg, border: `1px solid ${br}` }}>
      <span className="grid place-items-center" style={{ width: 40, height: 40, borderRadius: 10, background: "#fff", color: iconColor, flexShrink: 0 }}>{icon}</span>
      <div>
        <div style={{ color: C.navy, fontWeight: 600, fontSize: 14 }}>{title}</div>
        <div style={{ color: C.muted, fontSize: 13 }}>{body}</div>
      </div>
    </div>
  );
  return (
    <section id="marketplace" style={{ background: C.white, padding: "96px 5%" }}>
      <div className="mx-auto max-w-[1240px]">
        <div className="grid gap-16 lg:grid-cols-2 items-center">
          <div>
            <Eyebrow icon={<ShoppingCart size={14} />} label="Agrax Marketplace" />
            <h2 className="mt-3" style={{ ...serif, fontSize: "clamp(28px,4vw,44px)", lineHeight: 1.15, color: C.navy }}>
              Fresh from verified farms.<br />Direct to your door.
            </h2>
            <p className="mt-5" style={{ color: C.muted, fontSize: 16, lineHeight: 1.7 }}>
              Every listing on Agrax Marketplace comes from a verified Agrax subscriber. Production records are
              attached to each product — you know exactly what you're buying, and where it came from. No middlemen.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#modules" className="rounded-lg px-5 py-3 text-[14px] font-medium" style={{ background: C.green, color: "#fff" }}>Browse marketplace</a>
              <Link to="/auth" className="rounded-lg px-5 py-3 text-[14px] font-medium" style={{ border: `1.5px solid ${C.navy}`, color: C.navy }}>List your produce</Link>
            </div>
          </div>
          <div className="space-y-4">
            {strip(C.greenPale, "rgba(46,155,63,0.25)", <ShieldCheck size={18} />, C.green, "Verified sellers only", "Every listing backed by production records")}
            {strip(C.goldPale, "rgba(200,134,26,0.25)", <MapPin size={18} />, C.gold, "Farm to buyer, direct", "No middlemen, better prices for everyone")}
            {strip(C.navyTint, "rgba(11,45,78,0.15)", <Users size={18} />, C.navy, "No account needed to buy", "Browse and buy freely — listing requires subscription")}
          </div>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p, i) => (
            <Reveal key={p.name} delay={(i % 3) * 0.1}>
              <div className="agrax-produce-card overflow-hidden" style={{
                border: `1px solid ${C.border}`, borderRadius: 16, background: "#fff",
              }}>
                <div className="relative grid place-items-center" style={{ background: C.cream, height: 140 }}>
                  <span style={{ fontSize: 60 }} aria-hidden>{p.emoji}</span>
                  <span className="absolute" style={{
                    top: 10, right: 10, background: C.green, color: "#fff", fontSize: 11,
                    fontWeight: 600, padding: "3px 8px", borderRadius: 20,
                  }}>✓ Verified</span>
                </div>
                <div className="p-4">
                  <div style={{ color: C.navy, fontWeight: 600, fontSize: 14 }}>{p.name}</div>
                  <div className="mt-1 flex items-center gap-1" style={{ color: C.muted, fontSize: 12 }}>
                    <MapPin size={12} /> {p.farm} · {p.loc}
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span style={{ color: C.green, fontWeight: 700, fontSize: 16 }}>{p.price}</span>
                    <button className="rounded-md text-[13px] font-medium" style={{ background: C.green, color: "#fff", padding: "6px 14px" }}>Order</button>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ────────────────────────────────────────────
   CTA band
   ──────────────────────────────────────────── */
function CtaBand() {
  return (
    <section style={{
      background: `linear-gradient(135deg, ${C.green} 0%, ${C.navy} 100%)`, padding: "80px 5%",
    }}>
      <div className="mx-auto max-w-3xl text-center text-white">
        <h2 style={{ ...serif, fontSize: "clamp(28px,4vw,44px)", lineHeight: 1.15 }}>Ready to farm smarter?</h2>
        <p className="mt-3" style={{ ...serif, fontStyle: "italic", fontSize: 18, color: "rgba(255,255,255,0.85)" }}>
          Join thousands of farms across Kenya already using Agrax.
        </p>
        <Link
          to="/auth"
          className="mt-8 inline-flex items-center gap-2 font-semibold"
          style={{ background: C.gold, color: "#fff", padding: "16px 34px", fontSize: 17, borderRadius: 12, boxShadow: "0 10px 30px rgba(0,0,0,0.2)" }}
        >
          <Rocket size={18} /> Start your 30-day free trial
        </Link>
        <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2" style={{ color: "rgba(255,255,255,0.7)", fontSize: 13 }}>
          {["No credit card", "Full access", "Cancel anytime"].map((t) => (
            <span key={t} className="inline-flex items-center gap-2">
              <Check size={14} style={{ color: C.goldLight }} /> {t}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ────────────────────────────────────────────
   Contact
   ──────────────────────────────────────────── */
function Contact() {
  const [sent, setSent] = useState(false);
  const input = "w-full rounded-lg text-[14px] outline-none";
  const inputStyle: React.CSSProperties = { border: `1.5px solid ${C.border}`, padding: "11px 14px", background: "#fff", color: C.navy };
  const onFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => (e.currentTarget.style.borderColor = C.green);
  const onBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => (e.currentTarget.style.borderColor = C.border);

  return (
    <section id="contact" style={{ background: C.cream, padding: "96px 5%" }}>
      <div className="mx-auto grid max-w-[1240px] gap-16 lg:grid-cols-2">
        <div>
          <Eyebrow icon={<MessageCircle size={14} />} label="Get in touch" />
          <h2 className="mt-3" style={{ ...serif, fontSize: "clamp(28px,4vw,44px)", lineHeight: 1.15, color: C.navy }}>
            We'd love to hear<br />from you.
          </h2>
          <p className="mt-5" style={{ color: C.muted, fontSize: 16, lineHeight: 1.7 }}>
            Whether you're a farmer, a cooperative manager, or a financial institution — we're happy to talk about
            how Agrax can fit into the way you already work.
          </p>
          <div className="mt-8 space-y-5">
            {[
              { icon: <Mail size={18} />, label: "Email us", value: "hello@agrax.com" },
              { icon: <Phone size={18} />, label: "Call or WhatsApp", value: "+254 700 000 000" },
              { icon: <MapPin size={18} />, label: "Based in Nairobi, Kenya", value: "Serving all of East Africa" },
            ].map((r) => (
              <div key={r.label} className="flex items-center gap-4">
                <span className="grid place-items-center" style={{ width: 44, height: 44, borderRadius: 10, background: C.greenPale, color: C.green, flexShrink: 0 }}>{r.icon}</span>
                <div>
                  <div style={{ color: C.muted, fontSize: 12 }}>{r.label}</div>
                  <div style={{ color: C.navy, fontSize: 15, fontWeight: 600 }}>{r.value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); setSent(true); }}
          style={{ background: "#F9F6F0", border: `1px solid ${C.border}`, borderRadius: 20, padding: 36 }}
        >
          <h3 style={{ ...serif, fontSize: 24, color: C.navy }}>Send us a message</h3>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium" style={{ color: C.navy }}>First name</span>
              <input required className={input} style={inputStyle} onFocus={onFocus} onBlur={onBlur} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium" style={{ color: C.navy }}>Last name</span>
              <input required className={input} style={inputStyle} onFocus={onFocus} onBlur={onBlur} />
            </label>
          </div>
          <label className="mt-4 block">
            <span className="mb-1.5 block text-[13px] font-medium" style={{ color: C.navy }}>Email address</span>
            <input type="email" required className={input} style={inputStyle} onFocus={onFocus} onBlur={onBlur} />
          </label>
          <label className="mt-4 block">
            <span className="mb-1.5 block text-[13px] font-medium" style={{ color: C.navy }}>I am a…</span>
            <select required defaultValue="" className={input} style={inputStyle} onFocus={onFocus} onBlur={onBlur}>
              <option value="" disabled>Select one</option>
              <option>Commercial farmer</option>
              <option>Cooperative manager</option>
              <option>Financial institution</option>
              <option>Agribusiness</option>
              <option>Other</option>
            </select>
          </label>
          <label className="mt-4 block">
            <span className="mb-1.5 block text-[13px] font-medium" style={{ color: C.navy }}>Message</span>
            <textarea required rows={5} className={input} style={{ ...inputStyle, minHeight: 110, resize: "vertical" }} onFocus={onFocus} onBlur={onBlur} />
          </label>
          <button
            type="submit" disabled={sent}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg py-3 text-[15px] font-semibold"
            style={{ background: sent ? C.navy : C.green, color: "#fff", cursor: sent ? "default" : "pointer" }}
          >
            {sent ? <>✓ Sent! We'll be in touch within 24h</> : <>Send message <Send size={16} /></>}
          </button>
        </form>
      </div>
    </section>
  );
}

/* ────────────────────────────────────────────
   Footer
   ──────────────────────────────────────────── */
function Footer() {
  const col = (heading: string, links: string[]) => (
    <div>
      <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, fontWeight: 600, letterSpacing: 1, textTransform: "uppercase" }}>{heading}</div>
      <ul className="mt-4 space-y-2">
        {links.map((l) => (
          <li key={l}>
            <a href="#" className="text-[14px]" style={{ color: "rgba(255,255,255,0.6)" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#fff")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(255,255,255,0.6)")}
            >{l}</a>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <footer style={{ background: C.soil, color: "#fff", padding: "64px 5% 32px" }}>
      <div className="mx-auto max-w-[1240px]">
        <div className="grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <img src={agraxLogo.url} alt="Agrax" style={{ height: 64, width: "auto", background: "rgba(255,255,255,0.96)", padding: "8px 14px", borderRadius: 12 }} />
            <div className="mt-4" style={{ ...serif, fontStyle: "italic", fontSize: 18, color: C.goldLight }}>Farm Smarter.</div>
            <p className="mt-4 max-w-sm" style={{ color: "rgba(255,255,255,0.45)", fontSize: 14, lineHeight: 1.7 }}>
              Agrax is Africa's multi-enterprise Agritech cloud ERP. Livestock, crops, orchard, poultry, apiary,
              finances and team — one intelligent platform for the modern farm.
            </p>
          </div>
          {col("Product", ["Features", "Modules", "Pricing", "Changelog", "API docs"])}
          {col("Company", ["About us", "Blog", "Careers", "Contact", "Press"])}
          {col("Legal", ["Privacy policy", "Terms of service", "Data security", "Cookie policy"])}
        </div>
        <div className="mt-12 flex flex-col-reverse items-center justify-between gap-4 border-t pt-6 sm:flex-row" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
          <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 13 }}>
            © 2026 Agrax. All rights reserved. · Built in Kenya 🇰🇪
          </div>
          <div className="flex items-center gap-5" style={{ color: "rgba(255,255,255,0.4)" }}>
            {[Twitter, Linkedin, Facebook, MessageCircle].map((I, i) => (
              <a key={i} href="#" aria-label="social"
                onMouseEnter={(e) => (e.currentTarget.style.color = C.gold)}
                onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(255,255,255,0.4)")}
                style={{ color: "inherit" }}
              >
                <I size={18} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
