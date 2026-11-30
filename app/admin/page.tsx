import type { Metadata } from "next";
import Link from "next/link";
import PanelAdministrace from "@/components/AdminDashboard";
import { ziskatPrihlasenehoUzivatele } from "@/lib/auth";
import { jeEmailNastaven } from "@/lib/mailer";
import { ziskatPoctyNabidek, seznamNabidekSpravce, seznamKategoriiNabidek } from "@/lib/offers";
import { seznamRezervaciSpravce, seznamUzaverek, seznamPoptavek } from "@/lib/reservations";
import { seznamSluzebKontaktuSpravce } from "@/lib/contact-services";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Administrace",
  description: "Správa nabídky, rezervací a poptávek MS-rent.",
  robots: { index: false, follow: false }
};

export default async function StrankaAdministrace() {
  const uzivatelAktualni = await ziskatPrihlasenehoUzivatele();
  const udajeAktualni = uzivatelAktualni?.role === "admin"
    ? await Promise.all([seznamNabidekSpravce(), seznamRezervaciSpravce(), seznamPoptavek(), ziskatPoctyNabidek(), seznamUzaverek(), seznamKategoriiNabidek(), seznamSluzebKontaktuSpravce()])
    : null;

  return (
    <>
      <section className="page-head">
        <div className="container" data-reveal="up">
          <span className="eyebrow">Administrace</span>
          <h1>Správa webu</h1>
          <p className="lead">Nabídka, rezervace a zprávy z kontaktního formuláře.</p>
        </div>
      </section>
      <section className="section white">
        <div className="container">
          {!uzivatelAktualni ? (
            <div className="empty-state">
              <h2>Přihlaste se jako správce.</h2>
              <p>Administraci uvidí pouze účet s rolí správce.</p>
              <Link href="/ucet" className="button primary">Přihlásit se <span aria-hidden="true">→</span></Link>
            </div>
          ) : uzivatelAktualni.role !== "admin" ? (
            <div className="empty-state">
              <h2>Tento účet nemá přístup do administrace.</h2>
              <p>Přihlaste se účtem správce.</p>
              <Link href="/ucet" className="button">Můj účet</Link>
            </div>
          ) : (
            <PanelAdministrace
              offers={udajeAktualni![0]}
              reservations={udajeAktualni![1]}
              messages={udajeAktualni![2]}
              counts={udajeAktualni![3]}
              closedDates={udajeAktualni![4]}
              categories={udajeAktualni![5]}
              services={udajeAktualni![6]}
              emailReady={jeEmailNastaven()}
              blobStorageAvailable={Boolean(process.env.BLOB_READ_WRITE_TOKEN)}
              vercelRuntime={Boolean(process.env.VERCEL)}
            />
          )}
        </div>
      </section>
    </>
  );
}
