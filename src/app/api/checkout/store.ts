import { get, put, BlobPreconditionFailedError } from "@vercel/blob";
import { Orders, decide } from "../../../orders";
import type { Bill, Provider } from "../../../payments";

const path = (code: string) => `checkout/${code}.json`;
const options = {
  access: "private",
  contentType: "application/json",
  ttlDays: 1,
  addRandomSuffix: false,
} as const;

async function read(code: string) {
  const entry = await get(path(code), { access: "private", useCache: false });
  if (!entry || entry.statusCode !== 200) return;
  const bill: Bill = await new Response(entry.stream).json();
  if (bill.expires + 10 * 60_000 <= Date.now()) return;
  if (bill.state === "waiting" && bill.expires <= Date.now())
    bill.state = "expired";
  return { bill, etag: entry.blob.etag };
}

// All instances read the same immutable order details. Only the first decision
// can replace the waiting version, even if the guest and cashier race.
class SharedOrders {
  async create(count: number, progress: number, price: number) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const bill = new Orders().create(count, progress, price);
      if (!bill) return;
      try {
        await put(path(bill.code), JSON.stringify(bill), {
          ...options,
          allowOverwrite: false,
        });
        return bill;
      } catch (e) {
        if (
          !(e instanceof BlobPreconditionFailedError) &&
          !(e instanceof Error && /already exists/i.test(e.message))
        )
          throw e;
      }
    }
    throw new Error("Не удалось выделить код");
  }

  async lookup(code: string) {
    return (await read(code))?.bill;
  }

  async finish(
    code: string,
    id: string,
    decision: "approved" | "declined" | "cancelled",
    provider?: Provider,
  ) {
    const before = await read(code);
    if (!before || before.bill.id !== id) return;
    if (before.bill.state !== "waiting") return before.bill;
    const result = decide(before.bill, id, decision, provider);
    if (!result) return;
    try {
      await put(path(code), JSON.stringify(result), {
        ...options,
        allowOverwrite: true,
        ifMatch: before.etag,
      });
      return result;
    } catch (e) {
      if (!(e instanceof BlobPreconditionFailedError)) throw e;
      return this.lookup(code);
    }
  }
}

const scope = globalThis as typeof globalThis & { zernaOrders?: Orders };
export const orders =
  process.env.VERCEL || process.env.BLOB_READ_WRITE_TOKEN
    ? new SharedOrders()
    : (scope.zernaOrders ??= new Orders());
