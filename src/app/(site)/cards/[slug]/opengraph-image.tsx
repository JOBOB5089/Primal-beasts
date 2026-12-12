import { ImageResponse } from "next/og";
import { CARDS, familyOf, getCard } from "@/data/catalog";
import { OG_SIZE, logoDataUrl } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Primal Beasts card";

export function generateStaticParams() {
  return CARDS.map((c) => ({ slug: c.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = getCard(slug)!;
  const fam = familyOf(c.element);
  const logo = await logoDataUrl();
  const accent = c.cardClass === "God" ? "#f5c542" : c.cardClass === "Dinosaur" ? "#7be05a" : "#ff8a3d";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: `radial-gradient(circle at 80% 20%, ${fam.color}44, #0a0a0c 60%)`, color: "white", padding: 64 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 30, color: fam.color, letterSpacing: 4 }}>{`#${String(c.number).padStart(2, "0")} · ${c.cardClass.toUpperCase()} · ${c.element.toUpperCase()}`}</div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={260} height={120} alt="" />
        </div>
        <div style={{ fontSize: 120, fontWeight: 800, marginTop: 30, lineHeight: 1 }}>{c.name}</div>
        {c.subspecies ? <div style={{ fontSize: 36, opacity: 0.7, marginTop: 10 }}>{c.subspecies}</div> : <div style={{ display: "flex" }} />}
        <div style={{ display: "flex", gap: 40, marginTop: "auto", fontSize: 44 }}>
          <div style={{ display: "flex" }}>POWER&nbsp;<span style={{ color: accent }}>{c.power}</span></div>
          <div style={{ display: "flex" }}>HP&nbsp;<span style={{ color: accent }}>{c.hp}</span></div>
          <div style={{ display: "flex", opacity: 0.8 }}>{c.signatureAttack?.name}</div>
        </div>
      </div>
    ),
    size,
  );
}
