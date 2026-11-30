import type { Nabidka } from "@/lib/offers";

const format = new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 0 });

export default function CenyZaDen({ offer: nabidkaAktualni }: { offer: Nabidka }) {
  if (nabidkaAktualni.type === "work") {
    return <div className="daily-price-list" aria-label="Cena práce"><span>Cena podle rozsahu práce: <strong>po domluvě</strong></span></div>;
  }
  if (nabidkaAktualni.type === "delivery") {
    return <div className="daily-price-list" aria-label="Cena dovozu materiálu"><span>Dovoz materiálu: <strong>termín a cenu domluvíme e-mailem</strong></span></div>;
  }
  if (nabidkaAktualni.pricingMode === "negotiated") {
    return <div className="daily-price-list" aria-label="Individuální cena"><span>Cena pronájmu: <strong>individuálně po domluvě</strong></span>{nabidkaAktualni.isTrailer && <small>Vozík: sleva 15 % při 3–5 dnech a 25 % při 6 a více dnech.</small>}</div>;
  }
  const rates = [
    ["Pracovní den", nabidkaAktualni.weekdayPriceCzk],
    ["Víkend", nabidkaAktualni.weekendPriceCzk],
    ["Svátek", nabidkaAktualni.holidayPriceCzk]
  ] as const;
  if (rates.every(([, price]) => price == null)) return null;
  return (
    <div className="daily-price-list" aria-label="Denní ceny včetně DPH">
      {rates.map(([stitAktualni, price]) => <span key={stitAktualni}>{stitAktualni}: <strong>{price == null ? "Cena po domluvě" : `${format.format(price)} Kč / den`}</strong></span>)}
      {nabidkaAktualni.isTrailer && <small>Vozík: sleva 15 % při 3–5 dnech a 25 % při 6 a více dnech.</small>}
    </div>
  );
}
