"use client";

import { useEffect, useState } from "react";
import Ikona from "@/components/Icon";

export default function PrepinacVzhledu() {
  const [tmavyRezim, nastavitTmavyRezim] = useState(false);

  useEffect(() => {
    const useDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    nastavitTmavyRezim(useDark);
    document.documentElement.dataset.theme = useDark ? "dark" : "light";
  }, []);

  function prepnoutVzhled() {
    const next = !tmavyRezim;
    nastavitTmavyRezim(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
  }

  return (
    <button className={tmavyRezim ? "theme-button dark" : "theme-button"} onClick={prepnoutVzhled} type="button" aria-label="Přepnout světlý a tmavý režim">
      <span className="theme-icon" aria-hidden="true"><Ikona name={tmavyRezim ? "sun" : "moon"} size={18} /></span>
    </button>
  );
}
