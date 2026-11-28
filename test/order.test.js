const assert = require('node:assert/strict');
const test = require('node:test');
const {
  calculateOrderTotals,
  roundMoney,
} = require('../src/services/order.service');

test('order totals follow the shared money contract', () => {
  const result = calculateOrderTotals(
    [
      { product: 'one', unitPrice: 325.25, quantity: 2 },
      { product: 'two', unitPrice: 199.5, quantity: 1 },
    ],
    18,
  );

  assert.equal(result.items[0].lineTotal, 650.5);
  assert.equal(result.items[1].lineTotal, 199.5);
  assert.equal(result.subtotal, 850);
  assert.equal(result.itbisAmount, 153);
  assert.equal(result.total, 1003);
});

test('money is rounded to two decimal places', () => {
  assert.equal(roundMoney(10.005), 10.01);
  assert.equal(
    calculateOrderTotals(
      [{ product: 'one', unitPrice: 0.1, quantity: 3 }],
      18,
    ).total,
    0.35,
  );
});
