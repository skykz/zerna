export const unitPrice = 1200;
export const methods = ["Kaspi", "Карта"] as const;
export type Provider = (typeof methods)[number];
export type Bill = {
  id: string;
  code: string;
  count: number;
  gifts: number;
  amount: number;
  expires: number;
  state: "waiting" | "approved" | "declined" | "cancelled" | "expired";
  provider?: Provider;
};

export function money(amount: number) {
  return amount.toLocaleString("ru-RU") + " ₸";
}

export async function requestBill(
  data: Record<string, unknown>,
): Promise<Bill> {
  const res = await fetch("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (res.status >= 500) throw new TypeError("Нет связи с кассой");
  const json = await res.json();
  if (!res.ok) throw new Error(json.error);
  return json;
}
