import { randomUUID } from "node:crypto";
import { spustitDotaz, nacistRadek, nacistRadky, vTransakci } from "@/lib/db";
import { spocitatCenuPronajmu, dnyVRozsahu, type DuvodBlokaceKalendare } from "@/lib/dates";

export type StavRezervace = "pending" | "confirmed" | "declined" | "completed";

export type Rezervace = {
  id: string;
  userId: string;
  offerId: string | null;
  offerTitle: string;
  startsOn: string;
  endsOn: string;
  extraKm: number;
  deliveryAddress: string;
  message: string;
  adminNote: string;
  status: StavRezervace;
  createdAt: string;
  purchaseReference?: string;
  totalCzk?: number | null;
  purchaseStatus?: "open" | "paid" | "cancelled";
};

const RESERVATION_COLUMNS =
  "reservations.id, reservations.user_id AS userId, reservations.offer_id AS offerId, " +
  "reservations.offer_title AS offerTitle, reservations.starts_on AS startsOn, " +
  "reservations.ends_on AS endsOn, reservations.delivery_address AS deliveryAddress, " +
  "reservations.extra_km AS extraKm, " +
  "reservations.message, reservations.admin_note AS adminNote, reservations.status, " +
  "reservations.created_at AS createdAt, purchases.id AS purchaseId, purchases.reference AS purchaseReference, " +
  "purchases.total_czk AS totalCzk, purchases.status AS purchaseStatus, " +
  "COALESCE((SELECT SUM(amount_czk) FROM payments WHERE payments.purchase_id = purchases.id), 0) AS paidCzk";

export async function seznamRezervaciUzivatele(identifikatorUzivatele: string) {
  return nacistRadky<Rezervace>(
    "SELECT " + RESERVATION_COLUMNS +
      " FROM reservations LEFT JOIN purchases ON purchases.reservation_id = reservations.id " +
      "WHERE reservations.user_id = ? ORDER BY reservations.created_at DESC LIMIT 50", [identifikatorUzivatele]
  );
}

export async function seznamRezervaciSpravce() {
  return nacistRadky<Rezervace & { customerName: string; customerEmail: string; customerPhone: string; purchaseId: string; paidCzk: number }>(
    "SELECT " + RESERVATION_COLUMNS + ", users.name AS customerName, users.email AS customerEmail, " +
      "users.phone AS customerPhone FROM reservations JOIN users ON users.id = reservations.user_id " +
      "LEFT JOIN purchases ON purchases.reservation_id = reservations.id " +
      "ORDER BY reservations.created_at DESC"
  );
}

export async function seznamUzaverek() {
  return nacistRadky<{ id: string; date: string; note: string }>(
    "SELECT id, closed_on AS date, note FROM closed_dates WHERE closed_on >= CURDATE() ORDER BY closed_on LIMIT 180"
  );
}

export async function ziskatNedostupneDnyKalendare(identifikatorNabidky: string | null, from: string, to: string) {
  const closed = await nacistRadky<{ date: string }>(
    "SELECT closed_on AS date FROM closed_dates WHERE closed_on BETWEEN ? AND ?", [from, to]
  );
  const dates = new Map<string, DuvodBlokaceKalendare>(closed.map((radekAktualni) => [radekAktualni.date, "closed"]));
  if (identifikatorNabidky) {
    const reservations = await nacistRadky<{ startsOn: string; endsOn: string; status: "pending" | "confirmed" }>(
      "SELECT starts_on AS startsOn, ends_on AS endsOn, status FROM reservations " +
        "WHERE offer_id = ? AND status IN ('pending', 'confirmed') AND starts_on <= ? AND ends_on >= ?",
      [identifikatorNabidky, to, from]
    );
    for (const reservation of reservations) {
      const zacatekDne = reservation.startsOn < from ? from : reservation.startsOn;
      const koncovyDen = reservation.endsOn > to ? to : reservation.endsOn;
      for (const datumAktualni of dnyVRozsahu(zacatekDne, koncovyDen, 550)) {
        if (dates.get(datumAktualni) === "closed") continue;
        if (reservation.status === "confirmed" || !dates.has(datumAktualni)) {
          dates.set(datumAktualni, reservation.status === "confirmed" ? "reserved" : "pending");
        }
      }
    }
  }
  return [...dates].map(([datumAktualni, reason]) => ({ date: datumAktualni, reason })).sort((a, b) => a.date.localeCompare(b.date));
}

export async function vytvoritUzavirky(from: string, to: string, note: string) {
  const dates = dnyVRozsahu(from, to, 90);
  if (!dates.length || dates[dates.length - 1] !== to) return false;
  await vTransakci(async (connection) => {
    for (const datumAktualni of dates) {
      await connection.spustitDotaz(
        "INSERT IGNORE INTO closed_dates (id, closed_on, note) VALUES (?, ?, ?)",
        [randomUUID(), datumAktualni, note]
      );
    }
  });
  return true;
}

export async function smazatUzavirku(identifikatorAktualni: string) {
  const vysledekAktualni = await spustitDotaz("DELETE FROM closed_dates WHERE id = ?", [identifikatorAktualni]);
  return vysledekAktualni.affectedRows > 0;
}

export async function ziskatRezervaci(identifikatorAktualni: string) {
  return nacistRadek<Rezervace & { customerName: string; customerEmail: string; customerPhone: string; purchaseId: string; paidCzk: number }>(
    "SELECT " + RESERVATION_COLUMNS + ", users.name AS customerName, users.email AS customerEmail, " +
      "users.phone AS customerPhone FROM reservations JOIN users ON users.id = reservations.user_id " +
      "LEFT JOIN purchases ON purchases.reservation_id = reservations.id WHERE reservations.id = ?", [identifikatorAktualni]
  );
}

// Implementováno Codexem: serverová kontrola termínu a výpočet denní ceny před uložením žádosti.
export async function vytvoritRezervaci(vstupAktualni: {
  userId: string;
  offerId: string;
  startsOn: string;
  endsOn: string;
  extraKm: number;
  deliveryAddress: string;
  message: string;
}) {
  const identifikatorAktualni = randomUUID();
  const identifikatorObjednavky = randomUUID();
  const referenceObjednavky = "MSR-" + randomUUID().slice(0, 8).toUpperCase();
  const vysledekAktualni = await vTransakci(async (connection) => {
    const [radkyNabidek] = await connection.spustitDotaz(
      "SELECT title, type, pricing_mode AS pricingMode, is_trailer AS isTrailer, extra_km_rate_czk AS extraKmRateCzk, weekday_price_czk AS weekdayPriceCzk, weekend_price_czk AS weekendPriceCzk, holiday_price_czk AS holidayPriceCzk " +
        "FROM offers WHERE id = ? AND is_published = 1 FOR UPDATE",
      [vstupAktualni.offerId]
    );
    const nabidkaAktualni = (radkyNabidek as { title: string; type: "rental" | "delivery" | "work"; pricingMode: "fixed" | "negotiated"; isTrailer: number | boolean; extraKmRateCzk: number; weekdayPriceCzk: number | null; weekendPriceCzk: number | null; holidayPriceCzk: number | null }[])[0];
    if (!nabidkaAktualni) return { ok: false as const, error: "Položka už není v nabídce." };
    if (nabidkaAktualni.type !== "rental") return { ok: false as const, error: "Tato služba se poptává přes kontaktní formulář, ne přes rezervaci." };
    if (vstupAktualni.extraKm > 0 && !vstupAktualni.deliveryAddress) return { ok: false as const, error: "Kilometry navíc vyžadují adresu dovozu." };

    let celkemKc: number | null = null;
    if (nabidkaAktualni.pricingMode === "fixed") {
      const rates = {
        weekdayPriceCzk: nabidkaAktualni.weekdayPriceCzk == null ? null : Number(nabidkaAktualni.weekdayPriceCzk),
        weekendPriceCzk: nabidkaAktualni.weekendPriceCzk == null ? null : Number(nabidkaAktualni.weekendPriceCzk),
        holidayPriceCzk: nabidkaAktualni.holidayPriceCzk == null ? null : Number(nabidkaAktualni.holidayPriceCzk)
      };
      const price = spocitatCenuPronajmu(vstupAktualni.startsOn, vstupAktualni.endsOn, rates, Boolean(nabidkaAktualni.isTrailer));
      if (!price) return { ok: false as const, error: "Správce zatím nenastavil cenu pro všechny typy dnů nebo je termín příliš dlouhý." };
      celkemKc = price.totalCzk + vstupAktualni.extraKm * Number(nabidkaAktualni.extraKmRateCzk);
      if (!Number.isSafeInteger(celkemKc)) return { ok: false as const, error: "Celková cena je mimo povolený rozsah." };
    }

    const [radkyUzavrenychDnu] = await connection.spustitDotaz(
      "SELECT closed_on AS date FROM closed_dates WHERE closed_on BETWEEN ? AND ? LIMIT 1",
      [vstupAktualni.startsOn, vstupAktualni.endsOn]
    );
    if ((radkyUzavrenychDnu as { date: string }[]).length) return { ok: false as const, error: "V tomto termínu máme zavřeno. Vyberte jiné dny v kalendáři." };

    const [conflicts] = await connection.spustitDotaz(
      "SELECT id FROM reservations WHERE offer_id = ? AND status IN ('pending', 'confirmed') " +
        "AND starts_on <= ? AND ends_on >= ? LIMIT 1 FOR UPDATE",
      [vstupAktualni.offerId, vstupAktualni.endsOn, vstupAktualni.startsOn]
    );
    if ((conflicts as { id: string }[]).length) return { ok: false as const, error: "V tomto termínu už je na položku jiná rezervace." };

    await connection.spustitDotaz(
      "INSERT INTO reservations (id, user_id, offer_id, offer_title, starts_on, ends_on, extra_km, delivery_address, message) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [identifikatorAktualni, vstupAktualni.userId, vstupAktualni.offerId, nabidkaAktualni.title, vstupAktualni.startsOn, vstupAktualni.endsOn, vstupAktualni.deliveryAddress ? vstupAktualni.extraKm : 0, vstupAktualni.deliveryAddress, vstupAktualni.message]
    );
    await connection.spustitDotaz(
      "INSERT INTO purchases (id, user_id, reservation_id, reference, offer_title, total_czk) VALUES (?, ?, ?, ?, ?, ?)",
      [identifikatorObjednavky, vstupAktualni.userId, identifikatorAktualni, referenceObjednavky, nabidkaAktualni.title, celkemKc]
    );
    return { ok: true as const };
  });
  if (!vysledekAktualni.ok) return { error: vysledekAktualni.error };
  return { reservation: await ziskatRezervaci(identifikatorAktualni) };
}

export async function zmenitStavRezervace(identifikatorAktualni: string, stavAktualni: StavRezervace, poznamkaSpravce: string) {
  const vysledekAktualni = await spustitDotaz(
    "UPDATE reservations SET status = ?, admin_note = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    [stavAktualni, poznamkaSpravce, identifikatorAktualni]
  );
  if (vysledekAktualni.affectedRows > 0) {
    if (stavAktualni === "declined") {
      await spustitDotaz("UPDATE purchases SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE reservation_id = ? AND status != 'paid'", [identifikatorAktualni]);
    } else {
      await spustitDotaz("UPDATE purchases SET status = 'open', updated_at = CURRENT_TIMESTAMP WHERE reservation_id = ? AND status = 'cancelled'", [identifikatorAktualni]);
    }
  }
  return vysledekAktualni.affectedRows > 0 ? ziskatRezervaci(identifikatorAktualni) : null;
}

export async function ulozitPoptavku(vstupAktualni: {
  name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
}) {
  const identifikatorAktualni = randomUUID();
  await spustitDotaz(
    "INSERT INTO contact_messages (id, name, email, phone, service, message) VALUES (?, ?, ?, ?, ?, ?)",
    [identifikatorAktualni, vstupAktualni.name, vstupAktualni.email, vstupAktualni.phone, vstupAktualni.service, vstupAktualni.message]
  );
  return identifikatorAktualni;
}

export async function seznamPoptavek() {
  return nacistRadky<{ id: string; name: string; email: string; phone: string; service: string; message: string; createdAt: string }>(
    "SELECT id, name, email, phone, service, message, created_at AS createdAt " +
      "FROM contact_messages ORDER BY created_at DESC LIMIT 100"
  );
}

export async function smazatPoptavku(identifikatorAktualni: string) {
  const vysledekAktualni = await spustitDotaz("DELETE FROM contact_messages WHERE id = ?", [identifikatorAktualni]);
  return vysledekAktualni.affectedRows > 0;
}
