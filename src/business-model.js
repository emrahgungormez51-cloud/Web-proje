export const CAFE = Object.freeze({
  type: 'cafe',
  label: 'Kafe',
  startingCash: 3200,
  rentBase: 850,
  buyMultiplier: 28,
  startingStock: 20,
  restockAmount: 16,
  restockCost: 300,
  salePrice: 45,
});

export function propertyTerms(building) {
  const area = Math.max(36, building.w * building.d);
  const districtPremium = building.district === 0 ? 380 : 120;
  const rent = Math.round((CAFE.rentBase + area * 0.24 + districtPremium) / 10) * 10;
  return Object.freeze({ rent, purchase: rent * CAFE.buyMultiplier });
}

export function canAfford(cash, amount) {
  return Number.isFinite(cash) && Number.isFinite(amount) && cash >= amount && amount >= 0;
}

export function createBusinessRecord(mode = 'rent', now = Date.now()) {
  if (mode !== 'rent' && mode !== 'buy') throw new TypeError('mode must be rent or buy');
  return {
    type: CAFE.type,
    mode,
    stock: CAFE.startingStock,
    level: 1,
    openedAt: now,
    sales: 0,
    revenue: 0,
  };
}

export function applySale(record) {
  if (!record || record.type !== CAFE.type) return { ok: false, reason: 'invalid-business' };
  if (!Number.isInteger(record.stock) || record.stock <= 0) return { ok: false, reason: 'out-of-stock' };
  const next = { ...record, stock: record.stock - 1, sales: (record.sales || 0) + 1, revenue: (record.revenue || 0) + CAFE.salePrice };
  return { ok: true, revenue: CAFE.salePrice, record: next };
}

export function applyRestock(record, cash) {
  if (!record || record.type !== CAFE.type) return { ok: false, reason: 'invalid-business' };
  if (record.stock >= 40) return { ok: false, reason: 'stock-full' };
  if (!canAfford(cash, CAFE.restockCost)) return { ok: false, reason: 'insufficient-funds' };
  const amount = Math.min(CAFE.restockAmount, 40 - record.stock);
  return { ok: true, cost: CAFE.restockCost, amount, cash: cash - CAFE.restockCost, record: { ...record, stock: record.stock + amount } };
}
