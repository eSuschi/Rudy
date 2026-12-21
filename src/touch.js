// Sterowanie dotykowe: pływający joystick (lewa strona), obrót kamery przeciąganiem,
// szczypanie = zoom, przyciski akcji. Przeciąganie zaczęte na przycisku też obraca kamerę.
export class TouchControls {
  constructor(root, input) {
    this.root = root; this.input = input;
    this.zone = root.querySelector('#touch-zone');
    this.stick = root.querySelector('#stick'); this.knob = root.querySelector('#stick-knob');
    this.joy = null;            // { id, ox, oy }
    this.looks = new Map();     // pointerId -> {x,y,sx,sy,t0,moved}
    this.pinch = 0;
    this.R = 58;

    const z = this.zone;
    z.addEventListener('pointerdown', (e) => this.down(e));
    z.addEventListener('pointermove', (e) => this.move(e));
    z.addEventListener('pointerup', (e) => this.up(e));
    z.addEventListener('pointercancel', (e) => this.up(e));

    for (const b of root.querySelectorAll('[data-act]')) this.bindButton(b);
  }

  setVisible(v) { this.root.classList.toggle('on', v); if (!v) this.reset(); }
  reset() {
    this.joy = null; this.looks.clear(); this.stick.classList.remove('on');
    this.input.touchMove.x = this.input.touchMove.y = 0;
    for (const b of this.root.querySelectorAll('[data-act]')) b.classList.remove('down', 'latched');
  }

  bindButton(b) {
    const act = b.dataset.act, mode = b.dataset.mode || 'hold';
    let id = null, lx = 0, ly = 0;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      this.input.setDevice('touch');
      id = e.pointerId; lx = e.clientX; ly = e.clientY;
      try { b.setPointerCapture(id); } catch { /* nic */ }
      b.classList.add('down');
      if (mode === 'latch') { const on = this.input.toggle(act); b.classList.toggle('latched', on); }
      else if (mode === 'tap') { this.input.press(act); this.input.release(act); }
      else this.input.press(act);
    });
    b.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      this.input.lookPx.x += e.clientX - lx; this.input.lookPx.y += e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
    });
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null; b.classList.remove('down');
      if (mode === 'hold') this.input.release(act);
    };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
  }

  /** Zdejmij zatrzask (np. sprint po puszczeniu joysticka). */
  unlatch(act) {
    const b = this.root.querySelector(`[data-act="${act}"]`);
    if (b && b.classList.contains('latched')) { b.classList.remove('latched'); this.input.release(act); }
  }
  setLatched(act, on) { const b = this.root.querySelector(`[data-act="${act}"]`); if (b) b.classList.toggle('latched', on); }

  down(e) {
    if (e.pointerType === 'mouse' && !this.root.classList.contains('force')) return;
    e.preventDefault();
    this.input.setDevice('touch');
    try { this.zone.setPointerCapture(e.pointerId); } catch { /* nic */ }
    const left = e.clientX < innerWidth * 0.42;
    if (left && !this.joy) {
      this.joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY };
      this.stick.style.left = e.clientX + 'px'; this.stick.style.top = e.clientY + 'px';
      this.knob.style.transform = 'translate(-50%,-50%)';
      this.stick.classList.add('on');
    } else {
      this.looks.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t0: performance.now(), moved: 0 });
      if (this.looks.size === 2) this.pinch = this.pinchDist();
    }
  }

  pinchDist() { const [a, b] = [...this.looks.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }

  move(e) {
    if (this.joy && e.pointerId === this.joy.id) {
      let dx = e.clientX - this.joy.ox, dy = e.clientY - this.joy.oy;
      const d = Math.hypot(dx, dy), R = this.R;
      // wychylenie poza pierścień = sprint (bez osobnego przycisku)
      const run = d > R * 1.4; if (run !== this.running) { this.running = run; this.stick.classList.toggle('run', run); if (run) this.input.press('sprint'); else this.input.release('sprint'); }
      if (d > R * 2.1) { // joystick podąża za palcem dopiero daleko za pierścieniem
        const k = 1 - R * 2.1 / d; this.joy.ox += dx * k; this.joy.oy += dy * k; dx -= dx * k; dy -= dy * k;
        this.stick.style.left = this.joy.ox + 'px'; this.stick.style.top = this.joy.oy + 'px';
      }
      const dc = Math.hypot(dx, dy); if (dc > R) { dx *= R / dc; dy *= R / dc; }
      this.knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      const dead = 0.12, m = Math.min(1, Math.hypot(dx, dy) / R);
      const k = m < dead ? 0 : ((m - dead) / (1 - dead)) / (m || 1);
      this.input.touchMove.x = dx / R * k; this.input.touchMove.y = -dy / R * k;
      return;
    }
    const l = this.looks.get(e.pointerId);
    if (!l) return;
    const dx = e.clientX - l.x, dy = e.clientY - l.y;
    l.x = e.clientX; l.y = e.clientY; l.moved += Math.abs(dx) + Math.abs(dy);
    if (this.looks.size >= 2) {
      const d = this.pinchDist();
      if (this.pinch > 0 && d > 0) this.input.zoomSteps += Math.log(this.pinch / d) * 7;
      this.pinch = d;
    } else { this.input.lookPx.x += dx; this.input.lookPx.y += dy; }
  }

  up(e) {
    if (this.joy && e.pointerId === this.joy.id) {
      this.joy = null; this.stick.classList.remove('on');
      this.input.touchMove.x = this.input.touchMove.y = 0;
      this.running = false; this.stick.classList.remove('run'); this.input.release('sprint');
      return;
    }
    const l = this.looks.get(e.pointerId);
    if (!l) return;
    this.looks.delete(e.pointerId); this.pinch = 0;
    if (l.moved < 12 && performance.now() - l.t0 < 300 && this.input.onTap) this.input.onTap(e.clientX, e.clientY);
  }
}
