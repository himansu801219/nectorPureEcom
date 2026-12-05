import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages: [string, number, MetadataRoute.Sitemap[number]["changeFrequency"]][] = [
    ["", 1, "weekly"],
    ["/about", 0.6, "monthly"],
    ["/contact", 0.5, "monthly"],
    ["/track", 0.4, "yearly"],
    ["/shipping-policy", 0.3, "yearly"],
    ["/refund-policy", 0.3, "yearly"],
    ["/privacy-policy", 0.3, "yearly"],
    ["/terms", 0.3, "yearly"],
  ];
  return pages.map(([path, priority, changeFrequency]) => ({
    url: `${SITE_URL}${path || "/"}`,
    lastModified: now,
    changeFrequency,
    priority,
    ...(path === "" ? { images: [`${SITE_URL}/product/pack-front.png`] } : {}),
  }));
}
