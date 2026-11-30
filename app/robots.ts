import type { MetadataRoute } from "next";
import { seoNastaveni } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin", "/ucet", "/rezervace", "/odhlaseni"]
      }
    ],
    sitemap: `${seoNastaveni.url}/sitemap.xml`,
    host: seoNastaveni.url
  };
}
