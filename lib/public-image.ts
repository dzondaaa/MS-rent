import { realpath, stat } from "node:fs/promises";
import { isAbsolute, join, relative, sep } from "node:path";

export async function overitCestuKObrazku(hodnotaAktualni: string) {
  if (!hodnotaAktualni || !hodnotaAktualni.startsWith("/") || hodnotaAktualni.startsWith("//") || /[?#\\\u0000-\u001f]/.test(hodnotaAktualni)) return null;

  let dekodovanaCesta: string;
  try {
    dekodovanaCesta = decodeURIComponent(hodnotaAktualni);
  } catch {
    return null;
  }

  const segments = dekodovanaCesta.split("/").filter(Boolean);
  if (!segments.length || segments.some((segment) => segment === "." || segment === "..")) return null;
  const normalizovanaCesta = "/" + segments.join("/");
  if (!/\.(?:png|jpe?g|webp)$/i.test(normalizovanaCesta)) return null;
  if (process.env.VERCEL) return normalizovanaCesta;

  try {
    const publicRoot = await realpath(join(process.cwd(), "public"));
    const cestaSouboru = await realpath(join(publicRoot, ...segments));
    const relativniCestaKObrazku = relative(publicRoot, cestaSouboru);
    if (!relativniCestaKObrazku || relativniCestaKObrazku.startsWith("..") || isAbsolute(relativniCestaKObrazku)) return null;
    if (!(await stat(cestaSouboru)).isFile()) return null;
    return "/" + relativniCestaKObrazku.split(sep).join("/");
  } catch {
    return null;
  }
}
