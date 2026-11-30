import { randomUUID } from "node:crypto";
import { nacistRadek, nacistRadky, spustitDotaz, vTransakci } from "@/lib/db";

export type TypSluzbyKontaktu = "rental" | "delivery" | "work" | "general";
export type TypOtazkySluzby = "text" | "textarea" | "number" | "date" | "select" | "checkbox";

export type OtazkaSluzby = {
  id: string;
  text: string;
  type: TypOtazkySluzby;
  required: boolean;
  options: string[];
};

export type SluzbaKontaktu = {
  id: string;
  serviceName: string;
  serviceType: TypSluzbyKontaktu;
  active: boolean;
  sortOrder: number;
  questions: OtazkaSluzby[];
};

const vyberSluzeb = "SELECT id, service_name AS serviceName, service_type AS serviceType, active, sort_order AS sortOrder FROM contact_services";

export async function seznamAktivnichSluzebKontaktu() {
  return nacistSluzbyKontaktu(`${vyberSluzeb} WHERE active = 1 ORDER BY sort_order ASC, service_name ASC LIMIT 100`);
}

export async function seznamSluzebKontaktuSpravce() {
  return nacistSluzbyKontaktu(`${vyberSluzeb} ORDER BY sort_order ASC, service_name ASC LIMIT 100`);
}

async function nacistSluzbyKontaktu(dotaz: string) {
  const sluzby = await nacistRadky<Omit<SluzbaKontaktu, "questions">>(dotaz);
  if (!sluzby.length) return [];
  const otazky = await nacistRadky<{
    id: string;
    serviceId: string;
    questionLabel: string;
    questionType: TypOtazkySluzby;
    requiredFlag: number | boolean;
    optionsJson: string;
    sortOrder: number;
  }>("SELECT id, service_id AS serviceId, question_label AS questionLabel, question_type AS questionType, required AS requiredFlag, options_json AS optionsJson, sort_order AS sortOrder FROM contact_service_questions ORDER BY service_id, sort_order LIMIT 1200");
  const podleSluzby = new Map<string, OtazkaSluzby[]>();
  for (const radek of otazky) {
    let moznosti: unknown = [];
    try { moznosti = JSON.parse(radek.optionsJson || "[]"); } catch { moznosti = []; }
    const polozka: OtazkaSluzby = {
      id: radek.id,
      text: radek.questionLabel,
      type: radek.questionType,
      required: Boolean(radek.requiredFlag),
      options: Array.isArray(moznosti) ? moznosti.filter((hodnota): hodnota is string => typeof hodnota === "string").slice(0, 20) : []
    };
    const existujici = podleSluzby.get(radek.serviceId) || [];
    existujici.push(polozka);
    podleSluzby.set(radek.serviceId, existujici);
  }
  return sluzby.map((sluzba) => ({ ...sluzba, questions: podleSluzby.get(sluzba.id) || [] }));
}

export async function vytvoritSluzbuKontaktu(nazev: string, typ: TypSluzbyKontaktu) {
  try {
    const dalsiPoradi = await nacistRadky<{ sortOrder: number }>("SELECT COALESCE(MAX(sort_order), 0) + 1 AS sortOrder FROM contact_services");
    const vysledek = await spustitDotaz(
      "INSERT INTO contact_services (id, service_name, service_type, active, sort_order) VALUES (?, ?, ?, 1, ?)",
      [randomUUID(), nazev, typ, Number(dalsiPoradi[0]?.sortOrder || 1)]
    );
    return vysledek.affectedRows > 0;
  } catch (chybaAktualni) {
    if ((chybaAktualni as { code?: string }).code === "ER_DUP_ENTRY") return false;
    throw chybaAktualni;
  }
}

export async function upravitSluzbuKontaktu(id: string, nazev: string, typ: TypSluzbyKontaktu, aktivni: boolean) {
  const existujiciSluzba = await nacistRadek<{ id: string }>("SELECT id FROM contact_services WHERE id = ?", [id]);
  if (!existujiciSluzba) return "missing" as const;
  try {
    await spustitDotaz(
      "UPDATE contact_services SET service_name = ?, service_type = ?, active = ? WHERE id = ?",
      [nazev, typ, aktivni, id]
    );
    return "updated" as const;
  } catch (chybaAktualni) {
    if ((chybaAktualni as { code?: string }).code === "ER_DUP_ENTRY") return "duplicate" as const;
    throw chybaAktualni;
  }
}

export async function smazatSluzbuKontaktu(id: string) {
  const vysledek = await spustitDotaz("DELETE FROM contact_services WHERE id = ?", [id]);
  return vysledek.affectedRows > 0;
}

export async function ulozitOtazkySluzby(id: string, otazky: OtazkaSluzby[]) {
  const sluzba = await nacistRadek<{ id: string }>("SELECT id FROM contact_services WHERE id = ?", [id]);
  if (!sluzba) return false;
  await vTransakci(async (spojeni) => {
    await spojeni.spustitDotaz("DELETE FROM contact_service_questions WHERE service_id = ?", [id]);
    for (const [poradi, otazka] of otazky.entries()) {
      await spojeni.spustitDotaz(
        "INSERT INTO contact_service_questions (id, service_id, question_label, question_type, required, options_json, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [otazka.id || randomUUID(), id, otazka.text, otazka.type, otazka.required, JSON.stringify(otazka.options), poradi]
      );
    }
  });
  return true;
}
