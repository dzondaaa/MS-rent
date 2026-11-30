"use client";

import { useMemo, useState } from "react";
import { ceskeSvatkyVRoce, dnesniDatumVPraze, sazbaZaDen, type DuvodBlokaceKalendare } from "@/lib/dates";
import type { Nabidka } from "@/lib/offers";

type DostupnostDne = { date: string; reason: DuvodBlokaceKalendare };
type Props = {
  offer: Nabidka | undefined;
  unavailable: DostupnostDne[];
  start: string;
  end: string;
  loading: boolean;
  notice: string;
  onChoose: (datumAktualni: string, reason?: DuvodBlokaceKalendare) => void;
};

const nazvyPracovnichDnu = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"];
const formatovacMesice = new Intl.DateTimeFormat("cs-CZ", { month: "long", year: "numeric" });
const currency = new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 0 });

function klicData(datumAktualni: Date) {
  return `${datumAktualni.getFullYear()}-${String(datumAktualni.getMonth() + 1).padStart(2, "0")}-${String(datumAktualni.getDate()).padStart(2, "0")}`;
}

function posunoutMesic(datumAktualni: Date, amount: number) {
  return new Date(datumAktualni.getFullYear(), datumAktualni.getMonth() + amount, 1);
}

function dnyVMesici(datumAktualni: Date) {
  const first = new Date(datumAktualni.getFullYear(), datumAktualni.getMonth(), 1);
  const pocetAktualni = new Date(datumAktualni.getFullYear(), datumAktualni.getMonth() + 1, 0).getDate();
  const leading = (first.getDay() + 6) % 7;
  return [...Array(leading).fill(null), ...Array.from({ length: pocetAktualni }, (_, index) => index + 1)];
}

function textDuvoduBlokace(reason: DuvodBlokaceKalendare) {
  if (reason === "closed") return "V tomto termínu máme mimo provoz.";
  if (reason === "reserved") return "Tato položka je v tomto termínu už zarezervovaná.";
  return "O tento termín už někdo požádal a právě ověřujeme dostupnost.";
}

function MesicKalendare({
  date: datumAktualni,
  offer: nabidkaAktualni,
  unavailable,
  start,
  end,
  today,
  loading,
  onChoose
}: {
  date: Date;
  offer: Nabidka | undefined;
  unavailable: Map<string, DuvodBlokaceKalendare>;
  start: string;
  end: string;
  today: string;
  loading: boolean;
  onChoose: Props["onChoose"];
}) {
  const holidays = useMemo(() => ceskeSvatkyVRoce(datumAktualni.getFullYear()), [datumAktualni]);
  const dates = dnyVMesici(datumAktualni);

  return (
    <div className="availability-month">
      <h3>{formatovacMesice.format(datumAktualni)}</h3>
      <div className="calendar-grid calendar-weekdays" aria-hidden="true">
        {nazvyPracovnichDnu.map((jmenoAktualni) => <span key={jmenoAktualni}>{jmenoAktualni}</span>)}
      </div>
      <div className="calendar-grid">
        {dates.map((day, index) => {
          if (day == null) return <span className="calendar-empty" key={`empty-${index}`} />;
          const klicAktualni = klicData(new Date(datumAktualni.getFullYear(), datumAktualni.getMonth(), day));
          const block = unavailable.get(klicAktualni);
          const holiday = holidays.has(klicAktualni);
          const weekday = new Date(klicAktualni + "T00:00:00.000Z").getUTCDay();
          const price = nabidkaAktualni ? sazbaZaDen(klicAktualni, nabidkaAktualni) : null;
          const vRozsahu = !!start && !!end && klicAktualni > start && klicAktualni < end;
          const selected = klicAktualni === start || klicAktualni === end;
          const jeMinuly = klicAktualni < today;
          const druhAktualni = holiday ? "Svátek" : weekday === 0 || weekday === 6 ? "Víkend" : "Pracovní den";
          const textStavu = block ? textDuvoduBlokace(block) : "Volný termín";
          const title = `${klicAktualni} · ${textStavu}${price == null ? "" : ` · ${currency.format(price)} Kč · ${druhAktualni}`}`;
          const classes = [
            "calendar-day",
            weekday === 0 || weekday === 6 ? "is-weekend" : "",
            holiday ? "is-holiday" : "",
            block ? `is-blocked-${block}` : "",
            vRozsahu ? "is-in-range" : "",
            selected ? "is-selected" : "",
            klicAktualni === start ? "is-range-start" : "",
            klicAktualni === end ? "is-range-end" : ""
          ].filter(Boolean).join(" ");

          return (
            <button
              className={classes}
              type="button"
              key={klicAktualni}
              title={title}
              aria-label={`${klicAktualni}, ${textStavu}${price == null ? "" : `, ${currency.format(price)} Kč, ${druhAktualni}`}`}
              aria-pressed={selected}
              disabled={jeMinuly || loading}
              onClick={() => onChoose(klicAktualni, block)}
            >
              <span className="calendar-day-number">{day}</span>
              {price == null ? <small>—</small> : <small>{currency.format(price)}</small>}
              {block && <span className="calendar-block-mark" aria-hidden="true">{block === "closed" ? "×" : "•"}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Kalendardostupnosti({ offer: nabidkaAktualni, unavailable, start, end, loading, notice, onChoose }: Props) {
  const jedenDen = nabidkaAktualni?.type === "delivery";
  const [viditelnyMesic, nastavitViditelnyMesic] = useState(() => {
    const [rokAktualni, mesicAktualni] = dnesniDatumVPraze().split("-").map(Number);
    const now = new Date(rokAktualni, mesicAktualni - 1, 1);
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const today = dnesniDatumVPraze();
  const [dnesniRok, dnesniMesic] = today.split("-").map(Number);
  const maximumMesicu = new Date(dnesniRok, dnesniMesic + 10, 1);
  const mapaNedostupnosti = useMemo(() => new Map(unavailable.map((item) => [item.date, item.reason])), [unavailable]);

  return (
    <div className="availability-calendar" aria-label="Kalendář dostupnosti">
      <div className="calendar-heading">
        <div><strong>{jedenDen ? "Vyberte den jízdy" : "Vyberte termín"}</strong><span>{jedenDen ? "Dovoz materiálu se rezervuje na jeden den." : start && !end ? "Vyberte poslední den." : "Nejdřív klikněte na první den, potom na poslední."}</span></div>
        <div className="calendar-month-nav">
          <button type="button" aria-label="Předchozí měsíc" onClick={() => nastavitViditelnyMesic((mesicAktualni) => posunoutMesic(mesicAktualni, -1))} disabled={viditelnyMesic <= new Date(dnesniRok, dnesniMesic - 1, 1)}>‹</button>
          <button type="button" aria-label="Další měsíc" onClick={() => nastavitViditelnyMesic((mesicAktualni) => posunoutMesic(mesicAktualni, 1))} disabled={viditelnyMesic >= maximumMesicu}>›</button>
        </div>
      </div>
      {loading && <p className="calendar-loading" role="status">Načítám dostupnost…</p>}
      {!loading && (
        <div className="calendar-months">
          {[viditelnyMesic, posunoutMesic(viditelnyMesic, 1)].map((mesicAktualni) => (
            <MesicKalendare
              key={`${mesicAktualni.getFullYear()}-${mesicAktualni.getMonth()}`}
              date={mesicAktualni}
              offer={nabidkaAktualni}
              unavailable={mapaNedostupnosti}
              start={start}
              end={end}
              today={today}
              loading={loading}
              onChoose={onChoose}
            />
          ))}
        </div>
      )}
      <div className="calendar-legend" aria-label="Vysvětlivky kalendáře">
        <span><i className="legend-free" /> Volno</span>
        <span><i className="legend-weekend" /> Víkend</span>
        <span><i className="legend-holiday" /> Svátek</span>
        <span><i className="legend-pending" /> Žádost se ověřuje</span>
        <span><i className="legend-reserved" /> Zarezervováno</span>
        <span><i className="legend-closed" /> Mimo provoz</span>
      </div>
      {notice && <p className="calendar-message" role="status">{notice}</p>}
    </div>
  );
}
