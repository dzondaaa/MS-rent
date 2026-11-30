import type { Metadata } from "next";
import SeznamCasteDotazy from "@/components/FaqList";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Časté otázky k půjčení techniky, dovozu materiálu a rezervacím MS-rent.",
  alternates: { canonical: "/faq" }
};

export default function StrankaCasteDotazy() {
  return (
    <>
      <section className="page-head">
        <div className="container" data-reveal="up">
          <span className="eyebrow">FAQ</span>
          <h1>Časté otázky</h1>
          <p className="lead">Základní informace o nabídce a domluvě termínu.</p>
        </div>
      </section>
      <section className="section white">
        <div className="container narrow" data-reveal="up"><SeznamCasteDotazy /></div>
      </section>
    </>
  );
}
