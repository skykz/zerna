import { signedIn } from "../../session";
import { orders } from "./store";
import { methods, unitPrice } from "../../../payments";

const error = (message: string, status = 400) =>
  Response.json({ error: message }, { status });
const invalid = () =>
  error("Код не найден. Проверьте цифры или попросите новый код.", 404);
let misses = 0,
  reset = 0;

export async function POST(req: Request) {
  if (req.headers.get("content-type") !== "application/json")
    return error("Неверный формат");
  try {
    return await processRequest(req);
  } catch {
    return error("Сервис подтверждения временно недоступен.", 503);
  }
}

async function processRequest(req: Request) {
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object") return error("Неверный запрос");
  const { action, code, id, provider } = data;
  if (action === "create" || action === "cancel" || action === "status") {
    if (!(await signedIn())) return error("Войдите в кассу ещё раз.", 401);
    if (action === "create") {
      const bill = await orders.create(data.count, data.progress, unitPrice);
      return bill ? Response.json(bill) : error("Проверьте количество чашек.");
    }
  }
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) return invalid();
  if (action === "lookup") {
    if (Date.now() >= reset) {
      reset = Date.now() + 30000;
      misses = 0;
    }
    if (misses >= 20)
      return error("Слишком много попыток. Повторите через 30 секунд.", 429);
    const bill = await orders.lookup(code);
    if (!bill) {
      misses++;
      return invalid();
    }
    if (bill.state !== "waiting")
      return error("Код уже использован или истёк. Попросите новый.");
    return Response.json(bill);
  }
  if (typeof id !== "string") return invalid();
  if (action === "status" || action === "cancel") {
    const bill =
      action === "status"
        ? await orders.lookup(code)
        : await orders.finish(code, id, "cancelled");
    return bill?.id === id ? Response.json(bill) : invalid();
  }
  if (action !== "pay" && action !== "decline")
    return error("Неизвестная операция");
  if (provider !== undefined && !methods.includes(provider))
    return error("Выберите способ оплаты.");
  const result = await orders.finish(
    code,
    id,
    action === "pay" ? "approved" : "declined",
    provider,
  );
  return result ? Response.json(result) : error("Проверьте способ оплаты.");
}
