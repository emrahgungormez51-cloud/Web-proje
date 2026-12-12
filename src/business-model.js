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
    staffCount: 0,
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


export const DECOR_CATALOG = Object.freeze([
  Object.freeze({ id: 'table', label: 'Ahşap masa', price: 180, radius: 0.95 }),
  Object.freeze({ id: 'chair', label: 'Sandalye', price: 95, radius: 0.55 }),
  Object.freeze({ id: 'sofa', label: 'Koltuk', price: 340, radius: 1.15 }),
  Object.freeze({ id: 'plant', label: 'Saksı bitkisi', price: 120, radius: 0.55 }),
  Object.freeze({ id: 'lamp', label: 'Ayaklı lamba', price: 160, radius: 0.42 }),
]);

export function purchaseDecoration(record, cash, itemId, now = Date.now()) {
  if (!record || record.type !== CAFE.type) return { ok: false, reason: 'invalid-business' };
  const item = DECOR_CATALOG.find((entry) => entry.id === itemId);
  if (!item) return { ok: false, reason: 'invalid-item' };
  const decorations = Array.isArray(record.decorations) ? record.decorations : [];
  if (decorations.length >= 24) return { ok: false, reason: 'decoration-limit' };
  if (!canAfford(cash, item.price)) return { ok: false, reason: 'insufficient-funds' };
  const decoration = { id: item.id + '-' + now + '-' + decorations.length, itemId, x: 0, z: 0, rotation: 0 };
  return {
    ok: true,
    cost: item.price,
    cash: cash - item.price,
    decoration,
    record: { ...record, decorations: [...decorations, decoration] },
  };
}

export function refundLastDecoration(record, cash) {
  if (!record || record.type !== CAFE.type) return { ok: false, reason: 'invalid-business' };
  const decorations = Array.isArray(record.decorations) ? record.decorations : [];
  if (!decorations.length) return { ok: false, reason: 'nothing-to-remove' };
  const removed = decorations[decorations.length - 1];
  const item = DECOR_CATALOG.find((entry) => entry.id === removed.itemId);
  if (!item) return { ok: false, reason: 'invalid-item' };
  const refund = Math.floor(item.price * 0.5);
  return {
    ok: true,
    refund,
    removed,
    cash: cash + refund,
    record: { ...record, decorations: decorations.slice(0, -1) },
  };
}


export const STAFF = Object.freeze({ hireCost: 650, maxEmployees: 3 });

export function hireEmployee(record, cash) {
  if (!record || record.type !== CAFE.type) return { ok: false, reason: 'invalid-business' };
  const count = Number.isInteger(record.staffCount) ? record.staffCount : 0;
  if (count >= STAFF.maxEmployees) return { ok: false, reason: 'staff-limit' };
  if (!canAfford(cash, STAFF.hireCost)) return { ok: false, reason: 'insufficient-funds' };
  return { ok: true, cost: STAFF.hireCost, cash: cash - STAFF.hireCost,
    record: { ...record, staffCount: count + 1 } };
}

export function fireEmployee(record) {
  if (!record || record.type !== CAFE.type) return { ok: false, reason: 'invalid-business' };
  const count = Number.isInteger(record.staffCount) ? record.staffCount : 0;
  if (count <= 0) return { ok: false, reason: 'no-staff' };
  return { ok: true, record: { ...record, staffCount: count - 1 } };
}
