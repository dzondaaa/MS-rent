import type { Metadata } from "next";
import FormularKontakt from "@/components/ContactForm";
import Ikona from "@/components/Icon";
import { firemniNastaveni } from "@/lib/site";
import { seznamAktivnichSluzebKontaktu } from "@/lib/contact-services";

export const metadata: Metadata = {
  title: "Kontakt",
  description: "Kontaktujte MS-rent a domluvte půjčení techniky, dovoz materiálu nebo menší výkopové práce v Děčíně a okolí.",
  alternates: { canonical: "/kontakt" }
};

type VlastnostiStrankyKontakt = {
  searchParams: Promise<{ sluzba?: string | string[]; typ?: string | string[] }>;
};

export default async function StrankaKontakt({ searchParams }: VlastnostiStrankyKontakt) {
  const [query, sluzbyAktualni] = await Promise.all([searchParams, seznamAktivnichSluzebKontaktu()]);
  const pozadovanaSluzba = Array.isArray(query.sluzba) ? query.sluzba[0] : query.sluzba;
  const pozadovanyTyp = Array.isArray(query.typ) ? query.typ[0] : query.typ;
  const vychoziSluzba = typeof pozadovanaSluzba === "string" ? pozadovanaSluzba.slice(0, 100) : "";
  const dostupneSluzby = sluzbyAktualni.map((sluzbaAktualni) => ({ nazev: sluzbaAktualni.serviceName, typ: sluzbaAktualni.serviceType, otazky: sluzbaAktualni.questions }));
  const typVybraneSluzby = pozadovanyTyp === "prace" ? "work" : pozadovanyTyp === "dovoz" ? "delivery" : pozadovanyTyp === "pronajem" ? "rental" : dostupneSluzby.find((polozka) => polozka.nazev === vychoziSluzba)?.typ || "";
  if (vychoziSluzba && !dostupneSluzby.some((polozka) => polozka.nazev === vychoziSluzba)) {
    dostupneSluzby.push({ nazev: vychoziSluzba, typ: typVybraneSluzby || "general", otazky: [] });
  }

  return (
    <>
      <section className="page-head">
        <div className="container" data-reveal="up">
          <span className="eyebrow">Kontakt</span>
          <h1>Domluvíme další krok</h1>
          <p className="lead">Napište nám, jakou práci řešíte. Ozveme se s možnostmi a termínem.</p>
        </div>
      </section>

      <section className="section white">
        <div className="container">
          <div className="contact-grid">
            <div className="contact-info" data-reveal="left">
              <h2>MS-rent</h2>
              <div className="contact-detail"><Ikona name="pin" /><p><b>Provozovatel</b><br />{firemniNastaveni.company}<br />IČO {firemniNastaveni.ico} · DIČ {firemniNastaveni.dic}<br />{firemniNastaveni.address}</p></div>
              <div className="contact-detail"><Ikona name="pin" /><p><b>Lokalita</b><br />{firemniNastaveni.area}</p></div>
              {firemniNastaveni.phone && <div className="contact-detail"><Ikona name="phone" /><p><b>Telefon</b><br /><a href={`tel:${firemniNastaveni.phoneHref}`}>{firemniNastaveni.phone}</a></p></div>}
              <div className="contact-detail"><Ikona name="mail" /><p><b>E-mail</b><br /><a href={`mailto:${firemniNastaveni.email}`}>{firemniNastaveni.email}</a></p></div>
              <a className="whatsapp-contact-button" href={`https://wa.me/${firemniNastaveni.whatsappHref}`} target="_blank" rel="noreferrer">
                <span className="whatsapp-contact-icon"><Ikona name="message" size={24} /></span>
                <span className="whatsapp-contact-copy"><strong>Domluvit se přes WhatsApp</strong><small>Rychle a přímo, bez formuláře</small><b>{firemniNastaveni.whatsappNumber}</b></span>
                <span className="whatsapp-contact-arrow" aria-hidden="true">↗</span>
              </a>
            </div>

            <FormularKontakt defaultService={vychoziSluzba} defaultType={typVybraneSluzby} services={dostupneSluzby} />
          </div>

          <div className="contact-map" data-reveal="up">
            <div className="contact-map-heading">
              <span className="eyebrow">Kde nás najdete</span>
              <h2>MS-rent</h2>
              <p>Působíme v Děčíně a okolí. Přesné místo předání a dopravu potvrdíme při domluvě.</p>
            </div>

            <div className="location-card">
              <div className="location-mark" aria-hidden="true">D</div>
              <div>
                <span className="eyebrow">Lokalita</span>
                <strong>Děčín a okolí</strong>
                <a href="https://www.google.com/maps/search/?api=1&query=MS%20ProfiTech%20s.r.o.%20D%C4%9B%C4%8D%C3%ADn" target="_blank" rel="noreferrer">
                  Otevřít v Google Maps <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
