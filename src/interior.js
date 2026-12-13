import * as THREE from 'three';
import { CAFE, DECOR_CATALOG, applySale, applyRestock } from './business-model.js';

const mat = (color, roughness = 0.82) => new THREE.MeshLambertMaterial({ color });

function box(group, width, height, depth, x, y, z, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

export class CafeInterior {
  constructor(world, property, record, onChange) {
    this.world = world;
    this.property = property;
    this.record = record;
    this.onChange = onChange;
    this.customer = null;
    this.spawnTimer = 5;
    this.closed = false;
    this.previousPosition = world.player.pos.clone();
    this.previousYaw = world.player.camYaw;
    this.previousPitch = world.player.camPitch;
    this.previousDistance = world.player.camDist;
    this.sceneState = world.scene.children.map((object) => ({ object, visible: object.visible }));
    this.previousBackground = world.scene.background?.clone?.() ?? world.scene.background;
    this.previousFog = world.scene.fog?.clone?.() ?? world.scene.fog;
    for (const { object } of this.sceneState) object.visible = object === world.player.mesh;
    world.scene.background = new THREE.Color(0x20252b);
    world.scene.fog = new THREE.Fog(0x20252b, 28, 62);
    this.group = new THREE.Group();
    this.group.name = 'city-tycoon-cafe-interior';
    world.scene.add(this.group);
    this.buildRoom();
    this.furniture = new Map();
    this.record.staffCount = Number.isInteger(this.record.staffCount) ? this.record.staffCount : 0;
    this.loadDecorations();
    this.buildStaff();
    world.inInterior = true;
    world.player.vehicle = null;
    world.player.mesh.visible = true;
    world.player.pos.set(0, 0, 5.6);
    world.player.heading = Math.PI;
    world.player.camYaw = 0;
    world.player.camPitch = 0.22;
    world.player.camDist = 5.3;
  }

  buildRoom() {
    const g = this.group;
    const floor = mat(0x9b8a73), wall = mat(0xe8dfcc), dark = mat(0x30343a);
    const wood = mat(0x79553a), metal = mat(0x59636b), glass = new THREE.MeshLambertMaterial({ color: 0x8bb7ca, transparent: true, opacity: 0.34 });
    box(g, 14, 0.25, 18, 0, -0.18, 0, floor);
    box(g, 14, 5.6, 0.25, 0, 2.62, -9, wall);
    box(g, 0.25, 5.6, 18, -7, 2.62, 0, wall);
    box(g, 0.25, 5.6, 18, 7, 2.62, 0, wall);
    // Front facade deliberately has a wide doorway.
    box(g, 4.2, 5.6, 0.25, -4.9, 2.62, 9, wall);
    box(g, 4.2, 5.6, 0.25, 4.9, 2.62, 9, wall);
    box(g, 5.8, 0.45, 0.25, 0, 5.15, 9, wall);
    box(g, 0.16, 2.7, 0.12, -2.8, 1.35, 8.84, dark);
    box(g, 0.16, 2.7, 0.12, 2.8, 1.35, 8.84, dark);
    box(g, 5.5, 0.12, 0.12, 0, 2.7, 8.84, dark);
    const door = box(g, 2.55, 2.55, 0.08, 0, 1.28, 8.9, glass);
    door.material.side = THREE.DoubleSide;

    // Service counter and a recognizable cash register.
    box(g, 5.2, 1.05, 0.95, 0, 0.52, -2.15, wood);
    box(g, 1.0, 0.34, 0.7, 0.65, 1.2, -2.12, dark);
    box(g, 0.48, 0.12, 0.34, 0.65, 1.43, -2.12, metal);
    box(g, 0.32, 0.2, 0.3, 0.65, 1.38, -2.12, mat(0x65a6b5));
    // Coffee machine, display and shelving.
    box(g, 1.35, 1.3, 0.8, -2.2, 1.2, -3.05, metal);
    box(g, 1.55, 0.12, 0.95, -2.2, 1.87, -3.05, dark);
    box(g, 0.24, 0.34, 0.22, -2.2, 2.05, -3.05, mat(0xb7c7c8));
    box(g, 1.2, 2.5, 0.7, -5.8, 1.25, -0.6, wood);
    for (let y = 0.55; y < 2.4; y += 0.62) box(g, 1.25, 0.09, 0.76, -5.8, y, -0.6, dark);
    // Customer tables and chairs.
    for (const [x, z] of [[4.1, -5.8], [4.1, 0.4]]) {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.12, 18), wood);
      top.position.set(x, 0.92, z); g.add(top);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.9, 8), metal);
      leg.position.set(x, 0.42, z); g.add(leg);
      for (const side of [-1, 1]) box(g, 0.62, 0.12, 0.62, x + side * 1.18, 0.58, z, wood);
    }
    // A clean ceiling, warm light and ambient fill.
    box(g, 13.7, 0.18, 17.7, 0, 5.5, 0, mat(0xd4c8b4));
    const ambient = new THREE.AmbientLight(0xffe6c2, 1.6);
    const lamp = new THREE.PointLight(0xffd09a, 75, 24, 2);
    lamp.position.set(0, 4.6, -1);
    g.add(ambient, lamp);
    const frontLamp = new THREE.PointLight(0xe3f2ff, 28, 12, 2);
    frontLamp.position.set(0, 3.8, 6);
    g.add(frontLamp);
    this.registerPosition = new THREE.Vector3(0.65, 0, -1.7);
    this.stockPosition = new THREE.Vector3(-5.0, 0, -0.6);
    this.doorPosition = new THREE.Vector3(0, 0, 7.8);
    this.makeSign('CITY CAFE', 0, 3.55, -8.84, 0);
  }

  makeSign(text, x, y, z, rotation = 0) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#26333a'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#e6b65c'; ctx.fillRect(0, 0, c.width, 9);
    ctx.fillStyle = '#fff4d9';
    ctx.font = 'bold 58px Segoe UI, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 68);
    const texture = new THREE.CanvasTexture(c);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture }));
    sprite.position.set(x, y, z);
    sprite.scale.set(4.6, 1.15, 1);
    sprite.material.rotation = rotation;
    this.group.add(sprite);
  }

  distanceTo(x, z, point) { return Math.hypot(x - point.x, z - point.z); }

  collideCircle(x, z, radius) {
    let nx = Math.max(-6.35 + radius, Math.min(6.35 - radius, x));
    let nz = Math.max(-8.1 + radius, Math.min(8.0 - radius, z));
    // Counter collision.
    const inCounter = Math.abs(nx) < 2.9 + radius && Math.abs(nz + 2.15) < 0.72 + radius;
    if (inCounter) {
      const old = this.world.player.pos;
      nx = old.x; nz = old.z;
    }
    // Stock shelf collision.
    const inShelf = Math.abs(nx + 5.8) < 0.9 + radius && Math.abs(nz + 0.6) < 0.6 + radius;
    if (inShelf) {
      const old = this.world.player.pos;
      nx = old.x; nz = old.z;
    }
    // Player collision against player-placed furniture.
    for (const placed of this.record.decorations || []) {
      const item = DECOR_CATALOG.find((entry) => entry.id === placed.itemId);
      if (!item) continue;
      if (Math.hypot(nx - placed.x, nz - placed.z) < item.radius + radius) {
        const old = this.world.player.pos;
        nx = old.x; nz = old.z;
        break;
      }
    }
    return { x: nx, z: nz };
  }

  atDoor() {
    return this.distanceTo(this.world.player.pos.x, this.world.player.pos.z, this.doorPosition) < 2.8;
  }

  interact() {
    const p = this.world.player.pos;
    if (this.atDoor()) return { action: 'exit' };
    if (this.distanceTo(p.x, p.z, this.registerPosition) < 3.0) {
      if (!this.customer) return { action: 'message', text: 'Şu anda kasada müşteri yok.' };
      if (this.customer.state === 'waiting-order') {
        if (this.record.stock <= 0) return { action: 'message', text: 'Stok bitti. Önce depodan ürün yenile.' };
        this.sendCustomerToSeat();
        return { action: 'message', text: 'Sipariş alındı. Müşteri masasına geçiyor.' };
      }
      if (this.customer.state === 'waiting-payment') {
        const result = applySale(this.record);
        if (!result.ok) return { action: 'message', text: 'Stok bitti. Depodan ürün yenile.' };
        this.record = result.record;
        this.customer.state = 'leaving';
        this.customer.target = { x: 0, z: 8.2 };
        this.onChange(this.record);
        return { action: 'sale', revenue: result.revenue };
      }
      return { action: 'message', text: 'Müşteri siparişini tüketiyor. Ödeme için kasaya gelmesini bekle.' };
    }
    if (this.distanceTo(p.x, p.z, this.stockPosition) < 2.5) {
      const result = applyRestock(this.record, this.world.cash);
      if (!result.ok) {
        const messages = {
          'stock-full': 'Stok zaten dolu.',
          'insufficient-funds': 'Stok yenilemek için $300 gerekiyor.',
        };
        return { action: 'message', text: messages[result.reason] || 'Stok yenilenemedi.' };
      }
      this.record = result.record;
      this.world.cash = result.cash;
      this.onChange(this.record);
      return { action: 'restock', amount: result.amount };
    }
    return { action: 'message', text: 'Kasa, stok rafı veya giriş kapısına yaklaş.' };
  }

  sendCustomerToSeat() {
    const c = this.customer;
    if (!c || c.state !== 'waiting-order') return false;
    c.state = 'to-seat';
    c.target = c.seat;
    c.wait = 0;
    return true;
  }

  completeCustomerPayment() {
    if (!this.customer || this.customer.state !== 'waiting-payment') return false;
    const result = applySale(this.record);
    if (!result.ok) {
      this.customer.state = 'leaving';
      this.customer.target = { x: 0, z: 8.2 };
      this.world.hud.toast('Müşteri stok olmadığı için alışverişi tamamlayamadı.');
      return false;
    }
    this.record = result.record;
    this.onChange(this.record);
    this.world.addCash(result.revenue);
    this.world.hud.toast('Müşteri ödeme yaptı: +
    const customer = new THREE.Group();
    const skin = mat([0xc58f70, 0x9b6d52, 0xe0b394][Math.floor(Math.random() * 3)]);
    const shirt = mat([0x547b98, 0x7b8f62, 0x9b6d58, 0x8a759e, 0xb0a05b][Math.floor(Math.random() * 5)]);
    const legs = mat(0x303846);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.82, 10), shirt);
    torso.position.y = 1.08; torso.castShadow = true; customer.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), skin);
    head.position.y = 1.68; customer.add(head);
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.62, 0.17), legs);
    const rightLeg = leftLeg.clone();
    leftLeg.position.set(-0.12, 0.31, 0); rightLeg.position.set(0.12, 0.31, 0);
    const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 3, 7), shirt);
    const rightArm = leftArm.clone();
    leftArm.position.set(-0.3, 1.08, 0); rightArm.position.set(0.3, 1.08, 0);
    customer.add(leftLeg, rightLeg, leftArm, rightArm);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.16, 10), mat(0xf0e6d2));
    cup.position.set(0.38, 0.9, 0.12); cup.visible = false; customer.add(cup);
    customer.position.set(0, 0, 7.25);
    this.group.add(customer);
    const seat = Math.random() < 0.5 ? { x: 2.92, z: -5.8 } : { x: 2.92, z: 0.4 };
    this.customer = {
      mesh: customer, state: 'entering', wait: 0,
      target: { x: 0, z: -0.85 }, seat,
      legs: [leftLeg, rightLeg], arms: [leftArm, rightArm], cup,
      phase: Math.random() * 6,
    };
  }

  buildStaff() {
    this.staffMeshes = [];
    const count = Math.max(0, Math.min(3, this.record.staffCount || 0));
    for (let i = 0; i < count; i++) {
      const staff = new THREE.Group();
      const shirt = mat(0x263f4b), apron = mat(0xb78a4a), skin = mat(0xc58f70), dark = mat(0x20272c);
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.42, 4, 8), shirt);
      torso.position.y = 1.08; staff.add(torso);
      const apronMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.48, 0.06), apron);
      apronMesh.position.set(0, 0.98, 0.19); staff.add(apronMesh);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), skin);
      head.position.y = 1.62; staff.add(head);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.09, 10), dark);
      cap.position.y = 1.79; staff.add(cap);
      const arms = [];
      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.38, 3, 7), shirt);
        arm.position.set(side * 0.31, 1.08, 0.02);
        staff.add(arm); arms.push(arm);
      }
      staff.position.set((i - (count - 1) / 2) * 0.95, 0, -3.55);
      this.group.add(staff);
      this.staffMeshes.push({ group: staff, arms, phase: i * 1.7 });
    }
  }

  refreshStaff() {
    for (const staff of this.staffMeshes || []) {
      this.group.remove(staff.group);
      staff.group.traverse((obj) => {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
        else obj.material?.dispose?.();
      });
    }
    this.buildStaff();
  }

  loadDecorations() {
    const items = Array.isArray(this.record.decorations) ? this.record.decorations : [];
    for (const item of items) this.addDecoration(item);
  }

  getPlacement(itemId, rotation = 0) {
    const item = DECOR_CATALOG.find((entry) => entry.id === itemId);
    if (!item) return { ok: false, reason: 'Bilinmeyen eşya.' };
    const p = this.world.player.pos;
    const heading = this.world.player.heading;
    const cameraHeading = this.world.player.camYaw + Math.PI;
    const directions = [heading, cameraHeading, heading + Math.PI / 2, heading - Math.PI / 2,
      heading + Math.PI, 0, Math.PI / 2, Math.PI, Math.PI * 1.5];
    const candidates = [];
    for (const angle of directions) {
      for (const distance of [1.55, 2.05, 2.55, 3.05]) {
        candidates.push({ x: p.x + Math.sin(angle) * distance, z: p.z + Math.cos(angle) * distance });
      }
    }
    const occupied = (x, z) => {
      if (x < -5.7 + item.radius * 0.35 || x > 5.7 - item.radius * 0.35 ||
          z < -7.4 + item.radius * 0.35 || z > 6.6 - item.radius * 0.35) return 'Eşya duvara veya girişe çok yakın.';
      if (Math.abs(x) < 3.0 + item.radius * 0.7 && Math.abs(z + 2.15) < 1.05 + item.radius * 0.7)
        return 'Kasa tezgâhının önünü kapatamazsın.';
      if (Math.abs(x + 5.8) < 0.95 + item.radius * 0.7 && Math.abs(z + 0.6) < 0.65 + item.radius * 0.7)
        return 'Depo rafının önünü kapatamazsın.';
      for (const [tx, tz] of [[4.1, -5.8], [4.1, 0.4]]) {
        if (Math.hypot(x - tx, z - tz) < item.radius + 1.15) return 'Mevcut masa ve sandalyelerin alanı dolu.';
      }
      for (const placed of this.record.decorations || []) {
        const other = DECOR_CATALOG.find((entry) => entry.id === placed.itemId);
        if (Math.hypot(x - placed.x, z - placed.z) < item.radius + (other?.radius || 0.5) + 0.2)
          return 'Bu konumda başka bir eşya var.';
      }
      return '';
    };
    for (const candidate of candidates) {
      const reason = occupied(candidate.x, candidate.z);
      if (!reason) return { ok: true, ...candidate, rotation: ((rotation % 4) + 4) % 4 * Math.PI / 2 };
    }
    return { ok: false, reason: 'Yakınında boş alan bulunamadı. Biraz daha açık bir yere geç.' };
  }

  addDecoration(item) {
    const group = new THREE.Group();
    const wood = mat(0x80583a), dark = mat(0x343a40), fabric = mat(0x547b98);
    const green = mat(0x438653), ceramic = mat(0xb9784d), brass = mat(0xb89a54);
    const addBox = (w, h, d, x, y, z, material) => box(group, w, h, d, x, y, z, material);
    const addCylinder = (rt, rb, h, x, y, z, material) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 12), material);
      mesh.position.set(x, y, z); mesh.castShadow = true; group.add(mesh);
    };
    switch (item.itemId) {
      case 'table':
        addCylinder(0.78, 0.78, 0.14, 0, 0.88, 0, wood);
        addCylinder(0.12, 0.18, 0.82, 0, 0.42, 0, dark);
        break;
      case 'chair':
        addBox(0.72, 0.14, 0.68, 0, 0.56, 0, wood);
        addBox(0.72, 0.78, 0.14, 0, 0.96, -0.26, wood);
        for (const x of [-0.26, 0.26]) for (const z of [-0.23, 0.23]) addBox(0.09, 0.52, 0.09, x, 0.27, z, dark);
        break;
      case 'sofa':
        addBox(2.0, 0.5, 0.82, 0, 0.58, 0, fabric);
        addBox(2.0, 0.92, 0.2, 0, 1.05, -0.34, fabric);
        addBox(0.2, 0.7, 0.82, -0.9, 0.75, 0, dark);
        addBox(0.2, 0.7, 0.82, 0.9, 0.75, 0, dark);
        break;
      case 'plant':
        addCylinder(0.36, 0.48, 0.62, 0, 0.31, 0, ceramic);
        addCylinder(0.05, 0.08, 0.85, 0, 1.02, 0, dark);
        for (const [x, y, z] of [[0,1.5,0],[-0.28,1.28,0.08],[0.27,1.3,-0.06],[-0.12,1.68,-0.1],[0.16,1.62,0.1]]) {
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 7), green);
          leaf.scale.set(0.72, 1.35, 0.72); leaf.position.set(x, y, z); group.add(leaf);
        }
        break;
      case 'lamp':
        addCylinder(0.07, 0.12, 2.0, 0, 1.0, 0, brass);
        addCylinder(0.48, 0.16, 0.55, 0, 2.15, 0, mat(0xe4c88d));
        addCylinder(0.38, 0.38, 0.08, 0, 0.05, 0, dark);
        break;
      default: return null;
    }
    group.position.set(item.x, 0, item.z);
    group.rotation.y = item.rotation || 0;
    group.userData.decorationId = item.id;
    this.group.add(group);
    this.furniture.set(item.id, group);
    return group;
  }

  removeDecoration(id) {
    const group = this.furniture.get(id);
    if (!group) return false;
    this.group.remove(group);
    group.traverse((obj) => {
      obj.geometry?.dispose?.();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
      else obj.material?.dispose?.();
    });
    this.furniture.delete(id);
    return true;
  }

  update(dt) {
    if (this.closed) return;
    for (const staff of this.staffMeshes || []) {
      staff.phase += dt * 1.5;
      staff.arms[0].rotation.x = Math.sin(staff.phase) * 0.12 - 0.12;
      staff.arms[1].rotation.x = Math.sin(staff.phase + 1.2) * 0.12 - 0.12;
    }
    if (!this.customer) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 8 + Math.random() * 5;
        if (this.record.stock > 0) this.spawnCustomer();
      }
      this.world.hud.hint('E: İşletmeden çık');
      return;
    }
    const c = this.customer;
    const moveTo = (target, speed) => {
      const dx = target.x - c.mesh.position.x;
      const dz = target.z - c.mesh.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 0.12) return true;
      const step = Math.min(distance, dt * speed);
      c.mesh.position.x += dx / distance * step;
      c.mesh.position.z += dz / distance * step;
      c.mesh.rotation.y = Math.atan2(dx, dz);
      c.phase += dt * speed * 2.5;
      const swing = Math.sin(c.phase) * 0.55;
      c.legs[0].rotation.x = swing;
      c.legs[1].rotation.x = -swing;
      c.arms[0].rotation.x = -swing * 0.7;
      c.arms[1].rotation.x = swing * 0.7;
      return false;
    };

    if (c.state === 'entering') {
      if (moveTo(c.target, 1.45)) {
        c.state = 'waiting-order';
        c.wait = 0;
      }
      this.world.hud.hint(this.record.staffCount > 0
        ? 'Personel müşterinin siparişini alıyor.'
        : 'Kasaya git ve E ile müşterinin siparişini al.');
    } else if (c.state === 'waiting-order') {
      if ((this.record.staffCount || 0) > 0) {
        c.wait += dt;
        if (c.wait >= 1.8) this.sendCustomerToSeat();
      } else {
        this.world.hud.hint('Kasada E ile müşterinin siparişini al.');
      }
    } else if (c.state === 'to-seat') {
      if (moveTo(c.target, 1.35)) {
        c.state = 'eating';
        c.wait = 7 + Math.random() * 5;
        c.cup.visible = true;
        c.mesh.position.y = -0.3;
        c.legs[0].rotation.x = -0.95;
        c.legs[1].rotation.x = -0.95;
        c.mesh.rotation.y = Math.PI;
      }
    } else if (c.state === 'eating') {
      c.wait -= dt;
      c.mesh.position.y = -0.3 + Math.sin(performance.now() * 0.004) * 0.012;
      c.arms[0].rotation.x = -0.7 + Math.sin(performance.now() * 0.006) * 0.12;
      c.arms[1].rotation.x = -0.7 + Math.sin(performance.now() * 0.006 + 1) * 0.12;
      if (c.wait <= 0) {
        c.cup.visible = false;
        c.mesh.position.y = 0;
        c.legs[0].rotation.x = 0;
        c.legs[1].rotation.x = 0;
        c.state = 'to-checkout';
        c.target = { x: 0, z: -0.85 };
      }
    } else if (c.state === 'to-checkout') {
      if (moveTo(c.target, 1.5)) {
        c.state = 'waiting-payment';
        c.wait = 0;
      }
      this.world.hud.hint('Müşteri kasada ödeme bekliyor.');
    } else if (c.state === 'waiting-payment') {
      if ((this.record.staffCount || 0) > 0) {
        c.wait += dt;
        if (c.wait >= 1.6) this.completeCustomerPayment();
      } else {
        this.world.hud.hint('Müşteri ödeme bekliyor. Kasada E ile ödemeyi al.');
      }
    } else if (c.state === 'leaving') {
      if (moveTo(c.target || { x: 0, z: 8.2 }, 1.8)) {
        this.group.remove(c.mesh);
        c.mesh.traverse((obj) => {
          obj.geometry?.dispose?.();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
          else obj.material?.dispose?.();
        });
        this.customer = null;
        this.spawnTimer = 4;
      }
    }
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    this.world.scene.remove(this.group);
    this.group.traverse((obj) => {
      obj.geometry?.dispose?.();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
      else obj.material?.dispose?.();
    });
    for (const { object, visible } of this.sceneState) object.visible = visible;
    this.world.scene.background = this.previousBackground;
    this.world.scene.fog = this.previousFog;
    this.world.inInterior = false;
    this.world.player.pos.copy(this.previousPosition);
    this.world.player.camYaw = this.previousYaw;
    this.world.player.camPitch = this.previousPitch;
    this.world.player.camDist = this.previousDistance;
    this.world.player.mesh.visible = true;
    this.world.hud.hint('');
  }
}
 + result.revenue);
    this.customer.state = 'leaving';
    this.customer.target = { x: 0, z: 8.2 };
    return true;
  }

  spawnCustomer() {
    const customer = new THREE.Group();
    const skin = mat(0xc58f70), shirt = mat([0x547b98, 0x7b8f62, 0x9b6d58, 0x8a759e][Math.floor(Math.random() * 4)]);
    const legs = mat(0x303846);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.82, 8), shirt);
    torso.position.y = 1.08; customer.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), skin);
    head.position.y = 1.68; customer.add(head);
    for (const x of [-0.12, 0.12]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.62, 0.17), legs);
      leg.position.set(x, 0.31, 0); customer.add(leg);
    }
    customer.position.set(0, 0, 7.25);
    this.group.add(customer);
    this.customer = { mesh: customer, state: 'walking', wait: 0, targetZ: -0.85 };
  }


  loadDecorations() {
    const items = Array.isArray(this.record.decorations) ? this.record.decorations : [];
    for (const item of items) this.addDecoration(item);
  }

  getPlacement(itemId, rotation = 0) {
    const item = DECOR_CATALOG.find((entry) => entry.id === itemId);
    if (!item) return { ok: false, reason: 'Bilinmeyen eşya.' };
    const heading = this.world.player.heading;
    const x = this.world.player.pos.x + Math.sin(heading) * 2.35;
    const z = this.world.player.pos.z + Math.cos(heading) * 2.35;
    if (x < -5.7 || x > 5.7 || z < -7.4 || z > 6.6) return { ok: false, reason: 'Eşya duvara veya girişe çok yakın.' };
    if (Math.abs(x) < 3.0 + item.radius && Math.abs(z + 2.15) < 1.05 + item.radius) {
      return { ok: false, reason: 'Kasa tezgâhının önünü kapatamazsın.' };
    }
    if (Math.abs(x + 5.8) < 0.95 + item.radius && Math.abs(z + 0.6) < 0.65 + item.radius) {
      return { ok: false, reason: 'Depo rafının önünü kapatamazsın.' };
    }
    for (const placed of this.record.decorations || []) {
      const other = DECOR_CATALOG.find((entry) => entry.id === placed.itemId);
      if (Math.hypot(x - placed.x, z - placed.z) < item.radius + (other?.radius || 0.5) + 0.2) {
        return { ok: false, reason: 'Bu konumda başka bir eşya var.' };
      }
    }
    return { ok: true, x, z, rotation: ((rotation % 4) + 4) % 4 * Math.PI / 2 };
  }

  addDecoration(item) {
    const group = new THREE.Group();
    const wood = mat(0x80583a), dark = mat(0x343a40), fabric = mat(0x547b98);
    const green = mat(0x438653), ceramic = mat(0xb9784d), brass = mat(0xb89a54);
    const addBox = (w, h, d, x, y, z, material) => box(group, w, h, d, x, y, z, material);
    const addCylinder = (rt, rb, h, x, y, z, material) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 12), material);
      mesh.position.set(x, y, z); mesh.castShadow = true; group.add(mesh);
    };
    switch (item.itemId) {
      case 'table':
        addCylinder(0.78, 0.78, 0.14, 0, 0.88, 0, wood);
        addCylinder(0.12, 0.18, 0.82, 0, 0.42, 0, dark);
        break;
      case 'chair':
        addBox(0.72, 0.14, 0.68, 0, 0.56, 0, wood);
        addBox(0.72, 0.78, 0.14, 0, 0.96, -0.26, wood);
        for (const x of [-0.26, 0.26]) for (const z of [-0.23, 0.23]) addBox(0.09, 0.52, 0.09, x, 0.27, z, dark);
        break;
      case 'sofa':
        addBox(2.0, 0.5, 0.82, 0, 0.58, 0, fabric);
        addBox(2.0, 0.92, 0.2, 0, 1.05, -0.34, fabric);
        addBox(0.2, 0.7, 0.82, -0.9, 0.75, 0, dark);
        addBox(0.2, 0.7, 0.82, 0.9, 0.75, 0, dark);
        break;
      case 'plant':
        addCylinder(0.36, 0.48, 0.62, 0, 0.31, 0, ceramic);
        addCylinder(0.05, 0.08, 0.85, 0, 1.02, 0, dark);
        for (const [x, y, z] of [[0,1.5,0],[-0.28,1.28,0.08],[0.27,1.3,-0.06],[-0.12,1.68,-0.1],[0.16,1.62,0.1]]) {
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 7), green);
          leaf.scale.set(0.72, 1.35, 0.72); leaf.position.set(x, y, z); group.add(leaf);
        }
        break;
      case 'lamp':
        addCylinder(0.07, 0.12, 2.0, 0, 1.0, 0, brass);
        addCylinder(0.48, 0.16, 0.55, 0, 2.15, 0, mat(0xe4c88d));
        addCylinder(0.38, 0.38, 0.08, 0, 0.05, 0, dark);
        break;
      default: return null;
    }
    group.position.set(item.x, 0, item.z);
    group.rotation.y = item.rotation || 0;
    group.userData.decorationId = item.id;
    this.group.add(group);
    this.furniture.set(item.id, group);
    return group;
  }

  removeDecoration(id) {
    const group = this.furniture.get(id);
    if (!group) return false;
    this.group.remove(group);
    group.traverse((obj) => {
      obj.geometry?.dispose?.();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
      else obj.material?.dispose?.();
    });
    this.furniture.delete(id);
    return true;
  }

  update(dt) {
    if (this.closed) return;
    if (!this.customer) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 10 + Math.random() * 5;
        if (this.record.stock > 0) this.spawnCustomer();
      }
      this.world.hud.hint('E: İşletmeden çık');
      return;
    }
    const c = this.customer;
    if (c.state === 'walking') {
      const dz = c.targetZ - c.mesh.position.z;
      const step = Math.sign(dz) * Math.min(Math.abs(dz), dt * 1.35);
      c.mesh.position.z += step;
      if (Math.abs(dz) < 0.08) {
        c.state = 'waiting';
        c.wait = 35;
      }
    } else if (c.state === 'waiting') {
      c.wait -= dt;
      if (c.wait <= 0) {
        c.state = 'leaving';
        c.targetZ = 8;
      }
      this.world.hud.hint('Kasada E ile müşteriye satış yap');
    } else if (c.state === 'leaving') {
      const dz = c.targetZ - c.mesh.position.z;
      c.mesh.position.z += Math.sign(dz) * Math.min(Math.abs(dz), dt * 1.8);
      if (Math.abs(dz) < 0.12) {
        this.group.remove(c.mesh);
        this.customer = null;
        this.spawnTimer = 4;
      }
    }
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.world.scene.remove(this.group);
    this.group.traverse((obj) => {
      obj.geometry?.dispose?.();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
      else obj.material?.dispose?.();
    });
    for (const { object, visible } of this.sceneState) object.visible = visible;
    this.world.scene.background = this.previousBackground;
    this.world.scene.fog = this.previousFog;
    this.world.inInterior = false;
    this.world.player.pos.copy(this.previousPosition);
    this.world.player.camYaw = this.previousYaw;
    this.world.player.camPitch = this.previousPitch;
    this.world.player.camDist = this.previousDistance;
    this.world.player.mesh.visible = true;
    this.world.hud.hint('');
  }
}
 + result.revenue);
    this.customer.state = 'leaving';
    this.customer.target = { x: 0, z: 8.2 };
    return true;
  }

  spawnCustomer() {
    const customer = new THREE.Group();
    const skin = mat([0xc58f70, 0x9b6d52, 0xe0b394][Math.floor(Math.random() * 3)]);
    const shirt = mat([0x547b98, 0x7b8f62, 0x9b6d58, 0x8a759e, 0xb0a05b][Math.floor(Math.random() * 5)]);
    const legs = mat(0x303846);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.82, 10), shirt);
    torso.position.y = 1.08; torso.castShadow = true; customer.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), skin);
    head.position.y = 1.68; customer.add(head);
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.62, 0.17), legs);
    const rightLeg = leftLeg.clone();
    leftLeg.position.set(-0.12, 0.31, 0); rightLeg.position.set(0.12, 0.31, 0);
    const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 3, 7), shirt);
    const rightArm = leftArm.clone();
    leftArm.position.set(-0.3, 1.08, 0); rightArm.position.set(0.3, 1.08, 0);
    customer.add(leftLeg, rightLeg, leftArm, rightArm);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.16, 10), mat(0xf0e6d2));
    cup.position.set(0.38, 0.9, 0.12); cup.visible = false; customer.add(cup);
    customer.position.set(0, 0, 7.25);
    this.group.add(customer);
    const seat = Math.random() < 0.5 ? { x: 2.92, z: -5.8 } : { x: 2.92, z: 0.4 };
    this.customer = {
      mesh: customer, state: 'entering', wait: 0,
      target: { x: 0, z: -0.85 }, seat,
      legs: [leftLeg, rightLeg], arms: [leftArm, rightArm], cup,
      phase: Math.random() * 6,
    };
  }

  buildStaff() {
    this.staffMeshes = [];
    const count = Math.max(0, Math.min(3, this.record.staffCount || 0));
    for (let i = 0; i < count; i++) {
      const staff = new THREE.Group();
      const shirt = mat(0x263f4b), apron = mat(0xb78a4a), skin = mat(0xc58f70), dark = mat(0x20272c);
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.42, 4, 8), shirt);
      torso.position.y = 1.08; staff.add(torso);
      const apronMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.48, 0.06), apron);
      apronMesh.position.set(0, 0.98, 0.19); staff.add(apronMesh);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), skin);
      head.position.y = 1.62; staff.add(head);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.09, 10), dark);
      cap.position.y = 1.79; staff.add(cap);
      const arms = [];
      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.38, 3, 7), shirt);
        arm.position.set(side * 0.31, 1.08, 0.02);
        staff.add(arm); arms.push(arm);
      }
      staff.position.set((i - (count - 1) / 2) * 0.95, 0, -3.55);
      this.group.add(staff);
      this.staffMeshes.push({ group: staff, arms, phase: i * 1.7 });
    }
  }

  refreshStaff() {
    for (const staff of this.staffMeshes || []) {
      this.group.remove(staff.group);
      staff.group.traverse((obj) => {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
        else obj.material?.dispose?.();
      });
    }
    this.buildStaff();
  }

  loadDecorations() {
    const items = Array.isArray(this.record.decorations) ? this.record.decorations : [];
    for (const item of items) this.addDecoration(item);
  }

  getPlacement(itemId, rotation = 0) {
    const item = DECOR_CATALOG.find((entry) => entry.id === itemId);
    if (!item) return { ok: false, reason: 'Bilinmeyen eşya.' };
    const p = this.world.player.pos;
    const heading = this.world.player.heading;
    const cameraHeading = this.world.player.camYaw + Math.PI;
    const directions = [heading, cameraHeading, heading + Math.PI / 2, heading - Math.PI / 2,
      heading + Math.PI, 0, Math.PI / 2, Math.PI, Math.PI * 1.5];
    const candidates = [];
    for (const angle of directions) {
      for (const distance of [1.55, 2.05, 2.55, 3.05]) {
        candidates.push({ x: p.x + Math.sin(angle) * distance, z: p.z + Math.cos(angle) * distance });
      }
    }
    const occupied = (x, z) => {
      if (x < -5.7 + item.radius * 0.35 || x > 5.7 - item.radius * 0.35 ||
          z < -7.4 + item.radius * 0.35 || z > 6.6 - item.radius * 0.35) return 'Eşya duvara veya girişe çok yakın.';
      if (Math.abs(x) < 3.0 + item.radius * 0.7 && Math.abs(z + 2.15) < 1.05 + item.radius * 0.7)
        return 'Kasa tezgâhının önünü kapatamazsın.';
      if (Math.abs(x + 5.8) < 0.95 + item.radius * 0.7 && Math.abs(z + 0.6) < 0.65 + item.radius * 0.7)
        return 'Depo rafının önünü kapatamazsın.';
      for (const [tx, tz] of [[4.1, -5.8], [4.1, 0.4]]) {
        if (Math.hypot(x - tx, z - tz) < item.radius + 1.15) return 'Mevcut masa ve sandalyelerin alanı dolu.';
      }
      for (const placed of this.record.decorations || []) {
        const other = DECOR_CATALOG.find((entry) => entry.id === placed.itemId);
        if (Math.hypot(x - placed.x, z - placed.z) < item.radius + (other?.radius || 0.5) + 0.2)
          return 'Bu konumda başka bir eşya var.';
      }
      return '';
    };
    for (const candidate of candidates) {
      const reason = occupied(candidate.x, candidate.z);
      if (!reason) return { ok: true, ...candidate, rotation: ((rotation % 4) + 4) % 4 * Math.PI / 2 };
    }
    return { ok: false, reason: 'Yakınında boş alan bulunamadı. Biraz daha açık bir yere geç.' };
  }

  addDecoration(item) {
    const group = new THREE.Group();
    const wood = mat(0x80583a), dark = mat(0x343a40), fabric = mat(0x547b98);
    const green = mat(0x438653), ceramic = mat(0xb9784d), brass = mat(0xb89a54);
    const addBox = (w, h, d, x, y, z, material) => box(group, w, h, d, x, y, z, material);
    const addCylinder = (rt, rb, h, x, y, z, material) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 12), material);
      mesh.position.set(x, y, z); mesh.castShadow = true; group.add(mesh);
    };
    switch (item.itemId) {
      case 'table':
        addCylinder(0.78, 0.78, 0.14, 0, 0.88, 0, wood);
        addCylinder(0.12, 0.18, 0.82, 0, 0.42, 0, dark);
        break;
      case 'chair':
        addBox(0.72, 0.14, 0.68, 0, 0.56, 0, wood);
        addBox(0.72, 0.78, 0.14, 0, 0.96, -0.26, wood);
        for (const x of [-0.26, 0.26]) for (const z of [-0.23, 0.23]) addBox(0.09, 0.52, 0.09, x, 0.27, z, dark);
        break;
      case 'sofa':
        addBox(2.0, 0.5, 0.82, 0, 0.58, 0, fabric);
        addBox(2.0, 0.92, 0.2, 0, 1.05, -0.34, fabric);
        addBox(0.2, 0.7, 0.82, -0.9, 0.75, 0, dark);
        addBox(0.2, 0.7, 0.82, 0.9, 0.75, 0, dark);
        break;
      case 'plant':
        addCylinder(0.36, 0.48, 0.62, 0, 0.31, 0, ceramic);
        addCylinder(0.05, 0.08, 0.85, 0, 1.02, 0, dark);
        for (const [x, y, z] of [[0,1.5,0],[-0.28,1.28,0.08],[0.27,1.3,-0.06],[-0.12,1.68,-0.1],[0.16,1.62,0.1]]) {
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 7), green);
          leaf.scale.set(0.72, 1.35, 0.72); leaf.position.set(x, y, z); group.add(leaf);
        }
        break;
      case 'lamp':
        addCylinder(0.07, 0.12, 2.0, 0, 1.0, 0, brass);
        addCylinder(0.48, 0.16, 0.55, 0, 2.15, 0, mat(0xe4c88d));
        addCylinder(0.38, 0.38, 0.08, 0, 0.05, 0, dark);
        break;
      default: return null;
    }
    group.position.set(item.x, 0, item.z);
    group.rotation.y = item.rotation || 0;
    group.userData.decorationId = item.id;
    this.group.add(group);
    this.furniture.set(item.id, group);
    return group;
  }

  removeDecoration(id) {
    const group = this.furniture.get(id);
    if (!group) return false;
    this.group.remove(group);
    group.traverse((obj) => {
      obj.geometry?.dispose?.();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
      else obj.material?.dispose?.();
    });
    this.furniture.delete(id);
    return true;
  }

  update(dt) {
    if (this.closed) return;
    for (const staff of this.staffMeshes || []) {
      staff.phase += dt * 1.5;
      staff.arms[0].rotation.x = Math.sin(staff.phase) * 0.12 - 0.12;
      staff.arms[1].rotation.x = Math.sin(staff.phase + 1.2) * 0.12 - 0.12;
    }
    if (!this.customer) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 8 + Math.random() * 5;
        if (this.record.stock > 0) this.spawnCustomer();
      }
      this.world.hud.hint('E: İşletmeden çık');
      return;
    }
    const c = this.customer;
    const moveTo = (target, speed) => {
      const dx = target.x - c.mesh.position.x;
      const dz = target.z - c.mesh.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 0.12) return true;
      const step = Math.min(distance, dt * speed);
      c.mesh.position.x += dx / distance * step;
      c.mesh.position.z += dz / distance * step;
      c.mesh.rotation.y = Math.atan2(dx, dz);
      c.phase += dt * speed * 2.5;
      const swing = Math.sin(c.phase) * 0.55;
      c.legs[0].rotation.x = swing;
      c.legs[1].rotation.x = -swing;
      c.arms[0].rotation.x = -swing * 0.7;
      c.arms[1].rotation.x = swing * 0.7;
      return false;
    };

    if (c.state === 'entering') {
      if (moveTo(c.target, 1.45)) {
        c.state = 'waiting-order';
        c.wait = 0;
      }
      this.world.hud.hint(this.record.staffCount > 0
        ? 'Personel müşterinin siparişini alıyor.'
        : 'Kasaya git ve E ile müşterinin siparişini al.');
    } else if (c.state === 'waiting-order') {
      if ((this.record.staffCount || 0) > 0) {
        c.wait += dt;
        if (c.wait >= 1.8) this.sendCustomerToSeat();
      } else {
        this.world.hud.hint('Kasada E ile müşterinin siparişini al.');
      }
    } else if (c.state === 'to-seat') {
      if (moveTo(c.target, 1.35)) {
        c.state = 'eating';
        c.wait = 7 + Math.random() * 5;
        c.cup.visible = true;
        c.mesh.position.y = -0.3;
        c.legs[0].rotation.x = -0.95;
        c.legs[1].rotation.x = -0.95;
        c.mesh.rotation.y = Math.PI;
      }
    } else if (c.state === 'eating') {
      c.wait -= dt;
      c.mesh.position.y = -0.3 + Math.sin(performance.now() * 0.004) * 0.012;
      c.arms[0].rotation.x = -0.7 + Math.sin(performance.now() * 0.006) * 0.12;
      c.arms[1].rotation.x = -0.7 + Math.sin(performance.now() * 0.006 + 1) * 0.12;
      if (c.wait <= 0) {
        c.cup.visible = false;
        c.mesh.position.y = 0;
        c.legs[0].rotation.x = 0;
        c.legs[1].rotation.x = 0;
        c.state = 'to-checkout';
        c.target = { x: 0, z: -0.85 };
      }
    } else if (c.state === 'to-checkout') {
      if (moveTo(c.target, 1.5)) {
        c.state = 'waiting-payment';
        c.wait = 0;
      }
      this.world.hud.hint('Müşteri kasada ödeme bekliyor.');
    } else if (c.state === 'waiting-payment') {
      if ((this.record.staffCount || 0) > 0) {
        c.wait += dt;
        if (c.wait >= 1.6) this.completeCustomerPayment();
      } else {
        this.world.hud.hint('Müşteri ödeme bekliyor. Kasada E ile ödemeyi al.');
      }
    } else if (c.state === 'leaving') {
      if (moveTo(c.target || { x: 0, z: 8.2 }, 1.8)) {
        this.group.remove(c.mesh);
        c.mesh.traverse((obj) => {
          obj.geometry?.dispose?.();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
          else obj.material?.dispose?.();
        });
        this.customer = null;
        this.spawnTimer = 4;
      }
    }
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    this.world.scene.remove(this.group);
    this.group.traverse((obj) => {
      obj.geometry?.dispose?.();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
      else obj.material?.dispose?.();
    });
    for (const { object, visible } of this.sceneState) object.visible = visible;
    this.world.scene.background = this.previousBackground;
    this.world.scene.fog = this.previousFog;
    this.world.inInterior = false;
    this.world.player.pos.copy(this.previousPosition);
    this.world.player.camYaw = this.previousYaw;
    this.world.player.camPitch = this.previousPitch;
    this.world.player.camDist = this.previousDistance;
    this.world.player.mesh.visible = true;
    this.world.hud.hint('');
  }
}
 + result.revenue);
    this.customer.state = 'leaving';
    this.customer.target = { x: 0, z: 8.2 };
    return true;
  }

  spawnCustomer() {
    const customer = new THREE.Group();
    const skin = mat(0xc58f70), shirt = mat([0x547b98, 0x7b8f62, 0x9b6d58, 0x8a759e][Math.floor(Math.random() * 4)]);
    const legs = mat(0x303846);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.82, 8), shirt);
    torso.position.y = 1.08; customer.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), skin);
    head.position.y = 1.68; customer.add(head);
    for (const x of [-0.12, 0.12]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.62, 0.17), legs);
      leg.position.set(x, 0.31, 0); customer.add(leg);
    }
    customer.position.set(0, 0, 7.25);
    this.group.add(customer);
    this.customer = { mesh: customer, state: 'walking', wait: 0, targetZ: -0.85 };
  }


  loadDecorations() {
    const items = Array.isArray(this.record.decorations) ? this.record.decorations : [];
    for (const item of items) this.addDecoration(item);
  }

  getPlacement(itemId, rotation = 0) {
    const item = DECOR_CATALOG.find((entry) => entry.id === itemId);
    if (!item) return { ok: false, reason: 'Bilinmeyen eşya.' };
    const heading = this.world.player.heading;
    const x = this.world.player.pos.x + Math.sin(heading) * 2.35;
    const z = this.world.player.pos.z + Math.cos(heading) * 2.35;
    if (x < -5.7 || x > 5.7 || z < -7.4 || z > 6.6) return { ok: false, reason: 'Eşya duvara veya girişe çok yakın.' };
    if (Math.abs(x) < 3.0 + item.radius && Math.abs(z + 2.15) < 1.05 + item.radius) {
      return { ok: false, reason: 'Kasa tezgâhının önünü kapatamazsın.' };
    }
    if (Math.abs(x + 5.8) < 0.95 + item.radius && Math.abs(z + 0.6) < 0.65 + item.radius) {
      return { ok: false, reason: 'Depo rafının önünü kapatamazsın.' };
    }
    for (const placed of this.record.decorations || []) {
      const other = DECOR_CATALOG.find((entry) => entry.id === placed.itemId);
      if (Math.hypot(x - placed.x, z - placed.z) < item.radius + (other?.radius || 0.5) + 0.2) {
        return { ok: false, reason: 'Bu konumda başka bir eşya var.' };
      }
    }
    return { ok: true, x, z, rotation: ((rotation % 4) + 4) % 4 * Math.PI / 2 };
  }

  addDecoration(item) {
    const group = new THREE.Group();
    const wood = mat(0x80583a), dark = mat(0x343a40), fabric = mat(0x547b98);
    const green = mat(0x438653), ceramic = mat(0xb9784d), brass = mat(0xb89a54);
    const addBox = (w, h, d, x, y, z, material) => box(group, w, h, d, x, y, z, material);
    const addCylinder = (rt, rb, h, x, y, z, material) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 12), material);
      mesh.position.set(x, y, z); mesh.castShadow = true; group.add(mesh);
    };
    switch (item.itemId) {
      case 'table':
        addCylinder(0.78, 0.78, 0.14, 0, 0.88, 0, wood);
        addCylinder(0.12, 0.18, 0.82, 0, 0.42, 0, dark);
        break;
      case 'chair':
        addBox(0.72, 0.14, 0.68, 0, 0.56, 0, wood);
        addBox(0.72, 0.78, 0.14, 0, 0.96, -0.26, wood);
        for (const x of [-0.26, 0.26]) for (const z of [-0.23, 0.23]) addBox(0.09, 0.52, 0.09, x, 0.27, z, dark);
        break;
      case 'sofa':
        addBox(2.0, 0.5, 0.82, 0, 0.58, 0, fabric);
        addBox(2.0, 0.92, 0.2, 0, 1.05, -0.34, fabric);
        addBox(0.2, 0.7, 0.82, -0.9, 0.75, 0, dark);
        addBox(0.2, 0.7, 0.82, 0.9, 0.75, 0, dark);
        break;
      case 'plant':
        addCylinder(0.36, 0.48, 0.62, 0, 0.31, 0, ceramic);
        addCylinder(0.05, 0.08, 0.85, 0, 1.02, 0, dark);
        for (const [x, y, z] of [[0,1.5,0],[-0.28,1.28,0.08],[0.27,1.3,-0.06],[-0.12,1.68,-0.1],[0.16,1.62,0.1]]) {
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 7), green);
          leaf.scale.set(0.72, 1.35, 0.72); leaf.position.set(x, y, z); group.add(leaf);
        }
        break;
      case 'lamp':
        addCylinder(0.07, 0.12, 2.0, 0, 1.0, 0, brass);
        addCylinder(0.48, 0.16, 0.55, 0, 2.15, 0, mat(0xe4c88d));
        addCylinder(0.38, 0.38, 0.08, 0, 0.05, 0, dark);
        break;
      default: return null;
    }
    group.position.set(item.x, 0, item.z);
    group.rotation.y = item.rotation || 0;
    group.userData.decorationId = item.id;
    this.group.add(group);
    this.furniture.set(item.id, group);
    return group;
  }

  removeDecoration(id) {
    const group = this.furniture.get(id);
    if (!group) return false;
    this.group.remove(group);
    group.traverse((obj) => {
      obj.geometry?.dispose?.();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
      else obj.material?.dispose?.();
    });
    this.furniture.delete(id);
    return true;
  }

  update(dt) {
    if (this.closed) return;
    if (!this.customer) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 10 + Math.random() * 5;
        if (this.record.stock > 0) this.spawnCustomer();
      }
      this.world.hud.hint('E: İşletmeden çık');
      return;
    }
    const c = this.customer;
    if (c.state === 'walking') {
      const dz = c.targetZ - c.mesh.position.z;
      const step = Math.sign(dz) * Math.min(Math.abs(dz), dt * 1.35);
      c.mesh.position.z += step;
      if (Math.abs(dz) < 0.08) {
        c.state = 'waiting';
        c.wait = 35;
      }
    } else if (c.state === 'waiting') {
      c.wait -= dt;
      if (c.wait <= 0) {
        c.state = 'leaving';
        c.targetZ = 8;
      }
      this.world.hud.hint('Kasada E ile müşteriye satış yap');
    } else if (c.state === 'leaving') {
      const dz = c.targetZ - c.mesh.position.z;
      c.mesh.position.z += Math.sign(dz) * Math.min(Math.abs(dz), dt * 1.8);
      if (Math.abs(dz) < 0.12) {
        this.group.remove(c.mesh);
        this.customer = null;
        this.spawnTimer = 4;
      }
    }
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.world.scene.remove(this.group);
    this.group.traverse((obj) => {
      obj.geometry?.dispose?.();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
      else obj.material?.dispose?.();
    });
    for (const { object, visible } of this.sceneState) object.visible = visible;
    this.world.scene.background = this.previousBackground;
    this.world.scene.fog = this.previousFog;
    this.world.inInterior = false;
    this.world.player.pos.copy(this.previousPosition);
    this.world.player.camYaw = this.previousYaw;
    this.world.player.camPitch = this.previousPitch;
    this.world.player.camDist = this.previousDistance;
    this.world.player.mesh.visible = true;
    this.world.hud.hint('');
  }
}
