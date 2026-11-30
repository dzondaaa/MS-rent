import type { Metadata } from "next";
import Link from "next/link";
import FormularNovehoHesla from "@/components/PasswordResetForm";

export const metadata: Metadata = {
  title: "Nastavit nové heslo",
  robots: { index: false, follow: false }
};

type VlastnostiStrankyObnoveniHesla = {
  searchParams: Promise<{ token?: string | string[] }>;
};

export default async function StrankaObnovyHesla({ searchParams }: VlastnostiStrankyObnoveniHesla) {
  const parametryAktualni = await searchParams;
  const tokenAktualni = Array.isArray(parametryAktualni.token) ? parametryAktualni.token[0] || "" : parametryAktualni.token || "";

  return (
    <>
      <section className="page-head">
        <div className="container narrow">
          <span className="eyebrow">Můj účet</span>
          <h1>Nastavit nové heslo</h1>
          <p className="lead">Odkaz platí 30 minut a lze ho použít jen jednou.</p>
        </div>
      </section>
      <section className="section white">
        <div className="container narrow">
          {tokenAktualni ? (
            <FormularNovehoHesla token={tokenAktualni} />
          ) : (
            <div className="empty-state">
              <h2>Otevřete odkaz z e-mailu.</h2>
              <p>Pokud jste o změnu hesla ještě nepožádali, můžete to udělat na stránce účtu.</p>
              <Link href="/ucet" className="button primary">Zpět na účet <span aria-hidden="true">→</span></Link>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
