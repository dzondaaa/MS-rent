"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import VlastniVyber, { type MoznostVyberu } from "@/components/CustomSelect";
import type { OtazkaSluzby, TypOtazkySluzby } from "@/lib/contact-services";

const typyOtazek: MoznostVyberu[] = [
  { value: "text", label: "Krátká odpověď" },
  { value: "textarea", label: "Delší odpověď" },
  { value: "number", label: "Číslo" },
  { value: "date", label: "Datum" },
  { value: "select", label: "Výběr z možností" },
  { value: "checkbox", label: "Zaškrtávací pole" }
];

export default function SpravaOtazekSluzby({
  sluzbaId,
  otazky: vychoziOtazky,
  onNotify
}: {
  sluzbaId: string;
  otazky: OtazkaSluzby[];
  onNotify: (zprava: string, typ?: "success" | "error" | "info") => void;
}) {
  const router = useRouter();
  const [otazky, nastavitOtazky] = useState(vychoziOtazky);
  const [ukladani, nastavitUkladani] = useState(false);

  function pridatOtazku() {
    nastavitOtazky((predchozi) => predchozi.length >= 12 ? predchozi : [...predchozi, {
      id: crypto.randomUUID(), text: "", type: "text", required: false, options: []
    }]);
  }

  function upravitOtazku(index: number, zmeny: Partial<OtazkaSluzby>) {
    nastavitOtazky((predchozi) => predchozi.map((otazka, pozice) => pozice === index ? { ...otazka, ...zmeny } : otazka));
  }

  async function ulozitOtazky() {
    if (otazky.some((otazka) => otazka.text.trim().length < 2)) {
      onNotify("Každou otázku doplňte alespoň dvěma znaky.", "error");
      return;
    }
    if (otazky.some((otazka) => otazka.type === "select" && otazka.options.filter(Boolean).length < 2)) {
      onNotify("Každý výběr musí mít alespoň dvě možnosti.", "error");
      return;
    }
    nastavitUkladani(true);
    try {
      const odpoved = await fetch(`/api/admin/services/${sluzbaId}/questions`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otazky })
      });
      const vysledek: { message?: string } = await odpoved.json();
      if (!odpoved.ok) throw new Error(vysledek.message || "Otázky se nepodařilo uložit.");
      onNotify(vysledek.message || "Otázky byly uloženy.");
      router.refresh();
    } catch (chyba) {
      onNotify(chyba instanceof Error ? chyba.message : "Otázky se nepodařilo uložit.", "error");
    } finally {
      nastavitUkladani(false);
    }
  }

  return (
    <details className="admin-questions-wrap">
      <summary>Otázky pro zákazníka <span>{otazky.length}</span></summary>
      <div className="admin-questions-content">
        <p className="form-note">Zobrazí se po výběru této služby. Odpovědi uvidíte v poptávce i v e-mailu.</p>
        {otazky.length > 0 && <div className="admin-question-list">
          {otazky.map((otazka, index) => <article className="admin-question-card" key={otazka.id}>
            <label className="admin-question-text">Text otázky<input value={otazka.text} maxLength={120} minLength={2} placeholder="Například Jak velká je plocha?" onChange={(udalost) => upravitOtazku(index, { text: udalost.target.value })} /></label>
            <label className="admin-question-type">Typ odpovědi<VlastniVyber
              ariaLabel={`Typ odpovědi u otázky ${index + 1}`}
              options={typyOtazek}
              value={otazka.type}
              onChange={(hodnota) => upravitOtazku(index, { type: hodnota as TypOtazkySluzby, options: hodnota === "select" ? otazka.options : [] })}
            /></label>
            <label className="check-line admin-question-required"><input type="checkbox" checked={otazka.required} onChange={(udalost) => upravitOtazku(index, { required: udalost.target.checked })} /> Povinná</label>
            {otazka.type === "select" && <label className="admin-question-options">Možnosti <span className="optional-label">každá na samostatný řádek</span><textarea rows={3} value={otazka.options.join("\n")} placeholder={"Ano\nNe"} onChange={(udalost) => upravitOtazku(index, { options: udalost.target.value.split(/\r?\n/).map((moznost) => moznost.trim()).filter(Boolean).slice(0, 20) })} /></label>}
            <button className="text-button admin-question-remove" type="button" onClick={() => nastavitOtazky((predchozi) => predchozi.filter((_, pozice) => pozice !== index))}>Odebrat otázku</button>
          </article>)}
        </div>}
        <div className="admin-question-footer">
          <button className="button" type="button" onClick={pridatOtazku} disabled={otazky.length >= 12 || ukladani}>Přidat otázku</button>
          <button className="button primary" type="button" onClick={ulozitOtazky} disabled={ukladani}>{ukladani ? "Ukládám…" : "Uložit otázky"}</button>
        </div>
        <p className="form-note">Nejvýše 12 otázek. Práce a dovoz mají navíc své základní údaje.</p>
      </div>
    </details>
  );
}
