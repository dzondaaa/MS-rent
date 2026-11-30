import { firemniNastaveni } from "@/lib/site";
import { seoNastaveni } from "@/lib/seo";

export default function StrukturovanaData() {
  const udajeMistniFirmy = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": seoNastaveni.url + "/#business",
    name: firemniNastaveni.name,
    legalName: firemniNastaveni.company,
    taxID: firemniNastaveni.ico,
    vatID: firemniNastaveni.dic,
    url: seoNastaveni.url,
    description: seoNastaveni.description,
    email: firemniNastaveni.email,
    ...(firemniNastaveni.phone ? { telephone: firemniNastaveni.phone } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: firemniNastaveni.streetAddress,
      addressLocality: firemniNastaveni.addressLocality,
      postalCode: firemniNastaveni.postalCode,
      addressRegion: seoNastaveni.region,
      addressCountry: seoNastaveni.country
    },
    areaServed: firemniNastaveni.area,
    knowsAbout: ["Půjčení techniky", "Dovoz materiálu", "Menší výkopové práce"]
  };

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": seoNastaveni.url + "/#website",
    url: seoNastaveni.url,
    name: firemniNastaveni.name,
    inLanguage: "cs-CZ",
    publisher: { "@id": seoNastaveni.url + "/#business" }
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(udajeMistniFirmy) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(website) }} />
    </>
  );
}
