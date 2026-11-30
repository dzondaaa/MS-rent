"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import type { AktualniUzivatel } from "@/lib/auth";
import type { Rezervace } from "@/lib/reservations";
import type { HistoriePlateb, HistorieObjednavek, AdresaUzivatele } from "@/lib/profile";
import { prelozitFormular } from "@/lib/form-utils";
import { ziskatChybuPravidelHesla, MAXIMALNI_DELKA_HESLA, TEXT_PRAVIDEL_HESLA } from "@/lib/password-policy";

const nazvyStavuRezervaci: Record<Rezervace["status"], string> = {
  pending: "Čeká na schválení",
  confirmed: "Potvrzena",
  declined: "Odmítnuta",
  completed: "Dokončena"
};

const nazvyStavuObjednavek: Record<HistorieObjednavek["status"], string> = {
  open: "Otevřená",
  paid: "Zaplaceno",
  cancelled: "Zrušeno"
};

const nazvyZpusobuPlatby: Record<HistoriePlateb["method"], string> = {
  cash: "Hotově",
  transfer: "Převodem",
  card: "Kartou",
  other: "Jiný způsob"
};

export default function PanelUctu({
  user: uzivatelAktualni,
  reservations,
  addresses: adresyUzivatele,
  purchases,
  payments
}: {
  user: AktualniUzivatel | null;
  reservations: Rezervace[];
  addresses: AdresaUzivatele[];
  purchases: HistorieObjednavek[];
  payments: HistoriePlateb[];
}) {
  const smerovacAktualni = useRouter();
  const [rezimAktualni, nastavitRezim] = useState<"login" | "register" | "forgot" | "resend">("login");
  const [upozorneniAktualni, nastavitUpozorneniNaNoveNabidky] = useState(uzivatelAktualni?.notifyNewOffers || false);
  const [vstupniEmail, nastavitVstupniEmail] = useState("");
  const [zpravaAktualni, nastavitZpravu] = useState("");
  const [chybaAktualni, nastavitChybu] = useState(false);
  const [probihaPozadavek, nastavitZaneprázdneni] = useState(false);
  const [zobrazitHeslo, nastavitZobrazeniHesla] = useState(false);
  const [chybyPoli, nastavitChybyPoli] = useState<Record<string, string>>({});
  const [chybaZmenyHesla, nastavitChybuZmenyHesla] = useState("");

  function overitVstupPrihlaseni(vstupAktualni: HTMLInputElement) {
    const jeHeslo = vstupAktualni.name === "heslo";
    const hodnotaAktualni = jeHeslo ? vstupAktualni.value : vstupAktualni.value.trim();
    if (vstupAktualni.required && !hodnotaAktualni) return "Tohle pole je povinné.";
    if (vstupAktualni.name === "e_mail" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(hodnotaAktualni)) return "Zadej platnou e-mailovou adresu, například jmeno@domena.cz.";
    if (vstupAktualni.type === "tel" && hodnotaAktualni.replace(/\D/g, "").length < 8) return "Zadej telefonní číslo alespoň s 8 číslicemi.";
    if (vstupAktualni.name === "heslo" && rezimAktualni === "register") return ziskatChybuPravidelHesla(hodnotaAktualni);
    if (vstupAktualni.minLength > 0 && hodnotaAktualni.length < vstupAktualni.minLength) {
      return jeHeslo ? `Heslo musí mít alespoň ${vstupAktualni.minLength} znaků.` : `Zadej alespoň ${vstupAktualni.minLength} znaků.`;
    }
    if (vstupAktualni.maxLength > 0 && hodnotaAktualni.length > vstupAktualni.maxLength) return `Maximální délka je ${vstupAktualni.maxLength} znaků.`;
    return "";
  }

  function zmenitRezimPrihlaseni(dalsiRezim: typeof rezimAktualni) {
    nastavitRezim(dalsiRezim);
    nastavitChybyPoli({});
    nastavitZobrazeniHesla(false);
    nastavitZpravu("");
  }

  function overitPrihlasovaciFormular(formularAktualni: HTMLFormElement) {
    const dalsiChyby: Record<string, string> = {};
    const inputs = Array.from(formularAktualni.querySelectorAll<HTMLInputElement>("input[name]"))
      .filter((vstupAktualni) => vstupAktualni.type !== "checkbox");
    for (const vstupAktualni of inputs) {
      const zpravaAktualni = overitVstupPrihlaseni(vstupAktualni);
      if (zpravaAktualni) dalsiChyby[vstupAktualni.name] = zpravaAktualni;
    }
    nastavitChybyPoli(dalsiChyby);
    if (Object.keys(dalsiChyby).length) {
      inputs.find((vstupAktualni) => dalsiChyby[vstupAktualni.name])?.focus();
      return false;
    }
    return true;
  }

  function overitPolePoOpusteni(udalostAktualni: FormEvent<HTMLFormElement>) {
    const vstupAktualni = udalostAktualni.target;
    if (!(vstupAktualni instanceof HTMLInputElement) || vstupAktualni.type === "checkbox") return;
    const zpravaAktualni = overitVstupPrihlaseni(vstupAktualni);
    nastavitChybyPoli((current) => {
      if (current[vstupAktualni.name] === zpravaAktualni) return current;
      const next = { ...current };
      if (zpravaAktualni) next[vstupAktualni.name] = zpravaAktualni;
      else delete next[vstupAktualni.name];
      return next;
    });
  }

  function zpracovatZmenuPole(udalostAktualni: FormEvent<HTMLFormElement>) {
    const vstupAktualni = udalostAktualni.target;
    if (!(vstupAktualni instanceof HTMLInputElement)) return;
    if (vstupAktualni.name === "e_mail") nastavitVstupniEmail(vstupAktualni.value);
    if (chybyPoli[vstupAktualni.name]) {
      const zpravaAktualni = overitVstupPrihlaseni(vstupAktualni);
      nastavitChybyPoli((current) => {
        const next = { ...current };
        if (zpravaAktualni) next[vstupAktualni.name] = zpravaAktualni;
        else delete next[vstupAktualni.name];
        return next;
      });
    }
  }

  async function odeslatPrihlasovaciFormular(udalostAktualni: FormEvent<HTMLFormElement>) {
    udalostAktualni.preventDefault();
    const formularAktualni = udalostAktualni.currentTarget;
    if (!overitPrihlasovaciFormular(formularAktualni)) return;
    nastavitZaneprázdneni(true);
    nastavitZpravu("");
    nastavitChybu(false);
    const udajeAktualni = prelozitFormular(formularAktualni, {
      jmeno: "firstName", prijmeni: "lastName", e_mail: "email", telefon: "phone",
      heslo: "password", upozornitNaNovinky: "notifyNewOffers"
    }, ["upozornitNaNovinky"]);

    try {
      const endpoint = rezimAktualni === "forgot" ? "forgot-password" : rezimAktualni === "resend" ? "resend-verification" : rezimAktualni;
      const odpovedAktualni = await fetch("/api/auth/" + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(udajeAktualni)
      });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok && vysledekAktualni.code === "EMAIL_NOT_VERIFIED") {
        zmenitRezimPrihlaseni("resend");
        nastavitVstupniEmail(String(udajeAktualni.email || ""));
        nastavitZpravu(vysledekAktualni.message);
        nastavitChybu(true);
        return;
      }
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Přihlášení se nepodařilo.");
      if (rezimAktualni === "register") {
        nastavitVstupniEmail(String(udajeAktualni.email || ""));
        zmenitRezimPrihlaseni("resend");
        nastavitZpravu(vysledekAktualni.message);
        nastavitChybu(false);
      } else if (rezimAktualni === "forgot" || rezimAktualni === "resend") {
        nastavitZpravu(vysledekAktualni.message || "Pokud účet existuje, poslali jsme e-mail.");
        nastavitChybu(false);
      } else {
        smerovacAktualni.refresh();
      }
    } catch (reason) {
      nastavitChybu(true);
      nastavitZpravu(reason instanceof Error ? reason.message : "Přihlášení se nepodařilo.");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function poslatPozadavek(adresaAktualni: string, zpusobAktualni: string, teloPozadavku: unknown) {
    const odpovedAktualni = await fetch(adresaAktualni, {
      method: zpusobAktualni,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(teloPozadavku)
    });
    const vysledekAktualni = await odpovedAktualni.json();
    if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Změnu se nepodařilo uložit.");
    nastavitZpravu(vysledekAktualni.message);
    nastavitChybu(false);
    smerovacAktualni.refresh();
  }

  async function ulozitProfil(udalostAktualni: FormEvent<HTMLFormElement>) {
    udalostAktualni.preventDefault();
    nastavitZaneprázdneni(true);
    nastavitZpravu("");
    try {
      await poslatPozadavek("/api/account/profile", "POST", prelozitFormular(udalostAktualni.currentTarget, { jmeno: "firstName", prijmeni: "lastName", telefon: "phone" }));
    } catch (reason) {
      nastavitChybu(true);
      nastavitZpravu(reason instanceof Error ? reason.message : "Údaje se nepodařilo uložit.");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function zmenitEmail(udalostAktualni: FormEvent<HTMLFormElement>) {
    udalostAktualni.preventDefault();
    nastavitZaneprázdneni(true);
    nastavitZpravu("");
    try {
      await poslatPozadavek("/api/account/email", "POST", prelozitFormular(udalostAktualni.currentTarget, { e_mail: "email", heslo: "password" }));
    } catch (reason) {
      nastavitChybu(true);
      nastavitZpravu(reason instanceof Error ? reason.message : "Změnu e-mailu se nepodařilo zahájit.");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function zmenitHeslo(udalostAktualni: FormEvent<HTMLFormElement>) {
    udalostAktualni.preventDefault();
    const formularAktualni = udalostAktualni.currentTarget;
    const noveHesloPole = formularAktualni.elements.namedItem("noveHeslo");
    const zpravaValidace = noveHesloPole instanceof HTMLInputElement
      ? ziskatChybuPravidelHesla(noveHesloPole.value)
      : TEXT_PRAVIDEL_HESLA;
    if (zpravaValidace) {
      nastavitChybuZmenyHesla(zpravaValidace);
      noveHesloPole instanceof HTMLInputElement && noveHesloPole.focus();
      return;
    }
    nastavitChybuZmenyHesla("");
    nastavitZaneprázdneni(true);
    nastavitZpravu("");
    try {
      await poslatPozadavek("/api/account/password", "POST", prelozitFormular(formularAktualni, { soucasneHeslo: "currentPassword", noveHeslo: "newPassword" }));
      formularAktualni.reset();
    } catch (reason) {
      nastavitChybu(true);
      nastavitZpravu(reason instanceof Error ? reason.message : "Heslo se nepodařilo změnit.");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function smazatUcet(udalostAktualni: FormEvent<HTMLFormElement>) {
    udalostAktualni.preventDefault();
    if (!window.confirm("Opravdu chceš smazat svůj účet? Přístup k němu už nepůjde obnovit.")) return;
    nastavitZaneprázdneni(true);
    nastavitZpravu("");
    try {
      const odpovedAktualni = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prelozitFormular(udalostAktualni.currentTarget, { heslo: "password" }))
      });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Účet se nepodařilo smazat.");
      smerovacAktualni.replace("/ucet");
      smerovacAktualni.refresh();
    } catch (reason) {
      nastavitChybu(true);
      nastavitZpravu(reason instanceof Error ? reason.message : "Účet se nepodařilo smazat.");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function pridatAdresu(udalostAktualni: FormEvent<HTMLFormElement>) {
    udalostAktualni.preventDefault();
    nastavitZaneprázdneni(true);
    nastavitZpravu("");
    const formularAktualni = udalostAktualni.currentTarget;
    const udajeAktualni = prelozitFormular(formularAktualni, { oznaceni: "label", ulice: "street", mesto: "city", psc: "postalCode", vychozi: "isDefault" }, ["vychozi"]);
    try {
      await poslatPozadavek("/api/account/addresses", "POST", udajeAktualni);
      formularAktualni.reset();
    } catch (reason) {
      nastavitChybu(true);
      nastavitZpravu(reason instanceof Error ? reason.message : "Adresu se nepodařilo uložit.");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function ulozitAdresu(udalostAktualni: FormEvent<HTMLFormElement>, identifikatorAktualni: string) {
    udalostAktualni.preventDefault();
    nastavitZaneprázdneni(true);
    nastavitZpravu("");
    const formularAktualni = udalostAktualni.currentTarget;
    const udajeAktualni = prelozitFormular(formularAktualni, { oznaceni: "label", ulice: "street", mesto: "city", psc: "postalCode", vychozi: "isDefault" }, ["vychozi"]);
    try {
      await poslatPozadavek("/api/account/addresses/" + identifikatorAktualni, "PUT", udajeAktualni);
      formularAktualni.reset();
    } catch (reason) {
      nastavitChybu(true);
      nastavitZpravu(reason instanceof Error ? reason.message : "Adresu se nepodařilo upravit.");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function odstranitAdresu(identifikatorAktualni: string) {
    nastavitZaneprázdneni(true);
    nastavitZpravu("");
    try {
      const odpovedAktualni = await fetch("/api/account/addresses/" + identifikatorAktualni, { method: "DELETE" });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Adresu se nepodařilo smazat.");
      nastavitZpravu(vysledekAktualni.message);
      smerovacAktualni.refresh();
    } catch (reason) {
      nastavitChybu(true);
      nastavitZpravu(reason instanceof Error ? reason.message : "Adresu se nepodařilo smazat.");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function ulozitNastaveniOznameni() {
    nastavitZaneprázdneni(true);
    nastavitZpravu("");
    try {
      await poslatPozadavek("/api/account/preferences", "POST", { notifyNewOffers: upozorneniAktualni });
    } catch (reason) {
      nastavitChybu(true);
      nastavitZpravu(reason instanceof Error ? reason.message : "Nastavení se nepodařilo uložit.");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  async function odhlasitUzivatele() {
    await fetch("/api/auth/logout", { method: "POST" });
    smerovacAktualni.refresh();
  }

  if (!uzivatelAktualni) {
    return (
      <div className="account-card account-auth">
        <div className="account-auth-heading">
          <span className="eyebrow">Zákaznický účet</span>
          <h2>{rezimAktualni === "register" ? "Vytvořit účet" : rezimAktualni === "forgot" ? "Obnova hesla" : rezimAktualni === "resend" ? "Potvrzení e-mailu" : "Přihlášení"}</h2>
          <p>{rezimAktualni === "register" ? "Založ účet pro rezervace a přehled objednávek." : rezimAktualni === "forgot" ? "Pošleme odkaz pro nastavení nového hesla." : rezimAktualni === "resend" ? "Pošleme nový potvrzovací odkaz na zadaný e-mail." : "Přihlas se ke svým rezervacím a objednávkám."}</p>
        </div>
        <form className="contact-form" noValidate onSubmit={odeslatPrihlasovaciFormular} onBlur={overitPolePoOpusteni} onChange={zpracovatZmenuPole}>
          {rezimAktualni === "register" && <div className="form-row">
            <label>Jméno<input id="ucet-jmeno" name="jmeno" required minLength={1} maxLength={50} autoComplete="given-name" aria-invalid={Boolean(chybyPoli.jmeno)} aria-describedby={chybyPoli.jmeno ? "ucet-jmeno-error" : undefined} />{chybyPoli.jmeno && <span className="field-error" id="ucet-jmeno-error" role="alert">{chybyPoli.jmeno}</span>}</label>
            <label>Příjmení<input id="ucet-prijmeni" name="prijmeni" required minLength={1} maxLength={50} autoComplete="family-name" aria-invalid={Boolean(chybyPoli.prijmeni)} aria-describedby={chybyPoli.prijmeni ? "ucet-prijmeni-error" : undefined} />{chybyPoli.prijmeni && <span className="field-error" id="ucet-prijmeni-error" role="alert">{chybyPoli.prijmeni}</span>}</label>
          </div>}
          {rezimAktualni === "register" && <label>Telefon<input id="ucet-telefon" name="telefon" type="tel" required minLength={8} maxLength={30} autoComplete="tel" aria-invalid={Boolean(chybyPoli.telefon)} aria-describedby={chybyPoli.telefon ? "ucet-telefon-error" : undefined} />{chybyPoli.telefon && <span className="field-error" id="ucet-telefon-error" role="alert">{chybyPoli.telefon}</span>}</label>}
          <label>E-mail<input id="ucet-e-mail" name="e_mail" type="text" inputMode="email" autoCapitalize="none" spellCheck={false} required maxLength={254} autoComplete="email" defaultValue={vstupniEmail} aria-invalid={Boolean(chybyPoli.e_mail)} aria-describedby={chybyPoli.e_mail ? "ucet-e-mail-error" : undefined} />{chybyPoli.e_mail && <span className="field-error" id="ucet-e-mail-error" role="alert">{chybyPoli.e_mail}</span>}</label>
          {(rezimAktualni === "login" || rezimAktualni === "register") && <div className="auth-password-field">
            <label htmlFor="ucet-heslo">Heslo</label>
            <div className="password-input-wrap">
              <input id="ucet-heslo" name="heslo" type={zobrazitHeslo ? "text" : "password"} required minLength={rezimAktualni === "register" ? 8 : 1} maxLength={MAXIMALNI_DELKA_HESLA} autoComplete={rezimAktualni === "register" ? "new-password" : "current-password"} aria-invalid={Boolean(chybyPoli.heslo)} aria-describedby={chybyPoli.heslo ? "ucet-heslo-error" : undefined} />
              <button className="password-visibility-button" type="button" onClick={() => nastavitZobrazeniHesla((visible) => !visible)} aria-label={zobrazitHeslo ? "Skrýt heslo" : "Zobrazit heslo"} aria-pressed={zobrazitHeslo}><span aria-hidden="true">{zobrazitHeslo ? <EyeOff size={18} /> : <Eye size={18} />}</span></button>
            </div>
            {chybyPoli.heslo && <span className="field-error" id="ucet-heslo-error" role="alert">{chybyPoli.heslo}</span>}
            {rezimAktualni === "register" && <span className="password-guidance">{TEXT_PRAVIDEL_HESLA}</span>}
          </div>}
          {rezimAktualni === "login" && <button type="button" className="text-button auth-forgot" onClick={() => zmenitRezimPrihlaseni("forgot")}>Zapomněl/a jsi heslo?</button>}
          {rezimAktualni === "register" && <>
            <label className="check-line"><input name="upozornitNaNovinky" type="checkbox" /> Chci dostávat e-mail při nové položce nabídky.</label>
            <p className="form-note">Registrací potvrzuješ, že ses seznámil/a s <Link href="/soukromi">ochranou osobních údajů</Link>.</p>
          </>}
          <button className="button primary" disabled={probihaPozadavek} type="submit">
            {probihaPozadavek ? "Chvilku…" : rezimAktualni === "login" ? "Přihlásit se" : rezimAktualni === "register" ? "Vytvořit účet" : rezimAktualni === "resend" ? "Poslat potvrzovací e-mail" : "Poslat odkaz"}
          </button>
          {zpravaAktualni && <p className={chybaAktualni ? "form-status error" : "form-status success"} role="status">{zpravaAktualni}</p>}
          {rezimAktualni === "login" && <p className="auth-switch">Nedostal/a jsi potvrzovací e-mail? <button type="button" onClick={() => zmenitRezimPrihlaseni("resend")}>Poslat znovu</button></p>}
          {rezimAktualni === "login" && <p className="auth-switch">Nemáš účet? <button type="button" onClick={() => zmenitRezimPrihlaseni("register")}>Zaregistruj se</button></p>}
          {rezimAktualni === "register" && <p className="auth-switch">Už máš účet? <button type="button" onClick={() => zmenitRezimPrihlaseni("login")}>Přihlas se</button></p>}
          {(rezimAktualni === "forgot" || rezimAktualni === "resend") && <p className="auth-switch"><button type="button" onClick={() => zmenitRezimPrihlaseni("login")}>Zpět na přihlášení</button></p>}
        </form>
      </div>
    );
  }

  if (uzivatelAktualni.role === "admin") {
    return (
      <div className="account-card">
        <div className="account-heading">
          <div><span className="eyebrow">Správcovský účet</span><h2>{uzivatelAktualni.name}</h2><p>{uzivatelAktualni.email}</p></div>
          <button className="button" type="button" onClick={odhlasitUzivatele}>Odhlásit se</button>
        </div>
        <p className="account-admin-link"><Link className="button primary" href="/admin">Otevřít administraci <span aria-hidden="true">→</span></Link></p>
      </div>
    );
  }

  return (
    <div className="account-layout">
      <section className="account-card">
        <div className="account-heading">
          <div><span className="eyebrow">Můj účet</span><h2>{uzivatelAktualni.name}</h2><p>{uzivatelAktualni.email}</p></div>
          <button className="button" type="button" onClick={odhlasitUzivatele}>Odhlásit se</button>
        </div>
        <form className="profile-form" onSubmit={ulozitProfil}>
          <div className="form-row">
            <label>Jméno<input name="jmeno" required minLength={1} maxLength={50} defaultValue={uzivatelAktualni.firstName} autoComplete="given-name" /></label>
            <label>Příjmení<input name="prijmeni" required minLength={1} maxLength={50} defaultValue={uzivatelAktualni.lastName} autoComplete="family-name" /></label>
          </div>
          <div className="form-row">
            <label>Telefon<input name="telefon" type="tel" required minLength={8} maxLength={30} defaultValue={uzivatelAktualni.phone} autoComplete="tel" /></label>
            <label>E-mail<input value={uzivatelAktualni.email} readOnly aria-label="Aktuální e-mail" /></label>
          </div>
          <button className="button" type="submit" disabled={probihaPozadavek}>Uložit kontaktní údaje</button>
        </form>
        <details className="account-edit-section">
          <summary>Změnit e-mail</summary>
          <form className="contact-form" onSubmit={zmenitEmail}>
            <label>Nový e-mail<input name="e_mail" type="email" required maxLength={254} autoComplete="email" /></label>
            <label>Potvrď heslem<input name="heslo" type="password" required maxLength={128} autoComplete="current-password" /></label>
            <p className="form-note">Nová adresa se nastaví až po potvrzení odkazu, který na ni pošleme.</p>
            <button className="button" type="submit" disabled={probihaPozadavek}>Poslat potvrzení</button>
          </form>
        </details>
        <details className="account-edit-section">
          <summary>Změnit heslo</summary>
          <form className="contact-form" onSubmit={zmenitHeslo}>
            <label>Současné heslo<input name="soucasneHeslo" type="password" required maxLength={128} autoComplete="current-password" /></label>
            <label>Nové heslo<input name="noveHeslo" type="password" required minLength={8} maxLength={MAXIMALNI_DELKA_HESLA} autoComplete="new-password" aria-invalid={Boolean(chybaZmenyHesla)} aria-describedby={chybaZmenyHesla ? "new-password-error" : undefined} onBlur={(udalostAktualni) => nastavitChybuZmenyHesla(ziskatChybuPravidelHesla(udalostAktualni.currentTarget.value))} onChange={(udalostAktualni) => { if (chybaZmenyHesla) nastavitChybuZmenyHesla(ziskatChybuPravidelHesla(udalostAktualni.currentTarget.value)); }} />{chybaZmenyHesla && <span className="field-error" id="new-password-error" role="alert">{chybaZmenyHesla}</span>}<span className="password-guidance">{TEXT_PRAVIDEL_HESLA}</span></label>
            <button className="button" type="submit" disabled={probihaPozadavek}>Uložit nové heslo</button>
          </form>
        </details>
        <div className="account-preferences">
          <label className="check-line"><input type="checkbox" checked={upozorneniAktualni} onChange={(udalostAktualni) => nastavitUpozorneniNaNoveNabidky(udalostAktualni.target.checked)} /> E-mail o nových položkách nabídky</label>
          <button className="button" type="button" disabled={probihaPozadavek} onClick={ulozitNastaveniOznameni}>Uložit nastavení</button>
        </div>
        {zpravaAktualni && <p className={chybaAktualni ? "form-status error" : "form-status success"} role="status">{zpravaAktualni}</p>}
        <details className="account-delete-section">
          <summary>Smazat účet</summary>
          <p>Účet se znepřístupní, kontaktní údaje a adresy se odstraní. Nezbytné záznamy objednávek a plateb zůstanou bez přímých kontaktních údajů.</p>
          <form className="contact-form" onSubmit={smazatUcet}>
            <label>Potvrď heslem<input name="heslo" type="password" required maxLength={128} autoComplete="current-password" /></label>
            <button className="button danger-button" type="submit" disabled={probihaPozadavek}>Trvale smazat účet</button>
          </form>
        </details>
      </section>

      <section className="account-card">
        <div className="section-heading compact"><div><span className="eyebrow">Moje adresy</span><h2>Kam dovézt</h2></div></div>
        {adresyUzivatele.length > 0 && (
          <div className="address-list">
            {adresyUzivatele.map((adresaAktualni) => (
              <article className="address-card" key={adresaAktualni.id}>
                <div><strong>{adresaAktualni.label}{adresaAktualni.isDefault && <span className="default-label"> · výchozí</span>}</strong><p>{adresaAktualni.street}<br />{adresaAktualni.city}, {adresaAktualni.postalCode}</p></div>
                <div className="address-actions">
                  <details><summary>Upravit</summary>
                    <form className="contact-form address-edit-form" onSubmit={(udalostAktualni) => ulozitAdresu(udalostAktualni, adresaAktualni.id)}>
                      <label>Označení<input name="oznaceni" required maxLength={40} defaultValue={adresaAktualni.label} /></label>
                      <label>Ulice a číslo<input name="ulice" required maxLength={100} defaultValue={adresaAktualni.street} /></label>
                      <div className="form-row">
                        <label>Město<input name="mesto" required maxLength={80} defaultValue={adresaAktualni.city} /></label>
                        <label>PSČ<input name="psc" required maxLength={12} defaultValue={adresaAktualni.postalCode} /></label>
                      </div>
                      <label className="check-line"><input name="vychozi" type="checkbox" defaultChecked={adresaAktualni.isDefault} /> Výchozí adresa</label>
                      <button className="button" type="submit" disabled={probihaPozadavek}>Uložit změny</button>
                    </form>
                  </details>
                  <button className="text-button" type="button" disabled={probihaPozadavek} onClick={() => odstranitAdresu(adresaAktualni.id)}>Smazat</button>
                </div>
              </article>
            ))}
          </div>
        )}
        <details className="address-add">
          <summary>Přidat další adresu</summary>
          <form className="contact-form" onSubmit={pridatAdresu}>
            <label>Označení<input name="oznaceni" required maxLength={40} placeholder="Například Chata" /></label>
            <label>Ulice a číslo<input name="ulice" required maxLength={100} autoComplete="street-address" /></label>
            <div className="form-row">
              <label>Město<input name="mesto" required maxLength={80} autoComplete="address-level2" /></label>
              <label>PSČ<input name="psc" required maxLength={12} autoComplete="postal-code" /></label>
            </div>
            <p className="form-note">Pro domluvu použijeme telefon uložený v profilu.</p>
            <label className="check-line"><input name="vychozi" type="checkbox" /> Použít jako výchozí adresu</label>
            <button className="button primary" type="submit" disabled={probihaPozadavek}>Uložit adresu</button>
          </form>
        </details>
      </section>

      <section className="account-card">
        <div className="section-heading compact"><div><span className="eyebrow">Rezervace</span><h2>Moje termíny</h2></div></div>
        {reservations.length === 0 ? <p className="empty-copy">Zatím nemáte žádnou rezervaci.</p> : (
          <div className="data-list">
            {reservations.map((reservation) => (
              <article className="data-row" key={reservation.id}>
                <div><strong>{reservation.offerTitle}</strong><p>{reservation.startsOn} – {reservation.endsOn}</p><small>{reservation.deliveryAddress || "Bez dovozu"}</small></div>
                <span className={"status-pill status-" + reservation.status}>{nazvyStavuRezervaci[reservation.status]}</span>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="account-card">
        <div className="section-heading compact"><div><span className="eyebrow">Objednávky</span><h2>Historie nákupů</h2></div></div>
        {purchases.length === 0 ? <p className="empty-copy">Objednávky z rezervací se zobrazí tady.</p> : (
          <div className="data-list">
            {purchases.map((purchase) => (
              <article className="data-row" key={purchase.id}>
                <div><strong>{purchase.offerTitle}</strong><p>{purchase.reference} · {new Date(purchase.createdAt).toLocaleDateString("cs-CZ")}</p></div>
                <div className="data-row-end"><strong>{purchase.totalCzk === null ? "Cena po domluvě" : (purchase.status === "open" && purchase.paidCzk === 0 ? "Odhad: " : "") + purchase.totalCzk.toLocaleString("cs-CZ") + " Kč"}</strong><span className={"status-pill status-" + purchase.status}>{nazvyStavuObjednavek[purchase.status]}</span></div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="account-card">
        <div className="section-heading compact"><div><span className="eyebrow">Platby</span><h2>Historie plateb</h2></div></div>
        {payments.length === 0 ? <p className="empty-copy">Zatím tu nejsou žádné zapsané platby.</p> : (
          <div className="data-list">
            {payments.map((platbaAktualni) => (
              <article className="data-row" key={platbaAktualni.id}>
                <div><strong>{platbaAktualni.offerTitle}</strong><p>{platbaAktualni.reference} · {new Date(platbaAktualni.paidAt).toLocaleDateString("cs-CZ")}</p></div>
                <div className="data-row-end"><strong>{platbaAktualni.amountCzk.toLocaleString("cs-CZ")} Kč</strong><span>{nazvyZpusobuPlatby[platbaAktualni.method]}</span></div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
