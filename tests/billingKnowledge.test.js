const test = require("node:test");
const assert = require("node:assert/strict");

const {
  calculateBillingKnowledge
} = require("../src/services/billingKnowledge");

test("1 router and 10 customers costs TZS 15000", () => {
  assert.equal(calculateBillingKnowledge(1, 10).monthlyFeeTzs, 15000);
});

test("3 routers and 20 customers costs TZS 30000", () => {
  assert.equal(calculateBillingKnowledge(3, 20).monthlyFeeTzs, 30000);
});

test("6 routers and 20 customers costs TZS 30000", () => {
  assert.equal(calculateBillingKnowledge(6, 20).monthlyFeeTzs, 30000);
});

test("2 routers and 31 customers costs TZS 45000", () => {
  assert.equal(calculateBillingKnowledge(2, 31).monthlyFeeTzs, 45000);
});

test("zero routers and zero customers costs TZS 0", () => {
  assert.equal(calculateBillingKnowledge(0, 0).monthlyFeeTzs, 0);
});

test("rejects negative counts", () => {
  assert.throws(() => calculateBillingKnowledge(-1, 10));
});
