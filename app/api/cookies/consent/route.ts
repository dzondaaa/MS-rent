import { NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import { z } from "zod";
import { klicKlienta, omezitPokusy, overitStejnyPuvod, precistJson } from "@/lib/http";
import { spustitDotaz } from "@/lib/db";

export const runtime = "nodejs";

const udajeSouhlasu = z.object({
  visitorId: z.string().uuid(),
  analytics: z.boolean(),
  version: z.literal("2026-11-30")
});

export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) {
    return NextResponse.json({ message: "Požadavek se nepodařilo ověřit." }, { status: 403 });
  }
  if (!(await omezitPokusy("souhlas-cookies:" + klicKlienta(pozadavekAktualni), 20, 60 * 60 * 1000))) {
    return NextResponse.json({ message: "Zkuste to prosím později." }, { status: 429 });
  }

  const teloPozadavku = await precistJson(pozadavekAktualni, 2048);
  const vysledek = udajeSouhlasu.safeParse(teloPozadavku);
  if (!vysledek.success) return NextResponse.json({ message: "Volbu cookies se nepodařilo uložit." }, { status: 400 });

  const tajnyKlic = process.env.RATE_LIMIT_SECRET || process.env.DB_PASSWORD;
  if (!tajnyKlic) return NextResponse.json({ message: "Volbu cookies se nepodařilo uložit." }, { status: 503 });
  const otiskNavstevnika = createHmac("sha256", tajnyKlic).update("souhlas-cookies:" + vysledek.data.visitorId).digest("hex");

  await spustitDotaz(
    "INSERT INTO zaznamy_souhlasu_cookies (otisk_navstevnika, analytika_povolena, verze_souhlasu, souhlas_udel_at, souhlas_odvolan_at, rozhodnuto_at) " +
      "VALUES (?, ?, ?, IF(? = 1, CURRENT_TIMESTAMP, NULL), NULL, CURRENT_TIMESTAMP) " +
      "ON DUPLICATE KEY UPDATE " +
      "souhlas_odvolan_at = IF(VALUES(analytika_povolena) = 0 AND analytika_povolena = 1, CURRENT_TIMESTAMP, souhlas_odvolan_at), " +
      "souhlas_udel_at = IF(VALUES(analytika_povolena) = 1, CURRENT_TIMESTAMP, souhlas_udel_at), " +
      "analytika_povolena = VALUES(analytika_povolena), verze_souhlasu = VALUES(verze_souhlasu), " +
      "rozhodnuto_at = CURRENT_TIMESTAMP",
    [otiskNavstevnika, vysledek.data.analytics, vysledek.data.version, vysledek.data.analytics]
  );
  await spustitDotaz("DELETE FROM zaznamy_souhlasu_cookies WHERE rozhodnuto_at < DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 2 YEAR)");

  return NextResponse.json({ message: "Volba cookies byla uložena." }, { headers: { "Cache-Control": "no-store" } });
}
