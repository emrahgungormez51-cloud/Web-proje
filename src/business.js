import * as THREE from 'three';
import { CAFE, DECOR_CATALOG, canAfford, createBusinessRecord, propertyTerms, purchaseDecoration, refundLastDecoration, hireEmployee, fireEmployee, STAFF } from './business-model.js';
import { CafeInterior } from './interior.js';

const SAVE_KEY = 'city-tycoon-save-v1';
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class BusinessManager {
  constructor(world, cityMesh) {
    this.world = world;
    this.cityMesh = cityMesh;
    this.records = {};
    this.interior = null;
    this.activeProperty = null;
    this.offerProperty = null;
    this.saveTimer = 0;
    this.properties = this.findProperties();
    this.signs = new Map();
    this.createSigns();
    this.createOfferDialog();
    this.createDecorPanel();
    this.createStaffPanel();
    this.decorSelection = null;
    this.decorRotation = 0;
    this.restoreSave();
  }

  findProperties() {
    const city = this.world.city;
    const candidates = [];
    for (let i = 0; i < city.buildings.length; i++) {
      const b = city.buildings[i];
      if (b.district !== 0 && b.district !== 1) continue;
      const minX = b.x - b.w / 2, maxX = b.x + b.w / 2;
      const minZ = b.z - b.d / 2, maxZ = b.z + b.d / 2;
      let best = null, bestDistance = Infinity;
      for (const [tx, tz] of city.sidewalkTiles) {
        const x = (tx + 0.5) * city.TILE;
        const z = (tz + 0.5) * city.TILE;
        const edgeX = clamp(x, minX, maxX);
        const edgeZ = clamp(z, minZ, maxZ);
        const distance = Math.hypot(x - edgeX, z - edgeZ);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = { x, z };
        }
      }
      if (!best || bestDistance > 12.5) continue;
      const dx = best.x - b.x, dz = best.z - b.z;
      let sign;
      if (Math.abs(dx) > Math.abs(dz)) {
        sign = {
          x: dx >= 0 ? maxX + 0.12 : minX - 0.12,
          z: clamp(best.z, minZ + 0.6, maxZ - 0.6),
        };
      } else {
        sign = {
          x: clamp(best.x, minX + 0.6, maxX - 0.6),
          z: dz >= 0 ? maxZ + 0.12 : minZ - 0.12,
        };
      }
      candidates.push({
        id: String(i),
        index: i,
        building: b,
        door: best,
        sign,
        terms: propertyTerms(b),
      });
    }
    candidates.sort((a, b) =>
      Math.hypot(a.door.x - city.spawn.x, a.door.z - city.spawn.z) -
      Math.hypot(b.door.x - city.spawn.x, b.door.z - city.spawn.z));
    return candidates.slice(0, 42);
  }

  createSigns() {
    for (const property of this.properties) {
      const canvas = document.createElement('canvas');
      canvas.width = 512; canvas.height = 160;
      const texture = new THREE.CanvasTexture(canvas);
      const material = new THREE.MeshStandardMaterial({
        map: texture, transparent: true, side: THREE.DoubleSide,
        roughness: 0.72, metalness: 0.08, emissive: 0x202020,
      });
      const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.3), material);
      const sideX = Math.abs(property.sign.x - property.building.x) > Math.abs(property.sign.z - property.building.z);
      if (sideX) signMesh.rotation.y = property.sign.x >= property.building.x ? Math.PI / 2 : -Math.PI / 2;
      else signMesh.rotation.y = property.sign.z >= property.building.z ? 0 : Math.PI;
      const nx = sideX ? Math.sign(property.sign.x - property.building.x) : 0;
      const nz = sideX ? 0 : Math.sign(property.sign.z - property.building.z);
      signMesh.position.set(property.sign.x + nx * 0.09, 2.7, property.sign.z + nz * 0.09);
      signMesh.castShadow = true;
      property.canvas = canvas;
      property.texture = texture;
      property.sprite = signMesh;
      this.world.scene.add(signMesh);
      this.signs.set(property.id, signMesh);
      this.updateSign(property);
    }
  }

  updateSign(property) {
    const ctx = property.canvas.getContext('2d');
    const record = this.records[property.id];
    ctx.clearRect(0, 0, 512, 160);
    ctx.fillStyle = record ? '#164b3a' : '#24333d';
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = record ? '#7bf0b4' : '#f0bf63';
    ctx.fillRect(0, 0, 512, 11);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px Segoe UI, sans-serif';
    ctx.fillText(record ? 'SENİN KAFEN' : 'KİRALIK  •  SATILIK', 256, 82);
    property.texture.needsUpdate = true;
  }

  createOfferDialog() {
    const style = document.createElement('style');
    style.textContent = `
      #ct-offer{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;
        padding:18px;background:rgba(5,9,13,.78);font-family:Segoe UI,system-ui,sans-serif}
      #ct-offer .panel{width:min(460px,100%);padding:24px;border:1px solid rgba(240,191,99,.55);
        border-radius:16px;background:linear-gradient(145deg,#202b31,#10171c);box-shadow:0 24px 80px #0009;color:#f5f1e8}
      #ct-offer h2{font-size:26px;margin:0 0 8px;color:#f1c36f}
      #ct-offer p{color:#b8c4c7;line-height:1.5;margin:8px 0 18px}
      #ct-offer .prices{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:16px 0}
      #ct-offer .price{padding:12px;border-radius:10px;background:#ffffff0c}
      #ct-offer .price small{display:block;color:#9eacb0;margin-bottom:5px}
      #ct-offer .price strong{font-size:21px;color:#fff}
      #ct-offer .actions{display:flex;gap:10px;flex-wrap:wrap}
      #ct-offer button{flex:1;min-width:110px;padding:12px 14px;border:0;border-radius:9px;
        font-weight:700;font-size:15px;cursor:pointer}
      #ct-offer .rent{background:#e4b65e;color:#172025}
      #ct-offer .buy{background:#67c99b;color:#10221b}
      #ct-offer .cancel{background:#39464c;color:#edf3f4}
      @media(max-width:420px){#ct-offer .panel{padding:18px}#ct-offer h2{font-size:22px}}
    `;
    document.head.appendChild(style);
    this.dialog = document.createElement('div');
    this.dialog.id = 'ct-offer';
    this.dialog.innerHTML = `
      <div class="panel" role="dialog" aria-modal="true" aria-labelledby="ct-offer-title">
        <h2 id="ct-offer-title">Boş dükkân</h2>
        <p>Bu dükkânı kiralayarak veya satın alarak kendi kafeni açabilirsin. İşletmeye girip müşterilere satış yapabilirsin.</p>
        <div class="prices">
          <div class="price"><small>İlk dönem kira</small><strong id="ct-rent-price"></strong></div>
          <div class="price"><small>Satın alma</small><strong id="ct-buy-price"></strong></div>
        </div>
        <div class="actions">
          <button type="button" class="rent" id="ct-rent">Kirala</button>
          <button type="button" class="buy" id="ct-buy">Satın al</button>
          <button type="button" class="cancel" id="ct-cancel">Vazgeç</button>
        </div>
      </div>`;
    document.body.appendChild(this.dialog);
    this.dialog.querySelector('#ct-cancel').addEventListener('click', () => this.closeOffer());
    this.dialog.querySelector('#ct-rent').addEventListener('click', () => this.acquire('rent'));
    this.dialog.querySelector('#ct-buy').addEventListener('click', () => this.acquire('buy'));
  }


  createDecorPanel() {
    const style = document.createElement('style');
    style.textContent = `
      #ct-decor{position:fixed;z-index:45;left:50%;bottom:18px;transform:translateX(-50%);
        width:min(620px,calc(100vw - 24px));display:none;flex-direction:column;gap:9px;
        padding:13px;border:1px solid #d8ad5e88;border-radius:14px;
        background:rgba(16,23,28,.97);color:#f6f1e7;font:14px system-ui,sans-serif;
        box-shadow:0 12px 44px #0009}
      #ct-decor .head{display:flex;justify-content:space-between;gap:12px;color:#f1c36f;font-weight:800}
      #ct-decor .catalog{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px}
      #ct-decor button{border:1px solid #ffffff28;border-radius:9px;padding:9px 5px;
        background:#26343b;color:#fff;font:600 12px system-ui,sans-serif}
      #ct-decor button.selected{border-color:#f1c36f;background:#65502e}
      #ct-decor .actions{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
      #ct-decor .actions button{font-size:13px}
      #ct-decor #ct-place{background:#b9873c;color:#182027}
      #ct-decor #ct-decor-close{background:#3b464c}
      #ct-decor .note{font-size:12px;line-height:1.4;color:#aebbc0}#ct-decor:before{content:'＋';position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);font:700 28px system-ui;color:#6ee7a8;text-shadow:0 1px 5px #000;pointer-events:none}
      @media(max-width:480px){#ct-decor{bottom:166px;padding:9px}#ct-decor .catalog{grid-template-columns:repeat(3,minmax(0,1fr))}}
    `;
    document.head.appendChild(style);
    this.decorPanel = document.createElement('section');
    this.decorPanel.id = 'ct-decor';
    this.decorPanel.innerHTML = `
      <div class="head"><span>KAFE DEKORASYONU</span><span id="ct-decor-cash"></span></div>
      <div class="catalog"></div>
      <div class="actions">
        <button type="button" id="ct-rotate">Döndür 90°</button>
        <button type="button" id="ct-place">Yerleştir</button>
        <button type="button" id="ct-undo">Son eşyayı kaldır</button>
      </div>
      <div class="note" id="ct-decor-note">Eşya seç; kameranın ortasındaki nişangâhı zeminde istediğin noktaya getir. Uygun yerleşimi onayla.</div>
      <button type="button" id="ct-decor-close">Dekorasyon modunu kapat</button>`;
    document.body.appendChild(this.decorPanel);
    const catalog = this.decorPanel.querySelector('.catalog');
    for (const item of DECOR_CATALOG) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.item = item.id;
      button.textContent = item.label + ' · $' + item.price;
      button.addEventListener('click', () => this.selectDecoration(item.id));
      catalog.appendChild(button);
    }
    this.decorPanel.querySelector('#ct-rotate').addEventListener('click', () => {
      this.decorRotation = (this.decorRotation + 1) % 4;
      this.decorNote('Dönüş: ' + (this.decorRotation * 90) + ' derece.');
    });
    this.decorPanel.querySelector('#ct-place').addEventListener('click', () => this.placeSelectedDecoration());
    this.decorPanel.querySelector('#ct-undo').addEventListener('click', () => this.removeLastDecoration());
    this.decorPanel.querySelector('#ct-decor-close').addEventListener('click', () => this.closeDecorPanel());
  }

  createStaffPanel() {
    const style = document.createElement('style');
    style.textContent = '#ct-staff{position:fixed;z-index:46;left:50%;top:50%;transform:translate(-50%,-50%);' +
      'width:min(420px,calc(100vw - 28px));display:none;flex-direction:column;gap:12px;padding:18px;' +
      'border:1px solid #d8ad5e88;border-radius:14px;background:rgba(16,23,28,.98);color:#f6f1e7;' +
      'font:14px system-ui,sans-serif;box-shadow:0 16px 54px #000b}' +
      '#ct-staff h3{margin:0;color:#f1c36f;font-size:20px}#ct-staff p{margin:0;color:#c1cbd0;line-height:1.5}' +
      '#ct-staff .actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
      '#ct-staff button{border:1px solid #ffffff2b;border-radius:9px;padding:12px;background:#293840;color:#fff;font-weight:700}' +
      '#ct-staff #ct-hire{background:#b9873c;color:#182027}#ct-staff #ct-staff-close{grid-column:1/-1;background:#3b464c}';
    style.textContent += '#ct-staff-open{position:fixed;z-index:45;right:16px;top:46%;display:none;padding:13px 16px;' +
      'border:1px solid #e6b65c;border-radius:12px;background:rgba(25,39,45,.96);color:#fff;' +
      'font:700 14px system-ui,sans-serif;box-shadow:0 5px 18px #0008;touch-action:manipulation}' +
      '#ct-staff-open:active{transform:scale(.97);background:#b9873c;color:#182027}';
    document.head.appendChild(style);
    this.staffOpenButton = document.createElement('button');
    this.staffOpenButton.id = 'ct-staff-open';
    this.staffOpenButton.type = 'button';
    this.staffOpenButton.textContent = 'PERSONEL';
    this.staffOpenButton.addEventListener('click', () => this.toggleStaff());
    document.body.appendChild(this.staffOpenButton);
    this.staffPanel = document.createElement('section');
    this.staffPanel.id = 'ct-staff';
    this.staffPanel.innerHTML = '<h3>PERSONEL YÖNETİMİ</h3>' +
      '<p id="ct-staff-info"></p>' +
      '<p>Çalışan kasada sipariş alır, müşteriyi masaya yönlendirir ve ödemeyi tamamlar. İşe alım bedeli: $' + STAFF.hireCost + '.</p>' +
      '<div class="actions"><button type="button" id="ct-hire">Personel işe al</button>' +
      '<button type="button" id="ct-fire">Personeli işten çıkar</button>' +
      '<button type="button" id="ct-staff-close">Kapat</button></div>';
    document.body.appendChild(this.staffPanel);
    this.staffPanel.querySelector('#ct-hire').addEventListener('click', () => this.hireStaff());
    this.staffPanel.querySelector('#ct-fire').addEventListener('click', () => this.fireStaff());
    this.staffPanel.querySelector('#ct-staff-close').addEventListener('click', () => this.staffPanel.style.display = 'none');
  }

  toggleStaff() {
    if (!this.interior || !this.activeProperty) {
      this.world.hud.toast('Personel yönetimi için önce kendi işletmene gir.');
      return;
    }
    const open = this.staffPanel.style.display !== 'flex';
    this.staffPanel.style.display = open ? 'flex' : 'none';
    if (open) this.refreshStaffPanel();
  }

  refreshStaffPanel() {
    if (!this.staffPanel || !this.activeProperty) return;
    const record = this.records[this.activeProperty.id];
    const count = Number.isInteger(record?.staffCount) ? record.staffCount : 0;
    this.staffPanel.querySelector('#ct-staff-info').textContent =
      'Çalışan sayısı: ' + count + ' / ' + STAFF.maxEmployees +
      ' · Kasa otomasyonu: ' + (count > 0 ? 'Aktif' : 'Kapalı');
    this.staffPanel.querySelector('#ct-hire').disabled = count >= STAFF.maxEmployees;
    this.staffPanel.querySelector('#ct-fire').disabled = count <= 0;
  }

  hireStaff() {
    if (!this.activeProperty) return;
    const record = this.records[this.activeProperty.id];
    const result = hireEmployee(record, this.world.cash);
    if (!result.ok) {
      const messages = {
        'staff-limit': 'En fazla ' + STAFF.maxEmployees + ' personel çalıştırabilirsin.',
        'insufficient-funds': 'Personel işe almak için $' + STAFF.hireCost + ' gerekiyor.',
      };
      this.world.hud.toast(messages[result.reason] || 'Personel işe alınamadı.');
      return;
    }
    this.world.cash = result.cash;
    this.records[this.activeProperty.id] = result.record;
    this.interior.record = result.record;
    this.interior.refreshStaff();
    this.save();
    this.world.hud.setCash(this.world.cash, this.world.pendingCash);
    this.refreshStaffPanel();
    this.world.hud.toast('Yeni personel işe alındı.');
  }

  fireStaff() {
    if (!this.activeProperty) return;
    const record = this.records[this.activeProperty.id];
    const result = fireEmployee(record);
    if (!result.ok) {
      this.world.hud.toast('İşten çıkarılacak personel yok.');
      return;
    }
    this.records[this.activeProperty.id] = result.record;
    this.interior.record = result.record;
    this.interior.refreshStaff();
    this.save();
    this.refreshStaffPanel();
    this.world.hud.toast('Personel işten çıkarıldı.');
  }

  decorNote(message) {
    const node = this.decorPanel?.querySelector('#ct-decor-note');
    if (node) node.textContent = message;
  }

  selectDecoration(itemId) {
    this.decorSelection = itemId;
    for (const button of this.decorPanel.querySelectorAll('[data-item]')) {
      button.classList.toggle('selected', button.dataset.item === itemId);
    }
    const item = DECOR_CATALOG.find((entry) => entry.id === itemId);
    this.decorNote(item.label + ' seçildi. Nişangâhı zeminde istediğin yere getir; yeşil önizleme uygundur. Ücret: 
  }

  toggleDecor() {
    if (!this.interior) {
      this.world.hud.toast('Dekorasyon için önce kendi kafene gir.');
      return;
    }
    if (this.decorPanel.style.display === 'flex') {
      this.closeDecorPanel();
    } else {
      this.decorPanel.style.display = 'flex';
      this.decorPanel.querySelector('#ct-decor-cash').textContent = 'Bakiye: $' + this.world.cash.toLocaleString('tr-TR');
    }
  }

  closeDecorPanel() {
    if (this.decorPanel) this.decorPanel.style.display = 'none';
    this.interior?.setPlacementPreview(null, null);
    this.decorSelection = null;
  }

  placeSelectedDecoration() {
    if (!this.interior || !this.activeProperty || !this.decorSelection) {
      this.decorNote('Önce katalogdan eşya seç.');
      return;
    }
    const placement = this.interior.getAimPlacement(this.decorSelection, this.decorRotation);
    if (!placement.ok) {
      this.decorNote(placement.reason);
      return;
    }
    const current = this.records[this.activeProperty.id];
    const purchase = purchaseDecoration(current, this.world.cash, this.decorSelection);
    if (!purchase.ok) {
      this.decorNote(purchase.reason === 'insufficient-funds' ? 'Yeterli paran yok.' : 'Eşya satın alınamadı.');
      return;
    }
    const placed = { ...purchase.decoration, x: placement.x, z: placement.z, rotation: placement.rotation };
    purchase.record.decorations[purchase.record.decorations.length - 1] = placed;
    this.world.cash = purchase.cash;
    this.records[this.activeProperty.id] = purchase.record;
    this.interior.record = purchase.record;
    this.interior.addDecoration(placed);
    this.save();
    this.decorPanel.querySelector('#ct-decor-cash').textContent = 'Bakiye: $' + this.world.cash.toLocaleString('tr-TR');
    this.world.hud.setCash(this.world.cash, this.world.pendingCash);
    this.decorNote('Eşya yerleştirildi ve kaydedildi.');
  }

  removeLastDecoration() {
    if (!this.interior || !this.activeProperty) return;
    const current = this.records[this.activeProperty.id];
    const result = refundLastDecoration(current, this.world.cash);
    if (!result.ok) {
      this.decorNote('Kaldırılacak eşya yok.');
      return;
    }
    this.interior.removeDecoration(result.removed.id);
    this.world.cash = result.cash;
    this.records[this.activeProperty.id] = result.record;
    this.interior.record = result.record;
    this.save();
    this.decorPanel.querySelector('#ct-decor-cash').textContent = 'Bakiye: $' + this.world.cash.toLocaleString('tr-TR');
    this.world.hud.setCash(this.world.cash, this.world.pendingCash);
    this.decorNote('Eşya kaldırıldı. Ücretinin yarısı iade edildi.');
  }

  restoreSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved && typeof saved === 'object') {
          this.records = saved.businesses && typeof saved.businesses === 'object' ? saved.businesses : {};
          this.world.cash = Number.isFinite(saved.cash) ? Math.max(0, saved.cash) : CAFE.startingCash;
        } else this.world.cash = CAFE.startingCash;
      } else this.world.cash = CAFE.startingCash;
    } catch {
      this.records = {};
      this.world.cash = CAFE.startingCash;
    }
    for (const property of this.properties) this.updateSign(property);
    this.world.hud.setCash(this.world.cash, this.world.pendingCash);
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        cash: this.world.cash,
        businesses: this.records,
      }));
    } catch {
      this.world.hud.toast('Kayıt yapılamadı. Tarayıcı depolama alanını kontrol et.');
    }
  }

  nearestProperty(maxDistance = 7.5) {
    if (this.world.player.vehicle || this.world.inInterior) return null;
    const p = this.world.player.pos;
    let best = null, bestDistance = maxDistance;
    for (const property of this.properties) {
      const d = Math.hypot(p.x - property.door.x, p.z - property.door.z);
      if (d < bestDistance) { best = property; bestDistance = d; }
    }
    return best ? { property: best, distance: bestDistance } : null;
  }

  update(dt) {
    this.saveTimer += dt;
    if (this.saveTimer >= 12) { this.saveTimer = 0; this.save(); }
    if (this.interior) {
      if (this.decorPanel?.style.display === 'flex' && this.decorSelection) {
        const placement = this.interior.getAimPlacement(this.decorSelection, this.decorRotation);
        this.interior.setPlacementPreview(this.decorSelection, placement);
      } else {
        this.interior.setPlacementPreview(null, null);
      }
      this.interior.update(dt);
      this.world.hud.setCash(this.world.cash, this.world.pendingCash);
      return true;
    }
    const near = this.nearestProperty();
    if (near) {
      const owned = !!this.records[near.property.id];
      this.world.hud.hint(owned ? 'E — İşletmene gir' : 'E — Dükkânı kirala / satın al');
    } else {
      this.world.hud.hint('');
    }
    return false;
  }

  handleInteract() {
    if (this.interior) {
      const result = this.interior.interact();
      if (result.action === 'exit') {
        this.exit();
      } else if (result.action === 'sale') {
        this.world.addCash(result.revenue);
        this.save();
        this.world.hud.toast('Satış tamamlandı: +$' + result.revenue);
      } else if (result.action === 'restock') {
        this.save();
        this.world.hud.toast('Stok yenilendi: +' + result.amount + ' ürün');
      } else if (result.action === 'message') {
        this.world.hud.toast(result.text);
      }
      return true;
    }
    if (this.dialog?.style.display === 'flex') return true;
    const near = this.nearestProperty();
    if (!near) return false;
    const property = near.property;
    if (this.records[property.id]) {
      this.enter(property);
    } else {
      this.openOffer(property);
    }
    return true;
  }

  openOffer(property) {
    this.offerProperty = property;
    this.dialog.querySelector('#ct-rent-price').textContent = '$' + property.terms.rent.toLocaleString('tr-TR');
    this.dialog.querySelector('#ct-buy-price').textContent = '$' + property.terms.purchase.toLocaleString('tr-TR');
    this.dialog.style.display = 'flex';
  }

  closeOffer() {
    if (this.dialog) this.dialog.style.display = 'none';
    this.offerProperty = null;
  }

  acquire(mode) {
    const property = this.offerProperty;
    if (!property) return;
    const cost = mode === 'rent' ? property.terms.rent : property.terms.purchase;
    if (!canAfford(this.world.cash, cost)) {
      this.world.hud.toast('Yeterli paran yok. Gerekli tutar: $' + cost.toLocaleString('tr-TR'));
      return;
    }
    this.world.cash -= cost;
    this.records[property.id] = createBusinessRecord(mode);
    this.closeOffer();
    this.updateSign(property);
    this.save();
    this.world.hud.setCash(this.world.cash, this.world.pendingCash);
    this.world.hud.toast(mode === 'rent' ? 'Dükkânı kiraladın. Kafen hazır!' : 'Dükkânı satın aldın. Kafen hazır!');
    this.enter(property);
  }

  enter(property) {
    this.closeOffer();
    this.activeProperty = property;
    this.world.player.pos.set(property.door.x, 0, property.door.z);
    this.world.player.vehicle = null;
    this.world.player.mesh.visible = true;
    this.world.player.gun.visible = false;
    this.world.hud.setWeapon(null);
    this.world.hud.hint('');
    const mapbox = document.getElementById('mapbox');
    if (mapbox) mapbox.style.display = 'none';
    this.interior = new CafeInterior(this.world, property, this.records[property.id], (record) => {
      this.records[property.id] = record;
      this.save();
    });
    this.world.player.pos.z = 4.4;
    this.world.player.mesh.position.copy(this.world.player.pos);
    this.world.interior = this.interior;
    this.staffOpenButton.style.display = 'block';
  }

  exit() {
    if (!this.interior) return;
    this.interior.close();
    this.interior = null;
    this.world.interior = null;
    this.activeProperty = null;
    this.staffPanel.style.display = 'none';
    this.staffOpenButton.style.display = 'none';
    this.closeDecorPanel();
    const mapbox = document.getElementById('mapbox');
    if (mapbox) mapbox.style.display = '';
    this.world.hud.setWeapon(this.world.weapons.weapon.name);
    this.world.hud.setCash(this.world.cash, this.world.pendingCash);
    this.save();
  }
}
 + item.price + '.');
  }

  toggleDecor() {
    if (!this.interior) {
      this.world.hud.toast('Dekorasyon için önce kendi kafene gir.');
      return;
    }
    if (this.decorPanel.style.display === 'flex') {
      this.closeDecorPanel();
    } else {
      this.decorPanel.style.display = 'flex';
      this.decorPanel.querySelector('#ct-decor-cash').textContent = 'Bakiye: $' + this.world.cash.toLocaleString('tr-TR');
    }
  }

  closeDecorPanel() {
    if (this.decorPanel) this.decorPanel.style.display = 'none';
    this.decorSelection = null;
  }

  placeSelectedDecoration() {
    if (!this.interior || !this.activeProperty || !this.decorSelection) {
      this.decorNote('Önce katalogdan eşya seç.');
      return;
    }
    const placement = this.interior.getAimPlacement(this.decorSelection, this.decorRotation);
    if (!placement.ok) {
      this.decorNote(placement.reason);
      return;
    }
    const current = this.records[this.activeProperty.id];
    const purchase = purchaseDecoration(current, this.world.cash, this.decorSelection);
    if (!purchase.ok) {
      this.decorNote(purchase.reason === 'insufficient-funds' ? 'Yeterli paran yok.' : 'Eşya satın alınamadı.');
      return;
    }
    const placed = { ...purchase.decoration, x: placement.x, z: placement.z, rotation: placement.rotation };
    purchase.record.decorations[purchase.record.decorations.length - 1] = placed;
    this.world.cash = purchase.cash;
    this.records[this.activeProperty.id] = purchase.record;
    this.interior.record = purchase.record;
    this.interior.addDecoration(placed);
    this.save();
    this.decorPanel.querySelector('#ct-decor-cash').textContent = 'Bakiye: $' + this.world.cash.toLocaleString('tr-TR');
    this.world.hud.setCash(this.world.cash, this.world.pendingCash);
    this.decorNote('Eşya yerleştirildi ve kaydedildi.');
  }

  removeLastDecoration() {
    if (!this.interior || !this.activeProperty) return;
    const current = this.records[this.activeProperty.id];
    const result = refundLastDecoration(current, this.world.cash);
    if (!result.ok) {
      this.decorNote('Kaldırılacak eşya yok.');
      return;
    }
    this.interior.removeDecoration(result.removed.id);
    this.world.cash = result.cash;
    this.records[this.activeProperty.id] = result.record;
    this.interior.record = result.record;
    this.save();
    this.decorPanel.querySelector('#ct-decor-cash').textContent = 'Bakiye: $' + this.world.cash.toLocaleString('tr-TR');
    this.world.hud.setCash(this.world.cash, this.world.pendingCash);
    this.decorNote('Eşya kaldırıldı. Ücretinin yarısı iade edildi.');
  }

  restoreSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved && typeof saved === 'object') {
          this.records = saved.businesses && typeof saved.businesses === 'object' ? saved.businesses : {};
          this.world.cash = Number.isFinite(saved.cash) ? Math.max(0, saved.cash) : CAFE.startingCash;
        } else this.world.cash = CAFE.startingCash;
      } else this.world.cash = CAFE.startingCash;
    } catch {
      this.records = {};
      this.world.cash = CAFE.startingCash;
    }
    for (const property of this.properties) this.updateSign(property);
    this.world.hud.setCash(this.world.cash, this.world.pendingCash);
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        cash: this.world.cash,
        businesses: this.records,
      }));
    } catch {
      this.world.hud.toast('Kayıt yapılamadı. Tarayıcı depolama alanını kontrol et.');
    }
  }

  nearestProperty(maxDistance = 7.5) {
    if (this.world.player.vehicle || this.world.inInterior) return null;
    const p = this.world.player.pos;
    let best = null, bestDistance = maxDistance;
    for (const property of this.properties) {
      const d = Math.hypot(p.x - property.door.x, p.z - property.door.z);
      if (d < bestDistance) { best = property; bestDistance = d; }
    }
    return best ? { property: best, distance: bestDistance } : null;
  }

  update(dt) {
    this.saveTimer += dt;
    if (this.saveTimer >= 12) { this.saveTimer = 0; this.save(); }
    if (this.interior) {
      this.interior.update(dt);
      this.world.hud.setCash(this.world.cash, this.world.pendingCash);
      return true;
    }
    const near = this.nearestProperty();
    if (near) {
      const owned = !!this.records[near.property.id];
      this.world.hud.hint(owned ? 'E — İşletmene gir' : 'E — Dükkânı kirala / satın al');
    } else {
      this.world.hud.hint('');
    }
    return false;
  }

  handleInteract() {
    if (this.interior) {
      const result = this.interior.interact();
      if (result.action === 'exit') {
        this.exit();
      } else if (result.action === 'sale') {
        this.world.addCash(result.revenue);
        this.save();
        this.world.hud.toast('Satış tamamlandı: +$' + result.revenue);
      } else if (result.action === 'restock') {
        this.save();
        this.world.hud.toast('Stok yenilendi: +' + result.amount + ' ürün');
      } else if (result.action === 'message') {
        this.world.hud.toast(result.text);
      }
      return true;
    }
    if (this.dialog?.style.display === 'flex') return true;
    const near = this.nearestProperty();
    if (!near) return false;
    const property = near.property;
    if (this.records[property.id]) {
      this.enter(property);
    } else {
      this.openOffer(property);
    }
    return true;
  }

  openOffer(property) {
    this.offerProperty = property;
    this.dialog.querySelector('#ct-rent-price').textContent = '$' + property.terms.rent.toLocaleString('tr-TR');
    this.dialog.querySelector('#ct-buy-price').textContent = '$' + property.terms.purchase.toLocaleString('tr-TR');
    this.dialog.style.display = 'flex';
  }

  closeOffer() {
    if (this.dialog) this.dialog.style.display = 'none';
    this.offerProperty = null;
  }

  acquire(mode) {
    const property = this.offerProperty;
    if (!property) return;
    const cost = mode === 'rent' ? property.terms.rent : property.terms.purchase;
    if (!canAfford(this.world.cash, cost)) {
      this.world.hud.toast('Yeterli paran yok. Gerekli tutar: $' + cost.toLocaleString('tr-TR'));
      return;
    }
    this.world.cash -= cost;
    this.records[property.id] = createBusinessRecord(mode);
    this.closeOffer();
    this.updateSign(property);
    this.save();
    this.world.hud.setCash(this.world.cash, this.world.pendingCash);
    this.world.hud.toast(mode === 'rent' ? 'Dükkânı kiraladın. Kafen hazır!' : 'Dükkânı satın aldın. Kafen hazır!');
    this.enter(property);
  }

  enter(property) {
    this.closeOffer();
    this.activeProperty = property;
    this.world.player.pos.set(property.door.x, 0, property.door.z);
    this.world.player.vehicle = null;
    this.world.player.mesh.visible = true;
    this.world.player.gun.visible = false;
    this.world.hud.setWeapon(null);
    this.world.hud.hint('');
    const mapbox = document.getElementById('mapbox');
    if (mapbox) mapbox.style.display = 'none';
    this.interior = new CafeInterior(this.world, property, this.records[property.id], (record) => {
      this.records[property.id] = record;
      this.save();
    });
    this.world.player.pos.z = 4.4;
    this.world.player.mesh.position.copy(this.world.player.pos);
    this.world.interior = this.interior;
    this.staffOpenButton.style.display = 'block';
  }

  exit() {
    if (!this.interior) return;
    this.interior.close();
    this.interior = null;
    this.world.interior = null;
    this.activeProperty = null;
    this.staffPanel.style.display = 'none';
    this.staffOpenButton.style.display = 'none';
    this.closeDecorPanel();
    const mapbox = document.getElementById('mapbox');
    if (mapbox) mapbox.style.display = '';
    this.world.hud.setWeapon(this.world.weapons.weapon.name);
    this.world.hud.setCash(this.world.cash, this.world.pendingCash);
    this.save();
  }
}
