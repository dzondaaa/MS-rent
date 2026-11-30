import { NextResponse } from "next/server";
import { vytvoritPrihlaseni, ziskatPrihlasenehoUzivatele } from "@/lib/auth";
import { spustitDotaz, nacistRadek } from "@/lib/db";
import { klicKlienta, chybaJson, omezitPokusy, overitStejnyPuvod, precistJson } from "@/lib/http";
import { zahashovatHeslo, overitHeslo } from "@/lib/security";
import { udajeZmenyHesla } from "@/lib/validation";

export const runtime = "nodejs";

// Implementováno Codexem: po ověření stávajícího hesla nahradí uložený hash a obnoví relaci.
export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const uzivatelAktualni = await ziskatPrihlasenehoUzivatele();
  if (!uzivatelAktualni || uzivatelAktualni.role !== "customer") return chybaJson("Nejdřív se přihlaste.", 401);
  if (!(await omezitPokusy("change-password:" + uzivatelAktualni.id + ":" + klicKlienta(pozadavekAktualni), 5, 60 * 60 * 1000))) {
    return chybaJson("Zkuste změnu hesla znovu později.", 429);
  }

  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = udajeZmenyHesla.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Nové heslo musí mít alespoň 8 znaků, velké písmeno, číslici a speciální znak.");
  const radekAktualni = await nacistRadek<{ passwordHash: string }>(
    "SELECT password_hash AS passwordHash FROM users WHERE id = ? AND deleted_at IS NULL", [uzivatelAktualni.id]
  );
  if (!radekAktualni || !(await overitHeslo(parsed.data.currentPassword, radekAktualni.passwordHash))) {
    return chybaJson("Současné heslo nesouhlasí.", 401);
  }

  await spustitDotaz("UPDATE users SET password_hash = ? WHERE id = ?", [await zahashovatHeslo(parsed.data.newPassword), uzivatelAktualni.id]);
  await spustitDotaz("DELETE FROM sessions WHERE user_id = ?", [uzivatelAktualni.id]);
  await vytvoritPrihlaseni(uzivatelAktualni.id);
  return NextResponse.json({ message: "Heslo bylo změněno." });
}
