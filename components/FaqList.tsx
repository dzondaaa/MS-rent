"use client";

import { useState } from "react";

const questions = [
  ["Kde působíte?", "V Děčíně a okolí. Konkrétní místo a možnosti dopravy si potvrdíme při poptávce."],
  ["Jak si ověřím dostupnost?", "Vyberte položku z aktuální nabídky a pošlete rezervaci. Termín platí až po potvrzení."],
  ["Můžu se zeptat i na službu, která tu není?", "Ano. Napište, co potřebujete. Nabídka se bude postupně rozšiřovat."],
  ["Musím mít účet?", "Účet je potřeba pro rezervaci. Běžnou poptávku můžete poslat bez přihlášení."],
];

export default function SeznamCasteDotazy() {
  const [otevreno, nastavitOtevreno] = useState<number | null>(0);

  return (
    <div className="faq-list">
      {questions.map(([question, answer], index) => (
        <div className={otevreno === index ? "faq-item open" : "faq-item"} key={question}>
          <button onClick={() => nastavitOtevreno(otevreno === index ? null : index)} type="button">
            <span>{question}</span>
            <b>+</b>
          </button>
          <div className="faq-answer"><p>{answer}</p></div>
        </div>
      ))}
    </div>
  );
}
