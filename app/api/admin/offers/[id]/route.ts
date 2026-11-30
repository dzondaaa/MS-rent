import { NextResponse } from "next/server";
import { povolitZmenuSpravce, overitStejnyPuvod, chybaJson, ocistitVstup, precistFormularovaData } from "@/lib/http";
import { smazatNabidku, ziskatNabidkuSpravce, upravitNabidku } from "@/lib/offers";
import { odeslatUpozorneniNaNabidku } from "@/lib/mailer";
import { zpracovatFotkyNabidky } from "@/lib/offer-images";
import { udajeNabidky } from "@/lib/validation";

export const runtime = "nodejs";

export async function PATCH(pozadavekAktualni: Request, context: { params: Promise<{ id: string }> }) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const access = await povolitZmenuSpravce(pozadavekAktualni, { scope: "nabidky", limit: 20, windowMs: 60 * 1000 });
  if (access.status !== 200) return chybaJson(access.status === 429 ? "Správcovské požadavky jsou příliš časté." : "Přístup je povolený jen správci.", access.status);
  const { id: identifikatorAktualni } = await context.params;
  const current = await ziskatNabidkuSpravce(identifikatorAktualni);
  if (!current) return chybaJson("Položka už neexistuje.", 404);

  const formularAktualni = await precistFormularovaData(pozadavekAktualni, 14 * 1024 * 1024);
  if (!formularAktualni) return chybaJson("Formulář je příliš velký nebo se ho nepodařilo přečíst.", 413);
  const parsed = udajeNabidky.safeParse({
    title: ocistitVstup(formularAktualni.get("title")),
    category: ocistitVstup(formularAktualni.get("category")),
    type: ocistitVstup(formularAktualni.get("type")),
    pricingMode: ocistitVstup(formularAktualni.get("pricingMode")),
    description: ocistitVstup(formularAktualni.get("description")),
    priceNote: ocistitVstup(formularAktualni.get("priceNote")),
    isTrailer: ocistitVstup(formularAktualni.get("isTrailer")),
    extraKmRateCzk: ocistitVstup(formularAktualni.get("extraKmRateCzk")),
    weekdayPriceCzk: ocistitVstup(formularAktualni.get("weekdayPriceCzk")),
    weekendPriceCzk: ocistitVstup(formularAktualni.get("weekendPriceCzk")),
    holidayPriceCzk: ocistitVstup(formularAktualni.get("holidayPriceCzk")),
    isPublished: ocistitVstup(formularAktualni.get("isPublished"))
  });
  if (!parsed.success) return chybaJson("Zkontrolujte název, typ, kategorii, popis a nastavení ceny.");
  const { title, category: kategorieAktualni, type: typAktualni, pricingMode: cenovyRezim, description, priceNote: poznamkaKCene, extraKmRateCzk: sazbaZaKilometrNavic, weekdayPriceCzk: cenaPracovnihoDne, weekendPriceCzk: cenaVikendu, holidayPriceCzk: cenaSvatku, isTrailer: jeVozik, isPublished: jeZverejnena } = parsed.data;
  if (typAktualni === "rental" && cenovyRezim === "fixed" && [cenaPracovnihoDne, cenaVikendu, cenaSvatku].some((price) => price == null)) {
    return chybaJson("U pevné ceny vyplňte pracovní den, víkend i státní svátek, nebo zvolte individuální cenu.");
  }
  if (typAktualni === "rental" && jeVozik && cenovyRezim !== "fixed") return chybaJson("U vozíku se slevou nastavte pevné denní ceny.");
  const galerie = await zpracovatFotkyNabidky(formularAktualni);
  if (galerie.error) return chybaJson(galerie.error);
  const cestyFotografii = galerie.cesty || undefined;

  const nabidkaAktualni = await upravitNabidku(identifikatorAktualni, {
    title, category: kategorieAktualni, type: typAktualni, pricingMode: typAktualni === "rental" ? cenovyRezim : "negotiated", description, priceNote: poznamkaKCene, extraKmRateCzk: sazbaZaKilometrNavic,
    weekdayPriceCzk: typAktualni === "rental" && cenovyRezim === "fixed" ? cenaPracovnihoDne : null,
    weekendPriceCzk: typAktualni === "rental" && cenovyRezim === "fixed" ? cenaVikendu : null,
    holidayPriceCzk: typAktualni === "rental" && cenovyRezim === "fixed" ? cenaSvatku : null,
    imagePath: cestyFotografii?.[0], galleryPaths: cestyFotografii, isTrailer: typAktualni === "rental" && jeVozik, isPublished: jeZverejnena
  });
  const notifications = !current.isPublished && jeZverejnena ? await odeslatUpozorneniNaNabidku(identifikatorAktualni) : null;
  return NextResponse.json({ message: "Položka byla upravena.", offer: nabidkaAktualni, notifications });
}

export async function DELETE(pozadavekAktualni: Request, context: { params: Promise<{ id: string }> }) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const access = await povolitZmenuSpravce(pozadavekAktualni, { scope: "nabidky", limit: 20, windowMs: 60 * 1000 });
  if (access.status !== 200) return chybaJson(access.status === 429 ? "Správcovské požadavky jsou příliš časté." : "Přístup je povolený jen správci.", access.status);
  const { id: identifikatorAktualni } = await context.params;
  if (!(await smazatNabidku(identifikatorAktualni))) return chybaJson("Položka už neexistuje.", 404);
  return NextResponse.json({ message: "Položka byla smazána." });
}
