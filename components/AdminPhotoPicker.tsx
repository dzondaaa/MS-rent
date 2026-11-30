"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Images } from "lucide-react";

function zobrazitVelikostSouboru(pocetBajtu: number) {
  return pocetBajtu >= 1024 * 1024
    ? `${(pocetBajtu / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`
    : `${Math.max(1, Math.round(pocetBajtu / 1024))} kB`;
}

export default function VyberFotografiiSpravce({ viceFotografii = true }: { viceFotografii?: boolean }) {
  const vstupRef = useRef<HTMLInputElement>(null);
  const [fotografie, nastavitFotografie] = useState<File[]>([]);
  const [chyba, nastavitChybu] = useState("");

  useEffect(() => {
    const formular = vstupRef.current?.form;
    if (!formular) return;
    const vycistitPoResetu = () => {
      nastavitFotografie([]);
      nastavitChybu("");
    };
    formular.addEventListener("reset", vycistitPoResetu);
    formular.addEventListener("msrent-fotky-ulozeny", vycistitPoResetu);
    return () => {
      formular.removeEventListener("reset", vycistitPoResetu);
      formular.removeEventListener("msrent-fotky-ulozeny", vycistitPoResetu);
    };
  }, []);

  function zmenitFotografie(udalostAktualni: ChangeEvent<HTMLInputElement>) {
    const vybrane = Array.from(udalostAktualni.target.files || []);
    if (vybrane.length > 8) {
      nastavitChybu("Vyberte nejvýše 8 fotografií.");
      udalostAktualni.target.value = "";
      nastavitFotografie([]);
      return;
    }
    const soucet = vybrane.reduce((celkem, fotografieAktualni) => celkem + fotografieAktualni.size, 0);
    if (vybrane.some((fotografieAktualni) => fotografieAktualni.size > 5 * 1024 * 1024) || soucet > 12 * 1024 * 1024) {
      nastavitChybu("Každá fotografie může mít nejvýše 5 MB a součet nejvýše 12 MB.");
      udalostAktualni.target.value = "";
      nastavitFotografie([]);
      return;
    }
    nastavitChybu("");
    nastavitFotografie(vybrane);
  }

  return (
    <div className="photo-picker">
      <label className="photo-picker-select">
        <input
          ref={vstupRef}
          name="fotky"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple={viceFotografii}
          onChange={zmenitFotografie}
        />
        <span className="photo-picker-select-button"><Images size={17} aria-hidden="true" />Vybrat fotografii{viceFotografii ? "e" : "i"}</span>
        <span className="photo-picker-select-copy">{fotografie.length ? `Vybráno ${fotografie.length} ${fotografie.length === 1 ? "fotografie" : fotografie.length < 5 ? "fotografie" : "fotografií"}` : "Zatím není vybraná žádná fotografie"}</span>
      </label>
      {fotografie.length > 0 && <ul className="photo-picker-list" aria-label="Vybrané fotografie">
        {fotografie.map((fotografieAktualni, index) => <li key={`${fotografieAktualni.name}-${index}`}>
          <span className="photo-picker-number">{index + 1}</span>
          <span className="photo-picker-name">{fotografieAktualni.name}</span>
          <small>{zobrazitVelikostSouboru(fotografieAktualni.size)}</small>
        </li>)}
      </ul>}
      {chyba && <span className="photo-picker-error" role="alert">{chyba}</span>}
    </div>
  );
}
