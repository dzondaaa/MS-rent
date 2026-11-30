import type { Metadata } from "next";
import FormularOvereniEmailu from "@/components/VerifyEmailForm";

export const metadata: Metadata = {
  title: "Potvrzení e-mailu",
  robots: { index: false, follow: false }
};

export default async function StrankaOvereniEmailu({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token: tokenAktualni } = await searchParams;
  return (
    <>
      <section className="page-head">
        <div className="container narrow">
          <span className="eyebrow">Zabezpečení účtu</span>
          <h1>Potvrzení e-mailu</h1>
          <p className="lead">Ještě jeden krok a účet bude připravený.</p>
        </div>
      </section>
      <section className="section white"><div className="container narrow"><FormularOvereniEmailu token={tokenAktualni ?? ""} /></div></section>
    </>
  );
}
