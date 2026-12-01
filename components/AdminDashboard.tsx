"use client";

import Image from "next/image";
import { upload } from "@vercel/blob/client";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Nabidka } from "@/lib/offers";
import type { Rezervace, StavRezervace } from "@/lib/reservations";
import { dnesniDatumVPraze } from "@/lib/dates";
import { prelozitFormData, prelozitFormular } from "@/lib/form-utils";
import VyberFotografiiSpravce from "@/components/AdminPhotoPicker";
import SpravaKontaktniSluzby from "@/components/AdminServices";
import type { SluzbaKontaktu } from "@/lib/contact-services";
import VlastniVyber, { type MoznostVyberu } from "@/components/CustomSelect";

async function prevestFotografiiNaWebp(fotografie: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(fotografie.type)) throw new Error(`Soubor ${fotografie.name} není JPG, PNG ani WebP.`);
  const bitmap = await createImageBitmap(fotografie);
  if (bitmap.width * bitmap.height > 25_000_000) {
    bitmap.close();
    throw new Error(`Fotografie ${fotografie.name} má příliš vysoké rozlišení.`);
  }
  const meritko = Math.min(1, 2400 / bitmap.width, 1800 / bitmap.height);
  const platno = document.createElement("canvas");
  platno.width = Math.max(1, Math.round(bitmap.width * meritko));
  platno.height = Math.max(1, Math.round(bitmap.height * meritko));
  const kontext = platno.getContext("2d");
  if (!kontext) {
    bitmap.close();
    throw new Error("Fotografii se nepodařilo připravit.");
  }
  kontext.drawImage(bitmap, 0, 0, platno.width, platno.height);
  bitmap.close();
  const webp = await new Promise<Blob>((splnit, odmitnout) => platno.toBlob((vysledek) => vysledek ? splnit(vysledek) : odmitnout(new Error("Fotografii se nepodařilo převést do WebP.")), "image/webp", 0.82));
  const zakladNazvu = fotografie.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 60) || "fotografie";
  return new File([webp], zakladNazvu + ".webp", { type: "image/webp" });
}

type RezervaceSpravce = Rezervace & {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  purchaseId: string;
  purchaseReference?: string;
  totalCzk?: number | null;
  paidCzk: number;
  purchaseStatus?: "open" | "paid" | "cancelled";
};
type PoptavkaSpravce = {
  id: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
  createdAt: string;
};
type DenMimoProvoz = { id: string; date: string; note: string };

const nazvyStavuRezervaciSpravce: Record<StavRezervace, string> = {
  pending: "Čeká na potvrzení",
  confirmed: "Potvrzená",
  declined: "Zamítnutá",
  completed: "Dokončená"
};

export default function PanelAdministrace({
  offers: nabidkyAktualni,
  reservations,
  messages,
  counts,
  closedDates: uzavreneDny,
  categories,
  services: sluzbyKontaktu,
  emailReady: emailJePripraven,
  blobStorageAvailable: blobUlozisteDostupne,
  vercelRuntime: prostrediVercel
}: {
  offers: Nabidka[];
  reservations: RezervaceSpravce[];
  messages: PoptavkaSpravce[];
  counts: { offers: number; pendingReservations: number; customers: number; pendingEmails: number };
  closedDates: DenMimoProvoz[];
  categories: string[];
  services: SluzbaKontaktu[];
  emailReady: boolean;
  blobStorageAvailable: boolean;
  vercelRuntime: boolean;
}) {
  const smerovacAktualni = useRouter();
  const [feedback, nastavitZpetnouVazbu] = useState("");
  const [typZpetneVazby, nastavitTypZpetneVazby] = useState<"success" | "error" | "info">("success");
  const [zpravaStavuNabidky, nastavitZpravuStavuNabidky] = useState("");
  const [typStavuNabidky, nastavitTypStavuNabidky] = useState<"success" | "error" | "info">("info");
  const casovacNotifikace = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [probihaPozadavek, nastavitZaneprázdneni] = useState(false);
  const [novyTypNabidky, nastavitNovyTypNabidky] = useState<Nabidka["type"]>("rental");
  const [novyCenovyRezimNabidky, nastavitNovyCenovyRezimNabidky] = useState<Nabidka["pricingMode"]>("fixed");
  const [novaKategorieNabidky, nastavitNovouKategoriiNabidky] = useState("");
  const ukladaniNabidkyProbiha = useRef(false);
  const [filtrStavuRezervaci, nastavitFiltrStavuRezervaci] = useState<"all" | StavRezervace>("all");
  const [hledaniRezervaci, nastavitHledaniRezervaci] = useState("");
  const [razeniRezervaci, nastavitRazeniRezervaci] = useState<"newest" | "oldest">("newest");
  function skrytNotifikaci() {
    if (casovacNotifikace.current) clearTimeout(casovacNotifikace.current);
    casovacNotifikace.current = null;
    nastavitZpetnouVazbu("");
  }

  function zobrazitNotifikaci(zpravaAktualni: string, typAktualni: "success" | "error" | "info" = "success") {
    if (casovacNotifikace.current) clearTimeout(casovacNotifikace.current);
    casovacNotifikace.current = null;
    nastavitTypZpetneVazby(typAktualni);
    nastavitZpetnouVazbu(zpravaAktualni);
    if (typAktualni !== "info") {
      casovacNotifikace.current = setTimeout(() => {
        nastavitZpetnouVazbu("");
        casovacNotifikace.current = null;
      }, 5000);
    }
  }

  function zobrazitPrubeh(zpravaAktualni: string) {
    if (casovacNotifikace.current) clearTimeout(casovacNotifikace.current);
    casovacNotifikace.current = null;
    nastavitZpravuStavuNabidky(zpravaAktualni);
    nastavitTypStavuNabidky("info");
    nastavitTypZpetneVazby("info");
    nastavitZpetnouVazbu(zpravaAktualni);
  }

  function zobrazitStavNabidky(zpravaAktualni: string, typAktualni: "success" | "error" | "info") {
    nastavitZpravuStavuNabidky(zpravaAktualni);
    nastavitTypStavuNabidky(typAktualni);
    if (typAktualni === "info") zobrazitPrubeh(zpravaAktualni);
    else zobrazitNotifikaci(zpravaAktualni, typAktualni);
  }

  useEffect(() => () => {
    if (casovacNotifikace.current) clearTimeout(casovacNotifikace.current);
  }, []);

  const zobrazeneRezervace = useMemo(() => {
    const search = hledaniRezervaci.trim().toLocaleLowerCase("cs-CZ");
    return reservations
      .filter((reservation) => filtrStavuRezervaci === "all" || reservation.status === filtrStavuRezervaci)
      .filter((reservation) => !search || [
        reservation.purchaseReference,
        reservation.offerTitle,
        reservation.customerName,
        reservation.customerEmail,
        reservation.customerPhone,
        reservation.deliveryAddress
      ].some((hodnotaAktualni) => hodnotaAktualni?.toLocaleLowerCase("cs-CZ").includes(search)))
      .sort((a, b) => {
        const difference = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        return razeniRezervaci === "newest" ? -difference : difference;
      });
  }, [reservations, hledaniRezervaci, razeniRezervaci, filtrStavuRezervaci]);
  const vybranaKategorieNabidky = categories.includes(novaKategorieNabidky) ? novaKategorieNabidky : categories[0] || "";

  async function ulozitKategorii(udalostAktualni: FormEvent<HTMLFormElement>) {
    udalostAktualni.preventDefault();
    nastavitZaneprázdneni(true);
    skrytNotifikaci();
    const formularAktualni = udalostAktualni.currentTarget;
    const udajeAktualni = prelozitFormular(formularAktualni, { kategorie: "category" });
    try {
      const odpovedAktualni = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(udajeAktualni)
      });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Kategorii se nepodařilo uložit.");
      zobrazitNotifikaci(vysledekAktualni.message || "Kategorie byla úspěšně uložena.");
      if (odpovedAktualni.status === 201) {
        nastavitNovouKategoriiNabidky(String(udajeAktualni.category));
        formularAktualni.reset();
      }
      smerovacAktualni.refresh();
    } catch (reason) {
      zobrazitNotifikaci(reason instanceof Error ? reason.message : "Kategorii se nepodařilo uložit.", "error");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function smazatKategorii(kategorieAktualni: string) {
    if (nabidkyAktualni.some((nabidka) => nabidka.category === kategorieAktualni)) return;
    skrytNotifikaci();
    nastavitZaneprázdneni(true);
    try {
      const odpovedAktualni = await fetch("/api/admin/categories", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: kategorieAktualni })
      });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Kategorii se nepodařilo smazat.");
      smerovacAktualni.refresh();
      zobrazitNotifikaci(vysledekAktualni.message || "Kategorie byla smazána.");
    } catch (reason) {
      zobrazitNotifikaci(reason instanceof Error ? reason.message : "Kategorii se nepodařilo smazat.", "error");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function ulozitNabidku(udalostAktualni: FormEvent<HTMLFormElement>, identifikatorAktualni?: string) {
    udalostAktualni.preventDefault();
    if (ukladaniNabidkyProbiha.current) return;
    ukladaniNabidkyProbiha.current = true;
    nastavitZaneprázdneni(true);
    skrytNotifikaci();
      zobrazitPrubeh(identifikatorAktualni ? "Ukládám změny položky…" : "Přidávám položku do nabídky…");
    const formularAktualni = udalostAktualni.currentTarget;
    const udajeAktualni = prelozitFormData(new FormData(formularAktualni), {
      nazev: "title", kategorie: "category", typ: "type", cenovyRezim: "pricingMode", popis: "description",
      cenaPracovniDen: "weekdayPriceCzk", cenaVikend: "weekendPriceCzk", cenaSvatku: "holidayPriceCzk",
      cenaZaKilometrNavic: "extraKmRateCzk", poznamkaKCene: "priceNote",
      isTrailer: "isTrailer"
    });
    const jeZverejnena = identifikatorAktualni
      ? formularAktualni.querySelector<HTMLInputElement>('input[name="zverejnit"]')?.checked || false
      : true;
    udajeAktualni.set("isPublished", String(jeZverejnena));
    const jeVozik = formularAktualni.querySelector<HTMLInputElement>('input[name="vozik"]')?.checked || false;
    udajeAktualni.set("isTrailer", String(jeVozik));

    try {
      const vybraneFotografie = udajeAktualni.getAll("fotky").filter((hodnotaAktualni): hodnotaAktualni is File => hodnotaAktualni instanceof File && hodnotaAktualni.size > 0);
      if (vybraneFotografie.length && prostrediVercel && !blobUlozisteDostupne) {
        throw new Error("Připojte k projektu Vercel Blob Storage, aby šlo fotky nahrávat z administrace.");
      }
      if (vybraneFotografie.length && blobUlozisteDostupne) {
        if (vybraneFotografie.length > 8 || vybraneFotografie.some((fotografie) => fotografie.size > 5 * 1024 * 1024) || vybraneFotografie.reduce((celkem, fotografie) => celkem + fotografie.size, 0) > 12 * 1024 * 1024) {
          throw new Error("Vyberte nejvýše 8 fotografií, každou do 5 MB a dohromady do 12 MB.");
        }
        udajeAktualni.delete("fotky");
        const fotografieWebp: File[] = [];
        for (const [index, fotografie] of vybraneFotografie.entries()) {
          zobrazitPrubeh(`Připravuji fotografii ${index + 1} z ${vybraneFotografie.length}…`);
          const webp = await prevestFotografiiNaWebp(fotografie);
          if (webp.size > 5 * 1024 * 1024) throw new Error(`Převedená fotografie ${fotografie.name} je větší než 5 MB.`);
          fotografieWebp.push(webp);
        }
        if (fotografieWebp.reduce((celkem, fotografie) => celkem + fotografie.size, 0) > 12 * 1024 * 1024) {
          throw new Error("Převedené fotografie dohromady překročily 12 MB.");
        }
        for (const [index, fotografie] of fotografieWebp.entries()) {
          zobrazitPrubeh(`Nahrávám fotografii ${index + 1} z ${fotografieWebp.length}…`);
          const ulozenaFotografie = await upload(`nabidky/${crypto.randomUUID()}.webp`, fotografie, {
            access: "public",
            handleUploadUrl: "/api/admin/offers/upload"
          });
          udajeAktualni.append("blobFotky", ulozenaFotografie.url);
        }
      }
      const odpovedAktualni = await fetch(identifikatorAktualni ? "/api/admin/offers/" + identifikatorAktualni : "/api/admin/offers", {
        method: identifikatorAktualni ? "PATCH" : "POST",
        body: udajeAktualni
      });
      let vysledekAktualni: { message?: string; notifications?: { configured?: boolean; failed?: number } };
      try {
        vysledekAktualni = await odpovedAktualni.json();
      } catch {
        throw new Error(`Server vrátil nečitelnou odpověď (HTTP ${odpovedAktualni.status}). Zkontrolujte terminál, ve kterém běží web.`);
      }
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Položku se nepodařilo uložit.");
      let zpravaUlozeni = identifikatorAktualni
        ? jeZverejnena ? "Změny byly uloženy a položka je zveřejněná na webu." : "Změny byly uloženy a položka je skrytá."
        : jeZverejnena ? "Položka byla úspěšně přidána do nabídky a zveřejněna na webu." : "Položka byla uložena jako skrytá.";
      let typUlozeni: "success" | "info" = "success";
      if (vysledekAktualni.notifications && !vysledekAktualni.notifications.configured) {
        zpravaUlozeni += " E-mailová oznámení se odešlou po nastavení SMTP.";
        typUlozeni = "info";
      } else if (vysledekAktualni.notifications?.failed) {
        zpravaUlozeni += " Některé e-maily se nepodařilo odeslat.";
        typUlozeni = "info";
      }
      if (!identifikatorAktualni) {
        formularAktualni.reset();
        nastavitNovyTypNabidky("rental");
        nastavitNovyCenovyRezimNabidky("fixed");
      } else {
        formularAktualni.querySelectorAll<HTMLInputElement>('input[name="fotky"]').forEach((vstup) => { vstup.value = ""; });
        formularAktualni.dispatchEvent(new Event("msrent-fotky-ulozeny"));
      }
      smerovacAktualni.refresh();
      zobrazitStavNabidky(zpravaUlozeni, typUlozeni);
    } catch (reason) {
      zobrazitStavNabidky(reason instanceof Error ? reason.message : "Položku se nepodařilo uložit.", "error");
    } finally {
      ukladaniNabidkyProbiha.current = false;
      nastavitZaneprázdneni(false);
    }
  }

  async function smazatNabidku(identifikatorAktualni: string) {
    if (!window.confirm("Smazat tuto položku nabídky?")) return;
    nastavitZaneprázdneni(true);
    skrytNotifikaci();
    try {
      const odpovedAktualni = await fetch("/api/admin/offers/" + identifikatorAktualni, { method: "DELETE" });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Položku se nepodařilo smazat.");
      smerovacAktualni.refresh();
      zobrazitNotifikaci(vysledekAktualni.message || "Položka byla smazána.");
    } catch (reason) {
      zobrazitNotifikaci(reason instanceof Error ? reason.message : "Položku se nepodařilo smazat.", "error");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function ulozitRezervaci(udalostAktualni: FormEvent<HTMLFormElement>, identifikatorAktualni: string) {
    udalostAktualni.preventDefault();
    nastavitZaneprázdneni(true);
    skrytNotifikaci();
    const udajeAktualni = prelozitFormular(udalostAktualni.currentTarget, { stavRezervace: "status", poznamkaSpravce: "adminNote" });
    try {
      const odpovedAktualni = await fetch("/api/admin/reservations/" + identifikatorAktualni, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(udajeAktualni)
      });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Rezervaci se nepodařilo upravit.");
      smerovacAktualni.refresh();
      zobrazitNotifikaci(vysledekAktualni.message || "Rezervace byla upravena.");
    } catch (reason) {
      zobrazitNotifikaci(reason instanceof Error ? reason.message : "Rezervaci se nepodařilo upravit.", "error");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function zaznamenatPlatbu(udalostAktualni: FormEvent<HTMLFormElement>, identifikatorAktualni: string) {
    udalostAktualni.preventDefault();
    nastavitZaneprázdneni(true);
    skrytNotifikaci();
    const udajeAktualni = prelozitFormular(udalostAktualni.currentTarget, { celkovaCena: "totalCzk", castkaPlatby: "amountCzk", zpusobPlatby: "method", referencePlatby: "reference" }) as Record<string, FormDataEntryValue | number>;
    udajeAktualni.totalCzk = Number(udajeAktualni.totalCzk);
    udajeAktualni.amountCzk = Number(udajeAktualni.amountCzk);
    try {
      const odpovedAktualni = await fetch("/api/admin/purchases/" + identifikatorAktualni + "/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(udajeAktualni)
      });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Platbu se nepodařilo uložit.");
      smerovacAktualni.refresh();
      zobrazitNotifikaci(vysledekAktualni.message || "Platba byla uložena.");
    } catch (reason) {
      zobrazitNotifikaci(reason instanceof Error ? reason.message : "Platbu se nepodařilo uložit.", "error");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function odeslatNevyrizeneEmaily() {
    nastavitZaneprázdneni(true);
    skrytNotifikaci();
    try {
      const odpovedAktualni = await fetch("/api/admin/notifications", { method: "POST" });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "E-maily se nepodařilo odeslat.");
      smerovacAktualni.refresh();
      zobrazitNotifikaci(vysledekAktualni.message + (vysledekAktualni.sent ? " Odesláno: " + vysledekAktualni.sent + "." : ""));
    } catch (reason) {
      zobrazitNotifikaci(reason instanceof Error ? reason.message : "E-maily se nepodařilo odeslat.", "error");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function ulozitUzavreneDny(udalostAktualni: FormEvent<HTMLFormElement>) {
    udalostAktualni.preventDefault();
    nastavitZaneprázdneni(true);
    skrytNotifikaci();
    const formularAktualni = udalostAktualni.currentTarget;
    const udajeAktualni = prelozitFormular(formularAktualni, { datumOd: "from", datumDo: "to", poznamka: "note" });
    try {
      const odpovedAktualni = await fetch("/api/admin/closed-dates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(udajeAktualni)
      });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Uzavírku se nepodařilo uložit.");
      zobrazitNotifikaci(vysledekAktualni.message || "Nedostupné dny byly uloženy.");
      formularAktualni.reset();
      smerovacAktualni.refresh();
    } catch (reason) {
      zobrazitNotifikaci(reason instanceof Error ? reason.message : "Uzavírku se nepodařilo uložit.", "error");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function znovuOtevritDen(identifikatorAktualni: string) {
    nastavitZaneprázdneni(true);
    try {
      const odpovedAktualni = await fetch("/api/admin/closed-dates/" + identifikatorAktualni, { method: "DELETE" });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Den se nepodařilo uvolnit.");
      zobrazitNotifikaci(vysledekAktualni.message || "Den byl znovu otevřen.");
      smerovacAktualni.refresh();
    } catch (reason) {
      zobrazitNotifikaci(reason instanceof Error ? reason.message : "Den se nepodařilo uvolnit.", "error");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function smazatPoptavku(identifikatorAktualni: string) {
    if (!window.confirm("Smazat tuto poptávku a její kontaktní údaje?")) return;
    nastavitZaneprázdneni(true);
    try {
      const odpovedAktualni = await fetch("/api/admin/messages/" + identifikatorAktualni, { method: "DELETE" });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Zprávu se nepodařilo smazat.");
      zobrazitNotifikaci(vysledekAktualni.message || "Poptávka byla smazána.");
      smerovacAktualni.refresh();
    } catch (reason) {
      zobrazitNotifikaci(reason instanceof Error ? reason.message : "Zprávu se nepodařilo smazat.", "error");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  return (
    <div className="admin-dashboard">
      {!emailJePripraven && (
        <div className="notice notice-warm">
          Rezervace se ukládají. Pro e-mailová potvrzení a oznámení nových položek nastavte v souboru <code>.env.local</code> přístup k SMTP.
        </div>
      )}
      <div className="admin-stats">
        <article><span>Položky nabídky</span><strong>{counts.offers}</strong></article>
        <article><span>Čekající rezervace</span><strong>{counts.pendingReservations}</strong></article>
        <article><span>Uživatelské účty</span><strong>{counts.customers}</strong></article>
        <article><span>Čekající e-maily</span><strong>{counts.pendingEmails}</strong></article>
      </div>
      <nav className="admin-nav" aria-label="Menu administrace">
        <a href="#nabidka">Nabídka</a>
        <a href="#sluzby">Služby formuláře</a>
        <a href="#rezervace">Rezervace <b>{counts.pendingReservations}</b></a>
        <a href="#nedostupnost">Kalendář</a>
        <a href="#zpravy">Poptávky</a>
      </nav>

      {feedback && <p className={`admin-toast ${typZpetneVazby}`} role={typZpetneVazby === "error" ? "alert" : "status"} aria-live={typZpetneVazby === "error" ? "assertive" : "polite"}>{feedback}</p>}

      <SpravaKontaktniSluzby sluzby={sluzbyKontaktu} onNotify={zobrazitNotifikaci} />

      <section className="admin-section" id="nabidka">
        <div className="section-heading compact"><div><span className="eyebrow">Skupiny nabídky</span><h2>Kategorie</h2></div></div>
        <form className="category-create-form" onSubmit={ulozitKategorii}>
          <label>Nová kategorie<input name="kategorie" required minLength={2} maxLength={50} placeholder="Například Přívěsy" /></label>
          <button className="button" disabled={probihaPozadavek} type="submit">Vytvořit kategorii</button>
        </form>
        {categories.length > 0 ? <div className="category-tag-list" aria-label="Vytvořené kategorie">
          {categories.map((kategorieAktualni) => {
            const pouzita = nabidkyAktualni.some((nabidka) => nabidka.category === kategorieAktualni);
            return <span className="category-tag" key={kategorieAktualni}>{kategorieAktualni}<button className="category-tag-remove" type="button" aria-label={`Smazat kategorii ${kategorieAktualni}`} title={pouzita ? "Nejdřív přesuňte nebo smažte nabídky v této kategorii." : "Smazat prázdnou kategorii"} disabled={pouzita || probihaPozadavek} onClick={() => smazatKategorii(kategorieAktualni)}>×</button></span>;
          })}
        </div> : <p className="form-note">Nejdřív vytvořte kategorii. Při přidávání položky ji pak vyberete ze seznamu.</p>}

        <div className="section-heading compact"><div><span className="eyebrow">Správa nabídky</span><h2>Přidat položku</h2></div></div>
        <form
          className="contact-form admin-offer-form"
          data-offer-kind={novyTypNabidky}
          data-pricing-mode={novyCenovyRezimNabidky}
          onSubmit={(udalostAktualni) => ulozitNabidku(udalostAktualni)}
          onInvalidCapture={(udalostAktualni) => {
            const poleAktualni = udalostAktualni.target;
            if (poleAktualni instanceof HTMLInputElement || poleAktualni instanceof HTMLTextAreaElement || poleAktualni instanceof HTMLSelectElement) {
              zobrazitStavNabidky(poleAktualni.validationMessage || "Zkontrolujte vyplněná pole.", "error");
            }
          }}
        >
          <div className="form-row">
            <label>Název<input name="nazev" required minLength={2} maxLength={90} placeholder="Například Vozík za auto" /></label>
            <label>Kategorie<VlastniVyber name="kategorie" ariaLabel="Kategorie nové položky" disabled={categories.length === 0} options={categories.length === 0 ? [{ value: "", label: "Nejdřív vytvořte kategorii", disabled: true }] : categories.map((kategorieAktualni) => ({ value: kategorieAktualni, label: kategorieAktualni }))} value={vybranaKategorieNabidky} onChange={nastavitNovouKategoriiNabidky} /></label>
          </div>
          <label>Typ položky<VlastniVyber name="typ" ariaLabel="Typ nabídky" options={[{ value: "rental", label: "Pronájem" }, { value: "delivery", label: "Dovoz materiálu" }, { value: "work", label: "Práce na zakázku" }]} value={novyTypNabidky} onChange={(hodnota) => nastavitNovyTypNabidky(hodnota as Nabidka["type"])} /></label>
          <label className="offer-pricing-mode">Ceník pronájmu<VlastniVyber name="cenovyRezim" ariaLabel="Ceník pronájmu" options={[{ value: "fixed", label: "Pevná cena podle dnů" }, { value: "negotiated", label: "Individuální cena" }]} value={novyCenovyRezimNabidky} onChange={(hodnota) => nastavitNovyCenovyRezimNabidky(hodnota as Nabidka["pricingMode"])} /></label>
          <label>Popis<textarea name="popis" required minLength={10} maxLength={1600} placeholder="Krátce popište vybavení nebo službu." /></label>
          <div className="rate-input-grid offer-rental-fields">
            <label>Pracovní den · Kč/den<input name="cenaPracovniDen" type="number" min="0" max="10000000" step="1" required={novyTypNabidky === "rental" && novyCenovyRezimNabidky === "fixed"} /></label>
            <label>Víkend · Kč/den<input name="cenaVikend" type="number" min="0" max="10000000" step="1" required={novyTypNabidky === "rental" && novyCenovyRezimNabidky === "fixed"} /></label>
            <label>Svátek · Kč/den<input name="cenaSvatku" type="number" min="0" max="10000000" step="1" required={novyTypNabidky === "rental" && novyCenovyRezimNabidky === "fixed"} /></label>
          </div>
          <label className="check-line trailer-discount-fields"><input name="vozik" type="checkbox" /> Vozík – uplatnit vícedenní slevu</label>
          <p className="form-note trailer-discount-note">U vozíku se sleva počítá z ceny pronájmu: 3–5 dní 15 %, od 6 dní 25 %.</p>
          <p className="form-note offer-rental-note">Zadejte pracovní den, víkend i svátek včetně DPH. Dovoz zapůjčené techniky se připočítá zvlášť.</p>
          <p className="form-note offer-negotiated-note">Konečnou cenu správce stanoví při potvrzení, případně ji upraví podle aktuální konkurenční nabídky.</p>
          <p className="form-note offer-delivery-note">Dovoz materiálu je poptávka přes e-mail. Termín a cena se domluví podle místa doručení.</p>
          <p className="form-note offer-work-note">Práce se poptává přes kontaktní formulář. Zákazník doplní plochu, překážky, přístup a požadovaný termín.</p>
          <div className="form-row offer-transport-fields">
            <label>Každý další km mimo Děčín · Kč/km<input name="cenaZaKilometrNavic" type="number" min="0" max="1000000" step="1" defaultValue="5" /></label>
          </div>
          <div className="form-row">
            <label>Poznámka k ceně <span className="optional-label">nepovinné</span><input name="poznamkaKCene" maxLength={120} placeholder="Cena po domluvě" /></label>
            <div className="photo-field"><span>Fotografie položky <span className="optional-label">nejvýše 8</span></span><VyberFotografiiSpravce /></div>
          </div>
          <p className="form-note">Fotografie vyberte přímo ze zařízení. Název i umístění vytvoří systém a obrázky se převedou do WebP.</p>
          <button className="button primary" disabled={probihaPozadavek} type="submit">{probihaPozadavek ? "Ukládám..." : "Přidat do nabídky"}</button>
          {zpravaStavuNabidky && <p className={`admin-form-feedback ${typStavuNabidky}`} role={typStavuNabidky === "error" ? "alert" : "status"} aria-live={typStavuNabidky === "error" ? "assertive" : "polite"}>{zpravaStavuNabidky}</p>}
        </form>

        {nabidkyAktualni.length > 0 && (
          <div className="admin-offer-list">
            <div className="section-heading compact"><div><span className="eyebrow">Uložené položky</span><h2>Upravit nabídku</h2><p className="form-note">Otevřete položku v seznamu a můžete upravit její text, cenu, fotografie i zveřejnění.</p></div></div>
            {nabidkyAktualni.map((nabidkaAktualni) => (
              <details className="admin-offer" key={nabidkaAktualni.id}>
                <summary>
                  <span className="admin-offer-thumb"><Image src={nabidkaAktualni.imagePath} alt="" fill sizes="72px" /></span>
                  <span><strong>{nabidkaAktualni.title}</strong><small>{nabidkaAktualni.category} · {nabidkaAktualni.isPublished ? "zveřejněno" : "skryto"}</small></span>
                  <b aria-hidden="true">⌄</b>
                </summary>
                <form className="admin-edit-form" data-offer-kind={nabidkaAktualni.type} data-pricing-mode={nabidkaAktualni.pricingMode} onSubmit={(udalostAktualni) => ulozitNabidku(udalostAktualni, nabidkaAktualni.id)}>
                  <div className="form-row">
                    <label>Název<input name="nazev" required minLength={2} maxLength={90} defaultValue={nabidkaAktualni.title} /></label>
                    <label>Kategorie<VlastniVyber name="kategorie" ariaLabel={`Kategorie položky ${nabidkaAktualni.title}`} defaultValue={nabidkaAktualni.category} options={categories.map((kategorieAktualni) => ({ value: kategorieAktualni, label: kategorieAktualni }))} /></label>
                  </div>
                  <label>Typ položky<VlastniVyber name="typ" ariaLabel={`Typ položky ${nabidkaAktualni.title}`} defaultValue={nabidkaAktualni.type} options={[{ value: "rental", label: "Pronájem" }, { value: "delivery", label: "Dovoz materiálu" }, { value: "work", label: "Práce na zakázku" }]} onChange={(hodnota, formularAktualni) => {
                    if (formularAktualni) formularAktualni.dataset.offerKind = hodnota;
                  }} /></label>
                  <label className="offer-pricing-mode">Ceník pronájmu<VlastniVyber name="cenovyRezim" ariaLabel={`Ceník položky ${nabidkaAktualni.title}`} defaultValue={nabidkaAktualni.pricingMode} options={[{ value: "fixed", label: "Pevná cena podle dnů" }, { value: "negotiated", label: "Individuální cena" }]} onChange={(hodnota, formularAktualni) => {
                    if (formularAktualni) formularAktualni.dataset.pricingMode = hodnota;
                  }} /></label>
                  <label>Popis<textarea name="popis" required minLength={10} maxLength={1600} defaultValue={nabidkaAktualni.description} /></label>
                  <div className="rate-input-grid offer-rental-fields">
                    <label>Pracovní den · Kč/den<input name="cenaPracovniDen" type="number" min="0" max="10000000" step="1" defaultValue={nabidkaAktualni.weekdayPriceCzk ?? ""} /></label>
                    <label>Víkend · Kč/den<input name="cenaVikend" type="number" min="0" max="10000000" step="1" defaultValue={nabidkaAktualni.weekendPriceCzk ?? ""} /></label>
                    <label>Svátek · Kč/den<input name="cenaSvatku" type="number" min="0" max="10000000" step="1" defaultValue={nabidkaAktualni.holidayPriceCzk ?? ""} /></label>
                  </div>
                  <label className="check-line trailer-discount-fields"><input name="vozik" type="checkbox" defaultChecked={nabidkaAktualni.isTrailer} /> Vozík – uplatnit vícedenní slevu</label>
                  <p className="form-note trailer-discount-note">U vozíku se sleva počítá z ceny pronájmu: 3–5 dní 15 %, od 6 dní 25 %.</p>
                  <div className="form-row offer-transport-fields">
                    <label>Každý další km mimo Děčín · Kč/km<input name="cenaZaKilometrNavic" type="number" min="0" max="1000000" step="1" defaultValue={nabidkaAktualni.extraKmRateCzk ?? 5} /></label>
                  </div>
                  <p className="form-note offer-rental-note">Denní ceny zadávejte včetně DPH. Dovoz techniky lze dopočítat podle místa.</p>
                  <p className="form-note offer-negotiated-note">Cenu potvrdíte při vyřízení žádosti, případně podle aktuální konkurenční nabídky.</p>
                  <p className="form-note offer-delivery-note">Dovoz materiálu se řeší poptávkou přes e-mail.</p>
                  <p className="form-note offer-work-note">Práce se poptává přes kontaktní formulář; zákazník doplní plochu, překážky a přístup.</p>
                  <div className="form-row">
                    <label>Poznámka k ceně<input name="poznamkaKCene" maxLength={120} defaultValue={nabidkaAktualni.priceNote} /></label>
                    <div className="photo-field"><span>Nové fotografie <span className="optional-label">nahráním se přepíše galerie</span></span><VyberFotografiiSpravce /></div>
                  </div>
                  <label className="check-line"><input name="zverejnit" type="checkbox" defaultChecked={nabidkaAktualni.isPublished} /> Zobrazit na webu</label>
                  <div className="buttons">
                    <button className="button primary" disabled={probihaPozadavek} type="submit">Uložit změny</button>
                    <button className="button danger-button" disabled={probihaPozadavek} type="button" onClick={() => smazatNabidku(nabidkaAktualni.id)}>Smazat položku</button>
                  </div>
                </form>
              </details>
            ))}
          </div>
        )}
      </section>

      <section className="admin-section" id="rezervace">
        <div className="section-heading compact"><div><span className="eyebrow">Rezervační systém</span><h2>Rezervace</h2></div></div>
        {reservations.length === 0 ? <p className="empty-copy">Zatím nepřišla žádná rezervace.</p> : <>
          <div className="reservation-filters" aria-label="Filtry rezervací">
            <label>Hledat rezervaci<input type="search" value={hledaniRezervaci} onChange={(udalostAktualni) => nastavitHledaniRezervaci(udalostAktualni.target.value)} placeholder="Jméno, e-mail, telefon, položka…" /></label>
            <label>Stav<VlastniVyber ariaLabel="Filtrovat rezervace podle stavu" value={filtrStavuRezervaci} onChange={(hodnota) => nastavitFiltrStavuRezervaci(hodnota as "all" | StavRezervace)} options={[{ value: "all", label: "Všechny stavy" }, ...Object.entries(nazvyStavuRezervaciSpravce).map(([hodnotaAktualni, stitAktualni]) => ({ value: hodnotaAktualni, label: stitAktualni }))]} /></label>
            <label>Řazení<VlastniVyber ariaLabel="Řadit rezervace" value={razeniRezervaci} onChange={(hodnota) => nastavitRazeniRezervaci(hodnota as "newest" | "oldest")} options={[{ value: "newest", label: "Od nejnovější" }, { value: "oldest", label: "Od nejstarší" }]} /></label>
          </div>
          <p className="reservation-results" role="status">Zobrazeno {zobrazeneRezervace.length} z {reservations.length} rezervací</p>
          {zobrazeneRezervace.length === 0 ? <p className="empty-copy">Žádná rezervace neodpovídá zadaným filtrům.</p> : (
            <div className="reservation-admin-list">
              {zobrazeneRezervace.map((reservation) => (
                <details className="reservation-admin-card" key={reservation.id}>
                  <summary className="reservation-admin-header">
                    <div className="reservation-summary-title"><span className="eyebrow">{reservation.purchaseReference || "Rezervace"}</span><h3>{reservation.offerTitle}</h3><span>{reservation.customerName} · {reservation.startsOn}{reservation.endsOn !== reservation.startsOn ? " – " + reservation.endsOn : ""}</span></div>
                    <div className="reservation-summary-meta"><span className={"status-pill status-" + reservation.status}>{nazvyStavuRezervaciSpravce[reservation.status]}</span><span className="reservation-created">Vytvořeno {new Date(reservation.createdAt).toLocaleDateString("cs-CZ")}</span><b className="reservation-chevron" aria-hidden="true">⌄</b></div>
                  </summary>
                  <div className="reservation-admin-content">
                    <div className="reservation-admin-details">
                      <div><small>Zákazník</small><strong>{reservation.customerName}</strong><a href={"mailto:" + reservation.customerEmail}>{reservation.customerEmail}</a><a href={"tel:" + reservation.customerPhone.replace(/[^+0-9]/g, "")}>{reservation.customerPhone}</a></div>
                      <div><small>Požadovaný termín</small><strong>{reservation.startsOn} – {reservation.endsOn}</strong><span>{reservation.deliveryAddress || "Bez dovozu"}</span>{reservation.extraKm > 0 && <span>Kilometry navíc: {reservation.extraKm} km</span>}</div>
                    </div>
                    {reservation.message && <p className="reservation-message"><small>Zpráva zákazníka</small>{reservation.message}</p>}
                    <form className="reservation-admin-form" onSubmit={(udalostAktualni) => ulozitRezervaci(udalostAktualni, reservation.id)}>
                      <div className="form-row">
                        <label>Stav žádosti<VlastniVyber name="stavRezervace" ariaLabel={`Stav rezervace ${reservation.purchaseReference || reservation.offerTitle}`} defaultValue={reservation.status} disabled={probihaPozadavek} options={Object.entries(nazvyStavuRezervaciSpravce).map(([hodnotaAktualni, stitAktualni]) => ({ value: hodnotaAktualni, label: stitAktualni }))} /></label>
                        <label>Interní poznámka<textarea name="poznamkaSpravce" maxLength={1200} defaultValue={reservation.adminNote} placeholder="Domluvené předání, čas nebo další kroky." /></label>
                      </div>
                      <button className="button primary" disabled={probihaPozadavek} type="submit">Uložit stav a poznámku</button>
                    </form>
                    <form className="payment-entry-form" onSubmit={(udalostAktualni) => zaznamenatPlatbu(udalostAktualni, reservation.purchaseId)}>
                      <div><span className="eyebrow">Platba</span><p>Zapsáno {reservation.paidCzk.toLocaleString("cs-CZ")} Kč{reservation.totalCzk != null ? " z " + reservation.totalCzk.toLocaleString("cs-CZ") + " Kč" : ""}</p></div>
                      <div className="form-row">
                        <label>Celková cena (Kč)<input name="celkovaCena" type="number" min="1" max="3660000000" step="1" required defaultValue={reservation.totalCzk ?? ""} /></label>
                        <label>Přijatá platba (Kč)<input name="castkaPlatby" type="number" min="1" max="3660000000" step="1" required /></label>
                        <label>Způsob<VlastniVyber name="zpusobPlatby" ariaLabel="Způsob platby" defaultValue="transfer" options={[{ value: "transfer", label: "Převod" }, { value: "cash", label: "Hotově" }, { value: "card", label: "Karta" }, { value: "other", label: "Jiné" }]} /></label>
                        <label>Poznámka / reference<input name="referencePlatby" maxLength={120} placeholder="Například číslo dokladu" /></label>
                      </div>
                      <button className="button" disabled={probihaPozadavek || reservation.purchaseStatus === "cancelled"} type="submit">Zapsat platbu</button>
                    </form>
                  </div>
                </details>
              ))}
            </div>
          )}
        </>}
      </section>

      <section className="admin-section" id="nedostupnost">
        <div className="section-heading compact"><div><span className="eyebrow">Kalendář</span><h2>Označit dny mimo provoz</h2></div></div>
        <p className="form-note">Tyto dny se zobrazí jako mimo provoz a zákazníci je nebudou moci zahrnout do žádosti o termín.</p>
        <form className="contact-form closed-date-form" onSubmit={ulozitUzavreneDny}>
          <div className="form-row">
            <label>Od<input name="datumOd" type="date" min={dnesniDatumVPraze()} required /></label>
            <label>Do<input name="datumDo" type="date" min={dnesniDatumVPraze()} required /></label>
          </div>
          <label>Poznámka pro administraci <span className="optional-label">například dovolená</span><input name="poznamka" maxLength={120} /></label>
          <button className="button primary" disabled={probihaPozadavek} type="submit">Uložit nedostupné dny</button>
        </form>
        {uzavreneDny.length === 0 ? <p className="empty-copy">Zatím nejsou označené žádné dny mimo provoz.</p> : (
          <div className="closed-date-list">
            {uzavreneDny.map((item) => <article key={item.id}>
              <div><strong>{new Date(item.date + "T00:00:00").toLocaleDateString("cs-CZ")}</strong><span>{item.note || "Mimo provoz"}</span></div>
              <button className="text-button" type="button" disabled={probihaPozadavek} onClick={() => znovuOtevritDen(item.id)}>Znovu otevřít</button>
            </article>)}
          </div>
        )}
      </section>

      <section className="admin-section" id="zpravy">
        <div className="section-heading compact"><div><span className="eyebrow">Kontakt</span><h2>Poptávky</h2></div></div>
        {messages.length === 0 ? <p className="empty-copy">Zatím nepřišla žádná zpráva.</p> : (
          <div className="message-list">
            {messages.map((item) => (
              <article className="message-card" key={item.id}>
                <div><div><strong>{item.name}</strong><span>{item.service || "Obecná poptávka"}</span></div><small>{new Date(item.createdAt).toLocaleString("cs-CZ")}</small></div>
                <p>{item.message}</p>
                <div className="message-actions"><span><a href={"mailto:" + item.email}>{item.email}</a>{item.phone && <span> · {item.phone}</span>}</span><button className="text-button" disabled={probihaPozadavek} type="button" onClick={() => smazatPoptavku(item.id)}>Smazat</button></div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="admin-section admin-email-section">
        <div><span className="eyebrow">E-mail</span><h2>Oznámení o nabídce</h2><p>Po zveřejnění položky dostanou zprávu zákazníci, kteří si zapnuli e-mailová oznámení.</p></div>
        <button className="button" disabled={probihaPozadavek || !emailJePripraven || counts.pendingEmails === 0} onClick={odeslatNevyrizeneEmaily} type="button">Zkusit odeslat nevyřízené e-maily</button>
      </section>
    </div>
  );
}
