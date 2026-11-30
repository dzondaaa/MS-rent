import { NextResponse } from "next/server";
import { z } from "zod";
import { chybaJson, ocistitVstup, precistJson, povolitZmenuSpravce, overitStejnyPuvod } from "@/lib/http";
import { vytvoritSluzbuKontaktu } from "@/lib/contact-services";

export const runtime = "nodejs";

const vstupSluzby = z.object({
  serviceName: z.string().trim().min(2).max(100),
  serviceType: z.enum(["rental", "delivery", "work", "general"])
});

export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const pristupAktualni = await povolitZmenuSpravce(pozadavekAktualni, { scope: "kontaktni-sluzby", limit: 20, windowMs: 60 * 1000 });
  if (pristupAktualni.status !== 200) return chybaJson(pristupAktualni.status === 429 ? "Správcovské požadavky jsou příliš časté." : "Přístup je povolený jen správci.", pristupAktualni.status);
  const parsed = vstupSluzby.safeParse(await precistJson(pozadavekAktualni));
  if (!parsed.success) return chybaJson("Zadejte název služby a její typ.");
  const vytvoreno = await vytvoritSluzbuKontaktu(ocistitVstup(parsed.data.serviceName), parsed.data.serviceType);
  return NextResponse.json({ message: vytvoreno ? "Služba byla přidána." : "Služba s tímto názvem už existuje." }, { status: vytvoreno ? 201 : 409 });
}
