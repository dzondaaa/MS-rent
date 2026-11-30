import { NextResponse } from "next/server";
import { ulozitPoptavku } from "@/lib/reservations";
import { klicKlienta, chybaJson, omezitPokusy, overitStejnyPuvod, precistJson } from "@/lib/http";
import { poslatEmail } from "@/lib/mailer";
import { firemniNastaveni } from "@/lib/site";
import { udajeKontaktniPoptavky } from "@/lib/validation";
import { seznamAktivnichSluzebKontaktu } from "@/lib/contact-services";

export const runtime = "nodejs";

// Implementováno Codexem: uloží poptávku a pošle e-mailové upozornění správci.
export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  if (!(await omezitPokusy("contact:" + klicKlienta(pozadavekAktualni), 8, 60 * 60 * 1000))) {
    return chybaJson("Příliš mnoho zpráv. Zkuste to později.", 429);
  }

  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = udajeKontaktniPoptavky.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Zkontrolujte vyplněná pole.");

  const { name: jmenoAktualni, email: emailAktualni, phone: telefonAktualni, service, area, obstacles, access, requestedTerm, quantity, deliveryLocation, customAnswers, message: zpravaAktualni, website } = parsed.data;

  if (website) return NextResponse.json({ message: "Zpráva byla odeslána." });

  const seznamSluzeb = await seznamAktivnichSluzebKontaktu();
  const vybranaSluzba = seznamSluzeb.find((polozka) => polozka.serviceName === service);
  const odpovediDoplnujicichOtazek: string[] = [];
  if (Object.keys(customAnswers).length > 12) return chybaJson("Formulář obsahuje příliš mnoho doplňujících odpovědí.");
  for (const otazka of vybranaSluzba?.questions || []) {
    const odpoved = customAnswers[otazka.id];
    const textOdpovedi = typeof odpoved === "string" ? odpoved.trim() : "";
    const jeZaskrtnuto = odpoved === true;
    if (otazka.required && (otazka.type === "checkbox" ? !jeZaskrtnuto : !textOdpovedi)) {
      return chybaJson(`Vyplňte prosím pole „${otazka.text}“.`);
    }
    if (!textOdpovedi && !jeZaskrtnuto) continue;
    if (otazka.type === "select" && !otazka.options.includes(textOdpovedi)) return chybaJson(`Zkontrolujte odpověď u pole „${otazka.text}“.`);
    if (otazka.type === "number" && textOdpovedi && !Number.isFinite(Number(textOdpovedi))) return chybaJson(`Zkontrolujte číselnou odpověď u pole „${otazka.text}“.`);
    if (otazka.type === "date" && textOdpovedi) {
      const datumOdpovedi = new Date(`${textOdpovedi}T00:00:00.000Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(textOdpovedi) || Number.isNaN(datumOdpovedi.getTime()) || datumOdpovedi.toISOString().slice(0, 10) !== textOdpovedi) {
        return chybaJson(`Zkontrolujte datum u pole „${otazka.text}“.`);
      }
    }
    odpovediDoplnujicichOtazek.push(`${otazka.text}: ${otazka.type === "checkbox" ? (jeZaskrtnuto ? "Ano" : "Ne") : textOdpovedi}`);
  }

  const zpravaVCestine = [
    zpravaAktualni,
    area ? "Velikost plochy: " + area : "",
    obstacles ? "Překážky: " + obstacles : "",
    access ? "Přístup: " + access : "",
    requestedTerm ? "Požadovaný termín: " + requestedTerm : "",
    quantity ? "Materiál a množství: " + quantity : "",
    deliveryLocation ? "Místo doručení: " + deliveryLocation : "",
    odpovediDoplnujicichOtazek.length ? "Doplňující údaje:\n" + odpovediDoplnujicichOtazek.join("\n") : ""
  ].filter(Boolean).join("\n\n");
  if (zpravaVCestine.length > 2000) {
    return chybaJson("Zpráva včetně podrobností práce je příliš dlouhá. Zkraťte ji prosím.");
  }
  await ulozitPoptavku({ name: jmenoAktualni, email: emailAktualni, phone: telefonAktualni, service, message: zpravaVCestine });

  let emailOdeslan = false;
  try {
    emailOdeslan = await poslatEmail({
      to: process.env.CONTACT_TO_EMAIL || firemniNastaveni.email,
      subject: "Nová poptávka MS-rent",
      text: [
        "Jméno: " + jmenoAktualni,
        "E-mail: " + emailAktualni,
        "Telefon: " + (telefonAktualni || "Neuveden"),
        "Služba: " + (service || "Neuvedena"),
        "",
        "Zpráva:",
        zpravaVCestine
      ].join("\n")
    });
  } catch {
    emailOdeslan = false;
  }

  return NextResponse.json({
    message: emailOdeslan
      ? "Děkujeme. Poptávka byla odeslána."
      : "Poptávka je uložená. E-mailové upozornění se nepodařilo odeslat.",
    emailSent: emailOdeslan
  });
}
