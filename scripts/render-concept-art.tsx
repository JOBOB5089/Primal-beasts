// Pre-renders rich "concept art" images for every card that has no official artwork yet.
// Output: public/artwork/concept/<slug>.webp. Official art in public/artwork/cards always takes priority.
// Usage: npm run artwork:concept   (needs Playwright + Chromium)
import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { createRequire } from "node:module";
import { CARDS, cardArtwork } from "../src/data/catalog";
import { GeneratedArt } from "../src/components/card-art";

// Playwright is pre-installed globally in the dev container; load it via require so it is not a project dependency.
const { chromium } = createRequire(import.meta.url)("playwright") as {
  chromium: { launch(): Promise<{ newPage(o: object): Promise<{ setContent(h: string): Promise<void>; screenshot(o: object): Promise<unknown> }>; close(): Promise<void> }> };
};

const outDir = path.join(process.cwd(), "public/artwork/concept");
fs.mkdirSync(outDir, { recursive: true });
const only = process.argv.slice(2);
const todo = CARDS.filter((c) => !cardArtwork(c) && (!only.length || only.includes(c.slug)));

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
  for (const card of todo) {
    const svg = renderToStaticMarkup(<GeneratedArt card={card} uid={`r-${card.slug}`} animate={false} rich />);
    await page.setContent(
      `<!doctype html><html><body style="margin:0;background:#000"><div style="position:relative;width:900px;height:900px;overflow:hidden">${svg.replaceAll('class="absolute inset-0 h-full w-full overflow-visible"', 'style="position:absolute;inset:0;width:100%;height:100%"').replaceAll('class="absolute inset-0 h-full w-full"', 'style="position:absolute;inset:0;width:100%;height:100%"')}</div></body></html>`,
    );
    const png = path.join(outDir, `${card.slug}.png`);
    await page.screenshot({ path: png, clip: { x: 0, y: 0, width: 900, height: 900 } });
    console.log("rendered", card.slug);
  }
  await browser.close();
}
main();
