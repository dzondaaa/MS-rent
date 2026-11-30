import type { Metadata } from "next";
import { firemniNastaveni } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ochrana soukromí",
  description: "Informace o údajích, které MS-rent zpracovává při registraci, rezervaci a odeslání poptávky.",
  alternates: { canonical: "/soukromi" }
};

export default function StrankaSoukromi() {
  return (
    <>
      <section className="page-head">
        <div className="container" data-reveal="up">
          <span className="eyebrow">Soukromí</span>
          <h1>Ochrana osobních údajů</h1>
          <p className="lead">Stručně a srozumitelně o tom, co web ukládá.</p>
        </div>
      </section>
      <section className="section white">
        <div className="container text-page privacy-page" data-reveal="up">
          <p><b>Správce údajů:</b> {firemniNastaveni.company}, IČO {firemniNastaveni.ico}, DIČ {firemniNastaveni.dic}, se sídlem {firemniNastaveni.address}. Pro dotazy k webu nebo osobním údajům pište na <a href={"mailto:" + firemniNastaveni.email}>{firemniNastaveni.email}</a>.</p>
          <h2>Účely a právní důvody</h2>
          <p>Údaje účtu, poptávky a rezervace používáme k vytvoření účtu, ověření kontaktu a vyřízení zákazníkovy žádosti nebo uzavřené dohody. Právním důvodem je provedení kroků před smlouvou nebo plnění smlouvy. Údaje, které musíme uchovat podle účetních či jiných právních předpisů, zpracováváme kvůli právní povinnosti. Údaje nutné pro bezpečnost a doložení vyřízené komunikace můžeme uchovat na základě oprávněného zájmu po dobu nutnou pro tento účel.</p>
          <h2>Účet a rezervace</h2>
          <p>Při registraci ukládáme jméno, příjmení, e-mail, telefon a hash hesla. Účet se aktivuje až po potvrzení e-mailu; ověřovací odkaz platí 24 hodin a v databázi uchováváme jen jeho hash. Údaje potřebujeme pro založení účtu a vyřízení žádosti o rezervaci, tedy pro kroky na žádost zákazníka před uzavřením smlouvy a její plnění. Údaje o ceně a platbě uchováváme také tam, kde to vyžadují účetní nebo jiné právní povinnosti.</p>
          <p>Uživatel může upravit jméno, příjmení, telefon, e-mail, heslo, adresy i nastavení oznámení. Při změně e-mailu zůstane původní adresa aktivní do potvrzení nové. Odkaz pro změnu zapomenutého hesla platí 30 minut; v databázi ukládáme jeho hash a po změně hesla ukončíme ostatní přihlášení.</p>
          <p>Uživatel si může uložit více adres pro dovoz. Při rezervaci se vybraná adresa zkopíruje k žádosti, aby pozdější úprava adresáře nezměnila už odeslané údaje.</p>
          <p>Rezervace čeká na schválení. Pro její vyřízení zpracováváme položku, termín, adresu dovozu, telefon a poznámku. Správce může v administraci zaznamenat cenu a přijaté platby; web sám platbu nezpracovává.</p>
          <h2>Poptávkový formulář</h2>
          <p>Jméno, kontaktní údaje a obsah zprávy ukládáme, abychom mohli odpovědět na poptávku a domluvit práci. Zpráva se uloží i v případě, že se nepodaří odeslat e-mailové upozornění. Údaje z poptávky uchováváme po dobu potřebnou k vyřízení a případnému doložení jednání; správce je po skončení účelu smaže, pokud neexistuje jiný právní důvod k jejich uchování.</p>
          <h2>Oznámení o novinkách</h2>
          <p>E-mail o nové nabídce posíláme pouze ověřeným uživatelům, kteří si tuto možnost sami zaškrtnou nebo později zapnou v účtu. Právním základem je jejich souhlas. Uchováváme datum posledního zapnutí jako záznam o udělení souhlasu. Zasílání lze kdykoli vypnout v účtu nebo odhlašovacím odkazem v e-mailu; vypnutí další zprávy zastaví.</p>
          <h2>Platby a historie</h2>
          <p>V účtu se zobrazují žádosti o rezervaci, navázané objednávkové záznamy a platby, které správce ručně zaznamená. Nejde o platební bránu ani účetní systém. Pokud provozovatel vede účetní doklady v jiném systému, řídí se jejich uchování příslušnými právními lhůtami.</p>
          <h2>Smazání účtu a uchování záznamů</h2>
          <p>Uživatel může účet smazat po potvrzení heslem. Systém odstraní adresy, kontaktní údaje, přihlašovací relace a oznámení. Nezbytné záznamy objednávek a plateb zůstanou bez přímých kontaktních údajů a po dobu stanovenou provozovatelem. Smazání se odloží, pokud je rezervace stále čekající nebo potvrzená, aby bylo možné nejprve vyřešit domluvenou službu.</p>
          <h2>Cookies a měření návštěvnosti</h2>
          <p>Přihlašovací cookie <code>ms_rent_session</code> je nezbytná pro přihlášení. Je chráněná atributy HttpOnly a SameSite a po sedmi dnech vyprší. Bez ní nelze udržet přihlášení.</p>
          <p>Volitelné měření zajišťují Google Analytics 4 a Microsoft Clarity. Spustí se až po aktivním souhlasu; při odmítnutí zůstávají vypnuté. Google Analytics může ukládat například cookies <code>_ga</code> a <code>_ga_*</code>; Clarity například <code>_clck</code> a <code>_clsk</code>. Nástroje mohou zpracovávat informace o návštěvě, zařízení, prohlížeči a pohybu po veřejných stránkách. Reklamní souhlas se neuděluje a reklamní měření je vypnuté.</p>
          <p>Volbu analytiky si prohlížeč pamatuje po dobu šesti měsíců. Pro doložení volby se v databázi Active24 ukládá její stav, verze textu a čas spolu s HMAC otiskem náhodného identifikátoru vytvořeného v prohlížeči; neukládá se jeho původní hodnota ani vazba na zákaznický účet. Kvůli ochraně před zneužitím se v samostatných bezpečnostních limitech uchovává nejvýše 24 hodin také HMAC otisk IP adresy, nikoli její čitelná hodnota. Záznam souhlasu se smaže nejpozději po dvou letech od poslední volby. Souhlas lze kdykoli změnit v patičce webu v části Nastavení cookies.</p>
          <p>Google a Microsoft přijímají analytické údaje podle nastavení příslušných služeb. Jejich doba uchování a případné předání do zemí mimo Evropský hospodářský prostor se řídí jejich nastavením, podmínkami a použitými zárukami. Provozovatel musí v účtech Google a Microsoft před spuštěním zkontrolovat dobu uchování a smluvní nastavení zpracování.</p>
          <p>Údaje účtů a rezervací se ukládají v databázi MySQL u Active24. Samotná aplikace musí běžet na Node.js hostingu; jeho provozovatel může zpracovávat technické údaje požadavků. E-mail odchází přes SMTP schránku, kterou nastaví provozovatel. Konkrétní hostovací a e-mailové služby je potřeba uvést podle skutečného nasazení a ověřit jejich smlouvy o zpracování údajů a případné předávání mimo EU.</p>
          <p>Mapa se otevře až po kliknutí na odkaz do Google Maps. Uživatel tak přejde na externí službu a její vlastní pravidla ochrany soukromí.</p>
          <h2>Uchování údajů</h2>
          <p>Údaje účtu uchováváme do jeho smazání. Poptávku může správce po vyřízení smazat v administraci. Při smazání účtu se odstraní přímé kontaktní údaje z rezervací; související objednávkové a platební součty mohou zůstat bez přímých kontaktních údajů jen po dobu potřebnou pro právní povinnosti nebo právní nároky. Provozovatel musí tuto dobu určit podle konkrétní evidence. Přihlašovací relace vyprší po sedmi dnech.</p>
          <h2>Správa údajů</h2>
          <p>Můžete požádat o přístup k údajům, opravu, výmaz, omezení zpracování nebo přenositelnost a vznést námitku tam, kde to právní základ umožňuje. Pokud se zpracování opírá o souhlas, můžete jej odvolat. Obraťte se na <a href={"mailto:" + firemniNastaveni.email}>{firemniNastaveni.email}</a>. Stížnost lze podat také u <a href="https://uoou.gov.cz/" target="_blank" rel="noreferrer">Úřadu pro ochranu osobních údajů</a>.</p>
          <p>Vyplnění e-mailu a telefonu je nutné pro ověření účtu a domluvu rezervace. Bez těchto údajů nelze rezervaci podat. Automatické rozhodování ani profilování se nepoužívá.</p>
          <p>Aktualizováno 30. 11. 2026.</p>
        </div>
      </section>
    </>
  );
}
