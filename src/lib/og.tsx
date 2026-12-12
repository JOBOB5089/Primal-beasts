import { readFile } from "node:fs/promises";
import path from "node:path";

export const OG_SIZE = { width: 1200, height: 630 };

export async function logoDataUrl() {
  const buf = await readFile(path.join(process.cwd(), "public/images/brand/logo.png"));
  return `data:image/png;base64,${buf.toString("base64")}`;
}
export async function packDataUrl() {
  const buf = await readFile(path.join(process.cwd(), "public/images/pack/pack-front.jpg"));
  return `data:image/jpeg;base64,${buf.toString("base64")}`;
}
