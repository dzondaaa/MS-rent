import { NextResponse } from "next/server";
import { povolitZmenuSpravce, overitStejnyPuvod, chybaJson, precistJson } from "@/lib/http";
import { poslatEmail } from "@/lib/mailer";
import { ziskatRezervaci, StavRezervace, zmenitStavRezervace } from "@/lib/reservations";
import { udajeZmenyStavuRezervace } from "@/lib/validation";

export const runtime = "nodejs";

const predmetyEmailu: Record<StavRezervace, string> = {
  pending: "Rezervace čeká na potvrzení | MS-rent",
  confirmed: "Rezervace byla přijata | MS-rent",
  declined: "Rezervace nebyla přijata | MS-rent",
  completed: "Rezervace byla dokončena | MS-rent"
};

const textyEmailu: Record<StavRezervace, string> = {
  pending: "Vaši žádost o rezervaci jsme přijali. Čeká na ověření dostupnosti.",
  confirmed: "Rezervace byla přijata. Potvrzujeme vám požadovaný termín.",
  declined: "Rezervaci bohužel nemůžeme potvrdit. Ozvěte se nám prosím, pokud chcete domluvit jiný termín.",
  completed: "Rezervace byla dokončena. Děkujeme, že jste využili služby MS-rent."
};

function zobrazitDatumEmailu(hodnotaAktualni: string) {
  const [rokAktualni, mesicAktualni, day] = hodnotaAktualni.split("-");
  return `${Number(day)}. ${Number(mesicAktualni)}. ${rokAktualni}`;
}

// Implementováno Codexem: po změně stavu rezervace pošle zákazníkovi potvrzovací e-mail.
export async function PATCH(pozadavekAktualni: Request, context: { params: Promise<{ id: string }> }) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const access = await povolitZmenuSpravce(pozadavekAktualni, { scope: "rezervace", limit: 30, windowMs: 60 * 1000 });
  if (access.status !== 200) return chybaJson(access.status === 429 ? "Správcovské požadavky jsou příliš časté." : "Přístup je povolený jen správci.", access.status);
  const { id: identifikatorAktualni } = await context.params;
  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = udajeZmenyStavuRezervace.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Zkontrolujte stav a interní poznámku.");
  const { status: stavAktualni, adminNote: poznamkaSpravce } = parsed.data;

  const current = await ziskatRezervaci(identifikatorAktualni);
  if (!current) return chybaJson("Rezervace už neexistuje.", 404);
  const reservation = await zmenitStavRezervace(identifikatorAktualni, stavAktualni, poznamkaSpravce);
  if (!reservation) return chybaJson("Stav se nepodařilo uložit.", 500);

  let emailOdeslan = false;
  if (current.status !== stavAktualni) {
    try {
      emailOdeslan = await poslatEmail({
        to: current.customerEmail,
        subject: predmetyEmailu[stavAktualni],
        text: [
          textyEmailu[stavAktualni],
          "",
          "Položka: " + current.offerTitle,
          "Termín: " + zobrazitDatumEmailu(current.startsOn) + (current.startsOn === current.endsOn ? "" : " až " + zobrazitDatumEmailu(current.endsOn)),
          stavAktualni === "confirmed" && current.totalCzk != null ? "Potvrzená cena: " + current.totalCzk.toLocaleString("cs-CZ") + " Kč." : "",
          stavAktualni === "confirmed" && current.extraKm > 0 ? "Odhad dopravy počítal s " + current.extraKm + " km mimo okres." : "",
          stavAktualni === "confirmed" ? "Potvrzení se vztahuje na uvedený termín. Podrobnosti předání a případné dopravy doladíme v odpovědi na tento e-mail." : ""
        ].join("\n")
      });
    } catch {
      emailOdeslan = false;
    }
  }

  return NextResponse.json({
    message: current.status === stavAktualni
      ? "Změny byly uloženy. Stav rezervace se nezměnil, proto zákazníkovi nepřišel nový e-mail."
      : emailOdeslan
        ? "Stav byl uložen a zákazník dostal e-mail."
        : "Stav byl uložen, ale e-mail zákazníkovi se nepodařilo odeslat.",
    reservation,
    emailSent: emailOdeslan
  });
}
