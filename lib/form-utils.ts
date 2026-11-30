export function prelozitFormular(formularAktualni: HTMLFormElement, preklady: Record<string, string>, prepnutelnaPole: string[] = []) {
  const vstupniUdaje = Object.fromEntries(new FormData(formularAktualni).entries()) as Record<string, FormDataEntryValue | boolean>;
  const prelozeneUdaje: Record<string, FormDataEntryValue | boolean> = {};
  for (const [klic, hodnota] of Object.entries(vstupniUdaje)) {
    const apiKlic = preklady[klic] || klic;
    prelozeneUdaje[apiKlic] = prepnutelnaPole.includes(klic) ? hodnota === "on" : hodnota;
  }
  return prelozeneUdaje;
}

export function prelozitFormData(formularovaData: FormData, preklady: Record<string, string>) {
  for (const [ceskyKlic, apiKlic] of Object.entries(preklady)) {
    if (!formularovaData.has(ceskyKlic)) continue;
    const hodnota = formularovaData.get(ceskyKlic);
    formularovaData.delete(ceskyKlic);
    if (hodnota != null) formularovaData.set(apiKlic, hodnota);
  }
  return formularovaData;
}
