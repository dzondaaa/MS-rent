import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const PASSWORD_BYTES = 64;

export function jePlatnyEmail(hodnotaAktualni: string) {
  return hodnotaAktualni.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(hodnotaAktualni);
}

export function sjednotitEmail(hodnotaAktualni: string) {
  return hodnotaAktualni.trim().toLowerCase();
}

// Implementováno Codexem: heslo se ukládá jen jako scrypt hash s náhodnou solí.
export async function zahashovatHeslo(hesloAktualni: string) {
  const salt = randomBytes(16);
  const derived = (await scrypt(hesloAktualni, salt, PASSWORD_BYTES)) as Buffer;
  return "scrypt$" + salt.toString("base64url") + "$" + derived.toString("base64url");
}

// Implementováno Codexem: kontrola hesla proti uloženému hashi bez jeho odhalení.
export async function overitHeslo(hesloAktualni: string, encoded: string) {
  const [scheme, textSoli, textOtisku] = encoded.split("$");
  if (scheme !== "scrypt" || !textSoli || !textOtisku) return false;

  try {
    const salt = Buffer.from(textSoli, "base64url");
    const expected = Buffer.from(textOtisku, "base64url");
    if (salt.length !== 16 || expected.length !== PASSWORD_BYTES) return false;
    const actual = (await scrypt(hesloAktualni, salt, expected.length)) as Buffer;
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export function vytvoritToken() {
  return randomBytes(32).toString("base64url");
}

export function vytvoritOtiskTokenu(hodnotaAktualni: string) {
  return createHash("sha256").update(hodnotaAktualni).digest("hex");
}

export function vytvoritAdresuNabidky(hodnotaAktualni: string) {
  return hodnotaAktualni
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

export function jePlatneDatum(hodnotaAktualni: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(hodnotaAktualni)) return false;
  const datumAktualni = new Date(hodnotaAktualni + "T00:00:00.000Z");
  return Number.isFinite(datumAktualni.getTime()) && datumAktualni.toISOString().slice(0, 10) === hodnotaAktualni;
}
