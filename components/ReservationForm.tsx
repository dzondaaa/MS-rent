"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Kalendardostupnosti from "@/components/AvailabilityCalendar";
import { spocitatCenuPronajmu, dnyVRozsahu, type DuvodBlokaceKalendare } from "@/lib/dates";
import type { Nabidka } from "@/lib/offers";
import type { AdresaUzivatele } from "@/lib/profile";
import { prelozitFormular } from "@/lib/form-utils";
import VlastniVyber from "@/components/CustomSelect";

type DostupnostDne = { date: string; reason: DuvodBlokaceKalendare };
const money = new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 0 });

function zobrazitDatum(hodnotaAktualni: string) {
  if (!hodnotaAktualni) return "";
  const [rokAktualni, mesicAktualni, day] = hodnotaAktualni.split("-").map(Number);
  return new Intl.DateTimeFormat("cs-CZ", { day: "numeric", month: "long", year: "numeric" }).format(new Date(rokAktualni, mesicAktualni - 1, day));
}

export default function FormularRezervace({
  offers: nabidkyAktualni,
  addresses: adresyUzivatele,
  selectedId: vybranyIdentifikator,
  canReserve: lzeRezervovat,
  accountPrompt: vyzvaUctu
}: {
  offers: Nabidka[];
  addresses: AdresaUzivatele[];
  selectedId?: string;
  canReserve?: boolean;
  accountPrompt?: string;
}) {
  const smerovacAktualni = useRouter();
  const [identifikatorNabidky, nastavitIdentifikatorNabidky] = useState(vybranyIdentifikator);
  const [zacatekDne, nastavitZacatekDne] = useState("");
  const [koncovyDen, nastavitKoncovyDen] = useState("");
  const [kilometryNavic, nastavitKilometryNavic] = useState(0);
  const [pozadovanyDovoz, nastavitPozadovanyDovoz] = useState(false);
  const [identifikatorAdresy, nastavitIdentifikatorAdresy] = useState(adresyUzivatele.find((adresaAktualni) => adresaAktualni.isDefault)?.id || "none");
  const [unavailable, nastavitNedostupnost] = useState<DostupnostDne[]>([]);
  const [nacitaniDostupnosti, nastavitNacitaniDostupnosti] = useState(true);
  const [chybaDostupnosti, nastavitChybuDostupnosti] = useState("");
  const [upozorneniKalendare, nastavitUpozorneniKalendare] = useState("");
  const [zpravaAktualni, nastavitZpravu] = useState("");
  const [chybaAktualni, nastavitChybu] = useState(false);
  const [probihaPozadavek, nastavitZaneprázdneni] = useState(false);
  const vybranaNabidka = nabidkyAktualni.find((nabidkaAktualni) => nabidkaAktualni.id === identifikatorNabidky);
  const estimate = useMemo(
    () => vybranaNabidka?.pricingMode === "fixed" && zacatekDne && koncovyDen ? spocitatCenuPronajmu(zacatekDne, koncovyDen, vybranaNabidka, vybranaNabidka.isTrailer) : null,
    [vybranaNabidka, zacatekDne, koncovyDen]
  );
  const vybranaData = vybranaNabidka && zacatekDne && koncovyDen ? dnyVRozsahu(zacatekDne, koncovyDen) : [];
  const rangeAvailable = Boolean(vybranaData.length && vybranaData[vybranaData.length - 1] === koncovyDen && (vybranaNabidka?.pricingMode === "negotiated" || estimate) && vybranaData.every((datumAktualni) => !unavailable.some((item) => item.date === datumAktualni)));
  const odhadovaneCelkoveCeny = estimate ? estimate.totalCzk + (pozadovanyDovoz && vybranaNabidka ? kilometryNavic * vybranaNabidka.extraKmRateCzk : 0) : null;

  useEffect(() => {
    let aktivniOvladac: AbortController | null = null;
    const load = () => {
      aktivniOvladac?.abort();
      const controller = new AbortController();
      aktivniOvladac = controller;
      nastavitNacitaniDostupnosti(true);
      nastavitChybuDostupnosti("");
      nastavitNedostupnost([]);
      const query = identifikatorNabidky ? "?offerId=" + encodeURIComponent(identifikatorNabidky) : "";
      fetch("/api/availability" + query, { signal: controller.signal })
        .then(async (odpovedAktualni) => {
          const vysledekAktualni = await odpovedAktualni.json();
          if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Dostupnost se nepodařilo načíst.");
          nastavitNedostupnost(vysledekAktualni.unavailable as DostupnostDne[]);
        })
        .catch((reason: unknown) => {
          if (reason instanceof DOMException && reason.name === "AbortError") return;
          nastavitChybuDostupnosti(reason instanceof Error ? reason.message : "Dostupnost se nepodařilo načíst.");
        })
        .finally(() => {
          if (!controller.signal.aborted) nastavitNacitaniDostupnosti(false);
        });
    };
    load();
    window.addEventListener("focus", load);
    const refreshTimer = window.setInterval(load, 60_000);
    return () => {
      aktivniOvladac?.abort();
      window.clearInterval(refreshTimer);
      window.removeEventListener("focus", load);
    };
  }, [identifikatorNabidky]);

  function vybratDatum(datumAktualni: string, reason?: DuvodBlokaceKalendare) {
    nastavitUpozorneniKalendare("");
    if (reason) {
      const copy = reason === "closed"
        ? "V tento den máme mimo provoz. Vyberte jiný termín."
        : reason === "reserved"
          ? "Tento stroj je v tento den už zarezervovaný. Vyberte jiný termín."
          : "Na tento termín už čeká jiná žádost. Zatím ověřujeme dostupnost. Vyberte jiný termín.";
      nastavitUpozorneniKalendare(copy);
      return;
    }
    if (!zacatekDne || koncovyDen) {
      nastavitZacatekDne(datumAktualni);
      nastavitKoncovyDen("");
      return;
    }
    if (datumAktualni < zacatekDne) {
      nastavitZacatekDne(datumAktualni);
      nastavitKoncovyDen("");
      return;
    }
    const conflict = unavailable.find((item) => item.date >= zacatekDne && item.date <= datumAktualni);
    if (conflict) {
      const copy = conflict.reason === "closed"
        ? `Vybraný rozsah obsahuje den mimo provoz (${zobrazitDatum(conflict.date)}).`
        : conflict.reason === "reserved"
          ? `Vybraný rozsah obsahuje den, kdy je stroj zarezervovaný (${zobrazitDatum(conflict.date)}).`
          : `Vybraný rozsah obsahuje den, u kterého se ověřuje jiná žádost (${zobrazitDatum(conflict.date)}).`;
      nastavitUpozorneniKalendare(copy);
      return;
    }
    nastavitKoncovyDen(datumAktualni);
  }

  async function odeslatRezervaci(udalostAktualni: FormEvent<HTMLFormElement>) {
    udalostAktualni.preventDefault();
    if (!lzeRezervovat) return;
    nastavitZaneprázdneni(true);
    nastavitZpravu("");
    nastavitChybu(false);
    const formularAktualni = udalostAktualni.currentTarget;
    const udajeAktualni = prelozitFormular(formularAktualni, {
      nabidkaId: "offerId", adresaId: "addressId", datumOd: "startsOn", datumDo: "endsOn",
      kilometryNavic: "extraKm", adresaDovozu: "deliveryAddress", zprava: "message"
    });

    try {
      const odpovedAktualni = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(udajeAktualni)
      });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "Rezervaci se nepodařilo odeslat.");
      nastavitZpravu(vysledekAktualni.message);
      const odeslanaData = estimate?.days || dnyVRozsahu(zacatekDne, koncovyDen);
      if (odeslanaData.length) {
        nastavitNedostupnost((current) => {
          const dates = new Map(current.map((item) => [item.date, item.reason]));
          for (const datumAktualni of odeslanaData) dates.set(datumAktualni, "pending");
          return [...dates].map(([datumAktualni, reason]) => ({ date: datumAktualni, reason }));
        });
      }
      nastavitKilometryNavic(0);
      nastavitPozadovanyDovoz(false);
      nastavitIdentifikatorAdresy("none");
      nastavitZacatekDne("");
      nastavitKoncovyDen("");
      formularAktualni.reset();
      smerovacAktualni.refresh();
    } catch (reason) {
      nastavitChybu(true);
      nastavitZpravu(reason instanceof Error ? reason.message : "Rezervaci se nepodařilo odeslat.");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  return (
    <form className="contact-form reservation-form" onSubmit={odeslatRezervaci}>
      <label>Položka nabídky
        <VlastniVyber name="nabidkaId" required ariaLabel="Položka nabídky" value={identifikatorNabidky || ""} options={[{ value: "", label: "Vyberte položku", disabled: true }, ...nabidkyAktualni.map((nabidkaAktualni) => ({ value: nabidkaAktualni.id, label: nabidkaAktualni.title }))]} onChange={(hodnota) => {
          nastavitIdentifikatorNabidky(hodnota);
          nastavitZacatekDne("");
          nastavitKoncovyDen("");
          nastavitKilometryNavic(0);
          nastavitPozadovanyDovoz(false);
          nastavitIdentifikatorAdresy("none");
          nastavitUpozorneniKalendare("");
        }} />
      </label>
      <input name="datumOd" type="hidden" value={zacatekDne} />
      <input name="datumDo" type="hidden" value={koncovyDen} />
      <input name="kilometryNavic" type="hidden" value={pozadovanyDovoz ? kilometryNavic : 0} />
      <Kalendardostupnosti
        offer={vybranaNabidka}
        unavailable={unavailable}
        start={zacatekDne}
        end={koncovyDen}
        loading={nacitaniDostupnosti}
        notice={upozorneniKalendare || chybaDostupnosti}
        onChoose={vybratDatum}
      />
      {zacatekDne && <p className="selected-range">{koncovyDen ? `Vybraný termín: ${zobrazitDatum(zacatekDne)} – ${zobrazitDatum(koncovyDen)}` : `Začátek: ${zobrazitDatum(zacatekDne)} · vyberte poslední den.`}</p>}
      {estimate && <div className="reservation-estimate"><span>Odhad pronájmu za {estimate.days.length} {estimate.days.length === 1 ? "den" : estimate.days.length < 5 ? "dny" : "dní"}{pozadovanyDovoz ? " včetně orientačního dovozu" : ""}</span><strong>{money.format(odhadovaneCelkoveCeny || 0)} Kč</strong><small>{estimate.discountPercent > 0 ? `Sleva za vícedenní pronájem vozíku ${estimate.discountPercent} %: −${money.format(estimate.discountCzk)} Kč. ` : ""}{pozadovanyDovoz ? `Děčín je zdarma; ${kilometryNavic} km mimo Děčín × ${vybranaNabidka?.extraKmRateCzk} Kč/km. Vzdálenost i konečnou cenu potvrdí správce podle adresy.` : "Cena pronájmu včetně DPH. Dovoz lze přidat níže."}</small></div>}
      {vybranaNabidka?.pricingMode === "negotiated" && zacatekDne && koncovyDen && <div className="reservation-estimate"><span>Cena pronájmu</span><strong>Individuálně po domluvě</strong><small>Správce cenu potvrdí při vyřízení žádosti, případně podle aktuální konkurenční nabídky.{pozadovanyDovoz ? ` Dovoz mimo Děčín: orientačně ${kilometryNavic} km × ${vybranaNabidka.extraKmRateCzk} Kč/km.` : ""}</small></div>}
      {vybranaNabidka && <label className="check-line delivery-request-toggle"><input type="checkbox" checked={pozadovanyDovoz} onChange={(udalostAktualni) => {
        const zaskrtnuto = udalostAktualni.target.checked;
        nastavitPozadovanyDovoz(zaskrtnuto);
        nastavitKilometryNavic(0);
        nastavitIdentifikatorAdresy(zaskrtnuto ? adresyUzivatele.find((adresaAktualni) => adresaAktualni.isDefault)?.id || "" : "none");
      }} />Chci dovézt zapůjčenou techniku</label>}
      {estimate && !rangeAvailable && !nacitaniDostupnosti && <p className="calendar-message" role="status">Tento rozsah už není celý volný. Vyberte jiný termín.</p>}
      {!lzeRezervovat && <div className="booking-login-prompt"><p>{vyzvaUctu}</p><Link href="/ucet" className="button primary">Přihlásit se nebo vytvořit účet <span aria-hidden="true">→</span></Link></div>}
      {vybranaNabidka?.pricingMode === "fixed" && [vybranaNabidka.weekdayPriceCzk, vybranaNabidka.weekendPriceCzk, vybranaNabidka.holidayPriceCzk].some((price) => price == null) && <p className="form-note">U této položky ještě nejsou nastavené všechny sazby. Rezervaci půjde odeslat, až správce doplní ceny.</p>}
      {lzeRezervovat && !pozadovanyDovoz && <input name="adresaId" type="hidden" value="none" />}
      {lzeRezervovat && pozadovanyDovoz && adresyUzivatele.length > 0 && (
        <label>Uložená adresa dovozu
          <VlastniVyber name="adresaId" ariaLabel="Uložená adresa dovozu" value={identifikatorAdresy} options={[{ value: "", label: "Zadat jinou adresu" }, ...adresyUzivatele.map((adresaAktualni) => ({ value: adresaAktualni.id, label: `${adresaAktualni.label} · ${adresaAktualni.city}` }))]} onChange={nastavitIdentifikatorAdresy} />
        </label>
      )}
      {lzeRezervovat && pozadovanyDovoz && adresyUzivatele.length === 0 && <input name="adresaId" type="hidden" value="" />}
      {lzeRezervovat && <>
        {pozadovanyDovoz && (identifikatorAdresy === "" || adresyUzivatele.length === 0) && <label>Adresa dovozu<input name="adresaDovozu" maxLength={180} autoComplete="street-address" required placeholder="Ulice, město, PSČ" /></label>}
        {pozadovanyDovoz && <>
          <p className="delivery-rate-note">Dovoz z Děčína do Děčína je zdarma. Zadejte odhad kilometrů mimo Děčín; každý další kilometr stojí {vybranaNabidka?.extraKmRateCzk} Kč. Správce místo a konečnou cenu potvrdí.</p>
          <label>Odhad kilometrů mimo okres<input type="number" min="0" max="20000" step="1" value={kilometryNavic} onChange={(udalostAktualni) => nastavitKilometryNavic(Math.max(0, Math.min(20000, Number(udalostAktualni.target.value) || 0)))} /></label>
        </>}
        <label>Poznámka<textarea name="zprava" maxLength={1000} placeholder="Napište třeba, k čemu vybavení potřebujete." /></label>
        <p className="form-note">Odesláním posíláte žádost o termín. Smlouva vzniká až po dohodě o konečné ceně a podmínkách. <Link href="/podminky">Podmínky rezervace</Link>.</p>
        <button className="button primary" disabled={probihaPozadavek || nacitaniDostupnosti || !!chybaDostupnosti || !zacatekDne || !koncovyDen || !rangeAvailable} type="submit">{probihaPozadavek ? "Odesílám..." : "Odeslat žádost o termín"}</button>
        {zpravaAktualni && <p className={chybaAktualni ? "form-status error" : "form-status success"} role="status">{zpravaAktualni}</p>}
      </>}
    </form>
  );
}
