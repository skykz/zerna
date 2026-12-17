"use server";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { sign } from "./session";

const failures = new Map<string, { count: number; until: number }>();

export async function login(data: FormData) {
  const ip = (await headers()).get("x-vercel-forwarded-for") || "local";
  const now = Date.now();
  for (const [key, value] of failures)
    if (value.until <= now) failures.delete(key);
  const recent = failures.get(ip) || { count: 0, until: now + 60000 };
  if (recent.count >= 6)
    return "Слишком много попыток. Повторите через минуту.";
  const pin = data.get("pin");
  const expected = process.env.CAFE_PIN;
  if (!expected || !/^\d{4}$/.test(expected) || !process.env.SESSION_SECRET)
    return "Вход не настроен. Обратитесь к владельцу.";
  if (
    typeof pin !== "string" ||
    !/^\d{4}$/.test(pin) ||
    !timingSafeEqual(Buffer.from(pin), Buffer.from(expected))
  ) {
    recent.count++;
    failures.set(ip, recent);
    await new Promise((resolve) => setTimeout(resolve, 700));
    return "Неверный PIN-код. Попробуйте ещё раз.";
  }
  failures.delete(ip);
  const id = randomBytes(24).toString("hex");
  (await cookies()).set("zerna", id + "." + sign(id), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

export async function logout() {
  (await cookies()).delete("zerna");
}
