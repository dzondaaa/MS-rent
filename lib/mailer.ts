import nodemailer from "nodemailer";
import { spustitDotaz, nacistRadek, nacistRadky } from "@/lib/db";
import { firemniNastaveni } from "@/lib/site";

type ObsahEmailu = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

function vytvoritSpojeniSeSchrankou() {
  const host = process.env.SMTP_HOST;
  const uzivatelAktualni = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT || "465");
  if (!host || !uzivatelAktualni || !pass || !Number.isFinite(port)) return null;

  return nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
    auth: { user: uzivatelAktualni, pass }
  });
}

function zabezpecitHtml(hodnotaAktualni: string) {
  return hodnotaAktualni.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&#39;");
}

function ziskatZakladniAdresu() {
  const vychoziAdresa = new URL(firemniNastaveni.url).origin;
  try {
    const nastavenaAdresa = new URL(process.env.SITE_URL || vychoziAdresa);
    const lokalniAdresa = ["localhost", "127.0.0.1", "::1"].includes(nastavenaAdresa.hostname);
    if (process.env.NODE_ENV === "production" && (lokalniAdresa || nastavenaAdresa.protocol !== "https:")) return vychoziAdresa;
    return nastavenaAdresa.origin;
  } catch {
    return vychoziAdresa;
  }
}

function textSOdkazy(hodnotaAktualni: string) {
  return hodnotaAktualni.split(/(https?:\/\/[^\s]+)/g).map((part) => {
    if (!/^https?:\/\//i.test(part)) return zabezpecitHtml(part);
    return `<a href="${zabezpecitHtml(part)}" style="color:#d71924;text-decoration:underline;word-break:break-all">${zabezpecitHtml(part)}</a>`;
  }).join("");
}

function radekEmailu(hodnotaAktualni: string) {
  const colon = hodnotaAktualni.indexOf(": ");
  if (colon > 0 && colon < 100) {
    return `<tr><td valign="top" style="padding:7px 12px 7px 0;color:#686868;font-size:13px;line-height:1.5;white-space:nowrap">${zabezpecitHtml(hodnotaAktualni.slice(0, colon))}</td><td valign="top" style="padding:7px 0;color:#202020;font-size:14px;line-height:1.5">${textSOdkazy(hodnotaAktualni.slice(colon + 2))}</td></tr>`;
  }
  return `<tr><td colspan="2" style="padding:7px 0;color:#363636;font-size:14px;line-height:1.55">${textSOdkazy(hodnotaAktualni)}</td></tr>`;
}

function vytvoritHtmlEmail(mail: ObsahEmailu) {
  const title = zabezpecitHtml(mail.subject.replace(/\s*\|\s*MS-rent$/i, ""));
  const zakladniAdresa = ziskatZakladniAdresu();
  const adresaLoga = new URL("/assets/ms-profitech-email.png", zakladniAdresa).toString();
  const blocks = mail.text.split(/\n\s*\n/).filter(Boolean).map((block) => {
    const lines = block.split("\n").filter(Boolean);
    if (lines.length === 1 && !lines[0].includes(": ")) {
      return `<p style="margin:0 0 14px;color:#363636;font-size:15px;line-height:1.65">${textSOdkazy(lines[0])}</p>`;
    }
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;padding:10px 14px;background:#f7f7f7;border:1px solid #ebebeb;border-radius:6px"><tbody>${lines.map(radekEmailu).join("")}</tbody></table>`;
  }).join("");
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="margin:0;padding:24px 12px;background:#f1f2f3;font-family:Arial,Helvetica,sans-serif;color:#202020"><div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e1e1e1;border-radius:8px;overflow:hidden"><div style="height:5px;background:#e51f2a"></div><div style="padding:22px 30px 8px"><a href="${zabezpecitHtml(zakladniAdresa)}" style="display:inline-block;text-decoration:none"><img src="${zabezpecitHtml(adresaLoga)}" width="88" height="59" alt="MS ProfiTech" style="display:block;width:88px;height:auto;border:0"></a><div style="margin-top:8px;font-size:19px;font-weight:700;letter-spacing:.2px">MS-rent</div><div style="margin-top:4px;color:#777;font-size:12px">Děčín a okolí</div></div><div style="padding:12px 30px 20px"><h1 style="margin:0 0 20px;font-size:23px;line-height:1.3;font-weight:700;color:#202020">${title}</h1>${blocks}</div><div style="padding:15px 30px 20px;border-top:1px solid #e5e5e5;color:#777;font-size:12px;line-height:1.6">MS-rent · Děčín a okolí<br><a href="mailto:${zabezpecitHtml(firemniNastaveni.email)}" style="color:#555">${zabezpecitHtml(firemniNastaveni.email)}</a></div></div></body></html>`;
}

// Implementováno Codexem: odesílání provozních e-mailů přes SMTP z .env.local.
export async function poslatEmail(mail: ObsahEmailu) {
  const transport = vytvoritSpojeniSeSchrankou();
  const nastavenyOdesilatel = process.env.SMTP_FROM || process.env.SMTP_USER || "";
  const adresaOdesilatele = nastavenyOdesilatel.match(/<\s*([^<>\s]+@[^<>\s]+)\s*>/)?.[1]
    || nastavenyOdesilatel.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]
    || process.env.SMTP_USER;
  if (!transport || !adresaOdesilatele) return false;

  await transport.sendMail({ ...mail, from: { name: "MS-rent", address: adresaOdesilatele }, html: mail.html || vytvoritHtmlEmail(mail) });
  return true;
}

export function jeEmailNastaven() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

// Implementováno Codexem: fronta e-mailů pro uživatele se zapnutými oznámeními.
export async function odeslatUpozorneniNaNabidku(identifikatorNabidky?: string) {
  if (!jeEmailNastaven()) return { sent: 0, failed: 0, pending: 0, configured: false };

  const radkyAktualni = await nacistRadky<{
    id: string; email: string; unsubscribe_token: string; title: string; slug: string; description: string;
  }>(
      "SELECT offer_notifications.id, users.email, users.unsubscribe_token, " +
        "offers.title, offers.slug, offers.description " +
        "FROM offer_notifications " +
        "JOIN users ON users.id = offer_notifications.user_id " +
        "JOIN offers ON offers.id = offer_notifications.offer_id " +
        "WHERE offer_notifications.status IN ('pending', 'failed') AND users.notify_new_offers = 1 " +
        "AND users.email_verified_at IS NOT NULL AND users.deleted_at IS NULL " +
        "AND (? IS NULL OR offer_notifications.offer_id = ?) " +
        "ORDER BY offer_notifications.created_at ASC LIMIT 200",
      [identifikatorNabidky ?? null, identifikatorNabidky ?? null]
    );

  let sent = 0;
  let failed = 0;
  const zakladniAdresa = ziskatZakladniAdresu();

  for (const radekAktualni of radkyAktualni) {
    try {
      const mailed = await poslatEmail({
        to: radekAktualni.email,
        subject: "Nově v nabídce MS-rent: " + radekAktualni.title,
        text: [
          "Do nabídky MS-rent přibyla nová položka: " + radekAktualni.title + ".",
          "",
          radekAktualni.description,
          "",
          zakladniAdresa + "/nabidka/" + radekAktualni.slug,
          "",
          "Oznámení můžete vypnout zde: " + zakladniAdresa + "/odhlaseni?token=" + radekAktualni.unsubscribe_token
        ].join("\n")
      });
      if (!mailed) throw new Error("E-mail se nepodařilo odeslat.");
      await spustitDotaz(
        "UPDATE offer_notifications SET status = 'sent', attempts = attempts + 1, " +
          "last_error = '', sent_at = CURRENT_TIMESTAMP WHERE id = ?",
        [radekAktualni.id]
      );
      sent += 1;
    } catch (chybaAktualni) {
      await spustitDotaz(
        "UPDATE offer_notifications SET status = 'failed', attempts = attempts + 1, " +
          "last_error = ? WHERE id = ?",
        [chybaAktualni instanceof Error ? chybaAktualni.message.slice(0, 300) : "Chyba při odesílání", radekAktualni.id]
      );
      failed += 1;
    }
  }

  const pending = await nacistRadek<{ count: number }>("SELECT COUNT(*) AS count FROM offer_notifications WHERE status IN ('pending', 'failed')");
  return { sent, failed, pending: pending?.count ?? 0, configured: true };
}
