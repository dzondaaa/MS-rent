import Image from "next/image";
import Link from "next/link";
import NavigaceHlavicky from "@/components/HeaderNav";
import ThemeToggle from "@/components/ThemeToggle";
import { ziskatPrihlasenehoUzivatele } from "@/lib/auth";

export default async function Hlavicka() {
  const uzivatelAktualni = await ziskatPrihlasenehoUzivatele();

  return (
    <header className="firemniNastaveni-header">
      <div className="container header-inner">
        <Link href="/" className="logo" aria-label="MS ProfiTech – domů">
          <Image src="/assets/ms-profitech.webp" alt="MS ProfiTech" width={608} height={410} priority className="brand-logo brand-logo-light" />
          <Image src="/assets/ms-profitech-dark.webp" alt="" aria-hidden="true" width={608} height={410} priority className="brand-logo brand-logo-dark" />
        </Link>
        <NavigaceHlavicky signedInName={uzivatelAktualni?.name || ""} />
        <div className="header-tools"><ThemeToggle /></div>
      </div>
    </header>
  );
}
