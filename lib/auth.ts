import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { spustitDotaz, nacistRadek } from "@/lib/db";
import { splnujeHesloPravidla } from "@/lib/password-policy";
import { zahashovatHeslo, jePlatnyEmail, vytvoritToken, sjednotitEmail, vytvoritOtiskTokenu } from "@/lib/security";

const COOKIE_NAME = "ms_rent_session";
const SESSION_DAYS = 7;

export type AktualniUzivatel = {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: "customer" | "admin";
  notifyNewOffers: boolean;
};

export async function ziskatPrihlasenehoUzivatele(): Promise<AktualniUzivatel | null> {
  const jar = await cookies();
  const tokenAktualni = jar.get(COOKIE_NAME)?.value;
  if (!tokenAktualni) return null;

  const radekAktualni = await nacistRadek<AktualniUzivatel>(
      "SELECT users.id, users.name, users.first_name AS firstName, users.last_name AS lastName, " +
        "users.email, users.phone, users.role, " +
        "users.notify_new_offers AS notifyNewOffers " +
        "FROM sessions JOIN users ON users.id = sessions.user_id " +
        "WHERE sessions.token_hash = ? AND sessions.expires_at > ? AND users.deleted_at IS NULL",
      [vytvoritOtiskTokenu(tokenAktualni), new Date().toISOString()]
    );

  return radekAktualni ? { ...radekAktualni, notifyNewOffers: Boolean(radekAktualni.notifyNewOffers) } : null;
}

// Implementováno Codexem: do cookie posílá náhodný token, do databáze ukládá jen jeho hash.
export async function vytvoritPrihlaseni(identifikatorUzivatele: string) {
  const jar = await cookies();
  const tokenAktualni = randomUUID() + randomUUID();
  const platnostDo = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();

  await spustitDotaz("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)", [vytvoritOtiskTokenu(tokenAktualni), identifikatorUzivatele, platnostDo]);

  jar.set(COOKIE_NAME, tokenAktualni, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(platnostDo)
  });
}

export async function ukoncitPrihlaseni() {
  const jar = await cookies();
  const tokenAktualni = jar.get(COOKIE_NAME)?.value;
  if (tokenAktualni) await spustitDotaz("DELETE FROM sessions WHERE token_hash = ?", [vytvoritOtiskTokenu(tokenAktualni)]);
  jar.set(COOKIE_NAME, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}

// Implementováno Codexem: první přihlášení založí správce z údajů v .env.local.
export async function zajistitUcetSpravce() {
  const emailAktualni = sjednotitEmail(process.env.MS_RENT_ADMIN_EMAIL || "");
  const hesloAktualni = process.env.MS_RENT_ADMIN_PASSWORD || "";
  if (!emailAktualni || !splnujeHesloPravidla(hesloAktualni) || !jePlatnyEmail(emailAktualni)) return false;

  const existujiciSpravce = await nacistRadek("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
  if (existujiciSpravce) return true;

  await spustitDotaz(
      "INSERT INTO users (id, name, first_name, last_name, email, email_verified_at, password_hash, role, unsubscribe_token) " +
        "VALUES (?, 'Správce', 'Správce', '', ?, CURRENT_TIMESTAMP, ?, 'admin', ?)",
      [randomUUID(), emailAktualni, await zahashovatHeslo(hesloAktualni), vytvoritToken()]
    );
  return true;
}
