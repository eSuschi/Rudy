// Potrzeby kota jako miękkie bonusy (nigdy kara) + zapis gry przy drzemce.
const KEY = 'rudy.save.v1';
export class Needs {
  constructor() { this.v = { hunger: 0.6, energy: 0.7, fun: 0.5 }; this.warned = {}; this.saveT = 30; }
  add(k, x) { this.v[k] = Math.max(0, Math.min(1, this.v[k] + x)); }
  get inForm() { return this.v.hunger > 0.5 && this.v.energy > 0.5 && this.v.fun > 0.5; }
  /** Zwraca tekst podpowiedzi, gdy czegoś wyraźnie brakuje (raz na jakiś czas). */
  update(dt, cat, rig) {
    this.add('hunger', -dt / 540); this.add('fun', -dt / 420);
    this.add('energy', rig.sleep > 0.5 ? dt / 22 : rig.lie > 0.5 ? dt / 70 : -dt / (cat.sprinting ? 240 : 800));
    cat.buff = this.inForm ? 1.08 : 1;
    for (const [k, txt] of [['hunger', 'Rudy zgłodniał'], ['energy', 'Rudy jest śpiący. Zostaw go, to się zdrzemnie'], ['fun', 'Rudy się nudzi']]) {
      if (this.v[k] < 0.15 && !this.warned[k]) { this.warned[k] = true; return txt; }
      if (this.v[k] > 0.3) this.warned[k] = false;
    }
    return null;
  }
  static load() { try { const r = localStorage.getItem(KEY); return r ? JSON.parse(r) : null; } catch { return null; } }
  static save(data) { try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; } }
  static clear() { try { localStorage.removeItem(KEY); } catch { /* nic */ } }
}
