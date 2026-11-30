import type { Metadata } from "next";
import Link from "next/link";
import FormularRezervace from "@/components/ReservationForm";
import { ziskatPrihlasenehoUzivatele } from "@/lib/auth";
import { seznamZverejnenychNabidek } from "@/lib/offers";
import { seznamAdresUzivatele } from "@/lib/profile";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rezervace",
  description: "Vyberte termín v kalendáři a pošlete nezávaznou žádost o rezervaci MS-rent.",
  alternates: { canonical: "/rezervace" },
  robots: { index: false, follow: true }
};

export default async function StrankaRezervace({ searchParams }: { searchParams: Promise<{ stroj?: string | string[] }> }) {
  const [uzivatelAktualni, vsechnyNabidky, query] = await Promise.all([ziskatPrihlasenehoUzivatele(), seznamZverejnenychNabidek(), searchParams]);
  const nabidkyAktualni = vsechnyNabidky.filter((nabidkaAktualni) => nabidkaAktualni.type === "rental");
  const adresyUzivatele = uzivatelAktualni ? await seznamAdresUzivatele(uzivatelAktualni.id) : [];
  const pozadovanyIdentifikator = Array.isArray(query.stroj) ? query.stroj[0] : query.stroj;
  const vybranyIdentifikator = nabidkyAktualni.some((nabidkaAktualni) => nabidkaAktualni.id === pozadovanyIdentifikator) ? pozadovanyIdentifikator || "" : "";

  return (
    <>
      <section className="page-head">
        <div className="container" data-reveal="up">
          <span className="eyebrow">Rezervace</span>
          <h1>Pošlete žádost o termín</h1>
          <p className="lead">Vyberte volný rozsah v kalendáři. Termín a konečnou cenu potvrdíme po ověření žádosti.</p>
        </div>
      </section>
      <section className="section white">
        <div className="container booking-layout">
          <div className="booking-copy" data-reveal="left">
            <h2>Jak rezervace probíhá</h2>
            <ol className="booking-steps">
              <li>Vyberte položku a požadovaný termín.</li>
              <li>Žádost se uloží a přijde vám potvrzení e-mailem.</li>
              <li>Termín potvrdíme nebo navrhneme jinou možnost.</li>
            </ol>
            <p className="note">U pronájmu můžete požádat také o dovoz. Dovoz materiálu se řeší samostatně přes e-mailovou poptávku.</p>
          </div>
          <div data-reveal="right">
            {nabidkyAktualni.length === 0 ? (
              <div className="empty-state booking-gate">
                <span className="eyebrow">Nabídka se připravuje</span>
                <h2>Zatím není co rezervovat.</h2>
                <p>Pošlete nám zprávu s tím, co potřebujete. Ověříme dostupnost.</p>
                <Link href="/kontakt" className="button primary">Poslat poptávku <span aria-hidden="true">→</span></Link>
              </div>
            ) : (
              <FormularRezervace
                offers={nabidkyAktualni}
                addresses={adresyUzivatele}
                selectedId={vybranyIdentifikator}
                canReserve={!!uzivatelAktualni && uzivatelAktualni.role === "customer" && uzivatelAktualni.phone.length >= 8}
                accountPrompt={!uzivatelAktualni
                  ? "Pro odeslání žádosti se přihlaste nebo si vytvořte účet."
                  : uzivatelAktualni.role !== "customer"
                    ? "Pro rezervaci použijte zákaznický účet."
                    : uzivatelAktualni.phone.length < 8
                      ? "Doplňte telefonní číslo v účtu, aby vás správce mohl kontaktovat."
                      : ""}
              />
            )}
          </div>
        </div>
      </section>
    </>
  );
}
