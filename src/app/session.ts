import { cookies } from "next/headers";
import { createHmac } from "node:crypto";

export function sign(id: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("Не настроена подпись сессии");
  return createHmac("sha256", secret).update(id).digest("hex");
}

export async function signedIn() {
  const value = (await cookies()).get("zerna")?.value;
  if (!value || !process.env.SESSION_SECRET || !process.env.CAFE_PIN)
    return false;
  const [id, mac] = value.split(".");
  return !!id && mac === sign(id);
}
