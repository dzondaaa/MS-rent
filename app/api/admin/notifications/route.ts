import { NextResponse } from "next/server";
import { povolitZmenuSpravce, overitStejnyPuvod, chybaJson } from "@/lib/http";
import { odeslatUpozorneniNaNabidku } from "@/lib/mailer";

export const runtime = "nodejs";

export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const access = await povolitZmenuSpravce(pozadavekAktualni, { scope: "oznameni", limit: 5, windowMs: 60 * 60 * 1000 });
  if (access.status !== 200) return chybaJson(access.status === 429 ? "Oznámení se pokoušíš zpracovat příliš často." : "Přístup je povolený jen správci.", access.status);
  const vysledekAktualni = await odeslatUpozorneniNaNabidku();
  return NextResponse.json({
    ...vysledekAktualni,
    message: vysledekAktualni.configured
      ? "Odesílání oznámení je dokončeno."
      : "Nejdřív nastavte e-mailové údaje."
  });
}
