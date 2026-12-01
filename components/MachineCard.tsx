import Image from "next/image";
import Link from "next/link";
import type { Nabidka } from "@/lib/offers";
import CenyZaDen from "@/components/DailyRates";

export default function KartaNabidky({ machine }: { machine: Nabidka }) {
  return (
    <article className="machine-card" data-reveal="up">
      <Link className="machine-card-link" href={`/nabidka/${machine.slug}`} aria-label={`Zobrazit ${machine.title}`}>
        <div className="machine-image">
          <Image src={machine.imagePath} alt={machine.title} fill sizes="(max-width: 700px) 100vw, 50vw" unoptimized={machine.imagePath.startsWith("https://")} />
          <span className="image-badge">{machine.category}</span>
        </div>
        <div className="machine-body">
          <div>
            <h3>{machine.title}</h3>
            <p>{machine.description}</p>
            <CenyZaDen offer={machine} />
          </div>
          <span className="detail-link">Detail nabídky <b aria-hidden="true">→</b></span>
        </div>
      </Link>
    </article>
  );
}
