"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type VolbaSledovani = {
  verze: string;
  analytika: boolean;
  ulozenoAt: number;
};

type FunkceClarity = ((...argumenty: unknown[]) => void) & { q?: unknown[][] };

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...argumenty: unknown[]) => void;
    clarity?: FunkceClarity;
  }
}

const VERZE_SOHLASU = "2026-11-30";
const KLIC_VOLBY = "ms-rent-volba-analytiky";
const KLIC_NAVSTEVNIKA = "ms-rent-id-souhlasu";
const DELKA_VOLBY_MS = 183 * 24 * 60 * 60 * 1000;
const DELKA_ID_MS = 2 * 365 * 24 * 60 * 60 * 1000;
const ID_GTM = process.env.NEXT_PUBLIC_GTM_ID || "";
const ID_CLARITY = process.env.NEXT_PUBLIC_CLARITY_ID || "";
const ZAKAZANE_CESTY = ["/admin", "/ucet", "/kontakt", "/rezervace", "/obnovit-heslo", "/overeni-emailu", "/odhlaseni"];

function jeCitlivaCesta(cesta: string) {
  return ZAKAZANE_CESTY.some((zakazana) => cesta === zakazana || cesta.startsWith(zakazana + "/"));
}

function ziskatIdentifikatorSouhlasu() {
  try {
    const ulozene = localStorage.getItem(KLIC_NAVSTEVNIKA);
    if (ulozene) {
      const udaje = JSON.parse(ulozene) as { id?: string; vytvorenoAt?: number };
      if (typeof udaje.id === "string" && typeof udaje.vytvorenoAt === "number" && Date.now() - udaje.vytvorenoAt < DELKA_ID_MS) return udaje.id;
    }
    const novyIdentifikator = crypto.randomUUID();
    localStorage.setItem(KLIC_NAVSTEVNIKA, JSON.stringify({ id: novyIdentifikator, vytvorenoAt: Date.now() }));
    return novyIdentifikator;
  } catch {
    return "";
  }
}

function poslatSouhlasClarity(analytikaPovolena: boolean) {
  window.clarity?.("consentv2", {
    ad_Storage: "denied",
    analytics_Storage: analytikaPovolena ? "granted" : "denied"
  });
  if (!analytikaPovolena) window.clarity?.("consent", false);
}

function poslatSouhlasGtm(analytikaPovolena: boolean) {
  window.gtag?.("consent", "update", {
    analytics_storage: analytikaPovolena ? "granted" : "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied"
  });
}

function spustitMereni() {
  if (ID_GTM) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function (...argumenty: unknown[]) {
      window.dataLayer?.push(argumenty);
    };
    if (!document.getElementById("ms-rent-gtm")) {
      window.gtag("consent", "default", {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied"
      });
      poslatSouhlasGtm(true);
      window.gtag("js", new Date());
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      const skript = document.createElement("script");
      skript.id = "ms-rent-gtm";
      skript.async = true;
      skript.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(ID_GTM);
      document.head.appendChild(skript);
    } else poslatSouhlasGtm(true);
  }

  if (ID_CLARITY) {
    if (!window.clarity) {
      const funkce: FunkceClarity = (...argumenty: unknown[]) => {
        (funkce.q ||= []).push(argumenty);
      };
      funkce.q = [];
      window.clarity = funkce;
    }
    poslatSouhlasClarity(true);
    if (!document.getElementById("ms-rent-clarity")) {
      const skript = document.createElement("script");
      skript.id = "ms-rent-clarity";
      skript.async = true;
      skript.src = "https://www.clarity.ms/tag/" + encodeURIComponent(ID_CLARITY);
      document.head.appendChild(skript);
    }
  }
}

function smazatAnalytickeCookies() {
  const nazvy = document.cookie.split(";").map((cast) => cast.trim().split("=")[0]).filter((nazev) => /^(_ga(?:_|$)|_clck$|_clsk$|CLID$|ANONCHK$|MR$|MUID$)/i.test(nazev));
  const domeny = [undefined, location.hostname, "." + location.hostname];
  for (const nazev of nazvy) {
    for (const domena of domeny) {
      document.cookie = nazev + "=; Max-Age=0; path=/; SameSite=Lax" + (domena ? "; domain=" + domena : "");
    }
  }
}

export default function SpravaSouhlasuCookies() {
  const cesta = usePathname();
  const posledniZaznamenanaCesta = useRef("");
  const [pripraveno, nastavitPripraveno] = useState(false);
  const [volba, nastavitVolbu] = useState<VolbaSledovani | null>(null);
  const [nastaveniOtevreno, nastavitOtevreniNastaveni] = useState(false);
  const [panelSkryty, nastavitSkrytiPanelu] = useState(false);
  const [vybranaAnalytika, nastavitVybranouAnalytiku] = useState(false);
  const [ukladani, nastavitUkladani] = useState(false);
  const [chyba, nastavitChybu] = useState("");

  useEffect(() => {
    try {
      const ulozenaVolba = localStorage.getItem(KLIC_VOLBY);
      if (ulozenaVolba) {
        const nactenaVolba = JSON.parse(ulozenaVolba) as VolbaSledovani;
        if (nactenaVolba.verze === VERZE_SOHLASU && Date.now() - nactenaVolba.ulozenoAt < DELKA_VOLBY_MS) {
          nastavitVolbu(nactenaVolba);
          nastavitVybranouAnalytiku(nactenaVolba.analytika);
        }
      }
    } catch {
      try { localStorage.removeItem(KLIC_VOLBY); } catch {}
    }
    nastavitPripraveno(true);
  }, []);

  const zavritPanel = useCallback(() => {
    nastavitOtevreniNastaveni(false);
    nastavitVybranouAnalytiku(volba?.analytika ?? false);
    nastavitChybu("");
    nastavitSkrytiPanelu(true);
  }, [volba]);

  useLayoutEffect(() => {
    function otevritNastaveni() {
      nastavitSkrytiPanelu(false);
      nastavitVybranouAnalytiku(volba?.analytika ?? false);
      nastavitChybu("");
      nastavitOtevreniNastaveni(true);
    }
    window.addEventListener("ms-rent-open-cookie-settings", otevritNastaveni);
    return () => window.removeEventListener("ms-rent-open-cookie-settings", otevritNastaveni);
  }, [volba]);

  useEffect(() => {
    if (!pripraveno || panelSkryty || (volba !== null && !nastaveniOtevreno)) return;
    function zavritKlavesou(udalost: KeyboardEvent) {
      if (udalost.key === "Escape") zavritPanel();
    }
    window.addEventListener("keydown", zavritKlavesou);
    return () => window.removeEventListener("keydown", zavritKlavesou);
  }, [nastaveniOtevreno, panelSkryty, pripraveno, volba, zavritPanel]);

  useLayoutEffect(() => {
    if (!pripraveno || !volba?.analytika) return;
    const hlavniObsah = document.querySelector("main");
    if (jeCitlivaCesta(cesta)) {
      hlavniObsah?.setAttribute("data-clarity-mask", "true");
      poslatSouhlasGtm(false);
      poslatSouhlasClarity(false);
      return;
    }
    hlavniObsah?.removeAttribute("data-clarity-mask");
    spustitMereni();
    if (posledniZaznamenanaCesta.current !== cesta) {
      posledniZaznamenanaCesta.current = cesta;
      window.gtag?.("event", "page_view", {
        page_path: cesta,
        page_location: location.origin + cesta,
        page_title: document.title
      });
    }
  }, [cesta, pripraveno, volba]);

  async function ulozitVolbu(analytika: boolean) {
    nastavitUkladani(true);
    nastavitChybu("");
    const novaVolba: VolbaSledovani = { verze: VERZE_SOHLASU, analytika, ulozenoAt: Date.now() };
    try {
      localStorage.setItem(KLIC_VOLBY, JSON.stringify(novaVolba));
    } catch {
      if (analytika) {
        nastavitChybu("Volbu se nepodařilo uložit v tomto prohlížeči. Analytika zůstane vypnutá.");
        nastavitUkladani(false);
        return;
      }
      nastavitVolbu(novaVolba);
      nastavitVybranouAnalytiku(false);
      nastavitOtevreniNastaveni(false);
      nastavitUkladani(false);
      return;
    }

    if (!analytika) {
      nastavitVolbu(novaVolba);
      nastavitVybranouAnalytiku(false);
      nastavitOtevreniNastaveni(false);
      poslatSouhlasGtm(false);
      poslatSouhlasClarity(false);
      smazatAnalytickeCookies();
      const identifikator = ziskatIdentifikatorSouhlasu();
      if (identifikator) {
        void fetch("/api/cookies/consent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorId: identifikator, analytics: false, version: VERZE_SOHLASU })
        });
      }
      nastavitUkladani(false);
      return;
    }

    const identifikator = ziskatIdentifikatorSouhlasu();
    if (!identifikator) {
      localStorage.removeItem(KLIC_VOLBY);
      nastavitChybu("Souhlas se nepodařilo bezpečně uložit. Měření zůstane vypnuté.");
      nastavitUkladani(false);
      return;
    }
    try {
      const odpoved = await fetch("/api/cookies/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitorId: identifikator, analytics: true, version: VERZE_SOHLASU }),
        signal: AbortSignal.timeout(10000)
      });
      if (!odpoved.ok) throw new Error("Záznam souhlasu se nepodařilo uložit.");
      nastavitVolbu(novaVolba);
      nastavitVybranouAnalytiku(true);
      nastavitOtevreniNastaveni(false);
    } catch {
      localStorage.removeItem(KLIC_VOLBY);
      nastavitChybu("Souhlas se nepodařilo uložit. Analytika zůstane vypnutá; zkuste to prosím znovu.");
    } finally {
      nastavitUkladani(false);
    }
  }

  if (!pripraveno || panelSkryty || (volba !== null && !nastaveniOtevreno)) return null;

  return (
    <aside id="ms-rent-cookie-panel" className="cookie-panel" role="dialog" aria-labelledby="cookie-panel-title">
      <button type="button" className="cookie-panel-close" aria-label="Zavřít nastavení cookies" onClick={zavritPanel}>
        <span aria-hidden="true">×</span>
      </button>
      <div className="cookie-panel-copy">
        <span className="eyebrow">Soukromí na MS-rent</span>
        <h2 id="cookie-panel-title">{nastaveniOtevreno ? "Nastavení cookies" : "Používáme analytické cookies?"}</h2>
        <p>Nezbytné cookies zajišťují přihlášení. Volitelná analytika pomáhá zjistit, jak se web používá; po souhlasu se spustí Google Analytics 4 a Microsoft Clarity.</p>
        {nastaveniOtevreno && (
          <div className="cookie-preference-list">
            <div className="cookie-preference-row">
              <span><strong>Nezbytné</strong><small>Přihlášení a zabezpečení webu. Jsou vždy zapnuté.</small></span>
              <span className="cookie-always-on">Vždy aktivní</span>
            </div>
            <label className="cookie-preference-row">
              <span><strong>Analytické</strong><small>Google Analytics 4 a Microsoft Clarity. Pomáhají měřit návštěvnost a používání webu.</small></span>
              <input type="checkbox" checked={vybranaAnalytika} onChange={(udalost) => nastavitVybranouAnalytiku(udalost.target.checked)} />
            </label>
          </div>
        )}
        {chyba && <p className="cookie-error" role="alert">{chyba}</p>}
        <p className="cookie-details">Volbu můžete kdykoli změnit v patičce. <a href="/soukromi">Podrobnosti o soukromí</a>.</p>
      </div>
      <div className="cookie-panel-actions">
        {nastaveniOtevreno ? (
          <>
            <button type="button" className="cookie-action" disabled={ukladani} onClick={() => void ulozitVolbu(vybranaAnalytika)}>{ukladani ? "Ukládám…" : "Uložit výběr"}</button>
            <button type="button" className="cookie-action" disabled={ukladani} onClick={() => void ulozitVolbu(false)}>Odmítnout vše</button>
            <button type="button" className="cookie-action" disabled={ukladani} onClick={() => void ulozitVolbu(true)}>Povolit analytiku</button>
          </>
        ) : (
          <>
            <button type="button" className="cookie-action" disabled={ukladani} onClick={() => nastavitOtevreniNastaveni(true)}>Nastavit</button>
            <button type="button" className="cookie-action" disabled={ukladani} onClick={() => void ulozitVolbu(false)}>Odmítnout</button>
            <button type="button" className="cookie-action" disabled={ukladani} onClick={() => void ulozitVolbu(true)}>{ukladani ? "Ukládám…" : "Přijmout analytiku"}</button>
          </>
        )}
      </div>
    </aside>
  );
}
