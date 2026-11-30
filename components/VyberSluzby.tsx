"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown } from "lucide-react";

type PolozkaVyberu = { nazev: string; typ: "rental" | "delivery" | "work" | "general" };

export default function VyberSluzby({
  moznosti,
  hodnota,
  priZmene
}: {
  moznosti: PolozkaVyberu[];
  hodnota: string;
  priZmene: (nazev: string) => void;
}) {
  const [otevreno, nastavitOtevreno] = useState(false);
  const [zvyraznena, nastavitZvyraznenou] = useState(-1);
  const obalRef = useRef<HTMLDivElement>(null);
  const tlacitkoRef = useRef<HTMLButtonElement>(null);
  const moznostiRef = useRef<(HTMLButtonElement | null)[]>([]);
  const aktualniVyber = moznosti.find((moznost) => moznost.nazev === hodnota);
  const polozky = moznosti.some((moznost) => moznost.nazev === "Jiný požadavek")
    ? moznosti
    : [...moznosti, { nazev: "Jiný požadavek", typ: "general" as const }];

  useEffect(() => {
    if (!otevreno) return;
    const indexAktualni = Math.max(0, polozky.findIndex((polozka) => polozka.nazev === hodnota));
    nastavitZvyraznenou(indexAktualni);
    requestAnimationFrame(() => moznostiRef.current[indexAktualni]?.focus());
  }, [otevreno]);

  useEffect(() => {
    function zavritPriKliknutiMimo(udalost: PointerEvent) {
      if (!obalRef.current?.contains(udalost.target as Node)) nastavitOtevreno(false);
    }
    document.addEventListener("pointerdown", zavritPriKliknutiMimo);
    return () => document.removeEventListener("pointerdown", zavritPriKliknutiMimo);
  }, []);

  function vybratPolozku(nazev: string) {
    priZmene(nazev === "Jiný požadavek" ? "Jiný požadavek" : nazev);
    nastavitOtevreno(false);
    tlacitkoRef.current?.focus();
  }

  function obsluhaTlacitka(udalost: KeyboardEvent<HTMLButtonElement>) {
    if (udalost.key === "ArrowDown" || udalost.key === "ArrowUp" || udalost.key === "Enter" || udalost.key === " ") {
      udalost.preventDefault();
      nastavitOtevreno(true);
    }
    if (udalost.key === "Escape") nastavitOtevreno(false);
  }

  function obsluhaPolozky(udalost: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (udalost.key === "Escape") {
      udalost.preventDefault();
      nastavitOtevreno(false);
      tlacitkoRef.current?.focus();
    } else if (udalost.key === "ArrowDown" || udalost.key === "ArrowUp") {
      udalost.preventDefault();
      const krok = udalost.key === "ArrowDown" ? 1 : -1;
      const dalsiIndex = (index + krok + polozky.length) % polozky.length;
      nastavitZvyraznenou(dalsiIndex);
      moznostiRef.current[dalsiIndex]?.focus();
    } else if (udalost.key === "Home" || udalost.key === "End") {
      udalost.preventDefault();
      const dalsiIndex = udalost.key === "Home" ? 0 : polozky.length - 1;
      nastavitZvyraznenou(dalsiIndex);
      moznostiRef.current[dalsiIndex]?.focus();
    } else if (udalost.key === "Tab") {
      nastavitOtevreno(false);
    }
  }

  return (
    <div className="service-select" ref={obalRef}>
      <input type="hidden" name="sluzba" value={hodnota} />
      <button
        ref={tlacitkoRef}
        id="service-select"
        type="button"
        className="service-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={otevreno}
        aria-labelledby="service-select-label"
        onClick={() => nastavitOtevreno((predchozi) => !predchozi)}
        onKeyDown={obsluhaTlacitka}
      >
        <span className={hodnota ? "" : "service-select-placeholder"}>{aktualniVyber?.nazev || hodnota || "Vyberte službu"}</span>
        <span className="service-select-chevron" aria-hidden="true"><ChevronDown size={18} strokeWidth={2} /></span>
      </button>
      {otevreno && <div className="service-select-menu" role="listbox" aria-labelledby="service-select-label">
        {polozky.map((polozka, index) => (
          <button
            ref={(prvek) => { moznostiRef.current[index] = prvek; }}
            type="button"
            role="option"
            aria-selected={hodnota === polozka.nazev}
            className={hodnota === polozka.nazev || zvyraznena === index ? "service-select-option active" : "service-select-option"}
            key={`${polozka.typ}-${polozka.nazev}-${index}`}
            onClick={() => vybratPolozku(polozka.nazev)}
            onKeyDown={(udalost) => obsluhaPolozky(udalost, index)}
          >
            <span>{polozka.nazev}</span>
          </button>
        ))}
      </div>}
    </div>
  );
}
