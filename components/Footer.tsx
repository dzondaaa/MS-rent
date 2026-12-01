import Image from "next/image";
import Link from "next/link";
import { firemniNastaveni } from "@/lib/site";
import TlacitkoNastaveniCookies from "@/components/CookieSettingsButton";

export default function Paticka() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-about">
          <div className="footer-brand">
            <Image src="/icons/icon-192.png" alt="" aria-hidden="true" width={48} height={48} />
            <div>
              <strong className="footer-title">MS-rent</strong>
              <p>Půjčení techniky, dovoz materiálu<br />Děčín a okolí</p>
              <p>{firemniNastaveni.company}<br />IČO {firemniNastaveni.ico} · DIČ {firemniNastaveni.dic}<br />{firemniNastaveni.address}</p>
            </div>
          </div>
        </div>

        <div className="footer-made">
          <span>WEB VYTVOŘIL DZONDADESIGN</span>
          <a href={firemniNastaveni.dzondaUrl} target="_blank" rel="noreferrer" aria-label="DzondaDesign.cz">
            <Image src="/assets/dzondadesign-dark.webp" alt="DzondaDesign.cz" width={1400} height={220} className="footer-logo footer-logo-light" />
            <Image src="/assets/dzondadesign-white.webp" alt="" aria-hidden="true" width={1400} height={220} className="footer-logo footer-logo-dark" />
          </a>
        </div>

        <div className="footer-links">
          <Link href="/nabidka">Nabídka</Link>
          <Link href="/rezervace">Rezervace</Link>
          <Link href="/ucet">Můj účet</Link>
          <Link href="/o-nas">O nás</Link>
          <Link href="/faq">FAQ</Link>
          <Link href="/kontakt">Kontakt</Link>
          <Link href="/podminky">Obchodní podmínky</Link>
          <Link href="/soukromi">Soukromí</Link>
          <TlacitkoNastaveniCookies />
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <span>© {new Date().getFullYear()} MS-rent</span>
          <span>Děčín a okolí</span>
        </div>
      </div>
    </footer>
  );
}
