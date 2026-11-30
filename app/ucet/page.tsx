import type { Metadata } from "next";
import AccountPanel from "@/components/AccountPanel";
import { ziskatPrihlasenehoUzivatele } from "@/lib/auth";
import { seznamRezervaciUzivatele } from "@/lib/reservations";
import { seznamAdresUzivatele, seznamPlatebUzivatele, seznamObjednavekUzivatele } from "@/lib/profile";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Můj účet",
  description: "Přihlaste se ke svému účtu MS-rent a spravujte své rezervace.",
  alternates: { canonical: "/ucet" },
  robots: { index: false, follow: false }
};

export default async function StrankaUzivatelskehoUctu() {
  const uzivatelAktualni = await ziskatPrihlasenehoUzivatele();
  const [reservations, adresyUzivatele, purchases, payments] = uzivatelAktualni
    ? await Promise.all([
        seznamRezervaciUzivatele(uzivatelAktualni.id),
        seznamAdresUzivatele(uzivatelAktualni.id),
        seznamObjednavekUzivatele(uzivatelAktualni.id),
        seznamPlatebUzivatele(uzivatelAktualni.id)
      ])
    : [[], [], [], []];

  return (
    <>
      <section className="page-head">
        <div className="container" data-reveal="up">
          <span className="eyebrow">Zákaznická zóna</span>
          <h1>Můj účet</h1>
          <p className="lead">Přihlaste se, založte účet nebo zkontrolujte své rezervace.</p>
        </div>
      </section>
      <section className="section white">
        <div className="container narrow"><AccountPanel user={uzivatelAktualni} reservations={reservations} addresses={adresyUzivatele} purchases={purchases} payments={payments} /></div>
      </section>
    </>
  );
}
