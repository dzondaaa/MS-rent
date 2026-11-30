"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";

export type MoznostVyberu = { value: string; label: string; disabled?: boolean };

export default function VlastniVyber({
  options,
  name,
  value,
  defaultValue,
  onChange,
  disabled = false,
  required = false,
  ariaLabel,
  className = ""
}: {
  options: MoznostVyberu[];
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, form: HTMLFormElement | null) => void;
  disabled?: boolean;
  required?: boolean;
  ariaLabel: string;
  className?: string;
}) {
  const [otevreno, nastavitOtevreno] = useState(false);
  const [vnitrniHodnota, nastavitVnitrniHodnotu] = useState(defaultValue ?? options[0]?.value ?? "");
  const tlacitkoRef = useRef<HTMLButtonElement>(null);
  const obalRef = useRef<HTMLDivElement>(null);
  const polozkyRef = useRef<(HTMLButtonElement | null)[]>([]);
  const vybranaHodnota = value ?? vnitrniHodnota;
  const vybranaMoznost = options.find((polozka) => polozka.value === vybranaHodnota);

  useEffect(() => {
    function zavritPriKliknutiMimo(udalost: PointerEvent) {
      if (!obalRef.current?.contains(udalost.target as Node)) nastavitOtevreno(false);
    }
    document.addEventListener("pointerdown", zavritPriKliknutiMimo);
    return () => document.removeEventListener("pointerdown", zavritPriKliknutiMimo);
  }, []);

  useEffect(() => {
    if (!otevreno) return;
    const index = Math.max(0, options.findIndex((polozka) => polozka.value === vybranaHodnota));
    requestAnimationFrame(() => polozkyRef.current[index]?.focus());
  }, [otevreno, options, vybranaHodnota]);

  function vybrat(polozka: MoznostVyberu) {
    if (polozka.disabled) return;
    if (value === undefined) nastavitVnitrniHodnotu(polozka.value);
    onChange?.(polozka.value, tlacitkoRef.current?.closest("form") || null);
    nastavitOtevreno(false);
    tlacitkoRef.current?.focus();
  }

  function priStiskuTlacitka(udalost: KeyboardEvent<HTMLButtonElement>) {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(udalost.key)) {
      udalost.preventDefault();
      nastavitOtevreno(true);
    } else if (udalost.key === "Escape") nastavitOtevreno(false);
  }

  function priStiskuMoznosti(udalost: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (udalost.key === "Escape") {
      udalost.preventDefault();
      nastavitOtevreno(false);
      tlacitkoRef.current?.focus();
    } else if (udalost.key === "ArrowDown" || udalost.key === "ArrowUp") {
      udalost.preventDefault();
      const krok = udalost.key === "ArrowDown" ? 1 : -1;
      const dalsiIndex = (index + krok + options.length) % options.length;
      polozkyRef.current[dalsiIndex]?.focus();
    } else if (udalost.key === "Home" || udalost.key === "End") {
      udalost.preventDefault();
      polozkyRef.current[udalost.key === "Home" ? 0 : options.length - 1]?.focus();
    } else if (udalost.key === "Tab") nastavitOtevreno(false);
  }

  return (
    <div className={`vlastni-vyber ${className}`} ref={obalRef}>
      {name && <input type="hidden" name={name} value={vybranaHodnota} disabled={disabled} />}
      <button
        ref={tlacitkoRef}
        className="vlastni-vyber-tlacitko"
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={otevreno}
        aria-required={required || undefined}
        disabled={disabled}
        onClick={() => nastavitOtevreno((predchozi) => !predchozi)}
        onKeyDown={priStiskuTlacitka}
      >
        <span className={vybranaMoznost ? "" : "vlastni-vyber-zastupny"}>{vybranaMoznost?.label || "Vyberte možnost"}</span>
        <span className="vlastni-vyber-sipka" aria-hidden="true"><ChevronDown size={17} strokeWidth={2} /></span>
      </button>
      {otevreno && <div className="vlastni-vyber-nabidka" role="listbox" aria-label={ariaLabel}>
        {options.map((polozka, index) => <button
          key={`${polozka.value}-${index}`}
          ref={(prvek) => { polozkyRef.current[index] = prvek; }}
          className="vlastni-vyber-moznost"
          type="button"
          role="option"
          aria-selected={vybranaHodnota === polozka.value}
          disabled={polozka.disabled}
          onClick={() => vybrat(polozka)}
          onKeyDown={(udalost) => priStiskuMoznosti(udalost, index)}
        >
          <span>{polozka.label}</span>
          {vybranaHodnota === polozka.value && <Check size={16} aria-hidden="true" />}
        </button>)}
      </div>}
    </div>
  );
}
