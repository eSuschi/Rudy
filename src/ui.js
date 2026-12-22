// Menu, pauza, ustawienia, pomoc i HUD.
const $ = (id) => document.getElementById(id);

export class UI {
  constructor(settings, on) {
    this.settings = settings; this.on = on;
    this.screens = { menu: $('menu'), pause: $('pause'), settings: $('settings'), help: $('help'), stats: $('stats') };
    $('st-back').onclick = () => this.closeSub(); $('st-x').onclick = () => this.closeSub();
    this.current = null; this.back = null;
    this.hud = $('hud'); this.caughtEl = $('caught'); this.toastEl = $('toast'); this.tipEl = $('tip');
    this.tipStep = $('tip-step'); this.tipText = $('tip-text'); this.fpsEl = $('fps'); this.bubble = $('bubble');
    this.toastT = 0; this.bubbleT = 0;

    $('m-play').onclick = () => on.play();
    $('m-settings').onclick = () => this.open('settings');
    $('m-help').onclick = () => this.open('help');
    $('p-resume').onclick = () => on.resume();
    $('p-settings').onclick = () => this.open('settings');
    $('p-help').onclick = () => this.open('help');
    $('p-reset').onclick = () => on.reset();
    $('p-quit').onclick = () => on.quit();
    $('s-back').onclick = () => this.closeSub();
    $('h-back').onclick = () => this.closeSub();
    $('btn-pause').onclick = () => on.pause();
    $('s-fullscreen').onclick = () => {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else { const p = document.documentElement.requestFullscreen?.(); if (p && p.catch) p.catch(() => this.toast('Pełny ekran niedostępny w tym oknie')); if (!p) this.toast('Pełny ekran niedostępny w tym oknie'); }
      } catch { this.toast('Pełny ekran niedostępny w tym oknie'); }
    };

    // pola ustawień: id = "s-" + klucz
    for (const key of Object.keys(settings.v)) {
      const el = $('s-' + key); if (!el) continue;
      const v = settings.get(key);
      if (el.type === 'checkbox') { el.checked = !!v; el.onchange = () => settings.set(key, el.checked); }
      else if (el.type === 'range') { el.value = v; el.oninput = () => settings.set(key, parseFloat(el.value)); }
      else { el.value = v; el.onchange = () => settings.set(key, el.value); }
    }
  }

  show(name) {
    for (const k in this.screens) this.screens[k].classList.toggle('hidden', k !== name);
    this.current = name;
  }
  open(sub) { this.back = this.current; this.show(sub); }
  /** Zamyka ustawienia/pomoc. Zwraca true, jeśli coś zamknięto. */
  closeSub() {
    if (this.current !== 'settings' && this.current !== 'help' && this.current !== 'stats') return false;
    this.show(this.back); this.back = null; return true;
  }
  setHud(v) { this.hud.classList.toggle('hidden', !v); }
  setCaught(n) { this.caughtEl.textContent = n; }
  toast(text, sec = 2.2) { this.toastEl.textContent = text; this.toastEl.classList.add('on'); this.toastT = sec; }
  tip(step, html) {
    if (!html) { this.tipEl.classList.add('hidden'); return; }
    if (this.tipText.innerHTML !== html) { this.tipEl.classList.add('hidden'); void this.tipEl.offsetWidth; this.tipText.innerHTML = html; this.tipStep.textContent = step; }
    this.tipEl.classList.remove('hidden');
  }
  needs(v, inForm) {
    if (!this._nb) this._nb = ['hunger', 'energy', 'fun'].map((k) => document.getElementById('n-' + k));
    ['hunger', 'energy', 'fun'].forEach((k, i) => { const w = Math.round(v[k] * 100); if (this._nb[i]._w !== w) { this._nb[i]._w = w; this._nb[i].style.width = w + '%'; this._nb[i].parentNode.classList.toggle('low', w < 20); } });
    const el = document.getElementById('needs'); if (el._f !== inForm) { el._f = inForm; el.classList.toggle('form', inForm); }
  }
  prompt(text) { if (this._pr === text) return; this._pr = text; const el = document.getElementById('prompt'); el.textContent = text; el.classList.toggle('on', !!text); }
  say(sec = 0.9, text = 'Miau!') { this.bubble.textContent = text; this.bubbleT = sec; this.bubble.classList.add('on'); }
  update(dt, bubbleXY) {
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) this.toastEl.classList.remove('on'); }
    if (this.bubbleT > 0) { this.bubbleT -= dt; if (this.bubbleT <= 0) this.bubble.classList.remove('on'); }
    if (bubbleXY) this.bubble.style.transform = `translate(${bubbleXY.x + 14}px, ${bubbleXY.y - 44}px)`;
  }
}
