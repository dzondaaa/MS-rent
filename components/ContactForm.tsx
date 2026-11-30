"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { prelozitFormular } from "@/lib/form-utils";
import VyberSluzby from "@/components/VyberSluzby";
import type { OtazkaSluzby } from "@/lib/contact-services";
import VlastniVyber from "@/components/CustomSelect";

type PolozkaSluzby = { nazev: string; typ: "rental" | "delivery" | "work" | "general"; otazky: OtazkaSluzby[] };

export default function FormularKontakt({
  defaultService: vychoziSluzba,
  defaultType: vychoziTyp = "",
  services: polozkySluzeb = []
}: { defaultService?: string; defaultType?: "rental" | "delivery" | "work" | "general" | ""; services?: PolozkaSluzby[] }) {
  const [stavAktualni, nastavitStav] = useState("");
  const [typStavu, nastavitTypStavu] = useState<"success" | "error" | "">("");
  const [sending, nastavitOdesilani] = useState(false);
  const [sluzbaAktualni, nastavitSluzbu] = useState(vychoziSluzba || "");
  const [typSluzbyAktualni, nastavitTypSluzby] = useState(vychoziTyp || polozkySluzeb.find((polozka) => polozka.nazev === vychoziSluzba)?.typ || "");
  const jePraci = typSluzbyAktualni === "work";
  const jeDovoz = typSluzbyAktualni === "delivery";
  const vybranaSluzba = polozkySluzeb.find((polozka) => polozka.nazev === sluzbaAktualni);

  async function odeslatPoptavku(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!sluzbaAktualni) {
      nastavitStav("Nejdřív vyberte službu, které se poptávka týká.");
      nastavitTypStavu("error");
      document.getElementById("service-select")?.focus();
      return;
    }
    const formularAktualni = e.currentTarget;
    const udajeFormulare = new FormData(formularAktualni);
    const chybejiciOtazka = (vybranaSluzba?.otazky || []).find((otazka) => otazka.required && (otazka.type === "checkbox" ? !udajeFormulare.has(`vlastni_${otazka.id}`) : !String(udajeFormulare.get(`vlastni_${otazka.id}`) || "").trim()));
    if (chybejiciOtazka) {
      nastavitStav(`Vyplňte prosím pole „${chybejiciOtazka.text}“.`);
      nastavitTypStavu("error");
      return;
    }
    nastavitOdesilani(true);
    nastavitStav("");
    nastavitTypStavu("");

    const udajeAktualni: Record<string, unknown> = prelozitFormular(formularAktualni, {
      jmeno: "name", e_mail: "email", telefon: "phone", sluzba: "service", zprava: "message", webovaPast: "website",
      plocha: "area", prekazky: "obstacles", pristup: "access", pozadovanyTermin: "requestedTerm",
      mnozstvi: "quantity", mistoDoručení: "deliveryLocation"
    });
    udajeAktualni.customAnswers = Object.fromEntries((vybranaSluzba?.otazky || []).map((otazka) => {
      const odpoved = new FormData(formularAktualni).get(`vlastni_${otazka.id}`);
      return [otazka.id, otazka.type === "checkbox" ? odpoved === "on" : String(odpoved || "")];
    }));

    try {
      const odpovedAktualni = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(udajeAktualni),
      });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Zprávu se nepodařilo odeslat.");
      nastavitStav(vysledekAktualni.message || "Zpráva byla odeslána.");
      nastavitTypStavu("success");
      formularAktualni.reset();
      nastavitSluzbu("");
      nastavitTypSluzby("");
    } catch (chybaAktualni) {
      nastavitStav(chybaAktualni instanceof Error ? chybaAktualni.message : "Něco se nepovedlo.");
      nastavitTypStavu("error");
    } finally {
      nastavitOdesilani(false);
    }
  }

  return (
    <form className="contact-form" onSubmit={odeslatPoptavku} data-reveal="right">
      <div className="form-row">
        <label>Jméno<input name="jmeno" required minLength={2} maxLength={80} autoComplete="name" /></label>
        <label>E-mail<input name="e_mail" type="email" required maxLength={120} autoComplete="email" /></label>
      </div>
      <div className="form-row">
        <label>Telefon<input name="telefon" type="tel" maxLength={30} autoComplete="tel" /></label>
        <div className="service-field">
          <span className="field-label" id="service-select-label">Služba</span>
          <VyberSluzby moznosti={polozkySluzeb} hodnota={sluzbaAktualni} priZmene={(nazev) => {
            nastavitSluzbu(nazev);
            nastavitTypSluzby(polozkySluzeb.find((polozka) => polozka.nazev === nazev)?.typ || (nazev === vychoziSluzba ? vychoziTyp : ""));
          }} />
        </div>
      </div>
      {jePraci && <fieldset className="work-request-fields">
        <legend>Podrobnosti práce</legend>
        <div className="form-row">
          <label>Velikost plochy<input name="plocha" maxLength={120} placeholder="Například 35 m² nebo přibližné rozměry" /></label>
          <label>Požadovaný termín<input name="pozadovanyTermin" maxLength={120} placeholder="Například v průběhu června" /></label>
        </div>
        <div className="form-row">
          <label>Překážky na místě<textarea name="prekazky" rows={3} maxLength={500} placeholder="Stromy, plot, sítě, schody nebo jiné překážky" /></label>
          <label>Přístup na místo<textarea name="pristup" rows={3} maxLength={500} placeholder="Šířka průjezdu, sklon, povrch a možnosti příjezdu" /></label>
        </div>
      </fieldset>}
      {jeDovoz && <fieldset className="work-request-fields delivery-request-fields">
        <legend>Podrobnosti dovozu</legend>
        <div className="form-row">
          <label>Co a kolik potřebujete<input name="mnozstvi" maxLength={160} placeholder="Druh materiálu a přibližné množství" /></label>
          <label>Místo doručení<input name="mistoDoručení" maxLength={160} placeholder="Obec, ulice nebo PSČ" /></label>
        </div>
        <label>Požadovaný termín<input name="pozadovanyTermin" maxLength={120} placeholder="Například v průběhu června" /></label>
      </fieldset>}
      {vybranaSluzba?.otazky.length ? <fieldset className="service-custom-questions">
        <legend>Doplňující otázky</legend>
        {vybranaSluzba.otazky.map((otazka) => <label className={otazka.type === "checkbox" ? "service-custom-checkbox" : "service-custom-field"} key={otazka.id}>
          {otazka.type === "checkbox" ? <><input name={`vlastni_${otazka.id}`} type="checkbox" required={otazka.required} /> {otazka.text}</> : <>{otazka.text}{otazka.required && <span aria-hidden="true"> *</span>}{otazka.type === "textarea" ? <textarea name={`vlastni_${otazka.id}`} required={otazka.required} maxLength={500} rows={3} /> : otazka.type === "select" ? <VlastniVyber name={`vlastni_${otazka.id}`} ariaLabel={otazka.text} required={otazka.required} defaultValue="" options={[{ value: "", label: "Vyberte možnost" }, ...otazka.options.map((moznost) => ({ value: moznost, label: moznost }))]} /> : <input name={`vlastni_${otazka.id}`} type={otazka.type} required={otazka.required} maxLength={otazka.type === "date" || otazka.type === "number" ? undefined : 500} />}</>}
        </label>)}
      </fieldset> : null}
      <label>Zpráva<textarea name="zprava" required minLength={10} maxLength={2000} placeholder="Napište nám, co potřebujete..." /></label>
      <p className="form-note">Údaje použijeme k vyřízení zprávy. <Link href="/soukromi">Jak zpracováváme osobní údaje</Link>.</p>

      <label className="website-field" aria-hidden="true">Web<input name="webovaPast" tabIndex={-1} autoComplete="off" /></label>

      <button className="button primary submit-button" disabled={sending} type="submit">
        {sending && <span className="spinner" aria-hidden="true" />}
        {sending ? "Odesílám..." : "Odeslat poptávku"}
      </button>
      {stavAktualni && <p className={`form-status ${typStavu}`} role="status">{stavAktualni}</p>}
    </form>
  );
}
