import { test } from "node:test";
import assert from "node:assert/strict";
import { purchaseCode } from "../src/qr.ts";

const origin = "https://coffee.example";

test("Сканер извлекает код из ссылки кассы, не переходя по ней", () => {
  assert.equal(purchaseCode(origin + "/confirm#123456", origin), "123456");
});

test("Сканер отклоняет чужие ссылки, PIN персонала и произвольные данные", () => {
  for (const text of [
    "123456",
    "https://coffee.example.other.example/confirm#123456",
    "https://other.example/confirm#123456",
    origin + "/confirm#1234",
    origin + "/confirm#1234567",
    origin + "/confirm#123456?extra",
    origin + "/other#123456",
    "javascript:alert(1)",
  ])
    assert.equal(purchaseCode(text, origin), undefined);
});
