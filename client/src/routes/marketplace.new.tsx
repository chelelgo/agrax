import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Camera, X } from "lucide-react";
import { toast } from "sonner";
import { C, Eyebrow, cardStyle, display, pillStyle } from "@/components/market/market-ui";
import { CATEGORIES, COUNTIES } from "@/lib/market-listings";
import { useAuthUser, useMemberships } from "@/lib/auth-hooks";

export const Route = createFileRoute("/marketplace/new")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Create a listing · Agrax Marketplace" },
      { name: "description", content: "Agrax subscribers can list farm produce, livestock, seedlings and inputs on the Agrax Marketplace for free." },
      { property: "og:title", content: "List your produce on the Agrax Marketplace" },
      { property: "og:description", content: "Reach thousands of verified buyers across Kenya. Free for Agrax subscribers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewListing,
});

const label: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: C.navy, display: "block", marginBottom: 6 };
const field: React.CSSProperties = {
  width: "100%", border: `1px solid ${C.border}`, borderRadius: 10, padding: "11px 14px",
  fontSize: 14, color: C.navy, background: "#fff", outline: "none",
};

const UNITS = ["per kg", "per litre", "per piece", "per crate", "per bundle", "per head", "per jar", "per bag", "negotiable"];
const QTY_UNITS = ["kg", "litres", "pieces", "crates", "bundles", "head", "jars", "bags"];
const FREQ = ["One-time", "Daily", "Weekly", "Monthly"];

function NewListing() {
  const { user, loading } = useAuthUser();
  const memberships = useMemberships(user?.id);
  const subscriber = !!user && (memberships.data?.length ?? 0) > 0;

  if (loading || (user && memberships.isLoading)) {
    return <div style={{ padding: "120px 5%", textAlign: "center", color: C.gray }}>Loading…</div>;
  }

  return (
    <main style={{ padding: "44px 5% 80px" }}>
      <div className="mx-auto max-w-[900px]">
        <Eyebrow>Create a listing</Eyebrow>
        <h1 style={{ ...display, fontSize: "clamp(26px,3.2vw,38px)", color: C.navy, marginTop: 12 }}>
          List your produce on the Agrax Marketplace
        </h1>
        <p style={{ color: C.gray, fontSize: 15, marginTop: 10, maxWidth: 560 }}>
          Listings are free for Agrax subscribers and carry the verified badge with your production records attached.
        </p>

        <div className="mt-8">{subscriber ? <ListingForm /> : <Gate signedIn={!!user} />}</div>
      </div>
    </main>
  );
}

function Gate({ signedIn }: { signedIn: boolean }) {
  return (
    <div style={{ ...cardStyle, padding: 40, textAlign: "center" }}>
      <div style={{ fontSize: 40 }} aria-hidden>🔒</div>
      <h2 style={{ ...display, fontSize: 22, color: C.navy, marginTop: 12 }}>
        Only Agrax subscribers can create listings
      </h2>
      <ul style={{ color: C.gray, fontSize: 14, marginTop: 16, lineHeight: 2, display: "inline-block", textAlign: "left" }}>
        <li>· Free listings for all subscribers</li>
        <li>· Verified seller badge on all your listings</li>
        <li>· Production records auto-attached</li>
        <li>· Reach buyers across Kenya</li>
      </ul>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to="/auth" style={pillStyle("green")}>{signedIn ? "Set up your farm" : "Start free trial"}</Link>
        <Link to="/auth" style={pillStyle("gold")}>Join Pioneer Program</Link>
      </div>
    </div>
  );
}

function ListingForm() {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES[0].key);
  const [description, setDescription] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState(UNITS[0]);
  const [negotiable, setNegotiable] = useState(true);
  const [qty, setQty] = useState("");
  const [qtyUnit, setQtyUnit] = useState(QTY_UNITS[0]);
  const [freq, setFreq] = useState(FREQ[2]);
  const [county, setCounty] = useState("Nakuru");
  const [town, setTown] = useState("");
  const [photos, setPhotos] = useState<{ name: string; url: string }[]>([]);
  const [showPhone, setShowPhone] = useState(true);
  const [showWa, setShowWa] = useState(true);
  const [prefer, setPrefer] = useState("Both");
  const [preview, setPreview] = useState(false);

  const valid = useMemo(
    () => name.trim().length > 2 && Number(price) > 0 && qty.trim() !== "" && town.trim() !== "",
    [name, price, qty, town]
  );

  const addTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const t = tagInput.trim();
    if (t && !tags.includes(t) && tags.length < 8) setTags([...tags, t]);
    setTagInput("");
  };

  const onFiles = (files: FileList | null) => {
    if (!files) return;
    const next = [...photos];
    for (const f of Array.from(files)) {
      if (next.length >= 5) { toast.error("Maximum 5 photos"); break; }
      if (f.size > 5 * 1024 * 1024) { toast.error(`${f.name} is larger than 5MB`); continue; }
      next.push({ name: f.name, url: URL.createObjectURL(f) });
    }
    setPhotos(next);
  };

  const publish = () => {
    if (!valid) { toast.error("Fill in the product name, price, quantity and town first"); return; }
    toast.success("Listing published — it is now live on the Agrax Marketplace");
    setPreview(false);
  };

  return (
    <div style={{ ...cardStyle, padding: 32 }}>
      {/* 1 — product */}
      <Section title="Product details">
        <div>
          <label style={label}>Product name *</label>
          <input value={name} onChange={(e) => setName(e.target.value)} style={field}
            placeholder="e.g. Fresh Grade A Milk, Hass Avocados, Broiler Chickens" />
        </div>
        <div>
          <label style={label}>Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} style={field}>
            {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.emoji} {c.label}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label style={label}>Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)}
            style={{ ...field, minHeight: 120, resize: "vertical" }}
            placeholder="Describe your produce — quality, how it was grown/raised, harvest date, etc." />
        </div>
        <div className="sm:col-span-2">
          <label style={label}>Tags</label>
          <input value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={addTag} style={field}
            placeholder="Add keywords e.g. organic, Grade A, weekly supply — press Enter" />
          {tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {tags.map((t) => (
                <span key={t} className="inline-flex items-center gap-2"
                  style={{ background: "#EAF4EC", color: C.green, borderRadius: 999, fontSize: 12, fontWeight: 600, padding: "5px 12px" }}>
                  {t}
                  <button type="button" aria-label={`Remove ${t}`} onClick={() => setTags(tags.filter((x) => x !== t))}>
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </Section>

      {/* 2 — pricing */}
      <Section title="Pricing & availability">
        <div>
          <label style={label}>Price (KES) *</label>
          <div className="flex items-center gap-2" style={{ ...field, padding: "0 14px" }}>
            <span style={{ color: C.gray, fontSize: 13 }}>KES</span>
            <input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)}
              style={{ border: "none", outline: "none", padding: "11px 0", width: "100%", fontSize: 14, color: C.navy }} placeholder="65" />
          </div>
        </div>
        <div>
          <label style={label}>Price unit</label>
          <select value={unit} onChange={(e) => setUnit(e.target.value)} style={field}>
            {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2 flex items-center justify-between" style={{ background: C.cream, borderRadius: 12, padding: "12px 16px" }}>
          <span style={{ fontSize: 14, color: C.navy, fontWeight: 600 }}>Price is negotiable</span>
          <Toggle on={negotiable} onChange={setNegotiable} label="Price is negotiable" />
        </div>
        <div>
          <label style={label}>Quantity available *</label>
          <div className="flex gap-2">
            <input type="number" min={0} value={qty} onChange={(e) => setQty(e.target.value)} style={field} placeholder="400" />
            <select value={qtyUnit} onChange={(e) => setQtyUnit(e.target.value)} style={{ ...field, maxWidth: 140 }}>
              {QTY_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label style={label}>Supply frequency</label>
          <select value={freq} onChange={(e) => setFreq(e.target.value)} style={field}>
            {FREQ.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
      </Section>

      {/* 3 — location */}
      <Section title="Location">
        <div>
          <label style={label}>County</label>
          <select value={county} onChange={(e) => setCounty(e.target.value)} style={field}>
            {COUNTIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label style={label}>Town / area *</label>
          <input value={town} onChange={(e) => setTown(e.target.value)} style={field} placeholder="e.g. Naivasha" />
        </div>
      </Section>

      {/* 4 — photos */}
      <Section title="Photos">
        <div className="sm:col-span-2">
          <label
            style={{
              display: "block", border: `2px dashed ${C.green}`, borderRadius: 16, padding: "34px 20px",
              textAlign: "center", background: "#FAFDFA", cursor: "pointer",
            }}
          >
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden
              onChange={(e) => onFiles(e.target.files)} />
            <Camera size={26} color={C.green} style={{ margin: "0 auto" }} />
            <div style={{ color: C.navy, fontWeight: 600, fontSize: 14, marginTop: 10 }}>
              Upload up to 5 photos of your produce
            </div>
            <div style={{ color: C.gray, fontSize: 12, marginTop: 4 }}>JPG, PNG or WEBP · max 5MB per photo</div>
          </label>
          {photos.length > 0 && (
            <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
              {photos.map((p, i) => (
                <div key={p.url} style={{ position: "relative", borderRadius: 12, overflow: "hidden", border: `1px solid ${C.border}` }}>
                  <img src={p.url} alt={p.name} loading="lazy" style={{ width: "100%", height: 80, objectFit: "cover" }} />
                  <button
                    type="button" aria-label={`Remove photo ${i + 1}`}
                    onClick={() => setPhotos(photos.filter((x) => x.url !== p.url))}
                    style={{ position: "absolute", top: 4, right: 4, background: "#fff", borderRadius: 999, width: 20, height: 20, display: "grid", placeItems: "center" }}
                  >
                    <X size={12} color={C.navy} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Section>

      {/* 5 — contact */}
      <Section title="Contact preferences">
        <div className="sm:col-span-2 space-y-3">
          <div className="flex items-center justify-between" style={{ background: C.cream, borderRadius: 12, padding: "12px 16px" }}>
            <span style={{ fontSize: 14, color: C.navy, fontWeight: 600 }}>Show phone number</span>
            <Toggle on={showPhone} onChange={setShowPhone} label="Show phone number" />
          </div>
          <div className="flex items-center justify-between" style={{ background: C.cream, borderRadius: 12, padding: "12px 16px" }}>
            <span style={{ fontSize: 14, color: C.navy, fontWeight: 600 }}>Show WhatsApp</span>
            <Toggle on={showWa} onChange={setShowWa} label="Show WhatsApp" />
          </div>
          <div>
            <label style={label}>Preferred contact method</label>
            <div className="flex flex-wrap gap-4">
              {["Phone", "WhatsApp", "Both"].map((m) => (
                <label key={m} className="flex items-center gap-2" style={{ fontSize: 14, color: C.navy }}>
                  <input type="radio" name="prefer" checked={prefer === m} onChange={() => setPrefer(m)} style={{ accentColor: C.green }} />
                  {m}
                </label>
              ))}
            </div>
          </div>
        </div>
      </Section>

      {preview && (
        <div style={{ background: C.cream, border: `1px solid ${C.border}`, borderRadius: 16, padding: 20, marginTop: 8 }}>
          <div style={{ ...display, fontSize: 16, color: C.navy }}>Listing preview</div>
          <div style={{ color: C.navy, fontWeight: 700, fontSize: 15, marginTop: 10 }}>{name || "Untitled listing"}</div>
          <div style={{ color: C.green, fontWeight: 700, fontSize: 18 }}>
            KES {price || 0} {unit} {negotiable ? <span style={{ color: C.gray, fontSize: 12, fontStyle: "italic" }}>(Negotiable)</span> : null}
          </div>
          <div style={{ color: C.gray, fontSize: 13, marginTop: 4 }}>
            {qty || 0} {qtyUnit} · {freq} · {town || "town"}, {county} · Contact via {prefer}
            {showPhone ? " · phone shown" : ""}{showWa ? " · WhatsApp shown" : ""}
          </div>
          {description && <p style={{ color: C.gray, fontSize: 13, marginTop: 8 }}>{description}</p>}
        </div>
      )}

      <div className="mt-8 flex flex-wrap justify-end gap-3">
        <button type="button" onClick={() => setPreview((v) => !v)} style={pillStyle("ghost")}>
          {preview ? "Hide preview" : "Preview listing"}
        </button>
        <button type="button" onClick={publish} style={pillStyle("green", "lg")}>Publish listing →</button>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 style={{ fontSize: 16, fontWeight: 700, color: C.navy, marginBottom: 16 }}>{title}</h2>
      <div className="grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Toggle({ on, onChange, label: aria }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} aria-label={aria} onClick={() => onChange(!on)}
      style={{
        width: 44, height: 24, borderRadius: 999, background: on ? C.green : C.border,
        position: "relative", transition: "background .15s ease", flexShrink: 0,
      }}
    >
      <span
        style={{
          position: "absolute", top: 3, left: on ? 23 : 3, width: 18, height: 18, borderRadius: 999,
          background: "#fff", transition: "left .15s ease",
        }}
      />
    </button>
  );
}
