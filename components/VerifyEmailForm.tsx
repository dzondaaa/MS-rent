"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function FormularOvereniEmailu({ token: tokenAktualni }: { token: string }) {
  const smerovacAktualni = useRouter();
  const [zpravaAktualni, nastavitZpravu] = useState("");
  const [chybaAktualni, nastavitChybu] = useState(false);
  const [probihaPozadavek, nastavitZaneprázdneni] = useState(false);
  const [verified, nastavitOvereni] = useState(false);

  async function overitEmail(udalostAktualni: FormEvent<HTMLFormElement>) {
    udalostAktualni.preventDefault();
    nastavitZaneprázdneni(true);
    nastavitChybu(false);
    nastavitZpravu("");
    try {
      const odpovedAktualni = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: tokenAktualni })
      });
      const vysledekAktualni = await odpovedAktualni.json();
      if (!odpovedAktualni.ok) throw new Error(vysledekAktualni.message || "E-mail se nepodařilo potvrdit.");
      nastavitOvereni(true);
      nastavitZpravu(vysledekAktualni.message);
    } catch (reason) {
      nastavitChybu(true);
      nastavitZpravu(reason instanceof Error ? reason.message : "E-mail se nepodařilo potvrdit.");
    } finally {
      nastavitZaneprázdneni(false);
    }
  }

  return (
    <div className="account-card verify-card">
      <p>{tokenAktualni ? "Potvrzení dokončí ověření e-mailu a přihlásí vás do účtu." : "V odkazu chybí potvrzovací kód."}</p>
      {tokenAktualni && !verified && <form onSubmit={overitEmail}><button className="button primary" type="submit" disabled={probihaPozadavek}>{probihaPozadavek ? "Ověřuji…" : "Potvrdit e-mail"}</button></form>}
      {zpravaAktualni && <p className={chybaAktualni ? "form-status error" : "form-status success"} role="status">{zpravaAktualni}</p>}
      {verified && <button className="button" type="button" onClick={() => { smerovacAktualni.replace("/ucet"); smerovacAktualni.refresh(); }}>Pokračovat do účtu</button>}
    </div>
  );
}
