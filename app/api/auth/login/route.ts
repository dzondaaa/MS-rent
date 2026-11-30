import { NextResponse } from "next/server";
import { vytvoritPrihlaseni, zajistitUcetSpravce } from "@/lib/auth";
import { nacistRadek } from "@/lib/db";
import { klicKlienta, chybaJson, omezitPokusy, otiskLimitu, overitStejnyPuvod, precistJson } from "@/lib/http";
import { sjednotitEmail, overitHeslo } from "@/lib/security";
import { udajePrihlaseni } from "@/lib/validation";

export const runtime = "nodejs";

const DUMMY_PASSWORD_HASH = "scrypt$bXMtcmVudC1kdW1teTAwMQ$HEWJlWlAEtbF_c6TDDvPyGA2HwYdY2t9ii8uJ4i93CBXn4LYa3CUnCpSv3HzpyyI51tBAH8hGKEHATVmy2MfQA";

// Implementováno Codexem: ověří heslo proti hashi a vytvoří přihlašovací relaci.
export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);

  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = udajePrihlaseni.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("E-mail nebo heslo nesouhlasí.", 401);
  const emailAktualni = sjednotitEmail(parsed.data.email);
  const hesloAktualni = parsed.data.password;
  const klicAktualni = "login:" + klicKlienta(pozadavekAktualni);
  if (!(await omezitPokusy(klicAktualni, 10, 15 * 60 * 1000))) {
    return chybaJson("Příliš mnoho pokusů. Zkuste to znovu za chvíli.", 429);
  }
  if (!(await omezitPokusy("login-email:" + otiskLimitu(emailAktualni), 8, 15 * 60 * 1000))) {
    return chybaJson("Příliš mnoho pokusů. Zkuste to znovu za chvíli.", 429);
  }
  await zajistitUcetSpravce();
  const radekAktualni = await nacistRadek<{
      id: string; name: string; firstName: string; lastName: string; email: string; phone: string; passwordHash: string;
      role: "customer" | "admin"; notifyNewOffers: number; emailVerifiedAt: string | null; deletedAt: string | null;
    }>("SELECT id, name, first_name AS firstName, last_name AS lastName, email, phone, " +
      "password_hash AS passwordHash, role, notify_new_offers AS notifyNewOffers, " +
      "email_verified_at AS emailVerifiedAt, deleted_at AS deletedAt FROM users WHERE email = ?", [emailAktualni]
    );

  const heslaSeShoduji = await overitHeslo(hesloAktualni, radekAktualni && !radekAktualni.deletedAt ? radekAktualni.passwordHash : DUMMY_PASSWORD_HASH);
  if (!radekAktualni || radekAktualni.deletedAt || !heslaSeShoduji) {
    return chybaJson("E-mail nebo heslo nesouhlasí.", 401);
  }

  if (!radekAktualni.emailVerifiedAt) {
    return NextResponse.json({
      code: "EMAIL_NOT_VERIFIED",
      message: "Nejprve potvrďte e-mailovou adresu. Nový potvrzovací odkaz si můžete poslat znovu."
    }, { status: 403 });
  }

  await vytvoritPrihlaseni(radekAktualni.id);
  return NextResponse.json({
    message: "Jste přihlášeni.",
    user: { id: radekAktualni.id, name: radekAktualni.name, firstName: radekAktualni.firstName, lastName: radekAktualni.lastName, email: radekAktualni.email, phone: radekAktualni.phone, role: radekAktualni.role, notifyNewOffers: Boolean(radekAktualni.notifyNewOffers) }
  });
}
