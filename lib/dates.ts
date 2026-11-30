export type CenyZaDen = {
  weekdayPriceCzk: number | null;
  weekendPriceCzk: number | null;
  holidayPriceCzk: number | null;
};
export type DuvodBlokaceKalendare = "closed" | "reserved" | "pending";

export function dnesniDatumVPraze() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Prague",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const part = (typAktualni: "year" | "month" | "day") => parts.find((item) => item.type === typAktualni)?.value || "00";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function jePlatneDatumIso(hodnotaAktualni: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(hodnotaAktualni)) return false;
  const datumAktualni = new Date(hodnotaAktualni + "T00:00:00.000Z");
  return !Number.isNaN(datumAktualni.valueOf()) && datumAktualni.toISOString().slice(0, 10) === hodnotaAktualni;
}

function vypocitatVelikonocniNedeli(rokAktualni: number) {
  const a = rokAktualni % 19;
  const b = Math.floor(rokAktualni / 100);
  const c = rokAktualni % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mesicAktualni = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(rokAktualni, mesicAktualni - 1, day));
}

// Implementováno Codexem: výpočet českých státních svátků včetně pohyblivých velikonočních dnů pro sazby v kalendáři.
export function ceskeSvatkyVRoce(rokAktualni: number) {
  const fixed = [
    "01-01", "05-01", "05-08", "07-05", "07-06", "09-28", "10-28", "11-17",
    "12-24", "12-25", "12-26"
  ].map((denVMesici) => `${rokAktualni}-${denVMesici}`);
  const easter = vypocitatVelikonocniNedeli(rokAktualni);
  const velkyPatek = new Date(easter.valueOf() - 2 * 86400000).toISOString().slice(0, 10);
  const velikonocniPondeli = new Date(easter.valueOf() + 86400000).toISOString().slice(0, 10);
  return new Set([...fixed, velkyPatek, velikonocniPondeli]);
}

export function sazbaZaDen(datumAktualni: string, rates: CenyZaDen) {
  if (!jePlatneDatumIso(datumAktualni)) return null;
  const rokAktualni = Number(datumAktualni.slice(0, 4));
  if (ceskeSvatkyVRoce(rokAktualni).has(datumAktualni)) return rates.holidayPriceCzk;
  const weekday = new Date(datumAktualni + "T00:00:00.000Z").getUTCDay();
  return weekday === 0 || weekday === 6 ? rates.weekendPriceCzk : rates.weekdayPriceCzk;
}

export function dnyVRozsahu(start: string, end: string, limitAktualni = 366) {
  if (!jePlatneDatumIso(start) || !jePlatneDatumIso(end) || end < start) return [];
  const days: string[] = [];
  const cursor = new Date(start + "T00:00:00.000Z");
  const last = new Date(end + "T00:00:00.000Z");
  while (cursor <= last && days.length < limitAktualni) {
    days.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

export function spocitatCenuPronajmu(start: string, end: string, rates: CenyZaDen, jeVozik = false) {
  const rozpis = rozpisCenyPronajmu(start, end, rates, jeVozik);
  if (!rozpis) return null;
  return { totalCzk: rozpis.totalCzk, days: rozpis.days, subtotalCzk: rozpis.subtotalCzk, discountPercent: rozpis.discountPercent, discountCzk: rozpis.discountCzk };
}

export function rozpisCenyPronajmu(start: string, end: string, rates: CenyZaDen, jeVozik = false) {
  const days = dnyVRozsahu(start, end);
  if (!days.length || days[days.length - 1] !== end) return null;
  const vysledekAktualni = {
    days,
    weekdayDays: 0,
    weekendDays: 0,
    holidayDays: 0,
    weekdayTotalCzk: 0,
    weekendTotalCzk: 0,
    holidayTotalCzk: 0,
    totalCzk: 0,
    subtotalCzk: 0,
    discountPercent: 0,
    discountCzk: 0
  };
  for (const datumAktualni of days) {
    const rate = sazbaZaDen(datumAktualni, rates);
    if (rate == null || !Number.isSafeInteger(rate) || rate < 0) return null;
    const jeSvatkem = ceskeSvatkyVRoce(Number(datumAktualni.slice(0, 4))).has(datumAktualni);
    const weekday = new Date(datumAktualni + "T00:00:00.000Z").getUTCDay();
    if (jeSvatkem) {
      vysledekAktualni.holidayDays += 1;
      vysledekAktualni.holidayTotalCzk += rate;
    } else if (weekday === 0 || weekday === 6) {
      vysledekAktualni.weekendDays += 1;
      vysledekAktualni.weekendTotalCzk += rate;
    } else {
      vysledekAktualni.weekdayDays += 1;
      vysledekAktualni.weekdayTotalCzk += rate;
    }
    vysledekAktualni.subtotalCzk += rate;
    if (!Number.isSafeInteger(vysledekAktualni.subtotalCzk)) return null;
  }
  vysledekAktualni.discountPercent = jeVozik
    ? days.length > 5 ? 25 : days.length >= 3 ? 15 : 0
    : 0;
  vysledekAktualni.discountCzk = Math.round(vysledekAktualni.subtotalCzk * vysledekAktualni.discountPercent / 100);
  vysledekAktualni.totalCzk = vysledekAktualni.subtotalCzk - vysledekAktualni.discountCzk;
  return vysledekAktualni;
}
