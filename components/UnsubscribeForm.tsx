"use client";

import { FormEvent, useState } from "react";

export default function FormularOdhlaseniOznameni({ token: tokenAktualni }: { token: string }) {
  const [zpravaAktualni, nastavitZpravu] = useState("");
  const [dokonceno, nastavitDokonceno] = useState(false);

  async function odhlasitOznameni(udalostAktualni: FormEvent<HTMLFormElement>) {
    udalostAktualni.preventDefault();
    const odpovedAktualni = await fetch("/api/unsubscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: tokenAktualni })
    });
    const vysledekAktualni = await odpovedAktualni.json();
    nastavitZpravu(vysledekAktualni.message || "Nastavení se nepodařilo změnit.");
    nastavitDokonceno(odpovedAktualni.ok);
  }

  if (dokonceno) return <p className="form-status success" role="status">{zpravaAktualni}</p>;
  if (!tokenAktualni) return <p className="form-status error">Odkaz pro odhlášení není platný.</p>;

  return (
    <form className="contact-form" onSubmit={odhlasitOznameni}>
      <p>Po odhlášení už nebudeme posílat e-maily o nových položkách nabídky.</p>
      <button className="button primary" type="submit">Vypnout e-mailová oznámení</button>
      {zpravaAktualni && <p className="form-status error" role="status">{zpravaAktualni}</p>}
    </form>
  );
}
