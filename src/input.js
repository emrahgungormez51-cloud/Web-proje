// Keyboard + pointer-locked mouse. `held` is continuous state; `pressed`
// fires once per keydown and is consumed each frame by main.js.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.fireHeld = false;
    this.firePressed = false;
    this.locked = false;
    this.touchOnly = matchMedia('(hover: none) and (pointer: coarse)').matches;
    this.touchLook = null;

    addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const k = normalizeKey(e);
      this.held.add(k);
      this.pressed.add(k);
      if (['Space', 'Tab'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.held.delete(normalizeKey(e)));
    addEventListener('blur', () => this.held.clear());

    addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      this.mouseDX += e.movementX;
      this.mouseDY += e.movementY;
    });
    addEventListener('mousedown', (e) => {
      if (e.button !== 0 || !this.locked) return;
      this.fireHeld = true;
      this.firePressed = true;
    });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.fireHeld = false; });

    document.addEventListener('pointerlockchange', () => {
      if (!this.touchOnly) this.locked = document.pointerLockElement === canvas;
      if (!this.locked && !this.touchOnly) this.fireHeld = false;
    });
    if (this.touchOnly) this.installTouchControls();
  }

  lock() {
    if (this.locked) return;
    if (this.touchOnly) { this.locked = true; return; }
    try {
      const r = this.canvas.requestPointerLock?.();
      r?.catch?.(() => {}); // some environments (headless, iframes) refuse — fine
    } catch { /* ignore */ }
  }

  installTouchControls() {
    this.canvas.style.touchAction = 'none';
    const style = document.createElement('style');
    style.textContent = `
      #ct-touch-ui{position:fixed;inset:0;z-index:7;pointer-events:none;font-family:system-ui,sans-serif}
      #ct-touch-pad{position:absolute;left:14px;bottom:18px;width:144px;height:144px;
        display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:5px}
      #ct-touch-actions{position:absolute;right:14px;bottom:24px;display:grid;
        grid-template-columns:repeat(2,62px);grid-auto-rows:58px;gap:8px}
      .ct-touch-key{pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;
        border:1px solid #ffffff55;border-radius:15px;background:#111a;color:#fff;
        font-size:19px;font-weight:800;box-shadow:0 3px 12px #0008;backdrop-filter:blur(4px)}
      .ct-touch-key.active{background:#d59b3a;color:#182027;transform:scale(.96)}
      #ct-touch-pad .ct-touch-key{font-size:25px}
      @media(max-height:520px){#ct-touch-pad{width:112px;height:112px}#ct-touch-actions{grid-template-columns:repeat(2,54px);grid-auto-rows:48px}}
      @media(orientation:portrait){
        #mapbox{top:8px;right:8px;bottom:auto;width:112px;padding:5px}
        #minimap{width:98px;height:98px}
        #speedrow{font-size:11px}
        #cashbox{top:8px;left:8px;font-size:17px;padding:6px 9px}
        #stars{top:110px;right:10px;font-size:20px}
        #vitals{left:10px;bottom:174px;width:132px;padding:6px 8px}
        #weapon{display:none}
        #hint{bottom:174px;max-width:55vw;text-align:center;font-size:11px}
        #toasts{bottom:240px}
        #objective{top:116px;min-width:0;max-width:62vw;font-size:12px}
      }
    `;
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.id = 'ct-touch-ui';
    root.innerHTML = `
      <div id="ct-touch-pad">
        <span></span><button class="ct-touch-key" data-key="w" aria-label="İleri">▲</button><span></span>
        <button class="ct-touch-key" data-key="a" aria-label="Sola">◀</button><span></span><button class="ct-touch-key" data-key="d" aria-label="Sağa">▶</button>
        <span></span><button class="ct-touch-key" data-key="s" aria-label="Geri">▼</button><span></span>
      </div>
      <div id="ct-touch-actions">
        <button class="ct-touch-key" data-key="e">E<br><small>İşletme</small></button>
        <button class="ct-touch-key" data-key="f">F<br><small>Araç</small></button>
        <button class="ct-touch-key" data-key="b">DEKOR</button>
        <button class="ct-touch-key" data-key="n">EKİP</button>
        <button class="ct-touch-key" data-key="ShiftLeft">KOŞ</button>
        <button class="ct-touch-key" data-key="Space">FREN</button>
        <button class="ct-touch-key" data-key="Escape">DURAKLAT</button>
      </div>`;
    document.body.appendChild(root);

    for (const button of root.querySelectorAll('[data-key]')) {
      const key = button.dataset.key;
      const down = (event) => {
        event.preventDefault();
        button.setPointerCapture?.(event.pointerId);
        this.held.add(key);
        this.pressed.add(key);
        button.classList.add('active');
      };
      const up = (event) => {
        event.preventDefault?.();
        this.held.delete(key);
        button.classList.remove('active');
      };
      button.addEventListener('pointerdown', down);
      button.addEventListener('pointerup', up);
      button.addEventListener('pointercancel', up);
      button.addEventListener('lostpointercapture', up);
      button.addEventListener('contextmenu', (event) => event.preventDefault());
    }

    this.canvas.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch' || this.touchLook) return;
      this.touchLook = { id: event.pointerId, x: event.clientX, y: event.clientY };
      this.canvas.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });
    this.canvas.addEventListener('pointermove', (event) => {
      if (!this.touchLook || this.touchLook.id !== event.pointerId) return;
      this.mouseDX += (event.clientX - this.touchLook.x) * 1.25;
      this.mouseDY += (event.clientY - this.touchLook.y) * 1.25;
      this.touchLook.x = event.clientX;
      this.touchLook.y = event.clientY;
      event.preventDefault();
    });
    const endLook = (event) => {
      if (this.touchLook?.id === event.pointerId) this.touchLook = null;
    };
    this.canvas.addEventListener('pointerup', endLook);
    this.canvas.addEventListener('pointercancel', endLook);
  }

  // read-and-clear per-frame edges
  consume() {
    this.pressed.clear();
    this.firePressed = false;
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  axis(neg, pos) { return (this.held.has(pos) ? 1 : 0) - (this.held.has(neg) ? 1 : 0); }
}

function normalizeKey(e) {
  // letters by physical code so it works on AZERTY etc.; specials by code
  if (/^Key[A-Z]$/.test(e.code)) return e.code.slice(3).toLowerCase();
  if (/^Digit[0-9]$/.test(e.code)) return e.code.slice(5);
  return e.code; // 'Space', 'ShiftLeft', 'Escape', ...
}
