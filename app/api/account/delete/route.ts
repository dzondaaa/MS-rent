import { NextResponse } from "next/server";
import { ukoncitPrihlaseni, ziskatPrihlasenehoUzivatele } from "@/lib/auth";
import { vTransakci } from "@/lib/db";
import { klicKlienta, chybaJson, omezitPokusy, overitStejnyPuvod, precistJson } from "@/lib/http";
import { zahashovatHeslo, vytvoritToken, overitHeslo } from "@/lib/security";
import { udajeSmazaniUctu } from "@/lib/validation";

export const runtime = "nodejs";

// Implementováno Codexem: uzavře účet, smaže kontaktní údaje a oddělí účetní historii.
export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const uzivatelAktualni = await ziskatPrihlasenehoUzivatele();
  if (!uzivatelAktualni || uzivatelAktualni.role !== "customer") return chybaJson("Nejdřív se přihlaste.", 401);
  if (!(await omezitPokusy("delete-account:" + uzivatelAktualni.id + ":" + klicKlienta(pozadavekAktualni), 4, 60 * 60 * 1000))) {
    return chybaJson("Zkuste smazání účtu znovu později.", 429);
  }
  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = udajeSmazaniUctu.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Pro potvrzení zadejte své heslo.");

  const vysledekAktualni = await vTransakci(async (connection) => {
    const [radkyUzivatelu] = await connection.spustitDotaz(
      "SELECT email, password_hash AS passwordHash FROM users WHERE id = ? AND deleted_at IS NULL FOR UPDATE", [uzivatelAktualni.id]
    );
    const ucetAktualni = (radkyUzivatelu as { email: string; passwordHash: string }[])[0];
    if (!ucetAktualni || !(await overitHeslo(parsed.data.password, ucetAktualni.passwordHash))) {
      return { ok: false as const, error: "Heslo nesouhlasí.", status: 401 };
    }

    const [aktivniRadky] = await connection.spustitDotaz(
      "SELECT id FROM reservations WHERE user_id = ? AND status IN ('pending', 'confirmed') LIMIT 1 FOR UPDATE", [uzivatelAktualni.id]
    );
    if ((aktivniRadky as { id: string }[]).length) {
      return { ok: false as const, error: "Nejdřív s námi vyřešte čekající nebo potvrzenou rezervaci. Potom půjde účet smazat.", status: 409 };
    }

    await connection.spustitDotaz("DELETE FROM user_addresses WHERE user_id = ?", [uzivatelAktualni.id]);
    await connection.spustitDotaz("DELETE FROM sessions WHERE user_id = ?", [uzivatelAktualni.id]);
    await connection.spustitDotaz("DELETE FROM password_reset_tokens WHERE user_id = ?", [uzivatelAktualni.id]);
    await connection.spustitDotaz("DELETE FROM email_verification_tokens WHERE user_id = ?", [uzivatelAktualni.id]);
    await connection.spustitDotaz("DELETE FROM offer_notifications WHERE user_id = ?", [uzivatelAktualni.id]);
    await connection.spustitDotaz("DELETE FROM contact_messages WHERE email = ?", [ucetAktualni.email]);
    await connection.spustitDotaz(
      "UPDATE reservations SET delivery_address = '', message = '', admin_note = '', updated_at = CURRENT_TIMESTAMP WHERE user_id = ?",
      [uzivatelAktualni.id]
    );
    await connection.spustitDotaz(
      "UPDATE users SET name = 'Smazaný účet', first_name = '', last_name = '', email = ?, phone = '', " +
        "password_hash = ?, role = 'customer', notify_new_offers = 0, notify_new_offers_at = NULL, unsubscribe_token = ?, deleted_at = CURRENT_TIMESTAMP " +
        "WHERE id = ?",
      ["deleted+" + uzivatelAktualni.id + "@deleted.invalid", await zahashovatHeslo(vytvoritToken()), vytvoritToken(), uzivatelAktualni.id]
    );
    return { ok: true as const };
  });

  if (!vysledekAktualni.ok) return chybaJson(vysledekAktualni.error, vysledekAktualni.status);
  await ukoncitPrihlaseni();
  return NextResponse.json({ message: "Účet byl smazán. Nezbytné záznamy objednávek a plateb zůstaly bez přímých kontaktních údajů." });
}
