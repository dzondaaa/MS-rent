import { NextResponse } from "next/server";
import { z } from "zod";
import { chybaJson, precistJson, povolitZmenuSpravce, overitStejnyPuvod } from "@/lib/http";
import { smazatSluzbuKontaktu, upravitSluzbuKontaktu } from "@/lib/contact-services";

export const runtime = "nodejs";

const vstupUpravy = z.object({
  serviceName: z.string().trim().min(2).max(100),
  serviceType: z.enum(["rental", "delivery", "work", "general"]),
  active: z.boolean()
});

type KontextSluzby = { params: Promise<{ id: string }> };

export async function PATCH(pozadavekAktualni: Request, kontextAktualni: KontextSluzby) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const pristupAktualni = await povolitZmenuSpravce(pozadavekAktualni, { scope: "kontaktni-sluzby", limit: 40, windowMs: 60 * 1000 });
  if (pristupAktualni.status !== 200) return chybaJson(pristupAktualni.status === 429 ? "Správcovské požadavky jsou příliš časté." : "Přístup je povolený jen správci.", pristupAktualni.status);
  const { id } = await kontextAktualni.params;
  if (!/^[a-f0-9-]{36}$/i.test(id)) return chybaJson("Služba nebyla nalezena.", 404);
  const parsed = vstupUpravy.safeParse(await precistJson(pozadavekAktualni));
  if (!parsed.success) return chybaJson("Zkontrolujte název, typ a viditelnost služby.");
  const upraveno = await upravitSluzbuKontaktu(id, parsed.data.serviceName, parsed.data.serviceType, parsed.data.active);
  if (upraveno === "missing") return chybaJson("Služba nebyla nalezena.", 404);
  if (upraveno === "duplicate") return chybaJson("Jiná služba už tento název používá.", 409);
  return NextResponse.json({ message: "Služba byla upravena." });
}

export async function DELETE(pozadavekAktualni: Request, kontextAktualni: KontextSluzby) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const pristupAktualni = await povolitZmenuSpravce(pozadavekAktualni, { scope: "kontaktni-sluzby", limit: 40, windowMs: 60 * 1000 });
  if (pristupAktualni.status !== 200) return chybaJson(pristupAktualni.status === 429 ? "Správcovské požadavky jsou příliš časté." : "Přístup je povolený jen správci.", pristupAktualni.status);
  const { id } = await kontextAktualni.params;
  if (!/^[a-f0-9-]{36}$/i.test(id)) return chybaJson("Služba nebyla nalezena.", 404);
  const smazano = await smazatSluzbuKontaktu(id);
  return smazano ? NextResponse.json({ message: "Služba byla odstraněna." }) : chybaJson("Služba nebyla nalezena.", 404);
}
