import { randomInt, randomUUID } from "node:crypto";
import type { Bill, Provider } from "./payments";

const ttl = 5 * 60_000;
export class Orders {
  private tickets = new Map<string, Bill>();

  create(count: number, progress: number, price: number, now = Date.now()) {
    for (const [code, bill] of this.tickets) {
      if (bill.expires + 2 * ttl <= now) this.tickets.delete(code);
    }
    if (
      !Number.isSafeInteger(count) ||
      count < 1 ||
      !Number.isSafeInteger(count * price) ||
      !Number.isInteger(progress) ||
      progress < 0 ||
      progress > 5
    )
      return;
    let code: string;
    do {
      code = String(randomInt(100000, 1000000));
    } while (this.tickets.has(code));
    const gifts = Math.floor((progress + count) / 6);
    const bill: Bill = {
      id: randomUUID(),
      code,
      count,
      gifts,
      amount: (count - gifts) * price,
      expires: now + ttl,
      state: "waiting",
    };
    this.tickets.set(code, bill);
    return bill;
  }

  lookup(code: string, now = Date.now()) {
    const bill = this.tickets.get(code);
    if (bill && bill.state === "waiting" && now >= bill.expires)
      bill.state = "expired";
    return bill;
  }

  // One synchronous transition per ticket, including simultaneous guest and cashier clicks.
  finish(
    code: string,
    id: string,
    decision: "approved" | "declined" | "cancelled",
    provider?: Provider,
    now = Date.now(),
  ) {
    return decide(this.lookup(code, now), id, decision, provider);
  }
}

export function decide(
  bill: Bill | undefined,
  id: string,
  decision: "approved" | "declined" | "cancelled",
  provider?: Provider,
) {
  if (!bill || bill.id !== id) return;
  if (bill.state !== "waiting") return bill;
  if (
    decision !== "cancelled" &&
    (bill.amount > 0 ? !provider : provider || decision === "declined")
  )
    return;
  bill.state = decision;
  if (provider) bill.provider = provider;
  return bill;
}
