// Oznaczanie celu: miękkie podświetlenie najlepszego kandydata + twarde namierzenie.
import * as THREE from 'three';

const _v = new THREE.Vector3(), _f = new THREE.Vector3();

export class Focus {
  constructor(camera, els) {
    this.camera = camera;
    this.soft = null; this.locked = null;
    this.softEl = els.soft; this.lockEl = els.lock;
    this.nameEl = els.lock.querySelector('.t-name'); this.distEl = els.lock.querySelector('.t-dist');
    this.barEl = els.lock.querySelector('.t-bar i'); this.hintEl = els.lock.querySelector('.t-hint');
    this.arrowEl = els.lock.querySelector('.t-arrow');
    this.inRange = false; this.lockedCount = 0;
  }

  screen(p, out) {
    _v.set(p.pos.x, p.pos.y + (p.height || 0.05), p.pos.z).project(this.camera);
    out.x = (_v.x * 0.5 + 0.5) * innerWidth; out.y = (-_v.y * 0.5 + 0.5) * innerHeight; out.behind = _v.z > 1;
    return out;
  }

  candidates(targets, cat, maxDist = 16) {
    return targets.filter((p) => p.targetable && p.pos.distanceTo(cat.pos) < maxDist);
  }

  pickSoft(targets, cat) {
    this.camera.getWorldDirection(_f);
    let best = null, bs = 1e9;
    for (const p of this.candidates(targets, cat)) {
      _v.subVectors(p.pos, this.camera.position); const d = _v.length();
      const ang = Math.acos(THREE.MathUtils.clamp(_v.dot(_f) / d, -1, 1));
      if (ang > 0.5) continue;
      const s = ang + p.pos.distanceTo(cat.pos) * 0.025;
      if (s < bs) { bs = s; best = p; }
    }
    return best;
  }

  toggleLock(targets, cat) {
    if (this.locked) { this.locked = null; return null; }
    let t = this.soft;
    if (!t) { // nic przed kamerą: weź najbliższy cel
      let bd = 12;
      for (const p of this.candidates(targets, cat, 12)) { const d = p.pos.distanceTo(cat.pos); if (d < bd) { bd = d; t = p; } }
    }
    if (t) { this.locked = t; this.lockedCount++; }
    return t;
  }

  next(targets, cat) {
    const c = this.candidates(targets, cat).map((p) => ({ p, s: this.screen(p, {}) })).filter((o) => !o.s.behind).sort((a, b) => a.s.x - b.s.x);
    if (!c.length) return null;
    const i = c.findIndex((o) => o.p === this.locked);
    this.locked = c[(i + 1) % c.length].p; this.lockedCount++;
    return this.locked;
  }

  tap(x, y, targets, cat) {
    let best = null, bd = 64;
    const s = {};
    for (const p of this.candidates(targets, cat, 20)) {
      this.screen(p, s); if (s.behind) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bd) { bd = d; best = p; }
    }
    if (best) { this.locked = this.locked === best ? null : best; if (this.locked) this.lockedCount++; return true; }
    return false;
  }

  update(targets, cat, showUI, pounceKey) {
    if (this.locked && (!this.locked.targetable || this.locked.pos.distanceTo(cat.pos) > 24)) this.locked = null;
    this.soft = this.locked ? null : this.pickSoft(targets, cat);
    this.inRange = !!this.locked && cat.canPounce(this.locked.pos);

    const s = {};
    if (this.soft && showUI) {
      this.screen(this.soft, s);
      this.softEl.style.display = s.behind ? 'none' : 'block';
      this.softEl.style.transform = `translate(${s.x}px,${s.y}px)`;
    } else this.softEl.style.display = 'none';

    if (this.locked && showUI) {
      const t = this.locked;
      this.screen(t, s);
      const m = 46, off = s.behind || s.x < m || s.x > innerWidth - m || s.y < m || s.y > innerHeight - m;
      let x = s.x, y = s.y;
      if (off) {
        // cel poza ekranem: znacznik przy krawędzi ze strzałką
        const cx = innerWidth / 2, cy = innerHeight / 2;
        let dx = s.x - cx, dy = s.y - cy; if (s.behind) { dx = -dx; dy = -dy; }
        const k = Math.min((cx - m) / Math.abs(dx || 1), (cy - m) / Math.abs(dy || 1));
        x = cx + dx * k; y = cy + dy * k;
        this.arrowEl.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
      }
      const el = this.lockEl;
      el.style.display = 'block'; el.style.transform = `translate(${x}px,${y}px)`;
      el.classList.toggle('off', off); el.classList.toggle('ready', this.inRange);
      el.classList.toggle('alert', t.awareness > 0.72);
      this.nameEl.textContent = t.name;
      this.distEl.textContent = t.pos.distanceTo(cat.pos).toFixed(1).replace('.', ',') + ' m';
      this.barEl.style.width = Math.round(t.awareness * 100) + '%';
      this.hintEl.textContent = cat.pouncing ? '' : this.inRange ? (t.awareness > 0.72 ? 'Czujny! Zastygnij' : pounceKey) : (t.awareness > 0.72 ? 'Czujny!' : 'Podejdź bliżej');
    } else this.lockEl.style.display = 'none';
  }
}
