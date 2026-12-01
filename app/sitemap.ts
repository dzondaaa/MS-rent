import type { MetadataRoute } from "next";
import { seznamZverejnenychNabidek } from "@/lib/offers";
import { seoNastaveni } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const statickeStranky: MetadataRoute.Sitemap = [
    { url: seoNastaveni.url, changeFrequency: "weekly", priority: 1 },
    { url: seoNastaveni.url + "/nabidka", changeFrequency: "weekly", priority: 0.9 },
    { url: seoNastaveni.url + "/o-nas", changeFrequency: "monthly", priority: 0.6 },
    { url: seoNastaveni.url + "/faq", changeFrequency: "monthly", priority: 0.6 },
    { url: seoNastaveni.url + "/kontakt", changeFrequency: "monthly", priority: 0.8 },
    { url: seoNastaveni.url + "/podminky", changeFrequency: "yearly", priority: 0.2 },
    { url: seoNastaveni.url + "/soukromi", changeFrequency: "yearly", priority: 0.2 }
  ];

  const nabidkyAktualni = await seznamZverejnenychNabidek();
  const strankyNabidek: MetadataRoute.Sitemap = nabidkyAktualni.map((nabidkaAktualni) => ({
    url: seoNastaveni.url + "/nabidka/" + nabidkaAktualni.slug,
    changeFrequency: "weekly",
    priority: 0.8
  }));

  return [...statickeStranky, ...strankyNabidek];
}
