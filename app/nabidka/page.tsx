import type { Metadata } from "next";
import Link from "next/link";
import KartaNabidky from "@/components/MachineCard";
import { seznamZverejnenychKategorii, seznamZverejnenychNabidek } from "@/lib/offers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nabídka",
  description: "Aktuální nabídka techniky a služeb MS-rent v Děčíně a okolí.",
  alternates: { canonical: "/nabidka" }
};

export default async function StrankaPrehleduNabidky({ searchParams }: { searchParams: Promise<{ kategorie?: string | string[] }> }) {
  const [vsechnyNabidky, categories, query] = await Promise.all([seznamZverejnenychNabidek(), seznamZverejnenychKategorii(), searchParams]);
  const pozadovanaKategorie = Array.isArray(query.kategorie) ? query.kategorie[0] : query.kategorie;
  const vybranaKategorie = categories.includes(pozadovanaKategorie || "") ? pozadovanaKategorie || "" : "";
  const nabidkyAktualni = vybranaKategorie ? vsechnyNabidky.filter((nabidkaAktualni) => nabidkaAktualni.category === vybranaKategorie) : vsechnyNabidky;

  return (
    <>
      <section className="page-head">
        <div className="container" data-reveal="up">
          <span className="eyebrow">Nabídka MS-rent</span>
          <h1>Aktuální nabídka</h1>
          <p className="lead">Položky a služby, které jsou právě k dispozici.</p>
        </div>
      </section>
      <section className="section white">
        <div className="container">
          {vsechnyNabidky.length > 0 ? (
            <>
              {categories.length > 0 && <nav className="offer-category-filters" aria-label="Filtrovat nabídku podle kategorie">
                <Link className={!vybranaKategorie ? "active" : ""} href="/nabidka" aria-current={!vybranaKategorie ? "page" : undefined}>Vše</Link>
                {categories.map((kategorieAktualni) => <Link className={vybranaKategorie === kategorieAktualni ? "active" : ""} href={"/nabidka?kategorie=" + encodeURIComponent(kategorieAktualni)} aria-current={vybranaKategorie === kategorieAktualni ? "page" : undefined} key={kategorieAktualni}>{kategorieAktualni}</Link>)}
              </nav>}
              {nabidkyAktualni.length > 0 ? <div className="machine-grid">
                {nabidkyAktualni.map((nabidkaAktualni) => <KartaNabidky key={nabidkaAktualni.id} machine={nabidkaAktualni} />)}
              </div> : <div className="empty-state"><h2>V této kategorii zatím nic není.</h2><Link className="button" href="/nabidka">Zobrazit celou nabídku</Link></div>}
            </>
          ) : (
            <div className="empty-state">
              <span className="eyebrow">Nabídka se připravuje</span>
              <h2>Zatím tu není žádná položka.</h2>
              <p>Pokud víte, co potřebujete, napište nám. Dostupnost ověříme individuálně.</p>
              <Link href="/kontakt" className="button primary">Poslat poptávku <span aria-hidden="true">→</span></Link>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
