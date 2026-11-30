import { NextResponse } from "next/server";
import { vytvoritPrihlaseni } from "@/lib/auth";
import { vTransakci } from "@/lib/db";
import { klicKlienta, chybaJson, omezitPokusy, overitStejnyPuvod, precistJson } from "@/lib/http";
import { vytvoritOtiskTokenu } from "@/lib/security";
import { udajeOvereniEmailu } from "@/lib/validation";

export const runtime = "nodejs";

// Implementováno Codexem: ověří jednorázový e-mailový token a přihlásí zákazníka.
export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  if (!(await omezitPokusy("confirm-email:" + klicKlienta(pozadavekAktualni), 12, 60 * 60 * 1000))) {
    return chybaJson("Zkuste potvrzení e-mailu znovu později.", 429);
  }

  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = udajeOvereniEmailu.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Odkaz pro potvrzení e-mailu není platný.", 400);

  const vysledekAktualni = await vTransakci(async (connection) => {
    const [radkyTokenu] = await connection.spustitDotaz(
      "SELECT user_id AS userId, email FROM email_verification_tokens WHERE token_hash = ? AND expires_at > ? FOR UPDATE",
      [vytvoritOtiskTokenu(parsed.data.token), new Date().toISOString()]
    );
    const tokenAktualni = (radkyTokenu as { userId: string; email: string }[])[0];
    if (!tokenAktualni) return { ok: false as const, error: "Odkaz už není platný. Požádejte o nový." };

    const [users] = await connection.spustitDotaz(
      "SELECT id FROM users WHERE id = ? AND deleted_at IS NULL FOR UPDATE", [tokenAktualni.userId]
    );
    if (!(users as { id: string }[]).length) return { ok: false as const, error: "Účet už není dostupný." };

    const [pouziteRadky] = await connection.spustitDotaz(
      "SELECT id FROM users WHERE email = ? AND id <> ? LIMIT 1", [tokenAktualni.email, tokenAktualni.userId]
    );
    if ((pouziteRadky as { id: string }[]).length) return { ok: false as const, error: "Tento e-mail už používá jiný účet." };

    await connection.spustitDotaz(
      "UPDATE users SET email = ?, email_verified_at = CURRENT_TIMESTAMP WHERE id = ?",
      [tokenAktualni.email, tokenAktualni.userId]
    );
    await connection.spustitDotaz("DELETE FROM email_verification_tokens WHERE user_id = ?", [tokenAktualni.userId]);
    return { ok: true as const, userId: tokenAktualni.userId };
  });

  if (!vysledekAktualni.ok) return chybaJson(vysledekAktualni.error, 400);
  await vytvoritPrihlaseni(vysledekAktualni.userId);
  return NextResponse.json({ message: "E-mail je potvrzený. Jste přihlášeni." });
}
