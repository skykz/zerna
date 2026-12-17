"use server";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sign } from "./session";

export async function login(data: FormData) {
  const pin = data.get("pin");
  const expected = process.env.CAFE_PIN;
  if (!expected || !/^\d{4}$/.test(expected) || !process.env.SESSION_SECRET)
    return "Вход не настроен. Обратитесь к владельцу.";
  if (
    typeof pin !== "string" ||
    !/^\d{4}$/.test(pin) ||
    !timingSafeEqual(Buffer.from(pin), Buffer.from(expected))
  ) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    return "Неверный PIN-код. Попробуйте ещё раз.";
  }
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
