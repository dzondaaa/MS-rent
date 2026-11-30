import { NextResponse } from "next/server";
import { z } from "zod";
import { chybaJson, precistJson, povolitZmenuSpravce, overitStejnyPuvod } from "@/lib/http";
import { ulozitOtazkySluzby } from "@/lib/contact-services";

export const runtime = "nodejs";

const vstupOtazek = z.object({
  otazky: z.array(z.object({
    id: z.string().uuid(),
    text: z.string().trim().min(2).max(120),
    type: z.enum(["text", "textarea", "number", "date", "select", "checkbox"]),
    required: z.boolean(),
    options: z.array(z.string().trim().min(1).max(80)).max(20)
  })).max(12)
}).superRefine(({ otazky }, kontext) => {
  const identifikatory = new Set<string>();
  otazky.forEach((otazka, index) => {
    if (identifikatory.has(otazka.id)) kontext.addIssue({ code: "custom", path: ["otazky", index, "id"], message: "Otázka se opakuje." });
    identifikatory.add(otazka.id);
    if (otazka.type === "select" && otazka.options.length < 2) {
      kontext.addIssue({ code: "custom", path: ["otazky", index, "options"], message: "Výběr musí mít alespoň dvě možnosti." });
    }
  });
});

type KontextSluzby = { params: Promise<{ id: string }> };

export async function PUT(pozadavekAktualni: Request, kontextAktualni: KontextSluzby) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const pristupAktualni = await povolitZmenuSpravce(pozadavekAktualni, { scope: "kontaktni-sluzby", limit: 40, windowMs: 60 * 1000 });
  if (pristupAktualni.status !== 200) return chybaJson(pristupAktualni.status === 429 ? "Správcovské požadavky jsou příliš časté." : "Přístup je povolený jen správci.", pristupAktualni.status);
  const { id } = await kontextAktualni.params;
  if (!/^[a-f0-9-]{36}$/i.test(id)) return chybaJson("Služba nebyla nalezena.", 404);
  const parsed = vstupOtazek.safeParse(await precistJson(pozadavekAktualni));
  if (!parsed.success) return chybaJson("Zkontrolujte otázky. Výběrové otázky musí mít alespoň dvě možnosti.");
  const otazky = parsed.data.otazky.map((otazka) => ({
    ...otazka,
    options: otazka.type === "select" ? [...new Set(otazka.options.map((moznost) => moznost.trim()).filter(Boolean))] : []
  }));
  if (otazky.some((otazka) => otazka.type === "select" && otazka.options.length < 2)) return chybaJson("Výběrové otázky musí mít alespoň dvě různé možnosti.");
  const ulozeno = await ulozitOtazkySluzby(id, otazky);
  if (!ulozeno) return chybaJson("Služba nebyla nalezena.", 404);
  return NextResponse.json({ message: "Otázky služby byly uloženy." });
}
