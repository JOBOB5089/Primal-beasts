// Builds src/data/generated/artwork.json from approved artwork files.
// Drop official images in public/artwork/cards/<card-slug>.(webp|png|jpg) or public/artwork/items/<item-slug>.(...)
// e.g. public/artwork/cards/frost-fang.png. Runs automatically before `npm run build`.
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const out = { cards: {}, items: {}, concept: {} };
for (const kind of ["cards", "items", "concept"]) {
  const dir = path.join(root, "public", "artwork", kind);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) {
    const m = f.match(/^([a-z0-9-]+)\.(webp|png|jpe?g|avif)$/i);
    if (m) out[kind][m[1].toLowerCase()] = `/artwork/${kind}/${f}`;
  }
}
fs.writeFileSync(path.join(root, "src/data/generated/artwork.json"), JSON.stringify(out, null, 1));
console.log(`artwork: ${Object.keys(out.cards).length} card images, ${Object.keys(out.items).length} item images, ${Object.keys(out.concept).length} concept renders`);
