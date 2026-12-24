import assert from "node:assert/strict";
import { test } from "node:test";
import { fromCents, isPriceStep, sumLines, toCents } from "../src/lib/money";
import { dossierPrice } from "../src/lib/pricing";
import { newPricePlanSchema, priceItemsSchema } from "../src/server/modules/admin/admin.validation";

const line = (kind: string, unitPriceChf: string, quantity = 1) => ({ kind, label: "Line", quantity, unitPriceChf });
const accepts = (...items: unknown[]) => priceItemsSchema.safeParse({ items }).success;

test("amounts are exact in centimes", () => {
  assert.equal(toCents("119"), 11900);
  assert.equal(toCents("0.1"), 10);
  assert.equal(toCents("-20.05"), -2005);
  assert.equal(fromCents(-2005), "-20.05");
  assert.equal(fromCents(5), "0.05");
  assert.throws(() => toCents("1.005"));
  assert.throws(() => toCents(""));
  assert.equal(sumLines([{ quantity: 1, unitPriceChf: "119.00" }, { quantity: 2, unitPriceChf: "70.00" }, { quantity: 1, unitPriceChf: "-20.00" }]), 23900);
});

test("prices must be multiples of CHF 0.05", () => {
  assert.equal(isPriceStep(2999), false);
  assert.equal(accepts(line("base", "29.99")), false);
  assert.equal(accepts(line("base", "29.95")), true);
  assert.equal(accepts(line("base", "0")), true);
});

test("only discounts and adjustments can be negative", () => {
  assert.equal(accepts(line("base", "-79")), false);
  assert.equal(accepts(line("addon", "-70")), false);
  assert.equal(accepts(line("discount", "-20"), line("adjustment", "-5")), true);
  assert.equal(accepts(line("base", "79", 0)), false);
  const plan = { code: "test_plan", nameFr: "Test", nameEn: "Test", isActive: true };
  assert.equal(newPricePlanSchema.safeParse({ ...plan, kind: "base", priceChf: "-5" }).success, false);
  assert.equal(newPricePlanSchema.safeParse({ ...plan, kind: "discount", priceChf: "-5" }).success, true);
});

test("only a price saved by staff counts as agreed", () => {
  const facts = { civilStatus: "single", persons: [], situations: [] };
  assert.equal(dossierPrice({ ...facts, agreedPriceChf: null, planPriceChf: "99.00" }).source, "plan");
  assert.equal(dossierPrice({ ...facts, agreedPriceChf: null, planPriceChf: null }).source, "quote");
  assert.deepEqual(dossierPrice({ ...facts, agreedPriceChf: "0.00", planPriceChf: "99.00" }), { source: "agreed", total: 0 });
});
