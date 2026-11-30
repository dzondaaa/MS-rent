import type { Metadata } from "next";
import FormularOdhlaseniOznameni from "@/components/UnsubscribeForm";

export const metadata: Metadata = {
  title: "E-mailová oznámení",
  robots: { index: false, follow: false }
};

export default async function StrankaOdhlaseniOznameni({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const query = await searchParams;
  const tokenAktualni = Array.isArray(query.token) ? query.token[0] || "" : query.token || "";

  return (
    <>
      <section className="page-head">
        <div className="container" data-reveal="up">
          <span className="eyebrow">E-mailová oznámení</span>
          <h1>Správa oznámení</h1>
          <p className="lead">Tady můžete vypnout zprávy o nových položkách nabídky.</p>
        </div>
      </section>
      <section className="section white">
        <div className="container narrow"><FormularOdhlaseniOznameni token={tokenAktualni} /></div>
      </section>
    </>
  );
}
