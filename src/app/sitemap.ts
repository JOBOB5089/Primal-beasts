import type { MetadataRoute } from "next";
import { CARDS } from "@/data/catalog";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/discover", "/cards", "/items", "/how-to-play", "/order", "/privacy"].map((p) => ({
    url: `${SITE_URL}${p}`,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : p === "/cards" || p === "/order" ? 0.9 : 0.7,
  }));
  return [...pages, ...CARDS.map((c) => ({ url: `${SITE_URL}/cards/${c.slug}`, changeFrequency: "monthly" as const, priority: 0.6 }))];
}
