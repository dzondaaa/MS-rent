import { firemniNastaveni } from "@/lib/site";

export const seoNastaveni = {
  siteName: firemniNastaveni.name,
  legalName: firemniNastaveni.company,
  url: firemniNastaveni.url,
  locale: "cs_CZ",
  city: firemniNastaveni.city,
  region: "Ústecký kraj",
  country: "CZ",
  description:
    "MS-rent nabízí půjčení techniky, dovoz materiálu a menší výkopové práce v Děčíně a okolí. Dostupnost a termín domluvíte přímo.",
  keywords: [
    "půjčovna stavebních strojů Děčín",
    "půjčení vozíku Děčín",
    "dovoz materiálu Děčín",
    "výkopové práce Děčín",
    "půjčovna techniky Děčín",
    "MS-rent",
  ]
} as const;

export function uplnaAdresa(cestaAktualni = "/") {
  return new URL(cestaAktualni, seoNastaveni.url).toString();
}
