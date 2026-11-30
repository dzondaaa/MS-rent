"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { SluzbaKontaktu } from "@/lib/contact-services";
import VlastniVyber, { type MoznostVyberu } from "@/components/CustomSelect";
import SpravaOtazekSluzby from "@/components/AdminServiceQuestions";

const popisyTypu = {
  rental: "Pronájem",
  delivery: "Dovoz",
  work: "Práce",
  general: "Obecný požadavek"
} as const;

const moznostiTypuSluzby: MoznostVyberu[] = [
  { value: "rental", label: popisyTypu.rental },
  { value: "delivery", label: popisyTypu.delivery },
  { value: "work", label: popisyTypu.work },
  { value: "general", label: popisyTypu.general }
];

async function precistOdpoved(odpoved: Response) {
  const vysledek: { message?: string } = await odpoved.json();
  if (!odpoved.ok) throw new Error(vysledek.message || "Změnu se nepodařilo uložit.");
  return vysledek.message || "Změna byla uložena.";
}

export default function SpravaKontaktniSluzby({ sluzby, onNotify }: { sluzby: SluzbaKontaktu[]; onNotify: (zprava: string, typ?: "success" | "error" | "info") => void }) {
  const router = useRouter();
  const [zaneprázdněno, nastavitZaneprázdněno] = useState(false);
  const [typNoveSluzby, nastavitTypNoveSluzby] = useState("work");

  async function vytvoritSluzbu(udalost: FormEvent<HTMLFormElement>) {
    udalost.preventDefault();
    nastavitZaneprázdněno(true);
    const formular = udalost.currentTarget;
    try {
      const odpoved = await fetch("/api/admin/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceName: new FormData(formular).get("nazev"),
          serviceType: new FormData(formular).get("typ")
        })
      });
      onNotify(await precistOdpoved(odpoved));
      formular.reset();
      nastavitTypNoveSluzby("work");
      router.refresh();
    } catch (chyba) {
      onNotify(chyba instanceof Error ? chyba.message : "Službu se nepodařilo přidat.", "error");
    } finally {
      nastavitZaneprázdněno(false);
    }
  }

  async function upravitSluzbu(udalost: FormEvent<HTMLFormElement>, sluzba: SluzbaKontaktu) {
    udalost.preventDefault();
    nastavitZaneprázdněno(true);
    const udaje = new FormData(udalost.currentTarget);
    try {
      const odpoved = await fetch(`/api/admin/services/${sluzba.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceName: udaje.get("nazev"),
          serviceType: udaje.get("typ"),
          active: udaje.get("aktivni") === "on"
        })
      });
      onNotify(await precistOdpoved(odpoved));
      router.refresh();
    } catch (chyba) {
      onNotify(chyba instanceof Error ? chyba.message : "Službu se nepodařilo upravit.", "error");
    } finally {
      nastavitZaneprázdněno(false);
    }
  }

  async function odstranitSluzbu(sluzba: SluzbaKontaktu) {
    if (!window.confirm(`Odebrat službu „${sluzba.serviceName}“ z formuláře?`)) return;
    nastavitZaneprázdněno(true);
    try {
      const odpoved = await fetch(`/api/admin/services/${sluzba.id}`, { method: "DELETE" });
      onNotify(await precistOdpoved(odpoved));
      router.refresh();
    } catch (chyba) {
      onNotify(chyba instanceof Error ? chyba.message : "Službu se nepodařilo odebrat.", "error");
    } finally {
      nastavitZaneprázdněno(false);
    }
  }

  return (
    <section className="admin-section admin-service-section" id="sluzby">
      <div className="section-heading compact"><div><span className="eyebrow">Kontaktní formulář</span><h2>Služby ve formuláři</h2></div></div>
      <p className="form-note">Názvy a typy v tomto seznamu se zobrazí návštěvníkům při výběru služby. Vypnutou službu lze kdykoli znovu zapnout.</p>
      <form className="admin-service-create" onSubmit={vytvoritSluzbu}>
        <label>Název služby<input name="nazev" required minLength={2} maxLength={100} placeholder="Například Odvoz zeminy" /></label>
        <label>Typ služby<VlastniVyber name="typ" ariaLabel="Typ nové služby" options={moznostiTypuSluzby} value={typNoveSluzby} onChange={nastavitTypNoveSluzby} /></label>
        <button className="button" type="submit" disabled={zaneprázdněno}>Přidat službu</button>
      </form>
      {sluzby.length ? <div className="admin-service-list">
        {sluzby.map((sluzba) => <article className="admin-service-card" key={sluzba.id}>
          <form className="admin-service-row" onSubmit={(udalost) => upravitSluzbu(udalost, sluzba)}>
            <label className="admin-service-name">Název<input name="nazev" required minLength={2} maxLength={100} defaultValue={sluzba.serviceName} /></label>
            <label className="admin-service-type">Typ<VlastniVyber name="typ" ariaLabel={`Typ služby ${sluzba.serviceName}`} options={moznostiTypuSluzby} defaultValue={sluzba.serviceType} /></label>
            <label className="check-line admin-service-active"><input name="aktivni" type="checkbox" defaultChecked={sluzba.active} /> Zobrazit</label>
            <div className="admin-service-actions"><button className="button" type="submit" disabled={zaneprázdněno}>Uložit</button><button className="button admin-service-delete" type="button" disabled={zaneprázdněno} onClick={() => odstranitSluzbu(sluzba)}>Odebrat</button></div>
          </form>
          <SpravaOtazekSluzby sluzbaId={sluzba.id} otazky={sluzba.questions} onNotify={onNotify} />
        </article>)}
      </div> : <p className="empty-state compact-empty">Zatím nemáte vytvořenou žádnou službu.</p>}
    </section>
  );
}
