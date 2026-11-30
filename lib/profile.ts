import { randomUUID } from "node:crypto";
import { spustitDotaz, nacistRadek, nacistRadky, vTransakci } from "@/lib/db";

export type AdresaUzivatele = {
  id: string;
  label: string;
  street: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
};

export type HistorieObjednavek = {
  id: string;
  reference: string;
  offerTitle: string;
  totalCzk: number | null;
  paidCzk: number;
  status: "open" | "paid" | "cancelled";
  createdAt: string;
};

export type HistoriePlateb = {
  id: string;
  reference: string;
  offerTitle: string;
  amountCzk: number;
  method: "cash" | "transfer" | "card" | "other";
  paidAt: string;
};

export async function seznamAdresUzivatele(identifikatorUzivatele: string) {
  const radkyAktualni = await nacistRadky<Record<string, unknown>>(
    "SELECT id, label, street, city, postal_code AS postalCode, " +
      "is_default AS isDefault FROM user_addresses WHERE user_id = ? " +
      "ORDER BY is_default DESC, created_at ASC", [identifikatorUzivatele]
  );
  return radkyAktualni.map((radekAktualni) => ({ ...(radekAktualni as unknown as AdresaUzivatele), isDefault: Boolean(radekAktualni.isDefault) }));
}

export async function ziskatAdresuUzivatele(identifikatorUzivatele: string, identifikatorAdresy: string) {
  const radekAktualni = await nacistRadek<Record<string, unknown>>(
    "SELECT id, label, street, city, postal_code AS postalCode, " +
      "is_default AS isDefault FROM user_addresses WHERE user_id = ? AND id = ?", [identifikatorUzivatele, identifikatorAdresy]
  );
  return radekAktualni ? { ...(radekAktualni as unknown as AdresaUzivatele), isDefault: Boolean(radekAktualni.isDefault) } : undefined;
}

export async function pridatAdresuUzivatele(vstupAktualni: {
  userId: string;
  label: string;
  street: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
}) {
  return vTransakci(async (connection) => {
    const [existujiciRadky] = await connection.spustitDotaz("SELECT id FROM user_addresses WHERE user_id = ? LIMIT 10 FOR UPDATE", [vstupAktualni.userId]);
    const existing = existujiciRadky as { id: string }[];
    if (existing.length >= 10) return false;
    if (vstupAktualni.isDefault || existing.length === 0) {
      await connection.spustitDotaz("UPDATE user_addresses SET is_default = 0 WHERE user_id = ?", [vstupAktualni.userId]);
    }
    await connection.spustitDotaz(
      "INSERT INTO user_addresses (id, user_id, label, street, city, postal_code, is_default) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
      [randomUUID(), vstupAktualni.userId, vstupAktualni.label, vstupAktualni.street, vstupAktualni.city, vstupAktualni.postalCode, Number(vstupAktualni.isDefault || existing.length === 0)]
    );
    return true;
  });
}

export async function smazatAdresuUzivatele(identifikatorUzivatele: string, identifikatorAdresy: string) {
  return vTransakci(async (connection) => {
    const [nalezeneRadky] = await connection.spustitDotaz(
      "SELECT is_default AS isDefault FROM user_addresses WHERE user_id = ? AND id = ? FOR UPDATE", [identifikatorUzivatele, identifikatorAdresy]
    );
    const adresaAktualni = (nalezeneRadky as { isDefault: number }[])[0];
    if (!adresaAktualni) return false;
    await connection.spustitDotaz("DELETE FROM user_addresses WHERE user_id = ? AND id = ?", [identifikatorUzivatele, identifikatorAdresy]);
    if (Boolean(adresaAktualni.isDefault)) {
      const [dalsiRadky] = await connection.spustitDotaz(
        "SELECT id FROM user_addresses WHERE user_id = ? ORDER BY created_at ASC LIMIT 1", [identifikatorUzivatele]
      );
      const dalsiAdresa = (dalsiRadky as { id: string }[])[0];
      if (dalsiAdresa) await connection.spustitDotaz("UPDATE user_addresses SET is_default = 1 WHERE id = ?", [dalsiAdresa.id]);
    }
    return true;
  });
}

export async function upravitAdresuUzivatele(identifikatorUzivatele: string, identifikatorAdresy: string, vstupAktualni: {
  label: string; street: string; city: string; postalCode: string; isDefault: boolean;
}) {
  return vTransakci(async (connection) => {
    const [aktualniRadky] = await connection.spustitDotaz(
      "SELECT is_default AS isDefault FROM user_addresses WHERE user_id = ? AND id = ? FOR UPDATE", [identifikatorUzivatele, identifikatorAdresy]
    );
    const current = (aktualniRadky as { isDefault: number }[])[0];
    if (!current) return false;
    if (vstupAktualni.isDefault) await connection.spustitDotaz("UPDATE user_addresses SET is_default = 0 WHERE user_id = ?", [identifikatorUzivatele]);
    await connection.spustitDotaz(
      "UPDATE user_addresses SET label = ?, street = ?, city = ?, postal_code = ?, is_default = ? " +
        "WHERE user_id = ? AND id = ?",
      [vstupAktualni.label, vstupAktualni.street, vstupAktualni.city, vstupAktualni.postalCode, Number(vstupAktualni.isDefault), identifikatorUzivatele, identifikatorAdresy]
    );
    if (Boolean(current.isDefault) && !vstupAktualni.isDefault) {
      const [dalsiRadky] = await connection.spustitDotaz(
        "SELECT id FROM user_addresses WHERE user_id = ? AND id <> ? ORDER BY created_at ASC LIMIT 1", [identifikatorUzivatele, identifikatorAdresy]
      );
      const dalsiAdresa = (dalsiRadky as { id: string }[])[0];
      if (dalsiAdresa) await connection.spustitDotaz("UPDATE user_addresses SET is_default = 1 WHERE id = ?", [dalsiAdresa.id]);
    }
    return true;
  });
}

export async function seznamObjednavekUzivatele(identifikatorUzivatele: string) {
  return nacistRadky<HistorieObjednavek>(
    "SELECT id, reference, offer_title AS offerTitle, total_czk AS totalCzk, status, created_at AS createdAt, " +
      "CAST(COALESCE((SELECT SUM(amount_czk) FROM payments WHERE payments.purchase_id = purchases.id), 0) AS UNSIGNED) AS paidCzk " +
      "FROM purchases WHERE user_id = ? ORDER BY created_at DESC LIMIT 50", [identifikatorUzivatele]
  );
}

export async function seznamPlatebUzivatele(identifikatorUzivatele: string) {
  return nacistRadky<HistoriePlateb>(
    "SELECT payments.id, purchases.reference, purchases.offer_title AS offerTitle, " +
      "payments.amount_czk AS amountCzk, payments.method, payments.paid_at AS paidAt " +
      "FROM payments JOIN purchases ON purchases.id = payments.purchase_id " +
      "WHERE purchases.user_id = ? ORDER BY payments.paid_at DESC LIMIT 100", [identifikatorUzivatele]
  );
}

export async function zaznamenatPlatbuObjednavky(vstupAktualni: {
  purchaseId: string;
  totalCzk: number;
  amountCzk: number;
  method: "cash" | "transfer" | "card" | "other";
  reference: string;
}) {
  return vTransakci(async (connection) => {
    const [radkyObjednavek] = await connection.spustitDotaz("SELECT id FROM purchases WHERE id = ? FOR UPDATE", [vstupAktualni.purchaseId]);
    if (!(radkyObjednavek as { id: string }[]).length) return false;
    const [jizNalezeneRadky] = await connection.spustitDotaz(
      "SELECT COALESCE(SUM(amount_czk), 0) AS total FROM payments WHERE purchase_id = ?", [vstupAktualni.purchaseId]
    );
    const jizZaplaceno = (jizNalezeneRadky as { total: number }[])[0];
    if (Number(jizZaplaceno.total) + vstupAktualni.amountCzk > vstupAktualni.totalCzk) return false;
    await connection.spustitDotaz(
      "INSERT INTO payments (id, purchase_id, amount_czk, method, reference) VALUES (?, ?, ?, ?, ?)",
      [randomUUID(), vstupAktualni.purchaseId, vstupAktualni.amountCzk, vstupAktualni.method, vstupAktualni.reference]
    );
    const [uhrazeneRadky] = await connection.spustitDotaz(
      "SELECT COALESCE(SUM(amount_czk), 0) AS total FROM payments WHERE purchase_id = ?", [vstupAktualni.purchaseId]
    );
    const paid = (uhrazeneRadky as { total: number }[])[0];
    const stavAktualni = Number(paid.total) >= vstupAktualni.totalCzk ? "paid" : "open";
    await connection.spustitDotaz(
      "UPDATE purchases SET total_czk = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [vstupAktualni.totalCzk, stavAktualni, vstupAktualni.purchaseId]
    );
    return true;
  });
}

export async function ziskatObjednavkuSpravce(identifikatorAktualni: string) {
  return nacistRadek<{
    id: string; reference: string; offerTitle: string; totalCzk: number | null; status: "open" | "paid" | "cancelled";
    paidCzk: number; customerEmail: string; customerPhone: string;
  }>(
    "SELECT purchases.id, purchases.reference, purchases.offer_title AS offerTitle, " +
      "purchases.total_czk AS totalCzk, purchases.status, users.email AS customerEmail, users.phone AS customerPhone, " +
      "COALESCE((SELECT SUM(amount_czk) FROM payments WHERE payments.purchase_id = purchases.id), 0) AS paidCzk " +
      "FROM purchases JOIN users ON users.id = purchases.user_id WHERE purchases.id = ?", [identifikatorAktualni]
  );
}
