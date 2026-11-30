import { NextResponse } from "next/server";
import { ziskatPrihlasenehoUzivatele } from "@/lib/auth";
import { klicKlienta, chybaJson, omezitPokusy, overitStejnyPuvod, precistJson } from "@/lib/http";
import { poslatEmail } from "@/lib/mailer";
import { vytvoritRezervaci } from "@/lib/reservations";
import { ziskatZverejnenouNabidkuPodleId } from "@/lib/offers";
import { jePlatneDatum } from "@/lib/security";
import { dnesniDatumVPraze } from "@/lib/dates";
import { rozpisCenyPronajmu } from "@/lib/dates";
import { ziskatAdresuUzivatele } from "@/lib/profile";
import { firemniNastaveni } from "@/lib/site";
import { udajeRezervace } from "@/lib/validation";

export const runtime = "nodejs";

function zobrazitDatumEmailu(hodnotaAktualni: string) {
  const [rokAktualni, mesicAktualni, day] = hodnotaAktualni.split("-");
  return `${Number(day)}. ${Number(mesicAktualni)}. ${rokAktualni}`;
}

// Implementováno Codexem: uloží rezervaci jako čekající a informuje zákazníka i správce.
export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const uzivatelAktualni = await ziskatPrihlasenehoUzivatele();
  if (!uzivatelAktualni || uzivatelAktualni.role !== "customer") return chybaJson("Pro rezervaci se přihlaste.", 401);
  if (!(await omezitPokusy("reservation:" + uzivatelAktualni.id + ":" + klicKlienta(pozadavekAktualni), 12, 60 * 60 * 1000))) {
    return chybaJson("Zkuste rezervaci odeslat později.", 429);
  }

  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = udajeRezervace.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Zkontrolujte údaje rezervace.");
  const { offerId: identifikatorNabidky, addressId: identifikatorAdresy, startsOn: zacatekDne, endsOn: koncovyDen, extraKm: kilometryNavic, message: zpravaAktualni } = parsed.data;
  let adresaDovozu = parsed.data.deliveryAddress;

  if (uzivatelAktualni.phone.length < 8) return chybaJson("Doplňte v účtu telefonní číslo.", 400);
  const today = dnesniDatumVPraze();
  if (!identifikatorNabidky || !jePlatneDatum(zacatekDne) || !jePlatneDatum(koncovyDen) || zacatekDne < today || koncovyDen < zacatekDne) {
    return chybaJson("Vyberte platný termín rezervace.");
  }
  const nabidkaAktualni = await ziskatZverejnenouNabidkuPodleId(identifikatorNabidky);
  if (!nabidkaAktualni) return chybaJson("Položka už není v nabídce.", 409);
  if (nabidkaAktualni.type !== "rental") return chybaJson("Tato služba se poptává přes kontaktní formulář.", 400);
  if (identifikatorAdresy === "" && !adresaDovozu) {
    return chybaJson("Vyplňte adresu dovozu nebo zvolte osobní převzetí.");
  }
  if (!adresaDovozu && identifikatorAdresy && identifikatorAdresy !== "none") {
    const adresaAktualni = await ziskatAdresuUzivatele(uzivatelAktualni.id, identifikatorAdresy);
    if (!adresaAktualni) return chybaJson("Vybraná adresa už není dostupná.");
    adresaDovozu = [adresaAktualni.street, adresaAktualni.city, adresaAktualni.postalCode].join(", ");
  }
  if (kilometryNavic > 0 && !adresaDovozu) return chybaJson("Kilometry navíc lze zadat jen při objednání dovozu na konkrétní adresu.");
  if (adresaDovozu.length > 180) return chybaJson("Adresa dovozu je příliš dlouhá.");

  const kilometryDopravy = adresaDovozu ? kilometryNavic : 0;
  const vysledekAktualni = await vytvoritRezervaci({ userId: uzivatelAktualni.id, offerId: identifikatorNabidky, startsOn: zacatekDne, endsOn: koncovyDen, extraKm: kilometryDopravy, deliveryAddress: adresaDovozu, message: zpravaAktualni });
  if ("error" in vysledekAktualni && vysledekAktualni.error) return chybaJson(vysledekAktualni.error, 409);
  const reservation = vysledekAktualni.reservation;
  if (!reservation) return chybaJson("Rezervaci se nepodařilo uložit.", 500);

  const money = (amount: number) => amount.toLocaleString("cs-CZ") + " Kč";
  const breakdown = nabidkaAktualni.pricingMode === "fixed" ? rozpisCenyPronajmu(zacatekDne, koncovyDen, nabidkaAktualni, nabidkaAktualni.isTrailer) : null;
  const radkyCeniku = breakdown ? [
    `Pracovní dny · ${breakdown.weekdayDays} × ${money(nabidkaAktualni.weekdayPriceCzk || 0)}: ${money(breakdown.weekdayTotalCzk)}`,
    `Víkendy · ${breakdown.weekendDays} × ${money(nabidkaAktualni.weekendPriceCzk || 0)}: ${money(breakdown.weekendTotalCzk)}`,
    `Sváteční dny · ${breakdown.holidayDays} × ${money(nabidkaAktualni.holidayPriceCzk || 0)}: ${money(breakdown.holidayTotalCzk)}`,
    ...(breakdown.discountPercent ? [`Sleva za vícedenní pronájem vozíku · ${breakdown.discountPercent} %: −${money(breakdown.discountCzk)}`] : []),
    `Pronájem celkem: ${money(breakdown.totalCzk)}`
  ] : ["Cena pronájmu: individuálně podle domluvy" ];
  const cenaDopravyKc = adresaDovozu ? kilometryNavic * nabidkaAktualni.extraKmRateCzk : 0;
  const common = [
    "Položka: " + reservation.offerTitle,
    "Termín: " + zobrazitDatumEmailu(zacatekDne) + (zacatekDne === koncovyDen ? "" : " až " + zobrazitDatumEmailu(koncovyDen)),
    ...radkyCeniku,
    ...(nabidkaAktualni.priceNote ? ["Poznámka k ceně: " + nabidkaAktualni.priceNote] : []),
    ...(adresaDovozu ? [
      "Dovoz z Děčína do Děčína zdarma",
      `Kilometry mimo Děčín: ${kilometryNavic} × ${money(nabidkaAktualni.extraKmRateCzk)}/km · ${money(cenaDopravyKc)}`,
      "Adresa dovozu: " + adresaDovozu
    ] : ["Převzetí: osobně, bez dovozu"]),
    reservation.totalCzk == null
      ? "Celková cena: správce potvrdí při vyřízení žádosti."
      : "Předběžná cena celkem: " + money(reservation.totalCzk) + " · konečnou cenu potvrdí správce.",
    "Telefon: " + uzivatelAktualni.phone,
    "Poznámka: " + (zpravaAktualni || "Bez poznámky"),
    "Stav: čeká na schválení"
  ].join("\n");

  const results = await Promise.allSettled([
    poslatEmail({
      to: uzivatelAktualni.email,
      subject: "Rezervace byla odeslána | MS-rent",
      text: "Dobrý den,\n\nvaše žádost byla odeslána a čeká na schválení. Správce ověří dostupnost a ozve se s konečnou cenou a podmínkami. Odeslaná žádost sama o sobě ještě není potvrzenou rezervací.\n\n" + common
    }),
    poslatEmail({
      to: process.env.CONTACT_TO_EMAIL || firemniNastaveni.email,
      subject: "Nová rezervace MS-rent",
      text: "Nová žádost o rezervaci čeká na vyřízení.\n\n" + common + "\nE-mail zákazníka: " + uzivatelAktualni.email
    })
  ]);
  const emailOdeslan = results.every((vysledekAktualni) => vysledekAktualni.status === "fulfilled" && vysledekAktualni.value);

  return NextResponse.json({
    message: emailOdeslan
      ? "Rezervace byla odeslána a čeká na schválení."
      : "Rezervace byla odeslána a čeká na schválení, ale e-mailové potvrzení se nepodařilo odeslat.",
    emailSent: emailOdeslan,
    reservation
  }, { status: 201 });
}
