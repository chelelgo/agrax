import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { Heart, MapPin, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import {
  C, Eyebrow, RatingChip, SellerBand, cardStyle, display, pillStyle, serifItalic, useSaved,
} from "@/components/market/market-ui";
import { KES, catMeta, initials, listings, posted } from "@/lib/market-listings";

export const Route = createFileRoute("/marketplace/$id")({
  loader: ({ params }) => {
    const listing = listings.find((l) => l.id === params.id);
    if (!listing) throw notFound();
    return { listing };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Listing unavailable · Agrax Marketplace" }, { name: "robots", content: "noindex" }] };
    }
    const l = loaderData.listing;
    const title = `${l.name} · ${l.farm} · Agrax Marketplace`;
    const desc = `${KES(l.price)} per ${l.unit} — ${l.availability} from ${l.farm}, ${l.town}, ${l.county}. Verified Agrax farm listing.`;
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: ListingDetail,
  notFoundComponent: ListingMissing,
});

function ListingDetail() {
  const { listing: l } = Route.useLoaderData();
  const meta = catMeta(l.category);
  const { isSaved, toggle } = useSaved();
  const [active, setActive] = useState(0);
  const thumbs = [meta.emoji, "📷", "🌿", "📦"];
  const wa = `https://wa.me/254700000000?text=${encodeURIComponent(
    `Hello ${l.farm}, I'm interested in your Agrax Marketplace listing: ${l.name} (${l.id}) at ${KES(l.price)}/${l.unit}.`
  )}`;

  return (
    <main style={{ padding: "36px 5% 0" }}>
      <div className="mx-auto max-w-[1240px]">
        <Link to="/marketplace" search={{ category: "", location: "", q: "", sort: "latest" }} style={{ color: C.green, fontSize: 13, fontWeight: 600 }}>← Back to marketplace</Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          {/* LEFT */}
          <div>
            <div
              style={{
                ...cardStyle, height: 400, display: "grid", placeItems: "center",
                background: `linear-gradient(150deg, #EAF4EC, ${C.cream})`,
              }}
            >
              <span style={{ fontSize: 120 }} aria-hidden>{thumbs[active]}</span>
            </div>
            <div className="mt-3 flex gap-3">
              {thumbs.map((t, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActive(i)}
                  aria-label={`Photo ${i + 1}`}
                  style={{
                    width: 80, height: 80, borderRadius: 12, background: "#fff",
                    border: `1px solid ${i === active ? C.green : C.border}`, display: "grid",
                    placeItems: "center", fontSize: 30, cursor: "pointer",
                  }}
                >
                  <span aria-hidden>{t}</span>
                </button>
              ))}
            </div>

            <div className="mt-7">
              <Eyebrow>{meta.emoji} {meta.label}</Eyebrow>
              <h1 style={{ ...display, fontSize: 28, color: C.navy, marginTop: 10 }}>{l.name}</h1>
              <div className="mt-3 flex flex-wrap items-baseline gap-2">
                <span style={{ color: C.green, fontSize: 28, fontWeight: 700 }}>{KES(l.price)} / {l.unit}</span>
                {l.negotiable && <span style={{ color: C.gray, fontSize: 14, fontStyle: "italic" }}>(Negotiable)</span>}
              </div>

              <div style={{ ...cardStyle, marginTop: 22, overflow: "hidden" }}>
                <table className="w-full" style={{ fontSize: 14 }}>
                  <tbody>
                    {[
                      ["Category", `${meta.emoji} ${meta.label}`],
                      ["Available", `${l.availability} · ${l.frequency}`],
                      ["Location", `${l.town}, ${l.county}`],
                      ["Listed", posted(l.postedDaysAgo)],
                      ["Condition", l.condition],
                    ].map(([k, v], i) => (
                      <tr key={k} style={{ borderTop: i ? `1px solid ${C.border}` : undefined }}>
                        <td style={{ padding: "12px 16px", color: C.gray, width: 160 }}>{k}</td>
                        <td style={{ padding: "12px 16px", color: C.navy, fontWeight: 600 }}>{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <h2 style={{ ...display, fontSize: 18, color: C.navy, marginTop: 28 }}>Description</h2>
              <p style={{ color: C.gray, fontSize: 15, marginTop: 8, lineHeight: 1.7, maxWidth: 640 }}>{l.description}</p>

              <div className="mt-6 flex flex-wrap gap-2">
                {l.tags.map((t: string) => (
                  <span key={t} style={{ background: "#fff", border: `1px solid ${C.border}`, color: C.navy, borderRadius: 999, fontSize: 12, fontWeight: 500, padding: "6px 14px" }}>
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT */}
          <div className="space-y-5">
            <div style={{ ...cardStyle, padding: 24, borderTop: `3px solid ${C.green}` }}>
              <div className="flex items-center gap-3">
                <div style={{ width: 56, height: 56, borderRadius: 999, background: C.green, color: "#fff", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 18 }}>
                  {initials(l.farm)}
                </div>
                <div className="min-w-0">
                  <div style={{ fontSize: 18, fontWeight: 700, color: C.navy }} className="truncate">{l.farm}</div>
                  <div className="mt-1 inline-flex items-center gap-1" style={{ background: "#EAF4EC", color: C.green, fontSize: 11, fontWeight: 700, borderRadius: 999, padding: "3px 10px" }}>
                    <ShieldCheck size={12} /> Verified Agrax Subscriber
                  </div>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-1" style={{ color: C.gray, fontSize: 14 }}>
                <MapPin size={14} /> {l.town}, {l.county}
              </div>
              <div style={{ color: C.gray, fontSize: 12, marginTop: 4 }}>Member since {l.memberSince}</div>
              <div className="mt-2 flex items-center gap-2" style={{ color: C.gray, fontSize: 12 }}>
                {l.farmListings} listings · <RatingChip rating={l.rating} /> rating
              </div>

              <div style={{ height: 1, background: C.border, margin: "20px 0" }} />

              <div className="space-y-3">
                <a href="tel:+254700000000" style={{ ...pillStyle("green", "lg"), width: "100%" }}>
                  <Phone size={16} /> Contact seller
                </a>
                <a href={wa} target="_blank" rel="noreferrer" style={{ ...pillStyle("ghost", "lg"), width: "100%" }}>
                  <MessageCircle size={16} /> WhatsApp seller
                </a>
                <button
                  type="button"
                  onClick={() => toggle(l.id)}
                  style={{ ...pillStyle("ghost"), width: "100%", border: `1px solid ${C.border}`, color: C.gray }}
                >
                  <Heart size={15} color={isSaved(l.id) ? C.green : C.gray} fill={isSaved(l.id) ? C.green : "none"} />
                  {isSaved(l.id) ? "Saved listing" : "Save listing"}
                </button>
              </div>
            </div>

            <div style={{ background: C.cream, border: `1px solid ${C.border}`, borderRadius: 16, padding: 20 }}>
              <div style={{ color: C.navy, fontWeight: 700, fontSize: 14 }}>🛡 Buyer safety tips</div>
              <ul style={{ color: C.gray, fontSize: 13, marginTop: 10, lineHeight: 1.9 }}>
                <li>· Meet in a safe public location</li>
                <li>· Inspect produce before payment</li>
                <li>· Use M-Pesa for safe transactions</li>
              </ul>
            </div>

            <div style={{ ...serifItalic, color: C.green, fontSize: 18, textAlign: "center" }}>Farm Smarter.</div>
          </div>
        </div>
      </div>

      <div className="mt-16">
        <SellerBand />
      </div>
    </main>
  );
}

function ListingMissing() {
  return (
    <main style={{ padding: "96px 5%", textAlign: "center" }}>
      <div style={{ fontSize: 46 }} aria-hidden>🌿</div>
      <h1 style={{ ...display, fontSize: 26, color: C.navy, marginTop: 10 }}>This listing is no longer available</h1>
      <p style={{ color: C.gray, fontSize: 14, marginTop: 8 }}>It may have sold out. Browse other verified farm listings instead.</p>
      <div className="mt-6 flex justify-center">
        <Link to="/marketplace" search={{ category: "", location: "", q: "", sort: "latest" }} style={pillStyle("green")}>Back to marketplace</Link>
      </div>
    </main>
  );
}
