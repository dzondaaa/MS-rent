import { NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { ziskatPrihlasenehoUzivatele } from "@/lib/auth";
import { spustitDotaz, nacistRadek } from "@/lib/db";

let casDalsihoCisteniLimitu = 0;
const mistniLimityPozadavku = new Map<string, { count: number; expiresAt: number }>();

function povolitMistniPozadavek(klicAktualni: string, limitAktualni: number, delkaOknaMs: number, now: number) {
  const current = mistniLimityPozadavku.get(klicAktualni);
  if (current && current.expiresAt > now && current.count >= limitAktualni) return false;
  if (!current || current.expiresAt <= now) mistniLimityPozadavku.set(klicAktualni, { count: 1, expiresAt: now + delkaOknaMs });
  else mistniLimityPozadavku.set(klicAktualni, { count: current.count + 1, expiresAt: current.expiresAt });
  if (mistniLimityPozadavku.size > 4096) {
    for (const [ulozenyKlic, item] of mistniLimityPozadavku) {
      if (item.expiresAt <= now || mistniLimityPozadavku.size > 3072) mistniLimityPozadavku.delete(ulozenyKlic);
      if (mistniLimityPozadavku.size <= 3072) break;
    }
  }
  return true;
}

export function chybaJson(zpravaAktualni: string, stavAktualni = 400) {
  return NextResponse.json({ message: zpravaAktualni }, { status: stavAktualni });
}

export function ocistitVstup(hodnotaAktualni: unknown) {
  return typeof hodnotaAktualni === "string" ? hodnotaAktualni.trim() : "";
}

export function overitStejnyPuvod(pozadavekAktualni: Request) {
  const origin = pozadavekAktualni.headers.get("origin");
  const host = pozadavekAktualni.headers.get("host");
  if (!origin || !host) return false;

  try {
    const parsed = new URL(origin);
    return parsed.host.toLowerCase() === host.toLowerCase() &&
      (process.env.NODE_ENV !== "production" || parsed.protocol === "https:");
  } catch {
    return false;
  }
}

export function klicKlienta(pozadavekAktualni: Request) {
  const skutecnaIp = pozadavekAktualni.headers.get("x-real-ip")?.trim() || "";
  const forwarded = pozadavekAktualni.headers.get("x-forwarded-for")?.split(",").map((hodnotaAktualni) => hodnotaAktualni.trim()).filter((hodnotaAktualni) => isIP(hodnotaAktualni)).at(-1);
  const adresaAktualni = isIP(skutecnaIp) ? skutecnaIp : forwarded || "local";
  return otiskLimitu(adresaAktualni);
}

export function otiskLimitu(hodnotaAktualni: string) {
  const secret = process.env.RATE_LIMIT_SECRET || process.env.DB_PASSWORD;
  if (!secret) throw new Error("Pro ochranu limitů chybí tajný klíč.");
  return createHmac("sha256", secret).update(hodnotaAktualni).digest("hex");
}

export async function precistJson(pozadavekAktualni: Request, maximumBajtu = 32 * 1024): Promise<unknown | null> {
  const typObsahu = pozadavekAktualni.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (typObsahu !== "application/json") return null;
  const teloPozadavku = await precistOmezenyObsah(pozadavekAktualni, maximumBajtu);
  if (!teloPozadavku) return null;
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(teloPozadavku)) as unknown;
  } catch {
    return null;
  }
}

export async function precistFormularovaData(pozadavekAktualni: Request, maximumBajtu = 6 * 1024 * 1024): Promise<FormData | null> {
  const typObsahu = pozadavekAktualni.headers.get("content-type") || "";
  if (!/^multipart\/form-data(?:;|$)/i.test(typObsahu)) return null;
  const teloPozadavku = await precistOmezenyObsah(pozadavekAktualni, maximumBajtu);
  if (!teloPozadavku) return null;
  try {
    return await new Request(pozadavekAktualni.url, {
      method: "POST",
      headers: { "content-type": typObsahu },
      body: teloPozadavku as BodyInit
    }).formData();
  } catch {
    return null;
  }
}

async function precistOmezenyObsah(pozadavekAktualni: Request, maximumBajtu: number) {
  const delkaObsahu = pozadavekAktualni.headers.get("content-length");
  if (delkaObsahu !== null) {
    const deklarovanaDelka = Number(delkaObsahu);
    if (!Number.isSafeInteger(deklarovanaDelka) || deklarovanaDelka < 0 || deklarovanaDelka > maximumBajtu) return null;
  }

  const reader = pozadavekAktualni.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let celkoveBajty = 0;
  try {
    while (true) {
      const { done: dokonceno, value: hodnotaAktualni } = await reader.read();
      if (dokonceno) break;
      celkoveBajty += hodnotaAktualni.byteLength;
      if (celkoveBajty > maximumBajtu) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(hodnotaAktualni);
    }
  } catch {
    return null;
  }

  const teloPozadavku = new Uint8Array(celkoveBajty);
  let offset = 0;
  for (const chunk of chunks) {
    teloPozadavku.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return teloPozadavku;
}

export async function omezitPokusy(klicAktualni: string, limitAktualni: number, delkaOknaMs: number) {
  const now = Date.now();
  if (!povolitMistniPozadavek(klicAktualni, limitAktualni, delkaOknaMs, now)) return false;
  if (now >= casDalsihoCisteniLimitu) {
    casDalsihoCisteniLimitu = now + 6 * 60 * 60 * 1000;
    await spustitDotaz("DELETE FROM rate_limits WHERE window_started_at < ?", [now - 24 * 60 * 60 * 1000]);
    await spustitDotaz("DELETE FROM sessions WHERE expires_at <= ?", [new Date(now).toISOString()]);
  }

  const zacatekPredchozihoOkna = now - delkaOknaMs;
  await spustitDotaz(
    "INSERT INTO rate_limits (bucket_key, count, window_started_at) VALUES (?, 1, ?) " +
      "ON DUPLICATE KEY UPDATE count = IF(window_started_at <= ?, 1, LEAST(count + 1, ?)), " +
      "window_started_at = IF(window_started_at <= ?, ?, window_started_at)",
    [klicAktualni, now, zacatekPredchozihoOkna, limitAktualni + 1, zacatekPredchozihoOkna, now]
  );
  const radekAktualni = await nacistRadek<{ count: number } & import("mysql2/promise").RowDataPacket>(
    "SELECT count FROM rate_limits WHERE bucket_key = ?", [klicAktualni]
  );
  return Number(radekAktualni?.count || 0) <= limitAktualni;
}

export async function omezitPokusyUctu(identifikatorUzivatele: string, scope: string, limitAktualni: number, delkaOknaMs: number) {
  return omezitPokusy("account:" + scope + ":" + identifikatorUzivatele, limitAktualni, delkaOknaMs);
}

export async function povolitZmenuSpravce(
  pozadavekAktualni: Request,
  options: { scope?: string; limit?: number; windowMs?: number } = {}
) {
  const klicIp = klicKlienta(pozadavekAktualni);
  if (!(await omezitPokusy("admin-ip:" + klicIp, 120, 60 * 1000))) return { user: null, status: 429 as const };
  const uzivatelAktualni = await vyzadovatSpravce();
  if (!uzivatelAktualni) return { user: null, status: 403 as const };
  if (!(await omezitPokusy("admin-user:" + uzivatelAktualni.id, 60, 60 * 1000))) return { user: null, status: 429 as const };
  if (options.scope && !(await omezitPokusy(
    "admin-scope:" + options.scope + ":" + uzivatelAktualni.id,
    options.limit || 60,
    options.windowMs || 60 * 1000
  ))) return { user: null, status: 429 as const };
  return { user: uzivatelAktualni, status: 200 as const };
}

export async function vyzadovatSpravce() {
  const uzivatelAktualni = await ziskatPrihlasenehoUzivatele();
  return uzivatelAktualni?.role === "admin" ? uzivatelAktualni : null;
}
