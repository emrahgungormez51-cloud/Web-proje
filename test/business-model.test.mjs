import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAFE, propertyTerms, canAfford, createBusinessRecord, applySale, applyRestock } from '../src/business-model.js';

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
