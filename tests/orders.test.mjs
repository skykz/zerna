import { test } from "node:test";
import assert from "node:assert/strict";
import { Orders } from "../src/orders.ts";
import { unitPrice } from "../src/payments.ts";

test("Пять оплаченных и одна в подарок, код принимается один раз", () => {
  const store = new Orders();
  const { code, id, amount, gifts } = store.create(6, 0, unitPrice);
  assert.match(code, /^[1-9]\d{5}$/);
  assert.equal(amount, 5 * unitPrice);
  assert.equal(gifts, 1);
  assert.equal(store.finish(code, "wrong", "approved", "Kaspi"), undefined);
  assert.equal(store.finish(code, id, "approved"), undefined);
  assert.equal(store.finish(code, id, "approved", "Карта").state, "approved");
  assert.equal(store.finish(code, id, "declined", "Kaspi").provider, "Карта");
  assert.equal(store.finish(code, id, "cancelled").state, "approved");
});
test("Истечение срока, отмена и отказ необратимы", () => {
  const store = new Orders();
  for (const state of ["cancelled", "declined", "expired"]) {
    const { code, id, expires } = store.create(1, 0, unitPrice);
    if (state !== "expired")
      store.finish(code, id, state, state === "declined" ? "Kaspi" : undefined);
    assert.equal(
      store.finish(code, id, "approved", "Kaspi", expires).state,
      state,
    );
  }
});
test("Подарок без платежа, проверка параметров", () => {
  const store = new Orders();
  assert.equal(store.create(-1, 0, unitPrice), undefined);
  assert.equal(store.create(1, 6, unitPrice), undefined);
  const { code, id, amount } = store.create(1, 5, unitPrice);
  assert.equal(amount, 0);
  assert.equal(store.finish(code, id, "approved", "Карта"), undefined);
  assert.equal(store.finish(code, id, "approved").state, "approved");
});
