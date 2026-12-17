import test from "node:test";
import assert from "node:assert/strict";
import { digits, formatPhone, order, readGuests } from "../src/loyalty.ts";

const start = { name: "Камила", visits: 0, cups: 0, gifts: 0 };

test("Один заказ — один визит, каждая шестая чашка бесплатная", () => {
  const five = order(start, 5);
  assert.equal(five.gifts, 0);
  assert.deepEqual(order(five, 1), { ...start, visits: 2, cups: 6, gifts: 1 });
  assert.deepEqual(order(start, 6), { ...start, visits: 1, cups: 6, gifts: 1 });
  assert.deepEqual(order(start, 13), {
    ...start,
    visits: 1,
    cups: 13,
    gifts: 2,
  });
  assert.equal(order(five, 9).gifts, 2);
  assert.equal(start.visits, 0);
  for (const n of [0, -1, 1.5]) assert.throws(() => order(start, n));
});
test("Форматы одного номера совпадают", () => {
  for (const phone of ["+7 (777) 111-22-33", "87771112233", "7771112233"])
    assert.equal(formatPhone(digits(phone)), "(777) 111-22-33");
});
test("Проверка сохранённых данных перед записью", () => {
  const guests = { 7000000000: order(start, 12) };
  assert.deepEqual(readGuests(null), {});
  assert.deepEqual(readGuests(JSON.stringify(guests)), guests);
  for (const raw of ["{", "[]", "null", '{"7000000000":{}}'])
    assert.throws(() => readGuests(raw));
});
