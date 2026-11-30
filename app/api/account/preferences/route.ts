import { NextResponse } from "next/server";
import { ziskatPrihlasenehoUzivatele } from "@/lib/auth";
import { spustitDotaz } from "@/lib/db";
import { chybaJson, overitStejnyPuvod, precistJson, omezitPokusyUctu } from "@/lib/http";
import { udajeNastaveniOznameni } from "@/lib/validation";

export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const uzivatelAktualni = await ziskatPrihlasenehoUzivatele();
  if (!uzivatelAktualni || uzivatelAktualni.role !== "customer") return chybaJson("Nejdřív se přihlaste.", 401);
  if (!(await omezitPokusyUctu(uzivatelAktualni.id, "preferences", 30, 60 * 60 * 1000))) return chybaJson("Nastavení měníš příliš často. Zkus to později.", 429);

  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = udajeNastaveniOznameni.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Zkontrolujte nastavení e-mailů.");
  const { notifyNewOffers: upozornitNaNoveNabidky } = parsed.data;

  await spustitDotaz(
    "UPDATE users SET notify_new_offers_at = CASE WHEN ? = 1 AND notify_new_offers = 0 THEN CURRENT_TIMESTAMP ELSE notify_new_offers_at END, " +
      "notify_new_offers = ? WHERE id = ?",
    [Number(upozornitNaNoveNabidky), Number(upozornitNaNoveNabidky), uzivatelAktualni.id]
  );
  if (!upozornitNaNoveNabidky) {
    await spustitDotaz("UPDATE offer_notifications SET status = 'cancelled' WHERE user_id = ? AND status IN ('pending', 'failed')", [uzivatelAktualni.id]);
  }
  return NextResponse.json({ message: "Nastavení bylo uloženo." });
}
