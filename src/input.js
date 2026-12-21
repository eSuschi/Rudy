// Warstwa wejścia: urządzenia -> akcje. Rozgrywka zna tylko akcje.
// Akcje: jump, sprint, stalk, paw, meow, interact, lock, next, pause, help
const KEYMAP = {
  Space: 'jump', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyC: 'stalk',
  KeyQ: 'lock', Tab: 'next', KeyF: 'meow', KeyE: 'interact',
  Escape: 'pause', KeyP: 'pause', KeyH: 'help', KeyI: 'stats',
};
const AXIS = { KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] };
const CAMKEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set(); this.pressed = new Set(); this.released = new Set();
    this.keys = new Set();
    this.touchMove = { x: 0, y: 0 };
    this.lookPx = { x: 0, y: 0 };      // piksele z myszy/dotyku od ostatniej klatki
    this.zoomSteps = 0;
    this.device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'kbm';
    this.enabled = false;               // true tylko w trakcie gry
    this.locked = false; this.lockFailed = false; this.everLocked = false; this.wantLock = true;
    this.dragging = false;
    this.onDevice = null; this.onLockLost = null; this.onTap = null;

    addEventListener('keydown', (e) => this.key(e, true));
    addEventListener('keyup', (e) => this.key(e, false));
    addEventListener('blur', () => this.clear());
    canvas.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      this.setDevice('kbm');
      if (!this.locked && this.wantLock && !this.lockFailed) { this.requestLock(); if (e.button === 0) return; }
      if (e.button === 0) this.press('paw');
      if (e.button === 1) { this.press('lock'); e.preventDefault(); }
      if (!this.locked) this.dragging = true;
    });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.release('paw'); if (e.button === 1) this.release('lock'); this.dragging = false; });
    addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      if (this.locked || this.dragging) { this.lookPx.x += e.movementX || 0; this.lookPx.y += e.movementY || 0; }
    });
    canvas.addEventListener('wheel', (e) => { if (!this.enabled) return; e.preventDefault(); this.zoomSteps += Math.sign(e.deltaY) * Math.min(3, Math.abs(e.deltaY) / 100 || 1); }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === canvas;
      if (this.locked) this.everLocked = true;
      if (was && !this.locked && this.enabled && this.onLockLost) this.onLockLost();
    });
    document.addEventListener('pointerlockerror', () => { if (!this.everLocked) this.lockFailed = true; });
  }

  requestLock() {
    if (this.device !== 'kbm' || !this.wantLock || this.lockFailed) return;
    try {
      const p = this.canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => { if (!this.everLocked) this.lockFailed = true; });
    } catch { if (!this.everLocked) this.lockFailed = true; }
  }
  exitLock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch { /* nic */ } }

  setDevice(d) { if (this.device !== d) { this.device = d; if (this.onDevice) this.onDevice(d); } }

  key(e, down) {
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    const a = KEYMAP[e.code];
    if (down && !e.repeat) this.setDevice('kbm');
    if (a === 'pause' || a === 'help' || a === 'stats') { if (down && !e.repeat) this.pressed.add(a); if (e.code !== 'Escape') e.preventDefault(); return; }
    if (!this.enabled) return;
    if (a || AXIS[e.code] || CAMKEYS[e.code] || e.code === 'Equal' || e.code === 'Minus') e.preventDefault();
    if (down) this.keys.add(e.code); else this.keys.delete(e.code);
    if (a) { if (down) { if (!e.repeat) this.press(a); } else this.release(a); }
  }

  press(a) { if (!this.held.has(a)) this.pressed.add(a); this.held.add(a); }
  release(a) { if (this.held.has(a)) this.released.add(a); this.held.delete(a); }
  toggle(a) { if (this.held.has(a)) this.release(a); else this.press(a); return this.held.has(a); }
  clear() { this.keys.clear(); for (const a of [...this.held]) this.release(a); this.touchMove.x = this.touchMove.y = 0; this.dragging = false; }

  /** Stan dla jednego kroku symulacji; zdarzenia „wciśnięto" są zużywane. */
  snapshot() {
    let mx = this.touchMove.x, my = this.touchMove.y;
    for (const k in AXIS) if (this.keys.has(k)) { mx += AXIS[k][0]; my += AXIS[k][1]; }
    const s = { mx, my, held: new Set(this.held), pressed: new Set(this.pressed), released: new Set(this.released), look: 0 };
    this.pressed.clear(); this.released.clear();
    return s;
  }

  /** Obrót i zoom kamery od ostatniej klatki. */
  cameraDelta(dt, sens) {
    const k = 0.0024 * sens * (this.device === 'touch' ? 1.9 : 1);
    let x = this.lookPx.x * k, y = this.lookPx.y * k;
    this.lookPx.x = this.lookPx.y = 0;
    for (const c in CAMKEYS) if (this.keys.has(c)) { x += CAMKEYS[c][0] * 2.2 * dt; y += CAMKEYS[c][1] * 1.4 * dt; }
    let zoom = this.zoomSteps * 0.14; this.zoomSteps = 0;
    if (this.keys.has('Equal') || this.keys.has('NumpadAdd')) zoom -= 1.5 * dt;
    if (this.keys.has('Minus') || this.keys.has('NumpadSubtract')) zoom += 1.5 * dt;
    return { x, y, zoom };
  }
}
