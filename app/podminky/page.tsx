import type { Metadata } from "next";
import { firemniNastaveni } from "@/lib/site";

export const metadata: Metadata = {
  title: "Obchodní podmínky",
  description: "Informace k poptávkám, rezervacím a uzavření smlouvy s MS-rent.",
  alternates: { canonical: "/podminky" }
};

export default function StrankaPodminek() {
  return (
    <>
      <section className="page-head">
        <div className="container" data-reveal="up">
          <span className="eyebrow">Informace pro zákazníky</span>
          <h1>Podmínky rezervace</h1>
          <p className="lead">Jak probíhá poptávka, domluva ceny a potvrzení termínu.</p>
        </div>
      </section>
      <section className="section white">
        <div className="container text-page" data-reveal="up">
          <h2>Provozovatel</h2>
          <p>{firemniNastaveni.company}, IČO {firemniNastaveni.ico}, DIČ {firemniNastaveni.dic}, se sídlem {firemniNastaveni.address}. Kontakt pro web: <a href={"mailto:" + firemniNastaveni.email}>{firemniNastaveni.email}</a>. Nabídka je určena zákazníkům v Děčíně a okolí.</p>

          <h2>Poptávka a rezervace</h2>
          <p>Odesláním formuláře zákazník posílá nezávaznou žádost o dostupnost. Žádost sama o sobě nezakládá smlouvu ani nezaručuje dostupnost zvoleného termínu. Správce žádost prověří a ozve se zákazníkovi.</p>
          <p>Před uzavřením smlouvy si zákazník a provozovatel písemně potvrdí konkrétní službu nebo vybavení, termín a délku, místo a způsob předání či dopravy, konečnou cenu včetně daní a případných dalších poplatků, způsob platby a další podstatné podmínky. Smlouva vzniká až jejich výslovnou dohodou, například odpovědí zákazníka na nabídku zaslanou e-mailem. Stav „potvrzená“ v účtu označuje potvrzení dostupnosti termínu, sám o sobě nenahrazuje dohodu o všech smluvních podmínkách.</p>

          <h2>Ceny a platba</h2>
          <p>U zveřejněných položek se zobrazí sazby za pracovní den, víkendový den a státní svátek. Výpočet v kalendáři je předběžná cena za vybranou položku a dny. Doprava, materiál, práce navíc nebo jiné individuální náklady se započítají jen tehdy, když je provozovatel před uzavřením smlouvy zákazníkovi sdělí a zákazník je odsouhlasí. Konečná cena včetně DPH a dalších povinných poplatků bude potvrzena v nabídce před vznikem smlouvy.</p>
          <p>Web nepřijímá online platby. Způsob a termín úhrady, případná záloha nebo vratná kauce se dohodnou před uzavřením smlouvy; bez předchozí dohody se žádná kauce ani další poplatek neúčtuje. Historie plateb v účtu slouží jako evidence plateb zaznamenaných provozovatelem.</p>

          <h2>Předání a používání</h2>
          <p>Podmínky předání, vrácení, dopravy, bezpečného používání, odpovědnosti za škodu a případného příslušenství se stanoví pro konkrétní položku před uzavřením smlouvy. Zákazník obdrží potřebné pokyny k bezpečnému používání. Individuální ujednání nesmí omezit práva, která spotřebiteli přiznávají právní předpisy.</p>

          <h2>Změna termínu, zrušení a odstoupení</h2>
          <p>Žádost o změnu nebo zrušení termínu pošlete co nejdříve na <a href={"mailto:" + firemniNastaveni.email}>{firemniNastaveni.email}</a>. Případné storno podmínky a důsledky zrušení budou zákazníkovi sděleny před uzavřením konkrétní smlouvy a musí být výslovně dohodnuty. Zákonná práva spotřebitele na odstoupení od smlouvy a případné zákonné výjimky se posuzují podle konkrétní sjednané služby; budou zákazníkovi sděleny před jejím uzavřením. Tyto podmínky zákonná práva spotřebitele neomezují.</p>

          <h2>Vady, reklamace a stížnosti</h2>
          <p>Vadu nebo stížnost popište a pošlete na <a href={"mailto:" + firemniNastaveni.email}>{firemniNastaveni.email}</a>, případně písemně na adresu sídla. Uveďte jméno, kontakt a popis sjednané služby. Provozovatel potvrdí přijetí a vyřídí věc v souladu s příslušnými právními předpisy.</p>

          <h2>Mimosoudní řešení spotřebitelských sporů</h2>
          <p>Pokud se spotřebitelský spor nepodaří vyřešit přímo, může spotřebitel podat návrh na mimosoudní řešení u České obchodní inspekce, Ústředního inspektorátu – oddělení ADR, Gorazdova 1969/24, 120 00 Praha 2. Informace a formulář jsou na <a href="https://coi.gov.cz/informace-o-adr/" target="_blank" rel="noreferrer">coi.gov.cz/informace-o-adr</a>.</p>

          <h2>Osobní údaje</h2>
          <p>Informace o účtech, rezervacích, poptávkách a právech zákazníků jsou na stránce <a href="/soukromi">Ochrana osobních údajů</a>.</p>
          <p className="note">Aktualizováno 21. 11. 2026. Konkrétní nabídka a potvrzená dohoda mají přednost pro sjednaný termín a službu, pokud tím nejsou dotčena zákonná práva spotřebitele.</p>
        </div>
      </section>
    </>
  );
}
