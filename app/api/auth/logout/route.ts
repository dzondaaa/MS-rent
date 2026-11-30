import { NextResponse } from "next/server";
import { ukoncitPrihlaseni } from "@/lib/auth";
import { klicKlienta, chybaJson, omezitPokusy, overitStejnyPuvod } from "@/lib/http";

export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  if (!(await omezitPokusy("logout:" + klicKlienta(pozadavekAktualni), 60, 60 * 1000))) return chybaJson("Odhlášení zkus za chvíli znovu.", 429);
  await ukoncitPrihlaseni();
  return NextResponse.json({ message: "Byli jste odhlášeni." });
}
