import type { Metadata } from "next";
import Link from "next/link";
import SeznamCasteDotazy from "@/components/FaqList";
import Ikona from "@/components/Icon";
import KartaNabidky from "@/components/MachineCard";
import { seznamZverejnenychNabidek } from "@/lib/offers";
import { seoNastaveni } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  description: seoNastaveni.description
};

export default async function UvodniStranka() {
  const nabidkyAktualni = await seznamZverejnenychNabidek();

  return (
    <>
      <section className="home-hero">
        <div className="container home-hero-grid">
          <div className="home-intro">
            <span className="eyebrow">MS-rent <span aria-hidden="true">/</span> Děčín a okolí</span>
            <h1>Technika, materiál a práce kolem domu.</h1>
            <p className="lead">Půjčení vozíku a vybavení, dovoz materiálu i menší výkopové práce. Nejdřív probereme, co potřebujete, a domluvíme cenu i termín.</p>
            <div className="buttons">
              <Link href="/kontakt" className="button primary">Domluvit poptávku</Link>
              <Link href="/nabidka" className="button">Aktuální nabídka</Link>
            </div>
            <p className="home-location"><Ikona name="pin" /> Děčín a blízké okolí</p>
          </div>

          <aside className="home-service-list" aria-label="Přehled služeb">
            <p className="eyebrow">S čím pomůžeme</p>
            <Link href="/nabidka?typ=pronajem" className="home-service-row">
              <span className="home-service-number">01</span><span><strong>Pronájem techniky</strong><small>Vozík a vybavení podle nabídky</small></span><span aria-hidden="true">→</span>
            </Link>
            <Link href="/kontakt?sluzba=Dovoz%20materi%C3%A1lu" className="home-service-row">
              <span className="home-service-number">02</span><span><strong>Dovoz materiálu</strong><small>Podle místa a domluveného množství</small></span><span aria-hidden="true">→</span>
            </Link>
            <Link href="/kontakt?sluzba=Men%C5%A1%C3%AD%20v%C3%BDkopov%C3%A9%20pr%C3%A1ce" className="home-service-row">
              <span className="home-service-number">03</span><span><strong>Menší výkopové práce</strong><small>Okolí domu, zahrady i stavby</small></span><span aria-hidden="true">→</span>
            </Link>
            <p className="home-service-footnote">Rozsah, dostupnost i cenu potvrdíme předem.</p>
          </aside>
        </div>
      </section>

      <section className="home-offers section white">
        <div className="container">
          <div className="section-heading">
            <div><span className="eyebrow">Nabídka</span><h2>Co je právě k dispozici</h2></div>
            <Link href="/nabidka" className="text-link">Celá nabídka <span aria-hidden="true">→</span></Link>
          </div>
          {nabidkyAktualni.length ? (
            <div className="machine-grid">{nabidkyAktualni.slice(0, 3).map((nabidkaAktualni) => <KartaNabidky key={nabidkaAktualni.id} machine={nabidkaAktualni} />)}</div>
          ) : (
            <div className="home-empty-offer">
              <p>Nabídku postupně doplňujeme. Pokud něco hledáte, napište nám a ověříme možnosti.</p>
              <Link href="/kontakt" className="text-link">Poslat dotaz <span aria-hidden="true">→</span></Link>
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container home-process">
          <div><span className="eyebrow">Jednoduchá domluva</span><h2>Od prvního dotazu po potvrzený termín.</h2></div>
          <ol>
            <li><b>01</b><span><strong>Popíšete, co potřebujete</strong><small>Napište místo, termín a rozsah práce.</small></span></li>
            <li><b>02</b><span><strong>Probereme možnosti</strong><small>Upřesníme vybavení, dopravu a cenu.</small></span></li>
            <li><b>03</b><span><strong>Potvrdíme domluvu</strong><small>Termín platí po potvrzení z naší strany.</small></span></li>
          </ol>
        </div>
      </section>

      <section className="section white">
        <div className="container narrow">
          <div className="section-heading compact">
            <div><span className="eyebrow">FAQ</span><h2>Časté otázky</h2></div>
            <Link href="/faq" className="text-link">Všechny otázky <span aria-hidden="true">→</span></Link>
          </div>
          <SeznamCasteDotazy />
        </div>
      </section>
    </>
  );
}
