import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ziskatZverejnenouNabidku } from "@/lib/offers";
import CenyZaDen from "@/components/DailyRates";
import GalerieNabidky from "@/components/GalerieNabidky";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params: parametryAktualni }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await parametryAktualni;
  const nabidkaAktualni = await ziskatZverejnenouNabidku(slug);
  if (!nabidkaAktualni) return {};

  return {
    title: nabidkaAktualni.title,
    description: nabidkaAktualni.description.slice(0, 160),
    alternates: { canonical: "/nabidka/" + nabidkaAktualni.slug },
    openGraph: {
      title: nabidkaAktualni.title + " | MS-rent",
      description: nabidkaAktualni.description.slice(0, 160),
      images: [{ url: nabidkaAktualni.imagePath, alt: nabidkaAktualni.title }]
    }
  };
}

export default async function StrankaNabidky({ params: parametryAktualni }: { params: Promise<{ slug: string }> }) {
  const { slug } = await parametryAktualni;
  const nabidkaAktualni = await ziskatZverejnenouNabidku(slug);
  if (!nabidkaAktualni) notFound();

  return (
    <>
      <section className="page-head">
        <div className="container" data-reveal="up">
          <span className="eyebrow">{nabidkaAktualni.category}</span>
          <h1>{nabidkaAktualni.title}</h1>
          <p className="lead">{nabidkaAktualni.description}</p>
        </div>
      </section>
      <section className="section white">
        <div className="container machine-detail">
          <GalerieNabidky nazev={nabidkaAktualni.title} cesty={nabidkaAktualni.galleryPaths} />
          <div data-reveal="right">
            <span className="eyebrow">Informace</span>
            <h2>{nabidkaAktualni.title}</h2>
            <p className="lead small">{nabidkaAktualni.description}</p>
            {nabidkaAktualni.priceNote && <p className="price-note">{nabidkaAktualni.priceNote}</p>}
            <CenyZaDen offer={nabidkaAktualni} />
            <p className="note">{nabidkaAktualni.type === "delivery"
              ? "Dovoz materiálu domluvíme přes e-mail podle místa, množství a termínu."
              : nabidkaAktualni.type === "work"
                ? "Práci naceníme podle plochy, přístupu, překážek a dalších podrobností. Pošlete nám poptávku přes formulář."
                : `Dovoz zapůjčené techniky vyjíždí z Děčína. Děčín je bez příplatku, mimo něj se k ceně připočítá ${nabidkaAktualni.extraKmRateCzk} Kč za každý kilometr navíc; přesnou cenu potvrdíme podle adresy.`}</p>
            <div className="buttons">
              {nabidkaAktualni.type === "delivery" ? (
                <Link className="button primary" href="/kontakt?sluzba=Dovoz%20materi%C3%A1lu">Poptat dovoz materiálu e-mailem <span aria-hidden="true">→</span></Link>
              ) : nabidkaAktualni.type === "work" ? (
                <Link className="button primary" href={`/kontakt?sluzba=${encodeURIComponent(nabidkaAktualni.title)}&typ=prace`}>Poptat tuto práci <span aria-hidden="true">→</span></Link>
              ) : (
                <Link className="button primary" href={"/rezervace?stroj=" + encodeURIComponent(nabidkaAktualni.id)}>Rezervovat termín <span aria-hidden="true">→</span></Link>
              )}
              <Link className="button" href={`/kontakt?sluzba=${encodeURIComponent(nabidkaAktualni.title)}${nabidkaAktualni.type === "work" ? "&typ=prace" : ""}`}>Na něco se zeptat</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
