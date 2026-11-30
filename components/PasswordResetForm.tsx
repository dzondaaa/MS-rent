"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ziskatChybuPravidelHesla, MAXIMALNI_DELKA_HESLA, TEXT_PRAVIDEL_HESLA } from "@/lib/password-policy";

export default function FormularNovehoHesla({ token: tokenAktualni }: { token: string }) {
  const smerovacAktualni = useRouter();
  const [zpravaAktualni, nastavitZpravu] = useState("");
  const [chybaAktualni, nastavitChybu] = useState(false);
  const [probihaPozadavek, nastavitZaneprázdneni] = useState(false);
  const [chybaHesla, nastavitChybuHesla] = useState("");
  const [chybaPotvrzeniHesla, nastavitChybuPotvrzeniHesla] = useState("");

  function overitShoduHesel(potvrzeniHesla: string, heslo: string) {
    if (!potvrzeniHesla) return "Potvrď nové heslo ještě jednou.";
    return potvrzeniHesla === heslo ? "" : "Zadaná hesla se neshodují.";
  }

  async function odeslatNoveHeslo(udalostAktualni: FormEvent<HTMLFormElement>) {
    udalostAktualni.preventDefault();
    nastavitZaneprázdneni(true);
    nastavitZpravu("");
    nastavitChybu(false);
    const formularAktualni = udalostAktualni.currentTarget;
    const udajeAktualni = new FormData(formularAktualni);
    const heslo = String(udajeAktualni.get("heslo") || "");
    const potvrzeniHesla = String(udajeAktualni.get("potvrzeniHesla") || "");
    const chybaPravidelHesla = ziskatChybuPravidelHesla(heslo);
    if (chybaPravidelHesla) {
      nastavitChybuHesla(chybaPravidelHesla);
      nastavitChybu(true);
      nastavitZpravu(chybaPravidelHesla);
      formularAktualni.elements.namedItem("heslo") instanceof HTMLInputElement && (formularAktualni.elements.namedItem("heslo") as HTMLInputElement).focus();
      nastavitZaneprázdneni(false);
      return;
    }
    if (heslo !== potvrzeniHesla) {
      nastavitChybu(true);
      nastavitChybuPotvrzeniHesla("Zadaná hesla se neshodují.");
      nastavitZpravu("Zadaná hesla se neshodují.");
      formularAktualni.elements.namedItem("potvrzeniHesla") instanceof HTMLInputElement && (formularAktualni.elements.namedItem("potvrzeniHesla") as HTMLInputElement).focus();
      nastavitZaneprázdneni(false);
      return;
    }
    nastavitChybuHesla("");
    nastavitChybuPotvrzeniHesla("");

    try {
      const odpovedAktualni = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: tokenAktualni, password: heslo })
      });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Heslo se nepodařilo změnit.");
      smerovacAktualni.push("/ucet");
      smerovacAktualni.refresh();
    } catch (reason) {
      nastavitChybu(true);
      nastavitZpravu(reason instanceof Error ? reason.message : "Heslo se nepodařilo změnit.");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  return (
    <div className="account-card">
      <form className="contact-form" onSubmit={odeslatNoveHeslo}>
        <label>Nové heslo<input name="heslo" type="password" required minLength={8} maxLength={MAXIMALNI_DELKA_HESLA} autoComplete="new-password" aria-invalid={Boolean(chybaHesla)} aria-describedby={chybaHesla ? "obnoveni-heslo-chyba" : undefined} onBlur={(udalostAktualni) => { const poleHesla = udalostAktualni.currentTarget; nastavitChybuHesla(ziskatChybuPravidelHesla(poleHesla.value)); const polePotvrzeni = poleHesla.form?.elements.namedItem("potvrzeniHesla"); if (polePotvrzeni instanceof HTMLInputElement && polePotvrzeni.value) nastavitChybuPotvrzeniHesla(polePotvrzeni.value === poleHesla.value ? "" : "Zadaná hesla se neshodují."); }} onChange={(udalostAktualni) => { const poleHesla = udalostAktualni.currentTarget; if (chybaHesla) nastavitChybuHesla(ziskatChybuPravidelHesla(poleHesla.value)); const polePotvrzeni = poleHesla.form?.elements.namedItem("potvrzeniHesla"); if (chybaPotvrzeniHesla && polePotvrzeni instanceof HTMLInputElement && polePotvrzeni.value === poleHesla.value) nastavitChybuPotvrzeniHesla(""); }} />{chybaHesla && <span className="field-error" id="obnoveni-heslo-chyba" role="alert">{chybaHesla}</span>}<span className="password-guidance">{TEXT_PRAVIDEL_HESLA}</span></label>
        <label>Nové heslo znovu<input name="potvrzeniHesla" type="password" required minLength={8} maxLength={MAXIMALNI_DELKA_HESLA} autoComplete="new-password" aria-invalid={Boolean(chybaPotvrzeniHesla)} aria-describedby={chybaPotvrzeniHesla ? "obnoveni-potvrzeni-chyba" : undefined} onBlur={(udalostAktualni) => { const poleHesla = udalostAktualni.currentTarget.form?.elements.namedItem("heslo"); nastavitChybuPotvrzeniHesla(overitShoduHesel(udalostAktualni.currentTarget.value, poleHesla instanceof HTMLInputElement ? poleHesla.value : "")); }} onChange={(udalostAktualni) => { if (chybaPotvrzeniHesla) { const poleHesla = udalostAktualni.currentTarget.form?.elements.namedItem("heslo"); nastavitChybuPotvrzeniHesla(overitShoduHesel(udalostAktualni.currentTarget.value, poleHesla instanceof HTMLInputElement ? poleHesla.value : "")); } }} />{chybaPotvrzeniHesla && <span className="field-error" id="obnoveni-potvrzeni-chyba" role="alert">{chybaPotvrzeniHesla}</span>}</label>
        <button className="button primary" type="submit" disabled={probihaPozadavek}>{probihaPozadavek ? "Ukládám..." : "Nastavit nové heslo"}</button>
        {zpravaAktualni && <p className={chybaAktualni ? "form-status error" : "form-status success"} role="status">{zpravaAktualni}</p>}
      </form>
    </div>
  );
}
