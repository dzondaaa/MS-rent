// Implementováno Codexem: společná pravidla pro nová hesla v registraci, obnově, změně účtu i správci.
export const TEXT_PRAVIDEL_HESLA = "Heslo musí mít alespoň 8 znaků, velké písmeno, číslici a speciální znak.";
export const MAXIMALNI_DELKA_HESLA = 128;

export function ziskatChybuPravidelHesla(hesloAktualni: string) {
  if (hesloAktualni.length < 8) return "Heslo musí mít alespoň 8 znaků.";
  if (hesloAktualni.length > MAXIMALNI_DELKA_HESLA) return `Heslo může mít nejvýše ${MAXIMALNI_DELKA_HESLA} znaků.`;
  if (!/\p{Lu}/u.test(hesloAktualni)) return "Přidej alespoň jedno velké písmeno.";
  if (!/\p{N}/u.test(hesloAktualni)) return "Přidej alespoň jednu číslici.";
  if (!/[\p{P}\p{S}]/u.test(hesloAktualni)) return "Přidej alespoň jeden speciální znak, například ! nebo #.";
  return "";
}

export function splnujeHesloPravidla(hesloAktualni: string) {
  return ziskatChybuPravidelHesla(hesloAktualni) === "";
}
