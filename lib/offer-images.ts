import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { overitCestuKObrazku } from "@/lib/public-image";

const MAX_POCET_FOTEK = 8;
const MAX_VELIKOST_FOTKY = 5 * 1024 * 1024;
const MAX_CELKOVA_VELIKOST = 12 * 1024 * 1024;

async function ulozitFotkuJakoWebp(fotka: File) {
  if (fotka.size < 1 || fotka.size > MAX_VELIKOST_FOTKY) return null;
  const obsah = Buffer.from(await fotka.arrayBuffer());
  let typObsahu = "";
  if (obsah.length >= 8 && obsah.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    typObsahu = "image/png";
  } else if (obsah.length >= 3 && obsah[0] === 255 && obsah[1] === 216 && obsah[2] === 255) {
    typObsahu = "image/jpeg";
  } else if (obsah.length >= 12 && obsah.toString("ascii", 0, 4) === "RIFF" && obsah.toString("ascii", 8, 12) === "WEBP") {
    typObsahu = "image/webp";
  }
  if (!typObsahu || fotka.type !== typObsahu) return null;

  let webp: Buffer;
  try {
    webp = await sharp(obsah, { limitInputPixels: 25_000_000, failOn: "error" })
      .rotate()
      .resize({ width: 2400, height: 1800, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 })
      .toBuffer();
  } catch {
    return null;
  }

  const slozka = join(process.cwd(), "public", "uploads");
  await mkdir(slozka, { recursive: true });
  const nazev = randomUUID() + ".webp";
  await writeFile(join(slozka, nazev), webp, { flag: "wx" });
  return "/uploads/" + nazev;
}

export async function zpracovatFotkyNabidky(formular: FormData, vyzadovatAlesponJednu = false) {
  const zadaneCesty = String(formular.get("cestyFotografii") || "")
    .split(/\r?\n/)
    .map((cesta) => cesta.trim())
    .filter(Boolean);
  const soubory = formular.getAll("fotky").filter((hodnota): hodnota is File => hodnota instanceof File && hodnota.size > 0);
  const urlBlobu = formular.getAll("blobFotky").filter((hodnota): hodnota is string => typeof hodnota === "string" && hodnota.length > 0);

  if (zadaneCesty.length + urlBlobu.length + soubory.length > MAX_POCET_FOTEK) return { error: "Položka může mít nejvýše 8 fotografií." };
  if (urlBlobu.some((adresaAktualni) => {
    try {
      const adresa = new URL(adresaAktualni);
      return adresa.protocol !== "https:" || !adresa.hostname.endsWith(".public.blob.vercel-storage.com") || !adresa.pathname.startsWith("/nabidky/") || !adresa.pathname.endsWith(".webp") || Boolean(adresa.username || adresa.password);
    } catch {
      return true;
    }
  })) return { error: "Některá nahraná fotografie nemá platnou adresu." };
  if (soubory.some((fotka) => fotka.size > MAX_VELIKOST_FOTKY)) return { error: "Každá fotografie může mít nejvýše 5 MB." };
  if (soubory.reduce((celkem, fotka) => celkem + fotka.size, 0) > MAX_CELKOVA_VELIKOST) return { error: "Součet velikostí nahrávaných fotografií může mít nejvýše 12 MB." };
  if (process.env.VERCEL && soubory.length) return { error: "Na Vercelu musí fotografie projít přímým nahráním do Blob úložiště." };

  const cesty: string[] = [];
  cesty.push(...urlBlobu);
  for (const cesta of zadaneCesty) {
    const overena = await overitCestuKObrazku(cesta);
    if (!overena) return { error: "Některou z cest k fotografiím se nepodařilo najít ve složce public." };
    cesty.push(overena);
  }
  for (const fotka of soubory) {
    const cesta = await ulozitFotkuJakoWebp(fotka);
    if (!cesta) return { error: "Některou fotografii se nepodařilo zpracovat. Použijte JPG, PNG nebo WebP." };
    cesty.push(cesta);
  }
  if (cesty.length > MAX_POCET_FOTEK) return { error: "Položka může mít nejvýše 8 fotografií." };
  if (!cesty.length && vyzadovatAlesponJednu) return { error: "Přidejte alespoň jednu fotografii nebo zadejte cestu k fotografii." };
  return { cesty: cesty.length ? cesty : undefined };
}
