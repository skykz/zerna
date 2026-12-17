import assert from "node:assert/strict";
import { order } from "../../../../src/loyalty.ts";
import { Orders } from "../../../../src/orders.ts";
import { unitPrice } from "../../../../src/payments.ts";

let cases = 0;
for (const previousGifts of [0, 1, 20]) {
  for (let progress = 0; progress < 6; progress++) {
    const before = {
      name: "Тест",
      cups: previousGifts * 6 + progress,
      visits: previousGifts + Number(progress > 0),
      gifts: previousGifts,
    };
    for (let count = 1; count <= 24; count++) {
      const context = JSON.stringify({ previousGifts, progress, count });
      // Count cups individually to check the two implementations independently.
      let stamps = progress;
      let free = 0;
      for (let i = 0; i < count; i++) {
        if (stamps === 5) {
          stamps = 0;
          free++;
        } else {
          stamps++;
        }
      }
      const after = order({ ...before }, count);
      const bill = new Orders().create(count, progress, unitPrice);
      assert.ok(bill, context);
      assert.equal(after.visits, before.visits + 1, context);
      assert.equal(after.cups, before.cups + count, context);
      assert.equal(after.cups % 6, stamps, context);
      assert.equal(after.gifts - before.gifts, free, context);
      assert.equal(bill.gifts, free, context);
      assert.equal(bill.amount, (count - free) * unitPrice, context);
      cases++;
    }
  }
}
console.log(`Расчёты кассы и сервера совпали. Проверено заказов: ${cases}.`);
