import { NextResponse } from "next/server";
import { spustitDotaz, nacistRadek } from "@/lib/db";
import { klicKlienta, ocistitVstup, chybaJson, omezitPokusy, overitStejnyPuvod, precistJson } from "@/lib/http";

export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  if (!(await omezitPokusy("unsubscribe:" + klicKlienta(pozadavekAktualni), 12, 60 * 60 * 1000))) return chybaJson("Zkus to prosím později.", 429);
  const teloPozadavku = await precistJson(pozadavekAktualni);
  const tokenAktualni = ocistitVstup(teloPozadavku && typeof teloPozadavku === "object" && "token" in teloPozadavku ? teloPozadavku.token : "");
  if (tokenAktualni.length < 32 || tokenAktualni.length > 80) return chybaJson("Odkaz pro odhlášení není platný.", 400);

  const uzivatelAktualni = await nacistRadek<{ id: string }>("SELECT id FROM users WHERE unsubscribe_token = ? AND deleted_at IS NULL", [tokenAktualni]);
  if (!uzivatelAktualni) return chybaJson("Odkaz pro odhlášení není platný.", 404);
  await spustitDotaz("UPDATE users SET notify_new_offers = 0 WHERE id = ?", [uzivatelAktualni.id]);
  await spustitDotaz("UPDATE offer_notifications SET status = 'cancelled' WHERE user_id = ? AND status IN ('pending', 'failed')", [uzivatelAktualni.id]);
  return NextResponse.json({ message: "E-mailová oznámení jsou vypnutá." });
}
