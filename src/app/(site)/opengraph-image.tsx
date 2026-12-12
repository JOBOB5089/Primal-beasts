import { ImageResponse } from "next/og";
import { OG_SIZE, logoDataUrl, packDataUrl } from "@/lib/og";

export const alt = "Primal Beasts — a physical trading card game. Unleash your beast.";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  const [logo, pack] = await Promise.all([logoDataUrl(), packDataUrl()]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "linear-gradient(120deg,#0a0a0c 55%,#1a0d06)", color: "white", padding: 60, alignItems: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={560} height={259} alt="" />
          <div style={{ fontSize: 64, fontWeight: 800, marginTop: 20 }}>UNLEASH YOUR BEAST.</div>
          <div style={{ fontSize: 30, opacity: 0.75, marginTop: 12 }}>80 Dragons, Dinosaurs & Gods · 2 players · ₹599 per pack</div>
        </div>
        <div style={{ display: "flex", width: 330, height: 500, borderRadius: 28, background: "#f1f1f0", alignItems: "center", justifyContent: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pack} width={300} height={450} style={{ objectFit: "contain" }} alt="" />
        </div>
      </div>
    ),
    size,
  );
}
