import { NextResponse } from "next/server";
import { vytvoritPrihlaseni } from "@/lib/auth";
import { vTransakci } from "@/lib/db";
import { klicKlienta, chybaJson, omezitPokusy, overitStejnyPuvod, precistJson } from "@/lib/http";
import { zahashovatHeslo, vytvoritOtiskTokenu } from "@/lib/security";
import { udajeNovehoHesla } from "@/lib/validation";

export const runtime = "nodejs";

// Implementováno Codexem: ověří platnost reset odkazu, změní hash hesla a ukončí staré relace.
export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  if (!(await omezitPokusy("reset-password:" + klicKlienta(pozadavekAktualni), 10, 60 * 60 * 1000))) {
    return chybaJson("Zkuste to prosím znovu později.", 429);
  }

  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = udajeNovehoHesla.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Odkaz nebo heslo není platné. Heslo musí mít alespoň 8 znaků, velké písmeno, číslici a speciální znak.");

  const otiskTokenu = vytvoritOtiskTokenu(parsed.data.token);
  const hashHesla = await zahashovatHeslo(parsed.data.password);
  const identifikatorUzivatele = await vTransakci(async (connection) => {
    const [radkyAktualni] = await connection.spustitDotaz(
      "SELECT user_id AS userId FROM password_reset_tokens WHERE token_hash = ? AND expires_at > ? FOR UPDATE",
      [otiskTokenu, new Date().toISOString()]
    );
    const aktivniHodnota = (radkyAktualni as { userId: string }[])[0];
    if (!aktivniHodnota) return null;
    await connection.spustitDotaz("UPDATE users SET password_hash = ? WHERE id = ? AND deleted_at IS NULL", [hashHesla, aktivniHodnota.userId]);
    await connection.spustitDotaz("DELETE FROM password_reset_tokens WHERE user_id = ?", [aktivniHodnota.userId]);
    await connection.spustitDotaz("DELETE FROM sessions WHERE user_id = ?", [aktivniHodnota.userId]);
    return aktivniHodnota.userId;
  });
  if (!identifikatorUzivatele) return chybaJson("Odkaz už není platný. Požádejte o nový.", 400);

  await vytvoritPrihlaseni(identifikatorUzivatele);
  return NextResponse.json({ message: "Heslo bylo změněno. Jste přihlášeni." });
}
