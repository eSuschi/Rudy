// Ustawienia gracza: wartości domyślne, zapis w przeglądarce (jeśli dostępny).
const KEY = 'rudy.settings.v1';
export const DEFAULTS = {
  controls: 'auto',     // auto | kbm | touch
  sens: 1,              // czułość kamery
  invertY: false,
  autoFollow: 'auto',   // auto (dotyk: tak, mysz: nie) | on | off
  aimAssist: true,
  touchScale: 1,
  quality: 'auto',      // auto | low | medium | high
  shadows: true,
  resScale: 1,
  fps: false,
  volume: 0.8,
  hints: true,
};

export class Settings {
  constructor() {
    this.v = { ...DEFAULTS };
    try { const raw = localStorage.getItem(KEY); if (raw) Object.assign(this.v, JSON.parse(raw)); } catch { /* brak pamięci: gramy na domyślnych */ }
    this.listeners = [];
  }
  get(k) { return this.v[k]; }
  set(k, val) {
    this.v[k] = val;
    try { localStorage.setItem(KEY, JSON.stringify(this.v)); } catch { /* nic */ }
    for (const f of this.listeners) f(k, val);
  }
  onChange(f) { this.listeners.push(f); }
}
