import { NextResponse } from "next/server";
import { povolitZmenuSpravce, overitStejnyPuvod, chybaJson, precistJson } from "@/lib/http";
import { ziskatObjednavkuSpravce, zaznamenatPlatbuObjednavky } from "@/lib/profile";
import { poslatEmail } from "@/lib/mailer";
import { udajePlatby } from "@/lib/validation";

export const runtime = "nodejs";

// Implementováno Codexem: po záznamu platby odešle zákazníkovi potvrzení e-mailem.
const popiskyMetod: Record<string, string> = {
  cash: "hotově",
  transfer: "bankovním převodem",
  card: "kartou",
  other: "jiným způsobem"
};

export async function POST(pozadavekAktualni: Request, context: { params: Promise<{ id: string }> }) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const access = await povolitZmenuSpravce(pozadavekAktualni, { scope: "platby", limit: 20, windowMs: 60 * 1000 });
  if (access.status !== 200) return chybaJson(access.status === 429 ? "Správcovské požadavky jsou příliš časté." : "Přístup je povolený jen správci.", access.status);
  const { id: identifikatorAktualni } = await context.params;
  const purchase = await ziskatObjednavkuSpravce(identifikatorAktualni);
  if (!purchase) return chybaJson("Objednávka už neexistuje.", 404);

  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = udajePlatby.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Zkontrolujte cenu, přijatou platbu a způsob platby.");
  const { totalCzk: celkemKc, amountCzk: castkaKc, method: zpusobAktualni, reference } = parsed.data;
  if (castkaKc > celkemKc) return chybaJson("Zadejte platbu nejvýše do celkové ceny.");
  if (purchase.paidCzk + castkaKc > celkemKc) {
    return chybaJson("Součet zapsaných plateb by byl vyšší než celková cena.");
  }

  const saved = await zaznamenatPlatbuObjednavky({
    purchaseId: identifikatorAktualni,
    totalCzk: celkemKc,
    amountCzk: castkaKc,
    method: zpusobAktualni as "cash" | "transfer" | "card" | "other",
    reference
  });
  if (!saved) return chybaJson("Platbu se nepodařilo zapsat.", 500);

  let emailOdeslan = false;
  try {
    emailOdeslan = await poslatEmail({
      to: purchase.customerEmail,
      subject: "Zaznamenali jsme platbu | MS-rent",
      text: [
        "U rezervace " + purchase.reference + " jsme zaznamenali platbu " + castkaKc.toLocaleString("cs-CZ") + " Kč " + popiskyMetod[zpusobAktualni] + ".",
        "Celková cena: " + celkemKc.toLocaleString("cs-CZ") + " Kč.",
        "",
        "Položka: " + purchase.offerTitle
      ].join("\n")
    });
  } catch {
    emailOdeslan = false;
  }
  return NextResponse.json({
    message: emailOdeslan ? "Platba byla uložena a zákazník dostal e-mail." : "Platba byla uložena.",
    purchase: await ziskatObjednavkuSpravce(identifikatorAktualni),
    emailSent: emailOdeslan
  }, { status: 201 });
}
