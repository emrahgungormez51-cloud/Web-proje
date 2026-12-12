import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAFE, propertyTerms, canAfford, createBusinessRecord, applySale, applyRestock, hireEmployee, fireEmployee, STAFF } from '../src/business-model.js';

test('commercial properties have predictable rent and purchase prices', () => {
  const a = propertyTerms({ w: 8, d: 8, district: 0 });
  const b = propertyTerms({ w: 8, d: 8, district: 1 });
  assert.ok(a.rent > b.rent);
  assert.equal(a.purchase, a.rent * CAFE.buyMultiplier);
});

test('a cafe starts with stock and validates rental or purchase mode', () => {
  assert.equal(createBusinessRecord('rent', 123).stock, CAFE.startingStock);
  assert.equal(createBusinessRecord('buy', 123).mode, 'buy');
  assert.throws(() => createBusinessRecord('lease', 123), TypeError);
});

test('sales consume one stock item and pay the configured amount', () => {
  const record = createBusinessRecord();
  const result = applySale(record);
  assert.equal(result.ok, true);
  assert.equal(result.record.stock, CAFE.startingStock - 1);
  assert.equal(result.revenue, CAFE.salePrice);
  assert.equal(record.stock, CAFE.startingStock);
  assert.equal(applySale({ ...record, stock: 0 }).reason, 'out-of-stock');
});

test('restocking requires money and respects the stock cap', () => {
  const record = createBusinessRecord();
  const result = applyRestock(record, CAFE.restockCost);
  assert.equal(result.ok, true);
  assert.equal(result.cash, 0);
  assert.equal(result.record.stock, CAFE.startingStock + CAFE.restockAmount);
  assert.equal(applyRestock(record, 0).reason, 'insufficient-funds');
  assert.equal(canAfford(12, 12), true);
  assert.equal(canAfford(11, 12), false);
});

test('decoration purchases persist and remove with a partial refund', async () => {
  const { DECOR_CATALOG, purchaseDecoration, refundLastDecoration } = await import('../src/business-model.js');
  const record = createBusinessRecord('rent', 123);
  const item = DECOR_CATALOG.find((entry) => entry.id === 'plant');
  const bought = purchaseDecoration(record, item.price + 20, 'plant', 456);
  assert.equal(bought.ok, true);
  assert.equal(bought.cash, 20);
  assert.equal(bought.record.decorations.length, 1);
  assert.equal(bought.decoration.id, 'plant-456-0');
  const removed = refundLastDecoration(bought.record, bought.cash);
  assert.equal(removed.ok, true);
  assert.equal(removed.cash, 20 + Math.floor(item.price * 0.5));
  assert.equal(removed.record.decorations.length, 0);
  assert.equal(refundLastDecoration(record, 100).reason, 'nothing-to-remove');
});

test('decoration catalog rejects unknown items and unaffordable purchases', async () => {
  const { purchaseDecoration } = await import('../src/business-model.js');
  const record = createBusinessRecord();
  assert.equal(purchaseDecoration(record, 999, 'unknown').reason, 'invalid-item');
  assert.equal(purchaseDecoration(record, 0, 'sofa').reason, 'insufficient-funds');
});


test('staff can be hired up to the limit and dismissed', () => {
  const record = createBusinessRecord();
  const hired = hireEmployee(record, STAFF.hireCost);
  assert.equal(hired.ok, true);
  assert.equal(hired.cash, 0);
  assert.equal(hired.record.staffCount, 1);
  const second = hireEmployee(hired.record, STAFF.hireCost);
  assert.equal(second.record.staffCount, 2);
  const third = hireEmployee(second.record, STAFF.hireCost);
  const capped = hireEmployee(third.record, 9999);
  assert.equal(capped.reason, 'staff-limit');
  const dismissed = fireEmployee(third.record);
  assert.equal(dismissed.record.staffCount, 2);
  assert.equal(fireEmployee(record).reason, 'no-staff');
  assert.equal(hireEmployee(record, 0).reason, 'insufficient-funds');
});
