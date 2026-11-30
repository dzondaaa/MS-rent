import { randomUUID } from "node:crypto";
import { spustitDotaz, nacistRadek, nacistRadky, vTransakci, type VykonavatelSqlDotazu } from "@/lib/db";
import { vytvoritAdresuNabidky } from "@/lib/security";

export type TypNabidky = "rental" | "delivery" | "work";
export type RezimCeniku = "fixed" | "negotiated";

export type Nabidka = {
  id: string;
  slug: string;
  title: string;
  category: string;
  type: TypNabidky;
  pricingMode: RezimCeniku;
  description: string;
  priceNote: string;
  freeDeliveryDistrict: string;
  extraKmRateCzk: number;
  weekdayPriceCzk: number | null;
  weekendPriceCzk: number | null;
  holidayPriceCzk: number | null;
  imagePath: string;
  galleryPaths: string[];
  isTrailer: boolean;
  isPublished: boolean;
  createdAt: string;
};

function jePlatnyObrazekNabidky(cestaAktualni: unknown): cestaAktualni is string {
  if (typeof cestaAktualni !== "string") return false;
  if (cestaAktualni.startsWith("/") && !cestaAktualni.startsWith("//") && !/[?#\\\u0000-\u001f]/.test(cestaAktualni)) return true;
  try {
    const adresaAktualni = new URL(cestaAktualni);
    return adresaAktualni.protocol === "https:" &&
      adresaAktualni.hostname.endsWith(".public.blob.vercel-storage.com") &&
      adresaAktualni.pathname.startsWith("/nabidky/") &&
      adresaAktualni.pathname.endsWith(".webp") &&
      !adresaAktualni.username && !adresaAktualni.password;
  } catch {
    return false;
  }
}

export async function seznamKategoriiNabidek() {
  const radkyAktualni = await nacistRadky<{ value: string }>(
    "SELECT category AS value FROM offer_categories ORDER BY category ASC LIMIT 100"
  );
  return radkyAktualni.map((radekAktualni) => radekAktualni.value);
}

export async function seznamZverejnenychKategorii() {
  const radkyAktualni = await nacistRadky<{ value: string }>(
    "SELECT DISTINCT category AS value FROM offers WHERE is_published = 1 ORDER BY category ASC LIMIT 100"
  );
  return radkyAktualni.map((radekAktualni) => radekAktualni.value);
}

export async function vytvoritKategoriiNabidky(kategorieAktualni: string) {
  const vysledekAktualni = await spustitDotaz(
    "INSERT IGNORE INTO offer_categories (id, category) VALUES (?, ?)",
    [randomUUID(), kategorieAktualni]
  );
  return vysledekAktualni.affectedRows > 0;
}

export async function smazatKategoriiNabidky(kategorieAktualni: string) {
  const vysledek = await spustitDotaz(
    "DELETE FROM offer_categories WHERE category = ? AND NOT EXISTS (SELECT 1 FROM offers WHERE category = ?)",
    [kategorieAktualni, kategorieAktualni]
  );
  if (vysledek.affectedRows > 0) return "deleted" as const;
  const existuje = await nacistRadek<{ id: string }>("SELECT id FROM offer_categories WHERE category = ?", [kategorieAktualni]);
  return existuje ? "in-use" as const : "missing" as const;
}

const OFFER_COLUMNS =
  "id, slug, title, category, type, pricing_mode AS pricingMode, description, price_note AS priceNote, " +
  "extra_km_rate_czk AS extraKmRateCzk, is_trailer AS isTrailer, gallery_paths AS galleryPaths, " +
  "weekday_price_czk AS weekdayPriceCzk, weekend_price_czk AS weekendPriceCzk, " +
  "holiday_price_czk AS holidayPriceCzk, " +
  "image_path AS imagePath, is_published AS isPublished, created_at AS createdAt";

function prevestNabidku(radekAktualni: Record<string, unknown>): Nabidka {
  let galleryPaths: string[] = [];
  try {
    const ulozenaGalerie = typeof radekAktualni.galleryPaths === "string" ? JSON.parse(radekAktualni.galleryPaths) : radekAktualni.galleryPaths;
    if (Array.isArray(ulozenaGalerie)) galleryPaths = ulozenaGalerie.filter(jePlatnyObrazekNabidky);
  } catch {
    galleryPaths = [];
  }
  const imagePath = jePlatnyObrazekNabidky(radekAktualni.imagePath) ? radekAktualni.imagePath : galleryPaths[0] || "/assets/minibagr.webp";
  if (!galleryPaths.length && imagePath) galleryPaths = [imagePath];
  return {
    ...(radekAktualni as unknown as Nabidka),
    imagePath,
    galleryPaths,
    isTrailer: radekAktualni.type === "rental" && Boolean(radekAktualni.isTrailer),
    freeDeliveryDistrict: "Děčín",
    pricingMode: radekAktualni.pricingMode === "negotiated" ? "negotiated" : "fixed",
    weekdayPriceCzk: radekAktualni.weekdayPriceCzk == null ? null : Number(radekAktualni.weekdayPriceCzk),
    weekendPriceCzk: radekAktualni.weekendPriceCzk == null ? null : Number(radekAktualni.weekendPriceCzk),
    holidayPriceCzk: radekAktualni.holidayPriceCzk == null ? null : Number(radekAktualni.holidayPriceCzk),
    extraKmRateCzk: Number(radekAktualni.extraKmRateCzk || 0),
    isPublished: Boolean(radekAktualni.isPublished)
  };
}

export async function seznamZverejnenychNabidek() {
  const radkyAktualni = await nacistRadky<Record<string, unknown>>(
    "SELECT " + OFFER_COLUMNS + " FROM offers WHERE is_published = 1 ORDER BY created_at DESC"
  );
  return radkyAktualni.map(prevestNabidku);
}

export async function seznamNabidekSpravce() {
  const radkyAktualni = await nacistRadky<Record<string, unknown>>(
    "SELECT " + OFFER_COLUMNS + " FROM offers ORDER BY created_at DESC"
  );
  return radkyAktualni.map(prevestNabidku);
}

export async function ziskatZverejnenouNabidku(slug: string) {
  const radekAktualni = await nacistRadek<Record<string, unknown>>(
    "SELECT " + OFFER_COLUMNS + " FROM offers WHERE slug = ? AND is_published = 1", [slug]
  );
  return radekAktualni ? prevestNabidku(radekAktualni) : null;
}

export async function ziskatZverejnenouNabidkuPodleId(identifikatorAktualni: string) {
  const radekAktualni = await nacistRadek<Record<string, unknown>>(
    "SELECT " + OFFER_COLUMNS + " FROM offers WHERE id = ? AND is_published = 1", [identifikatorAktualni]
  );
  return radekAktualni ? prevestNabidku(radekAktualni) : null;
}

export async function ziskatNabidkuSpravce(identifikatorAktualni: string) {
  const radekAktualni = await nacistRadek<Record<string, unknown>>("SELECT " + OFFER_COLUMNS + " FROM offers WHERE id = ?", [identifikatorAktualni]);
  return radekAktualni ? prevestNabidku(radekAktualni) : null;
}

async function jedinecnaAdresaNabidky(title: string, aktualniIdentifikator?: string) {
  const base = vytvoritAdresuNabidky(title) || "nabidka";
  let slug = base;
  let suffix = 2;
  while (true) {
    const existing = await nacistRadek<{ id: string }>("SELECT id FROM offers WHERE slug = ?", [slug]);
    if (!existing || existing.id === aktualniIdentifikator) return slug;
    slug = base + "-" + suffix++;
  }
}

async function zaraditUpozorneni(connection: VykonavatelSqlDotazu, identifikatorNabidky: string) {
  const [subscribers] = await connection.spustitDotaz("SELECT id FROM users WHERE notify_new_offers = 1 AND email_verified_at IS NOT NULL AND deleted_at IS NULL");
  for (const subscriber of subscribers as { id: string }[]) {
    await connection.spustitDotaz(
      "INSERT IGNORE INTO offer_notifications (id, offer_id, user_id) VALUES (?, ?, ?)",
      [randomUUID(), identifikatorNabidky, subscriber.id]
    );
  }
}

export async function vytvoritNabidku(vstupAktualni: {
  title: string;
  category: string;
  type: TypNabidky;
  pricingMode: RezimCeniku;
  description: string;
  priceNote: string;
  extraKmRateCzk: number;
  weekdayPriceCzk: number | null;
  weekendPriceCzk: number | null;
  holidayPriceCzk: number | null;
  imagePath: string;
  galleryPaths: string[];
  isTrailer: boolean;
  isPublished: boolean;
}) {
  const identifikatorAktualni = randomUUID();
  const slug = await jedinecnaAdresaNabidky(vstupAktualni.title);
  await vTransakci(async (connection) => {
    await connection.spustitDotaz(
      "INSERT INTO offers (id, slug, title, category, type, pricing_mode, description, price_note, free_delivery_district, extra_km_rate_czk, is_trailer, gallery_paths, weekday_price_czk, weekend_price_czk, holiday_price_czk, image_path, is_published) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [identifikatorAktualni, slug, vstupAktualni.title, vstupAktualni.category, vstupAktualni.type, vstupAktualni.pricingMode, vstupAktualni.description, vstupAktualni.priceNote, "Děčín", vstupAktualni.extraKmRateCzk, Number(vstupAktualni.type === "rental" && vstupAktualni.isTrailer), JSON.stringify(vstupAktualni.galleryPaths), vstupAktualni.weekdayPriceCzk, vstupAktualni.weekendPriceCzk, vstupAktualni.holidayPriceCzk, vstupAktualni.imagePath, Number(vstupAktualni.isPublished)]
    );
    if (vstupAktualni.isPublished) await zaraditUpozorneni(connection, identifikatorAktualni);
  });
  return ziskatNabidkuSpravce(identifikatorAktualni);
}

export async function upravitNabidku(
  identifikatorAktualni: string,
  vstupAktualni: {
    title: string;
    category: string;
    type: TypNabidky;
    pricingMode: RezimCeniku;
    description: string;
    priceNote: string;
    extraKmRateCzk: number;
    weekdayPriceCzk: number | null;
    weekendPriceCzk: number | null;
    holidayPriceCzk: number | null;
    imagePath?: string;
    galleryPaths?: string[];
    isTrailer: boolean;
    isPublished: boolean;
  }
) {
  const current = await ziskatNabidkuSpravce(identifikatorAktualni);
  if (!current) return null;
  const slug = await jedinecnaAdresaNabidky(vstupAktualni.title, identifikatorAktualni);
  await vTransakci(async (connection) => {
    await connection.spustitDotaz(
      "UPDATE offers SET slug = ?, title = ?, category = ?, type = ?, pricing_mode = ?, description = ?, price_note = ?, free_delivery_district = ?, extra_km_rate_czk = ?, is_trailer = ?, gallery_paths = ?, " +
        "weekday_price_czk = ?, weekend_price_czk = ?, holiday_price_czk = ?, " +
        "image_path = ?, is_published = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [slug, vstupAktualni.title, vstupAktualni.category, vstupAktualni.type, vstupAktualni.pricingMode, vstupAktualni.description, vstupAktualni.priceNote, "Děčín", vstupAktualni.extraKmRateCzk, Number(vstupAktualni.type === "rental" && vstupAktualni.isTrailer), JSON.stringify(vstupAktualni.galleryPaths ?? current.galleryPaths), vstupAktualni.weekdayPriceCzk, vstupAktualni.weekendPriceCzk, vstupAktualni.holidayPriceCzk, vstupAktualni.imagePath || current.imagePath, Number(vstupAktualni.isPublished), identifikatorAktualni]
    );
    if (!current.isPublished && vstupAktualni.isPublished) await zaraditUpozorneni(connection, identifikatorAktualni);
  });
  return ziskatNabidkuSpravce(identifikatorAktualni);
}

export async function smazatNabidku(identifikatorAktualni: string) {
  const vysledekAktualni = await spustitDotaz("DELETE FROM offers WHERE id = ?", [identifikatorAktualni]);
  return vysledekAktualni.affectedRows > 0;
}

export async function ziskatPoctyNabidek() {
  const radekAktualni = await nacistRadek<{ offers: number; pendingReservations: number; customers: number; pendingEmails: number }>(
    "SELECT (SELECT COUNT(*) FROM offers) AS offers, " +
      "(SELECT COUNT(*) FROM reservations WHERE status = 'pending') AS pendingReservations, " +
      "(SELECT COUNT(*) FROM users WHERE role = 'customer' AND deleted_at IS NULL) AS customers, " +
      "(SELECT COUNT(*) FROM offer_notifications WHERE status IN ('pending', 'failed')) AS pendingEmails"
  );
  return radekAktualni || { offers: 0, pendingReservations: 0, customers: 0, pendingEmails: 0 };
}
