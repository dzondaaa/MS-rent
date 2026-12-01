"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const links = [
  ["/", "Domů"],
  ["/nabidka", "Nabídka"],
  ["/rezervace", "Rezervace"],
  ["/o-nas", "O nás"],
  ["/faq", "FAQ"],
  ["/kontakt", "Kontakt"]
];

export default function NavigaceHlavicky({ signedInName: prihlaseneJmeno }: { signedInName: string }) {
  const pathname = usePathname();
  const [otevreno, nastavitOtevreno] = useState(false);
  useEffect(() => nastavitOtevreno(false), [pathname]);

  return (
    <>
      <nav id="primary-navigation" className={otevreno ? "nav open" : "nav"} aria-label="Hlavní navigace">
        {links.map(([href, stitAktualni]) => {
          const aktivniHodnota = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return <Link key={href} href={href} className={aktivniHodnota ? "active" : ""} onClick={() => nastavitOtevreno(false)}>{stitAktualni}</Link>;
        })}
        <Link href="/ucet" className="nav-button" title={prihlaseneJmeno || "Přihlásit se"} onClick={() => nastavitOtevreno(false)}>
          <span className="nav-account-label">{prihlaseneJmeno || "Přihlásit se"}</span><span aria-hidden="true">→</span>
        </Link>
      </nav>
      <button
        className={otevreno ? "menu-button open" : "menu-button"}
        type="button"
        onClick={() => nastavitOtevreno((hodnotaAktualni) => !hodnotaAktualni)}
        aria-expanded={otevreno}
        aria-controls="primary-navigation"
        aria-label={otevreno ? "Zavřít menu" : "Otevřít menu"}
      >
        <span className="menu-line" /><span className="menu-line" />
      </button>
    </>
  );
}
