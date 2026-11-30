import { NextResponse } from "next/server";
import { ziskatNedostupneDnyKalendare } from "@/lib/reservations";
import { ziskatZverejnenouNabidkuPodleId } from "@/lib/offers";
import { dnesniDatumVPraze, jePlatneDatumIso } from "@/lib/dates";
import { klicKlienta, omezitPokusy } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(pozadavekAktualni: Request) {
  if (!(await omezitPokusy("availability:" + klicKlienta(pozadavekAktualni), 90, 60 * 1000))) {
    return NextResponse.json({ message: "Kalendář načítáš příliš často. Zkus to za chvíli." }, { status: 429 });
  }
  const adresaAktualni = new URL(pozadavekAktualni.url);
  const identifikatorNabidky = adresaAktualni.searchParams.get("offerId") || null;
  if (identifikatorNabidky) {
    const nabidkaAktualni = await ziskatZverejnenouNabidkuPodleId(identifikatorNabidky);
    if (!nabidkaAktualni) return NextResponse.json({ message: "Položka už není v nabídce." }, { status: 404 });
    if (nabidkaAktualni.type !== "rental") return NextResponse.json({ message: "Tato služba nepoužívá rezervační kalendář." }, { status: 400 });
  }
  const from = dnesniDatumVPraze();
  const toDate = new Date(from + "T00:00:00.000Z");
  toDate.setUTCDate(toDate.getUTCDate() + 550);
  const to = toDate.toISOString().slice(0, 10);
  if (!jePlatneDatumIso(from) || !jePlatneDatumIso(to)) return NextResponse.json({ unavailable: [] });
  const unavailable = await ziskatNedostupneDnyKalendare(identifikatorNabidky, from, to);
  return NextResponse.json({ unavailable }, { headers: { "Cache-Control": "no-store" } });
}
