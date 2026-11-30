import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "O nás",
  description: "MS-rent pomáhá s půjčením stavební techniky, dovozem materiálu a menšími výkopovými pracemi v Děčíně a okolí.",
  alternates: { canonical: "/o-nas" }
};

export default function StrankaONas() {
  return (
    <>
      <section className="page-head">
        <div className="container" data-reveal="up">
          <span className="eyebrow">O nás</span>
          <h1>MS-rent</h1>
          <p className="lead">Půjčení techniky, dovoz materiálu a menší výkopové práce v Děčíně a okolí.</p>
        </div>
      </section>

      <section className="section white">
        <div className="container about-grid">
          <div className="text-page" data-reveal="left">
            <h2>Pomoc podle toho, co je potřeba</h2>
            <p>MS-rent je pro menší práce kolem domu i na stavbě. Můžete se ozvat kvůli půjčení techniky, dovozu materiálu nebo drobným výkopům.</p>
            <p>Rozsah práce, dostupnost i termín domluvíme předem. Pokud si nejste jistí, co zvolit, popište nám situaci v poptávce.</p>
          </div>

          <div className="about-points" data-reveal="right">
            <article><b>01</b><div><h3>Jasné zadání</h3><p>Napište, jakou práci potřebujete a kde.</p></div></article>
            <article><b>02</b><div><h3>Termín podle domluvy</h3><p>Předem potvrdíme, co je v daném termínu možné.</p></div></article>
            <article><b>03</b><div><h3>Děčín a okolí</h3><p>Lokální půjčovna s možností individuální domluvy.</p></div></article>
          </div>
        </div>
      </section>
    </>
  );
}
