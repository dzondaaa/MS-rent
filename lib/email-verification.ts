import { spustitDotaz } from "@/lib/db";
import { jeEmailNastaven, poslatEmail } from "@/lib/mailer";
import { vytvoritToken, vytvoritOtiskTokenu } from "@/lib/security";
import { firemniNastaveni } from "@/lib/site";

// Implementováno Codexem: bezpečná HTML šablona potvrzovacího e-mailu s odkazem i textovou zálohou.
function zabezpecitHtml(hodnotaAktualni: string) {
  const entities: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  };
  return hodnotaAktualni.replace(/[&<>\"']/g, (character) => entities[character] || character);
}

// Implementováno Codexem: vydá jednorázový ověřovací token, ukládá jen jeho hash a pošle e-mail přes SMTP.
export async function odeslatOverovaciEmail(identifikatorUzivatele: string, emailAktualni: string, meniSeAdresa = false) {
  if (!jeEmailNastaven()) return false;

  const tokenAktualni = vytvoritToken();
  const otiskTokenu = vytvoritOtiskTokenu(tokenAktualni);
  const platnostDo = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  await spustitDotaz("DELETE FROM email_verification_tokens WHERE user_id = ?", [identifikatorUzivatele]);
  await spustitDotaz("DELETE FROM email_verification_tokens WHERE expires_at <= ?", [new Date().toISOString()]);
  await spustitDotaz("INSERT INTO email_verification_tokens (token_hash, user_id, email, expires_at) VALUES (?, ?, ?, ?)",
    [otiskTokenu, identifikatorUzivatele, emailAktualni, platnostDo]);

  const adresaOvereni = new URL("/overeni-emailu", process.env.SITE_URL || firemniNastaveni.url);
  adresaOvereni.searchParams.set("token", tokenAktualni);
  const bezpecnaAdresaOvereni = zabezpecitHtml(adresaOvereni.toString());
  const bezpecnaAdresaLoga = zabezpecitHtml(new URL("/assets/ms-profitech-email.png", adresaOvereni.origin).toString());
  const heading = meniSeAdresa ? "Potvrď novou e-mailovou adresu" : "Dokonči registraci";
  const introduction = meniSeAdresa
    ? "Požádal/a jsi o změnu e-mailu u svého účtu MS-rent. Potvrď novou adresu kliknutím na tlačítko níže."
    : "Děkujeme za registraci u MS-rent. Potvrď svou e-mailovou adresu, ať můžeš svůj účet začít používat.";
  try {
    const sent = await poslatEmail({
      to: emailAktualni,
      subject: meniSeAdresa ? "Potvrzení nové e-mailové adresy | MS-rent" : "Potvrzení e-mailu | MS-rent",
      text: [
        meniSeAdresa
          ? "Potvrďte novou e-mailovou adresu pro svůj účet MS-rent."
          : "Dokončete registraci účtu MS-rent potvrzením e-mailové adresy.",
        "",
        "Odkaz platí 24 hodin a lze ho použít jen jednou:",
        adresaOvereni.toString(),
        "",
        "Pokud jste o změnu nežádali, tento e-mail ignorujte."
      ].join("\n"),
      html: `<!doctype html>
<html lang="cs">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${heading} | MS-rent</title></head>
<body style="margin:0;padding:0;background:#f2f2f0;color:#191919;font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${introduction}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f2f2f0;padding:36px 14px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;">
        <tr><td style="padding:0 0 16px 2px;">
          <img src="${bezpecnaAdresaLoga}" width="88" alt="MS ProfiTech" style="display:block;width:88px;height:auto;border:0;margin:0 0 8px;">
          <span style="color:#191919;font-size:17px;font-weight:800;letter-spacing:.04em;">MS-rent</span>
        </td></tr>
        <tr><td style="padding:38px 34px 34px;border:1px solid #dededb;background:#ffffff;">
          <p style="margin:0 0 11px;color:#e51f2a;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;">Zákaznický účet</p>
          <h1 style="margin:0 0 16px;color:#191919;font-size:30px;line-height:1.15;letter-spacing:-.03em;">${heading}</h1>
          <p style="margin:0 0 26px;color:#5f5f5f;font-size:15px;line-height:1.65;">${introduction}</p>
          <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td style="background:#e51f2a;">
            <a href="${bezpecnaAdresaOvereni}" style="display:inline-block;padding:14px 21px;color:#ffffff;font-size:14px;font-weight:700;line-height:1.2;text-decoration:none;">${meniSeAdresa ? "Potvrdit novou adresu" : "Potvrdit e-mail"} &nbsp;→</a>
          </td></tr></table>
          <p style="margin:22px 0 7px;color:#5f5f5f;font-size:12px;line-height:1.6;">Odkaz platí 24 hodin a lze ho použít pouze jednou.</p>
          <p style="margin:0;color:#5f5f5f;font-size:12px;line-height:1.6;">Pokud tlačítko nefunguje, zkopíruj tento odkaz do prohlížeče:</p>
          <p style="margin:7px 0 0;word-break:break-all;font-size:12px;line-height:1.6;"><a href="${bezpecnaAdresaOvereni}" style="color:#ba1720;text-decoration:underline;">${bezpecnaAdresaOvereni}</a></p>
          <hr style="height:1px;margin:26px 0 16px;border:0;background:#e7e7e4;">
          <p style="margin:0;color:#777777;font-size:12px;line-height:1.6;">Pokud jsi o registraci nebo změnu adresy nežádal/a, tento e-mail můžeš ignorovat.</p>
        </td></tr>
        <tr><td style="padding:16px 2px 0;color:#777777;font-size:11px;line-height:1.6;">MS-rent · ${firemniNastaveni.area}<br><a href="${zabezpecitHtml(adresaOvereni.origin)}" style="color:#777777;text-decoration:underline;">ms-rent.cz</a></td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
    });
    if (!sent) await spustitDotaz("DELETE FROM email_verification_tokens WHERE token_hash = ?", [otiskTokenu]);
    return sent;
  } catch {
    await spustitDotaz("DELETE FROM email_verification_tokens WHERE token_hash = ?", [otiskTokenu]);
    return false;
  }
}
