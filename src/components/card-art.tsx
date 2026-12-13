import Image from "next/image";
import type { ReactNode } from "react";
import { cardArtwork, cardConceptArt, type Card } from "@/data/catalog";
import {
  cardDesign,
  type CardDesign,
  type Motif,
  type MotifItem,
} from "@/lib/card-design";

/*
 * Generated "3D" concept artwork. Each card is rendered from its own seeded design (src/lib/card-design.ts):
 * an element backdrop, a lit orb, a shaded creature sigil built from archetype parts, and a particle field.
 * The three layers sit at different depths and shift against each other with the --px / --py CSS variables
 * (set by <Tilt> and the 3D viewer), which gives the parallax depth when the card is tilted.
 *
 * Official artwork (public/artwork/cards/<slug>.*) always replaces the generated design when it exists.
 */

/** Renders children plus a mirror image across x = 50 (sigils are symmetric, front-facing). */
function Sym({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <g transform="matrix(-1 0 0 1 100 0)">{children}</g>
    </>
  );
}

const MOTIF_PATH: Record<Motif, string> = {
  flames: "M0 -6 C 3 -2, 4 1, 2 4 C 1 6, -1 6, -2 4 C -4 1, -2 -1, 0 -6 Z",
  shards: "M0 -7 L 1.6 0 L 0 7 L -1.6 0 Z",
  waves: "M-7 0 Q -3.5 -3 0 0 T 7 0",
  leaves: "M0 -6 C 4 -3, 4 3, 0 6 C -4 3, -4 -3, 0 -6 Z M0 -5 L0 5",
  smoke: "M-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0",
  stars: "M0 -5 L 1 -1 L 5 0 L 1 1 L 0 5 L -1 1 L -5 0 L -1 -1 Z",
  gears:
    "M0 -5 L 4.3 -2.5 L 4.3 2.5 L 0 5 L -4.3 2.5 L -4.3 -2.5 Z M0 -2 a2 2 0 1 0 0.01 0",
  rocks: "M-5 2 L -3 -3 L 2 -4 L 5 0 L 3 4 L -2 4 Z",
  bolts: "M1 -7 L -3 1 L 0 1 L -1 7 L 3 -1 L 0 -1 Z",
  burst: "M0 -6 L1.2 -1.5 L6 -2 L2 1 L4 6 L0 3 L-4 6 L-2 1 L-6 -2 L-1.2 -1.5 Z",
  rays: "M0 -6 L 0.8 -0.8 L 6 0 L 0.8 0.8 L 0 6 L -0.8 0.8 L -6 0 L -0.8 -0.8 Z",
};
const STROKED: Motif[] = ["waves", "gears"];

function MotifShape({
  motif,
  item,
  color,
}: {
  motif: Motif;
  item: MotifItem;
  color: string;
}) {
  const stroked = STROKED.includes(motif);
  return (
    <path
      d={MOTIF_PATH[motif]}
      transform={`translate(${item.x.toFixed(1)} ${item.y.toFixed(1)}) rotate(${item.r.toFixed(0)}) scale(${item.s.toFixed(2)})`}
      fill={stroked ? "none" : color}
      stroke={stroked || motif === "leaves" ? color : "none"}
      strokeWidth={stroked ? 0.9 : 0.4}
      opacity={motif === "smoke" ? item.o * 0.5 : item.o}
    />
  );
}

/** Element-specific floor / atmosphere band at the bottom of the art. */
function Ground({ d, id }: { d: CardDesign; id: string }) {
  const p = d.palette;
  switch (d.motif) {
    case "waves":
      return (
        <g opacity="0.55">
          <path
            d="M0 80 Q 12 74 25 80 T 50 80 T 75 80 T 100 80 V100 H0Z"
            fill={p.dark}
          />
          <path
            d="M0 88 Q 12 83 25 88 T 50 88 T 75 88 T 100 88 V100 H0Z"
            fill={p.deep}
          />
        </g>
      );
    case "flames":
      return (
        <path
          d="M0 100 V84 C 8 76 12 88 18 80 C 24 70 28 86 34 78 C 42 68 46 84 52 76 C 60 66 64 84 70 78 C 78 70 82 86 88 80 C 94 74 96 82 100 80 V100Z"
          fill={`url(#${id}-floor)`}
          opacity="0.85"
        />
      );
    case "rocks":
    case "gears":
      return (
        <g>
          <path
            d="M0 84 L14 80 L26 84 L40 79 L56 83 L70 78 L84 83 L100 80 V100 H0Z"
            fill={p.dark}
            opacity="0.75"
          />
          <path
            d="M0 92 L20 88 L38 92 L60 88 L80 92 L100 89 V100 H0Z"
            fill={p.deep}
            opacity="0.9"
          />
        </g>
      );
    case "leaves":
      return (
        <path
          d="M0 100 V86 C 6 80 8 90 12 84 C 16 78 20 90 24 84 C 30 76 34 90 40 84 C 46 78 50 90 56 84 C 62 78 66 90 72 84 C 78 78 82 90 88 84 C 92 80 96 88 100 84 V100Z"
          fill={p.dark}
          opacity="0.8"
        />
      );
    case "shards":
      return (
        <path
          d="M0 100 V86 L6 78 L10 88 L18 74 L24 88 L32 80 L38 90 L62 90 L68 80 L76 88 L82 74 L90 88 L94 78 L100 86 V100Z"
          fill={p.light}
          opacity="0.35"
        />
      );
    default:
      return (
        <ellipse
          cx="50"
          cy="96"
          rx="46"
          ry="10"
          fill={`url(#${id}-floor)`}
          opacity="0.7"
        />
      );
  }
}

function Eye({
  variant,
  cx,
  cy,
  color,
  deep,
  glow,
}: {
  variant: number;
  cx: number;
  cy: number;
  color: string;
  deep: string;
  glow: string;
}) {
  const shape =
    variant === 0 ? (
      <path
        d={`M${cx - 5} ${cy} Q${cx} ${cy - 4} ${cx + 5} ${cy - 1} Q${cx} ${cy + 3} ${cx - 5} ${cy} Z`}
        fill={color}
      />
    ) : variant === 1 ? (
      <path
        d={`M${cx - 5} ${cy + 1} L${cx + 5} ${cy - 3} L${cx + 3} ${cy + 2} Z`}
        fill={color}
      />
    ) : (
      <circle cx={cx} cy={cy} r="2.6" fill={color} />
    );
  return (
    <g>
      <g filter={`url(#${glow})`} opacity="0.9">
        {shape}
      </g>
      {shape}
      <rect
        x={cx - 0.4}
        y={cy - 2.4}
        width="0.8"
        height="4"
        rx="0.4"
        fill={deep}
      />
    </g>
  );
}

/** Markings on the forehead / snout — another seeded variation. */
function Marking({ variant, color }: { variant: number; color: string }) {
  if (variant === 0)
    return (
      <path d="M50 31 L53 37 L50 43 L47 37 Z" fill={color} opacity="0.85" />
    );
  if (variant === 1)
    return (
      <g
        fill="none"
        stroke={color}
        strokeWidth="1.2"
        opacity="0.75"
        strokeLinecap="round"
      >
        <path d="M45 33 L50 37 L55 33" />
        <path d="M46 38 L50 41 L54 38" />
      </g>
    );
  if (variant === 2)
    return (
      <Sym>
        <path
          d="M54 52 L62 50"
          stroke={color}
          strokeWidth="1"
          opacity="0.7"
          strokeLinecap="round"
        />
        <path
          d="M54 56 L61 55"
          stroke={color}
          strokeWidth="1"
          opacity="0.6"
          strokeLinecap="round"
        />
      </Sym>
    );
  return (
    <g fill={color} opacity="0.7">
      <circle cx="50" cy="34" r="1.3" />
      <circle cx="46.5" cy="38" r="0.9" />
      <circle cx="53.5" cy="38" r="0.9" />
    </g>
  );
}

/** One creature sigil. Returns layers: behind the head, the head silhouette (right half), and details in front. */
function creature(
  d: CardDesign,
  id: string,
): { back: ReactNode; head: string; front: ReactNode; eye: [number, number] } {
  const p = d.palette;
  const P = d.parts;
  const bone = `url(#${id}-bone)`;
  const back = `url(#${id}-back)`;
  const teeth = (
    y: number,
    from: number,
    to: number,
    n: number,
    up = false,
  ) => {
    const step = (to - from) / n;
    let s = "";
    for (let i = 0; i < n; i++) {
      const x = from + i * step;
      s += up
        ? `M${x} ${y} L${x + step / 2} ${y - 3} L${x + step} ${y} Z `
        : `M${x} ${y} L${x + step / 2} ${y + 3} L${x + step} ${y} Z `;
    }
    return s;
  };

  switch (d.archetype) {
    case "dragon": {
      const wings = [
        "M58 52 C 66 40, 76 26, 94 14 C 90 24, 92 30, 88 36 C 84 36, 82 40, 82 46 C 78 44, 74 48, 74 54 C 70 52, 66 56, 62 62 Z",
        Array.from({ length: 5 }, (_, i) => {
          const a = ((-70 + i * 20) * Math.PI) / 180;
          const len = 34 + (i % 2) * 6;
          const tx = 60 + Math.cos(a) * len;
          const ty = 54 + Math.sin(a) * len;
          return `M60 54 L${tx.toFixed(1)} ${ty.toFixed(1)} L${(60 + Math.cos(a + 0.22) * len * 0.55).toFixed(1)} ${(54 + Math.sin(a + 0.22) * len * 0.55).toFixed(1)} Z`;
        }).join(" "),
        "M60 70 C 80 66, 94 76, 90 92 C 86 84, 76 80, 62 82 Z",
      ][P.wing];
      const horns = [
        "M58 34 C 64 22, 72 14, 84 10 C 76 20, 70 28, 63 40 Z",
        "M56 32 L 64 6 L 61 36 Z",
        "M60 34 C 72 24, 86 30, 82 44 C 80 52, 70 50, 72 44 C 76 44, 78 38, 72 34 C 68 32, 64 36, 62 40 Z",
        "M56 32 L 60 14 L 59 33 Z M61 35 L 72 20 L 64 39 Z",
      ][P.horn];
      let spikes = "";
      for (let i = 0; i < P.spikes; i++) {
        const y = 46 + i * 5;
        spikes += `M${66 - i * 0.8} ${y} L${75 - i * 1.2} ${y + 2} L${65 - i * 0.8} ${y + 5} Z `;
      }
      return {
        back: (
          <Sym>
            <path
              d={wings}
              fill={back}
              stroke={p.accent}
              strokeOpacity="0.35"
              strokeWidth="0.5"
            />
          </Sym>
        ),
        head: [
          "M50 26 C 59 26, 67 32, 67 44 C 67 54, 63 62, 60 70 C 58 76, 57 82, 54 86 C 52 88, 50 88, 50 88 Z",
          "M50 28 C 62 28, 72 34, 72 46 C 72 56, 66 62, 62 68 L 60 80 C 56 85, 53 86, 50 86 Z",
          "M50 24 C 56 24, 64 30, 66 40 L 70 48 L 64 54 C 62 64, 58 74, 55 82 L 50 90 Z",
        ][P.crest],
        front: (
          <>
            <Sym>
              <path d={horns} fill={bone} />
              <path d={spikes} fill={p.dark} />
              <path
                d="M53 42 C 57 39, 62 39, 66 42 L 63 44 C 60 42, 56 42, 53 44 Z"
                fill={p.deep}
                opacity="0.7"
              />
              <ellipse cx="53" cy="80" rx="1.1" ry="2" fill={p.deep} />
              {P.jaw > 0 && (
                <path
                  d={
                    P.jaw === 1
                      ? "M53 84 L 54.5 90 L 56 84 Z"
                      : "M52.5 83 L 55 93 L 57 82 Z"
                  }
                  fill={bone}
                />
              )}
            </Sym>
            <Marking variant={P.marking} color={p.accent} />
          </>
        ),
        eye: [59, 47],
      };
    }
    case "rex":
      return {
        back: (
          <Sym>
            <path
              d="M58 30 L 64 18 L 66 30 L 74 22 L 74 34 L 82 30 L 78 42 Z"
              fill={back}
            />
          </Sym>
        ),
        head: "M50 30 C 62 30, 72 36, 73 48 C 74 58, 72 66, 68 72 L 66 84 C 60 88, 54 89, 50 89 Z",
        front: (
          <>
            <Sym>
              {P.horn % 2 === 1 && (
                <path d="M60 38 L 68 26 L 66 40 Z" fill={bone} />
              )}
              <path
                d="M56 40 C 60 37, 66 37, 70 41 L 68 43 C 64 40, 60 40, 56 43 Z"
                fill={p.deep}
                opacity="0.7"
              />
              <path d="M50 72 L 70 70" stroke={p.deep} strokeWidth="1.4" />
              <path d={teeth(71, 51, 69, 6)} fill={bone} />
              <path d={teeth(73, 52, 66, 4, true)} fill={bone} opacity="0.85" />
              <ellipse cx="54" cy="60" rx="1.2" ry="1.8" fill={p.deep} />
            </Sym>
            <Marking variant={P.marking} color={p.accent} />
          </>
        ),
        eye: [62, 45],
      };
    case "horned": {
      let frillSpikes = "";
      const n = 5 + P.spikes;
      for (let i = 0; i <= n; i++) {
        const a = -Math.PI / 2 + (i / n) * (Math.PI * 0.62);
        const x = 50 + Math.cos(a) * 38;
        const y = 50 + Math.sin(a) * 36;
        const x2 = 50 + Math.cos(a) * 45;
        const y2 = 50 + Math.sin(a) * 43;
        frillSpikes += `M${(x - 2).toFixed(1)} ${y.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} L${(x + 2).toFixed(1)} ${(y + 2).toFixed(1)} Z `;
      }
      return {
        back: (
          <Sym>
            <path d={frillSpikes} fill={bone} opacity="0.9" />
            <path
              d="M50 13 C 70 13, 88 28, 88 48 C 88 58, 84 64, 76 66 L 58 54 Z"
              fill={back}
              stroke={p.accent}
              strokeOpacity="0.4"
              strokeWidth="0.6"
            />
            <circle cx="68" cy="30" r="3.4" fill={p.accent} opacity="0.35" />
            <circle cx="78" cy="44" r="2.6" fill={p.accent} opacity="0.3" />
          </Sym>
        ),
        head: "M50 34 C 58 34, 64 40, 64 50 C 64 60, 60 70, 56 80 C 54 86, 52 88, 50 90 Z",
        front: (
          <>
            <Sym>
              <path
                d={
                  P.horn < 2
                    ? "M56 40 C 58 30, 62 20, 66 10 C 66 20, 64 32, 60 42 Z"
                    : "M57 40 C 62 34, 70 30, 76 30 C 70 34, 64 38, 61 44 Z"
                }
                fill={bone}
              />
              <path d="M50 84 L 54 82 L 50 93 Z" fill={bone} />
            </Sym>
            <path
              d={
                P.spikes > 3
                  ? "M48 70 L 50 50 L 52 70 Z"
                  : "M47.5 70 L 50 60 L 52.5 70 Z"
              }
              fill={bone}
            />
          </>
        ),
        eye: [57, 50],
      };
    }
    case "armored":
      return {
        back: (
          <Sym>
            <path d="M50 18 C 72 18, 92 32, 94 52 L 50 52 Z" fill={back} />
            <path
              d="M66 22 L 70 14 L 72 24 Z M80 30 L 87 24 L 85 34 Z M89 42 L 97 40 L 92 48 Z"
              fill={bone}
            />
          </Sym>
        ),
        head: "M50 38 C 64 36, 80 42, 82 52 C 82 62, 72 70, 62 74 C 58 78, 54 80, 50 80 Z",
        front: (
          <>
            <Sym>
              <path
                d="M80 48 L 92 44 L 82 54 Z M82 58 L 92 63 L 80 62 Z"
                fill={bone}
              />
              <g fill={bone} opacity="0.85">
                <circle cx="57" cy="44" r="2" />
                <circle cx="66" cy="45" r="2.3" />
                <circle cx="74" cy="49" r="1.8" />
                <circle cx="61" cy="62" r="1.6" />
              </g>
              <ellipse cx="54" cy="72" rx="1.1" ry="1.6" fill={p.deep} />
            </Sym>
            <circle cx="50" cy="44" r="2.2" fill={bone} opacity="0.9" />
          </>
        ),
        eye: [66, 54],
      };
    case "longneck":
      return {
        back: (
          <Sym>
            <path d="M50 74 C 70 70, 92 80, 96 100 L 50 100 Z" fill={back} />
          </Sym>
        ),
        head: "M50 18 C 57 18, 62 24, 62 32 C 62 40, 58 46, 56 50 C 58 60, 59 76, 61 100 L 50 100 Z",
        front: (
          <>
            <path
              d="M44 22 C 44 12, 56 12, 56 22 Z"
              fill={`url(#${id}-skin)`}
            />
            <Sym>
              <path
                d="M52 44 L 56 46"
                stroke={p.deep}
                strokeWidth="1"
                strokeLinecap="round"
              />
              {Array.from({ length: P.spikes }, (_, i) => (
                <path
                  key={i}
                  d={`M56 ${60 + i * 9} L ${60 + i * 0.3} ${62 + i * 9}`}
                  stroke={p.dark}
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              ))}
            </Sym>
            <Marking variant={3} color={p.accent} />
          </>
        ),
        eye: [56, 30],
      };
    case "flyer":
      return {
        back: (
          <Sym>
            <path
              d="M56 50 C 70 40, 84 34, 99 30 L 95 40 C 87 44, 81 50, 77 58 L 71 56 C 67 60, 63 62, 58 66 Z"
              fill={back}
              stroke={p.accent}
              strokeOpacity="0.4"
              strokeWidth="0.5"
            />
            <path
              d="M60 52 L 95 34 M64 56 L 88 44"
              stroke={p.light}
              strokeOpacity="0.25"
              strokeWidth="0.5"
            />
          </Sym>
        ),
        head: "M50 30 C 56 30, 60 36, 60 44 C 60 52, 56 58, 53 62 L 50 64 Z",
        front: (
          <>
            <path
              d={
                P.crest === 0
                  ? "M47 34 L 50 4 L 53 34 Z"
                  : P.crest === 1
                    ? "M47 34 C 46 20, 54 8, 66 4 C 60 14, 55 24, 53 34 Z"
                    : "M46 34 C 44 22, 50 14, 50 6 C 50 14, 56 22, 54 34 Z"
              }
              fill={`url(#${id}-skin)`}
              stroke={p.accent}
              strokeOpacity="0.5"
              strokeWidth="0.5"
            />
            <path d="M46 60 L 50 94 L 54 60 Z" fill={bone} />
          </>
        ),
        eye: [55, 43],
      };
    case "marine":
      return {
        back: (
          <Sym>
            <path
              d="M66 56 C 76 54, 88 60, 94 72 C 82 72, 74 70, 66 66 Z"
              fill={back}
              stroke={p.accent}
              strokeOpacity="0.4"
              strokeWidth="0.5"
            />
          </Sym>
        ),
        head: "M50 24 C 60 26, 68 40, 68 54 C 68 70, 60 82, 50 90 Z",
        front: (
          <>
            <path d="M47.5 26 L 50 10 L 52.5 26 Z" fill={back} />
            <Sym>
              <path
                d="M61 60 Q 63.5 64 61 68 M64 58 Q 66.5 62 64 66"
                fill="none"
                stroke={p.deep}
                strokeWidth="0.9"
              />
              <path d="M50 77 L 62 73" stroke={p.deep} strokeWidth="1.2" />
              <path d={teeth(75.5, 51, 61, 4)} fill={bone} />
            </Sym>
            <Marking variant={P.marking} color={p.accent} />
          </>
        ),
        eye: [59, 48],
      };
    case "crested":
      return {
        back: <></>,
        head: "M50 32 C 58 32, 64 38, 64 48 C 64 58, 60 68, 57 78 C 55 84, 52 88, 50 88 Z",
        front: (
          <>
            {P.crest === 0 && (
              <path
                d="M49 34 C 50 20, 58 8, 74 4 C 76 8, 64 14, 55 32 Z"
                fill={`url(#${id}-skin)`}
                stroke={p.accent}
                strokeWidth="0.6"
              />
            )}
            {P.crest === 1 && (
              <Sym>
                <path
                  d="M53 33 C 54 22, 58 13, 65 9 C 65 18, 61 28, 57 35 Z"
                  fill={p.accent}
                  opacity="0.9"
                />
              </Sym>
            )}
            {P.crest === 2 && (
              <path
                d="M40 36 C 38 16, 62 16, 60 36 Z"
                fill={`url(#${id}-skin)`}
                stroke={p.accent}
                strokeWidth="0.6"
              />
            )}
            <path
              d="M42 82 C 46 80, 54 80, 58 82 C 56 89, 53 92, 50 92 C 47 92, 44 89, 42 82 Z"
              fill={bone}
            />
            <Marking variant={P.marking} color={p.accent} />
          </>
        ),
        eye: [57, 48],
      };
    case "raptor":
      return {
        back: (
          <Sym>
            {[14, 32, 50].map((a, i) => (
              <ellipse
                key={a}
                cx="50"
                cy="20"
                rx="2.6"
                ry="11"
                transform={`rotate(${a} 50 34)`}
                fill={i % 2 ? p.accent : back}
                opacity={i % 2 ? 0.75 : 1}
              />
            ))}
          </Sym>
        ),
        head: "M50 28 C 57 28, 61 34, 61 44 C 61 56, 57 70, 54 82 C 53 86, 51 88, 50 88 Z",
        front: (
          <>
            <Sym>
              <path
                d="M53 40 C 56 37.5, 60 38, 62 41 L 60 42 C 58 40, 55 40, 53 42 Z"
                fill={p.deep}
                opacity="0.7"
              />
              <path
                d="M62 88 C 70 84, 75 76, 75 66 C 78 76, 75 86, 65 92 Z"
                fill={bone}
              />
              <path d={teeth(78, 51, 55, 2)} fill={bone} />
            </Sym>
            <Marking variant={P.marking} color={p.accent} />
          </>
        ),
        eye: [56, 44],
      };
    case "sail":
      return {
        back: (
          <Sym>
            <path
              d="M50 46 L 50 3 C 63 3, 77 12, 84 28 L 60 50 Z"
              fill={back}
              stroke={p.accent}
              strokeOpacity="0.45"
              strokeWidth="0.6"
            />
            <path
              d="M52 44 L 56 6 M55 46 L 64 8 M58 48 L 72 14 M60 50 L 79 21"
              stroke={p.light}
              strokeOpacity="0.3"
              strokeWidth="0.7"
            />
          </Sym>
        ),
        head: "M50 34 C 56 34, 60 40, 60 48 C 60 60, 56 76, 54 90 C 52 94, 50 94, 50 94 Z",
        front: (
          <>
            <Sym>
              <path d={teeth(84, 51, 54.5, 2)} fill={bone} />
              <ellipse cx="52" cy="88" rx="0.8" ry="1.4" fill={p.deep} />
            </Sym>
            <Marking variant={P.marking} color={p.accent} />
          </>
        ),
        eye: [55, 43],
      };
    case "clawed":
      return {
        back: (
          <Sym>
            <path
              d="M50 48 C 66 46, 82 54, 86 72 L 78 68 L 76 76 L 68 70 L 64 78 L 50 74 Z"
              fill={back}
            />
          </Sym>
        ),
        head: "M50 28 C 57 28, 62 34, 62 42 C 62 52, 56 62, 50 68 Z",
        front: (
          <>
            <Sym>
              {[0, 6, 12].map((o) => (
                <path
                  key={o}
                  d={`M${58 + o * 0.4} ${70 + o * 0.5} C ${68 + o} ${74 + o * 0.4}, ${78 + o * 0.5} ${84 + o * 0.2}, ${82 + o * 0.6} 99 C ${76 + o * 0.5} ${88 + o * 0.2}, ${68 + o} ${80 + o * 0.4}, ${58 + o * 0.4} ${76 + o * 0.5} Z`}
                  fill={bone}
                />
              ))}
            </Sym>
            <path d="M47 62 L 50 74 L 53 62 Z" fill={bone} />
            <Marking variant={P.marking} color={p.accent} />
          </>
        ),
        eye: [56, 42],
      };
    case "titan":
    default:
      return {
        back: <></>,
        head: "M50 26 C 62 26, 70 38, 70 52 C 70 68, 60 82, 50 86 Z",
        front: (
          <Sym>
            <path
              d="M52 40 C 58 38, 64 39, 68 43"
              stroke={p.accent}
              strokeWidth="1"
              fill="none"
              opacity="0.8"
            />
            <path
              d="M58 60 C 62 64, 62 70, 58 76"
              stroke={p.accent}
              strokeWidth="0.8"
              fill="none"
              opacity="0.6"
            />
            <path d="M50 70 L 56 69" stroke={p.deep} strokeWidth="1.2" />
          </Sym>
        ),
        eye: [59, 50],
      };
  }
}

/** Halo, rays and crown for God cards, on top of their base sigil. */
function godOverlay({ d, id }: { d: CardDesign; id: string }) {
  const p = d.palette;
  const rays = Array.from(
    { length: d.parts.rays },
    (_, i) => (i / d.parts.rays) * 360,
  );
  return {
    back: (
      <g>
        <g opacity="0.55">
          {rays.map((a) => (
            <path
              key={a}
              d="M50 46 L 49 4 L 51 4 Z"
              transform={`rotate(${a.toFixed(1)} 50 46)`}
              fill={p.accent}
              opacity="0.5"
            />
          ))}
        </g>
        <circle
          cx="50"
          cy="46"
          r="38"
          fill="none"
          stroke={p.accent}
          strokeWidth="1.4"
          opacity="0.8"
          filter={`url(#${id}-glow)`}
        />
        <circle
          cx="50"
          cy="46"
          r="34"
          fill="none"
          stroke={p.accent}
          strokeWidth="0.4"
          strokeDasharray="1.5 2.5"
          opacity="0.8"
        />
      </g>
    ),
    front: (
      <g>
        {d.parts.crown === 0 && (
          <path
            d="M37 28 L 40 13 L 44.5 23 L 50 6 L 55.5 23 L 60 13 L 63 28 Z"
            fill={`url(#${id}-gold)`}
            stroke="#fff6"
            strokeWidth="0.4"
          />
        )}
        {d.parts.crown === 1 && (
          <path
            d="M36 30 C 40 18, 60 18, 64 30 C 58 25, 42 25, 36 30 Z M50 12 L 53 21 L 50 24 L 47 21 Z"
            fill={`url(#${id}-gold)`}
          />
        )}
        {d.parts.crown === 2 && (
          <g fill={`url(#${id}-gold)`}>
            <circle cx="38" cy="18" r="2.6" />
            <circle cx="50" cy="11" r="3.4" />
            <circle cx="62" cy="18" r="2.6" />
          </g>
        )}
        <path
          d="M50 33 L 52.5 37.5 L 50 42 L 47.5 37.5 Z"
          fill={p.eye}
          filter={`url(#${id}-glow)`}
        />
        <path d="M50 33 L 52.5 37.5 L 50 42 L 47.5 37.5 Z" fill={p.eye} />
      </g>
    ),
  };
}

/** The full layered artwork as one SVG. `uid` must be unique per instance on a page (gradient ids). */
export function GeneratedArt({
  card,
  uid,
  animate = true,
  rich = false,
}: {
  card: Card;
  uid?: string;
  animate?: boolean;
  /** Heavy filter version (clouds, light rays, lit textured skin). Used only to pre-render concept art files. */
  rich?: boolean;
}) {
  const d = cardDesign(card);
  // Rich renders follow the official paintings: a dark, scaly creature lit from behind against a bright element sky.
  const p = rich
    ? { ...d.palette, light: d.palette.light, base: d.palette.dark, dark: d.palette.deep, bg: d.palette.base, bone: d.palette.bone }
    : d.palette;
  const id = `pb-${uid ?? card.slug}`;
  const c = creature({ ...d, palette: p }, id);
  const god = d.god ? godOverlay({ d, id }) : null;
  const tilt = d.parts.tilt.toFixed(1);
  const sx = d.parts.headW.toFixed(3);
  const sy = d.parts.headH.toFixed(3);
  const particleColor = d.motif === "shards" ? "#ffffff" : p.light;
  const seed = d.seed % 997;
  const richDefs = rich ? (
    <>
      <filter id={`${id}-clouds`} x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
        <feTurbulence type="fractalNoise" baseFrequency="0.018 0.03" numOctaves="6" seed={seed} result="n" />
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 1.9 0 -0.75" result="a" />
        <feFlood floodColor={p.light} result="c" />
        <feComposite in="c" in2="a" operator="in" />
      </filter>
      <filter id={`${id}-cloudsdark`} x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
        <feTurbulence type="fractalNoise" baseFrequency="0.025 0.045" numOctaves="5" seed={seed + 7} result="n" />
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 2.2 0 -0.85" result="a" />
        <feFlood floodColor={p.deep} result="c" />
        <feComposite in="c" in2="a" operator="in" />
      </filter>
      <filter id={`${id}-rays`} x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="1.6" />
      </filter>
      <filter id={`${id}-paint`} x="-15%" y="-15%" width="130%" height="140%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed={seed + 3} result="warp" />
        <feDisplacementMap in="SourceGraphic" in2="warp" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="g" />
        <feTurbulence type="turbulence" baseFrequency="0.6" numOctaves="2" seed={seed + 5} result="scales" />
        <feColorMatrix in="scales" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.1" result="scaleA" />
        <feComposite in="scaleA" in2="g" operator="in" result="scaleMask" />
        <feGaussianBlur in="g" stdDeviation="0" result="gg" />
        <feGaussianBlur in="SourceAlpha" stdDeviation="1.3" result="bump" />
        <feSpecularLighting in="bump" surfaceScale="4" specularConstant="1.1" specularExponent="22" lightingColor="#ffffff" result="spec">
          <fePointLight x={d.orb.x} y={d.orb.y - 30} z="40" />
        </feSpecularLighting>
        <feComposite in="spec" in2="g" operator="in" result="specIn" />
        <feDiffuseLighting in="bump" surfaceScale="3" diffuseConstant="1.15" lightingColor="#ffffff" result="diff">
          <feDistantLight azimuth="235" elevation="48" />
        </feDiffuseLighting>
        <feComposite in="gg" in2="diff" operator="arithmetic" k1="1.15" k2="0" k3="0" k4="0" result="lit" />
        <feComposite in="lit" in2="g" operator="in" result="litIn" />
        <feComposite in="scaleMask" in2="litIn" operator="arithmetic" k1="0" k2="0.18" k3="1" k4="0" result="tex" />
        <feComposite in="specIn" in2="tex" operator="arithmetic" k1="0" k2="0.55" k3="1" k4="0" result="out" />
        <feDropShadow dx="0" dy="2.5" stdDeviation="2.4" floodColor="#000" floodOpacity="0.75" />
      </filter>
      <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
        <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed={seed + 11} />
        <feColorMatrix type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.09 0" />
      </filter>
      <radialGradient id={`${id}-vig`} cx="50%" cy="45%" r="72%">
        <stop offset="0.55" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.8" />
      </radialGradient>
      <linearGradient id={`${id}-fog`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.light} stopOpacity="0" />
        <stop offset="1" stopColor={p.light} stopOpacity="0.35" />
      </linearGradient>
    </>
  ) : null;
  const rays = rich
    ? Array.from({ length: 7 }, (_, i) => {
        const a = -150 + i * 22 + (d.seed % 13);
        return (
          <path
            key={i}
            d={`M${d.orb.x} ${d.orb.y} L ${d.orb.x - 2.5} 160 L ${d.orb.x + 2.5} 160 Z`}
            transform={`rotate(${a} ${d.orb.x} ${d.orb.y})`}
            fill={p.light}
            opacity={0.08 + (i % 3) * 0.04}
          />
        );
      })
    : null;

  return (
    <>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden
      >
        <defs>
          <radialGradient
            id={`${id}-bg`}
            cx={`${d.orb.x}%`}
            cy={`${d.orb.y}%`}
            r="80%"
          >
            <stop offset="0" stopColor={p.bg} />
            <stop offset="1" stopColor={p.deep} />
          </radialGradient>
          <radialGradient id={`${id}-orb`} cx="40%" cy="35%" r="65%">
            <stop offset="0" stopColor={p.light} stopOpacity="0.95" />
            <stop offset="0.45" stopColor={p.base} stopOpacity="0.55" />
            <stop offset="1" stopColor={p.base} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-skin`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={p.light} />
            <stop offset="0.45" stopColor={p.base} />
            <stop offset="1" stopColor={p.dark} />
          </linearGradient>
          <linearGradient id={`${id}-back`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={p.base} />
            <stop offset="1" stopColor={p.deep} />
          </linearGradient>
          <linearGradient id={`${id}-bone`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor={p.bone} />
          </linearGradient>
          <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff3c4" />
            <stop offset="0.5" stopColor="#f5c542" />
            <stop offset="1" stopColor="#a8741a" />
          </linearGradient>
          <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={p.accent} stopOpacity="0.8" />
            <stop offset="1" stopColor={p.deep} stopOpacity="0" />
          </linearGradient>
          <radialGradient
            id={`${id}-hl`}
            gradientUnits="userSpaceOnUse"
            cx="50"
            cy="36"
            r="30"
          >
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.4" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <filter
            id={`${id}-glow`}
            x="-50%"
            y="-50%"
            width="200%"
            height="200%"
          >
            <feGaussianBlur stdDeviation="1.4" />
          </filter>
          <filter
            id={`${id}-shadow`}
            x="-20%"
            y="-20%"
            width="140%"
            height="150%"
          >
            <feDropShadow
              dx="0"
              dy="2.5"
              stdDeviation="2"
              floodColor="#000"
              floodOpacity="0.65"
            />
          </filter>
          {richDefs}
        </defs>

        {/* Layer 1 — far: backdrop, lit orb, element motif */}
        <g
          className="pb-layer"
          style={{
            transform:
              "translate(calc(var(--px, 0) * -3px), calc(var(--py, 0) * -3px)) scale(1.08)",
            transformOrigin: "50px 50px",
          }}
        >
          <rect
            x="-10"
            y="-10"
            width="120"
            height="120"
            fill={`url(#${id}-bg)`}
          />
          <circle
            cx={d.orb.x}
            cy={d.orb.y}
            r={d.orb.r}
            fill={`url(#${id}-orb)`}
          />
          {rich && (
            <>
              <rect x="-10" y="-10" width="120" height="120" filter={`url(#${id}-cloudsdark)`} opacity="0.85" />
              <rect x="-10" y="-10" width="120" height="120" filter={`url(#${id}-clouds)`} opacity="0.45" />
              <g filter={`url(#${id}-rays)`}>{rays}</g>
            </>
          )}
          {!rich && d.motifItems.map((m, i) => (
            <MotifShape
              key={i}
              motif={d.motif}
              item={m}
              color={i % 3 === 0 ? p.accent : p.light}
            />
          ))}
          <Ground d={d} id={id} />
        </g>
      </svg>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid meet"
        className="absolute inset-0 h-full w-full overflow-visible"
        aria-hidden
      >
        {/* Layer 2 — mid: the creature sigil, lit from above with a drop shadow for depth */}
        <g
          className="pb-layer"
          style={{
            transform:
              "translate(calc(var(--px, 0) * 3px), calc(var(--py, 0) * 3px))",
            transformOrigin: "50px 50px",
          }}
        >
          {!rich && (
            <ellipse cx="50" cy="95" rx="22" ry="3.5" fill="#000" opacity="0.45" />
          )}
          <g
            transform={`rotate(${tilt} 50 56) translate(50 56) scale(${sx} ${sy}) translate(-50 -56) translate(50 54) scale(${rich ? 1.12 : 0.86}) translate(-50 -54)`}
            filter={rich ? `url(#${id}-paint)` : `url(#${id}-shadow)`}
          >
            {god?.back}
            {c.back}
            {rich && (
              <g filter={`url(#${id}-glow)`} opacity="0.9">
                <Sym>
                  <path d={c.head} fill="none" stroke={d.palette.light} strokeWidth="2.2" />
                </Sym>
              </g>
            )}
            <Sym>
              <path d={c.head} fill={`url(#${id}-skin)`} />
              <path d={c.head} fill={`url(#${id}-hl)`} />
              <path
                d={c.head}
                fill="none"
                stroke={p.accent}
                strokeOpacity="0.55"
                strokeWidth="0.5"
              />
            </Sym>
            {c.front}
            <Sym>
              <Eye
                variant={d.parts.eye}
                cx={c.eye[0]}
                cy={c.eye[1]}
                color={p.eye}
                deep={p.deep}
                glow={`${id}-glow`}
              />
            </Sym>
            {god?.front}
          </g>
        </g>
      </svg>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden
      >
        {/* Layer 3 — near: particles (embers, snow, spores, sparks…) */}
        <g
          className="pb-layer"
          style={{
            transform:
              "translate(calc(var(--px, 0) * 7px), calc(var(--py, 0) * 7px))",
            transformOrigin: "50px 50px",
          }}
        >
          {d.particles.map((q, i) => (
            <circle
              key={i}
              cx={q.x.toFixed(1)}
              cy={q.y.toFixed(1)}
              r={q.r.toFixed(2)}
              fill={i % 4 === 0 ? p.accent : particleColor}
              opacity={q.o.toFixed(2)}
              className={animate ? "pb-drift" : undefined}
              style={
                animate ? { animationDelay: `-${q.d.toFixed(2)}s` } : undefined
              }
            />
          ))}
        </g>
        {rich && (
          <g filter={`url(#${id}-glow)`}>
            {Array.from({ length: 46 }, (_, i) => {
              const r = ((d.seed >>> (i % 24)) ^ (i * 2654435761)) >>> 0;
              const x = (r % 1000) / 10;
              const y = ((r >>> 10) % 1000) / 10;
              return <circle key={i} cx={x} cy={y} r={0.25 + ((r >>> 20) % 10) / 14} fill={i % 3 ? d.palette.light : d.palette.accent} opacity={0.5 + ((r >>> 4) % 5) / 10} />;
            })}
          </g>
        )}
        {rich && (
          <g>
            <rect x="-10" y="70" width="120" height="40" fill={`url(#${id}-fog)`} />
            <rect x="-10" y="-10" width="120" height="120" fill={`url(#${id}-vig)`} />
            <rect x="-10" y="-10" width="120" height="120" filter={`url(#${id}-grain)`} />
          </g>
        )}
      </svg>
    </>
  );
}

/**
 * Card artwork window. Uses the official image if one has been added to /public/artwork/cards/<slug>.*;
 * otherwise renders the card's generated concept design, with a small label so it isn't mistaken for official art.
 */
export function CardArt({
  card,
  priority = false,
  sizes = "(max-width: 768px) 45vw, 260px",
  showLabel = true,
  uid,
}: {
  card: Card;
  priority?: boolean;
  sizes?: string;
  showLabel?: boolean;
  uid?: string;
}) {
  const official = cardArtwork(card);
  const concept = official ? null : cardConceptArt(card);
  const src = official ?? concept;
  if (src) {
    // Raster art in 3D: the picture sits deeper than the card face and slides against the tilt (parallax),
    // with a moving key light and an inner shadow so it reads as a window into the card.
    return (
      <div className="absolute inset-0 overflow-hidden" role="img" aria-label={official ? `${card.name} official card artwork` : `Concept art for ${card.name} (official artwork not yet added)`}>
        <div className="pb-layer absolute -inset-[7%]" style={{ transform: "translate(calc(var(--px, 0) * -9px), calc(var(--py, 0) * -9px))" }}>
          <Image src={src} alt="" fill sizes={sizes} className="object-cover" priority={priority} />
        </div>
        <div className="pb-art-light pointer-events-none absolute inset-0" aria-hidden />
        <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_22px_6px_rgba(0,0,0,0.65)]" aria-hidden />
        {concept && showLabel && (
          <span className="absolute bottom-1 right-1 rounded-sm bg-black/60 px-1 py-px text-[8px] font-semibold uppercase tracking-wider text-white/60">Concept art</span>
        )}
      </div>
    );
  }
  return (
    <div
      className="absolute inset-0"
      role="img"
      aria-label={`Concept design for ${card.name} (official artwork not yet added)`}
    >
      <GeneratedArt card={card} uid={uid} />
      {showLabel && (
        <span className="absolute bottom-1 right-1 rounded-sm bg-black/60 px-1 py-px text-[8px] font-semibold uppercase tracking-wider text-white/60">
          Concept design
        </span>
      )}
    </div>
  );
}
