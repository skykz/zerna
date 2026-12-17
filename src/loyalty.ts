export type Guest = {
  name: string;
  visits: number;
  cups: number;
  gifts: number;
};
export type Guests = Record<string, Guest>;

export function digits(value: string) {
  return value
    .replace(/\D/g, "")
    .replace(/^[78](?=\d{10}$)/, "")
    .slice(0, 10);
}

export function formatPhone(value: string) {
  const [a, b, c, d] = [
    value.slice(0, 3),
    value.slice(3, 6),
    value.slice(6, 8),
    value.slice(8),
  ];
  return a
    ? "(" +
        a +
        (a.length === 3 ? ") " : "") +
        b +
        (c ? "-" + c : "") +
        (d ? "-" + d : "")
    : "";
}

export function order(guest: Guest, count: number): Guest {
  if (!Number.isSafeInteger(count) || count < 1)
    throw new Error("Проверьте количество чашек");
  const cups = guest.cups + count;
  return {
    ...guest,
    visits: guest.visits + 1,
    cups,
    gifts: Math.floor(cups / 6),
  };
}

export function readGuests(raw: string | null): Guests {
  if (raw === null) return {};
  const data = JSON.parse(raw);
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    !Object.entries(data as Guests).every(
      ([phone, guest]) =>
        /^\d{10}$/.test(phone) &&
        typeof guest?.name === "string" &&
        guest.name.trim() &&
        [guest.visits, guest.cups, guest.gifts].every(
          (n) => Number.isSafeInteger(n) && n >= 0,
        ) &&
        guest.gifts === Math.floor(guest.cups / 6) &&
        guest.visits <= guest.cups,
    )
  )
    throw new Error("Повреждены данные гостей");
  return data;
}
