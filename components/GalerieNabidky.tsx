"use client";

import Image from "next/image";
import { useState } from "react";

export default function GalerieNabidky({ nazev, cesty }: { nazev: string; cesty: string[] }) {
  const [indexAktualni, nastavitIndexAktualni] = useState(0);
  const fotografie = cesty.length ? cesty : [""];
  const cestaAktualni = fotografie[indexAktualni] || fotografie[0];

  function posunoutFotografii(smer: -1 | 1) {
    nastavitIndexAktualni((index) => (index + smer + fotografie.length) % fotografie.length);
  }

  return (
    <div className="detail-gallery" data-reveal="left">
      <div className="detail-image">
        <Image src={cestaAktualni} alt={`${nazev} – fotografie ${indexAktualni + 1}`} fill sizes="(max-width: 800px) 100vw, 50vw" priority unoptimized={cestaAktualni.startsWith("https://")} />
      </div>
      {fotografie.length > 1 && <>
        <button className="gallery-arrow previous" type="button" aria-label="Předchozí fotografie" onClick={() => posunoutFotografii(-1)}>‹</button>
        <button className="gallery-arrow next" type="button" aria-label="Další fotografie" onClick={() => posunoutFotografii(1)}>›</button>
        <span className="gallery-count" aria-live="polite">{indexAktualni + 1} / {fotografie.length}</span>
      </>}
    </div>
  );
}
