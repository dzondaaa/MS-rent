import { NextResponse } from "next/server";
import { povolitZmenuSpravce, overitStejnyPuvod, chybaJson, ocistitVstup, precistJson } from "@/lib/http";
import { vytvoritUzavirky } from "@/lib/reservations";
import { dnesniDatumVPraze, jePlatneDatumIso } from "@/lib/dates";
import { z } from "zod";

export const runtime = "nodejs";

const vstupUzavrenychDnu = z.object({
  from: z.string(),
  to: z.string(),
  note: z.string().trim().max(120).optional().default("")
});

export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const access = await povolitZmenuSpravce(pozadavekAktualni);
  if (access.status !== 200) return chybaJson(access.status === 429 ? "Správcovské požadavky jsou příliš časté." : "Přístup je povolený jen správci.", access.status);
  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = vstupUzavrenychDnu.safeParse(teloPozadavku);
  if (!parsed.success || !jePlatneDatumIso(parsed.data.from) || !jePlatneDatumIso(parsed.data.to) || parsed.data.to < parsed.data.from) {
    return chybaJson("Vyberte platné období nedostupnosti.");
  }
  const today = dnesniDatumVPraze();
  if (parsed.data.from < today) return chybaJson("Začátek uzavírky nemůže být v minulosti.");
  const saved = await vytvoritUzavirky(parsed.data.from, parsed.data.to, ocistitVstup(parsed.data.note));
  if (!saved) return chybaJson("Uzavírka může trvat nejvýše 90 dní.");
  return NextResponse.json({ message: "Nedostupné dny byly uloženy do kalendáře." }, { status: 201 });
}
