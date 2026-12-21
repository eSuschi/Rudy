// Dźwięk syntezowany w przeglądarce (bez plików): miau, lądowanie, łapa, sukces.
export class Sound {
  constructor() { this.ctx = null; this.volume = 0.8; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return true; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = this.volume; this.master.connect(this.ctx.destination);
      return true;
    } catch { return false; }
  }
  setVolume(v) { this.volume = v; if (this.master) this.master.gain.value = v; }

  meow(strength = 1, pitch = 1) {
    if (!this.ensure() || this.volume <= 0) return;
    const c = this.ctx, t = c.currentTime, dur = 0.42 + 0.3 * strength, base = (560 + Math.random() * 90) * pitch;
    const g = c.createGain(); g.connect(this.master);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.05);
    g.gain.setValueAtTime(0.32, t + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    // formanty: „mi-a-u" = filtr wędrujący z góry na dół
    const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 5;
    f1.frequency.setValueAtTime(2300, t); f1.frequency.exponentialRampToValueAtTime(1250, t + dur * 0.4); f1.frequency.exponentialRampToValueAtTime(700, t + dur);
    const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 3; f2.frequency.value = 900;
    const mix = c.createGain(); mix.gain.value = 1.6; f1.connect(mix); f2.connect(mix); mix.connect(g);
    for (const [type, mult, gain] of [['sawtooth', 1, 0.6], ['square', 2.01, 0.12]]) {
      const o = c.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(base * 0.86 * mult, t); o.frequency.linearRampToValueAtTime(base * 1.28 * mult, t + dur * 0.22);
      o.frequency.linearRampToValueAtTime(base * 1.12 * mult, t + dur * 0.6); o.frequency.exponentialRampToValueAtTime(base * 0.72 * mult, t + dur);
      const og = c.createGain(); og.gain.value = gain; o.connect(og); og.connect(f1); og.connect(f2);
      const lfo = c.createOscillator(); lfo.frequency.value = 26; const lg = c.createGain(); lg.gain.value = 7; lfo.connect(lg); lg.connect(o.frequency);
      o.start(t); o.stop(t + dur + 0.05); lfo.start(t); lfo.stop(t + dur + 0.05);
    }
  }

  blip(freq, dur, type = 'sine', gain = 0.2, slide = 0.5) {
    if (!this.ensure() || this.volume <= 0) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  noise(dur, freq, q, gain) {
    if (!this.ensure() || this.volume <= 0) return;
    const c = this.ctx, t = c.currentTime, n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t);
  }
  scratch() { for (let i = 0; i < 5; i++) setTimeout(() => this.noise(0.12, 2600, 2, 0.12), i * 190); }
  lap() { this.blip(500, 0.04, 'sine', 0.05, 1.6); }
  hiss() { this.noise(0.45, 5200, 1.2, 0.3); }
  bark() { this.blip(330, 0.11, 'square', 0.13, 0.55); this.noise(0.1, 900, 1, 0.12); }
  purr() {
    if (!this.ensure() || this.volume <= 0) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = 52; l.frequency.value = 24; lg.gain.value = 0.09; g.gain.value = 0.1;
    l.connect(lg); lg.connect(g.gain); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
    o.connect(f); f.connect(g); g.connect(this.master); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.1, t + 0.4); g.gain.setValueAtTime(0.1, t + 2.6); g.gain.linearRampToValueAtTime(0.0001, t + 3.2);
    o.start(t); l.start(t); o.stop(t + 3.3); l.stop(t + 3.3);
  }
  land(impact) { this.blip(120, 0.12, 'sine', Math.min(0.35, 0.06 + impact * 0.02), 0.45); }
  jump() { this.blip(260, 0.1, 'triangle', 0.06, 1.8); }
  paw() { this.blip(700, 0.05, 'triangle', 0.08, 0.4); }
  flee() { this.blip(1900, 0.09, 'sine', 0.05, 1.5); }
  caught() { this.blip(660, 0.09, 'triangle', 0.16, 1); setTimeout(() => this.blip(990, 0.16, 'triangle', 0.16, 1), 90); }
}
