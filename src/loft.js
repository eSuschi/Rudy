// Gładka „skóra" rozpięta na krzywej: jeden ciągły kształt zamiast sklejonych kul i walców.
// Tułów i ogon kota budujemy co klatkę z kilku punktów szkieletu; przekrój to elipsa.
import * as THREE from 'three';

const _t = new THREE.Vector3(), _s = new THREE.Vector3(), _u = new THREE.Vector3(), _n = new THREE.Vector3(), _tp = new THREE.Vector3();

export class Loft {
  /** M przekrojów wzdłuż, N punktów na obwodzie. */
  constructor(M, N, material) {
    this.M = M; this.N = N; const W = N + 1;
    this.pos = new Float32Array(M * W * 3); this.nor = new Float32Array(M * W * 3); const uv = new Float32Array(M * W * 2), idx = [];
    for (let i = 0; i < M; i++) for (let k = 0; k < W; k++) { uv[(i * W + k) * 2] = i / (M - 1); uv[(i * W + k) * 2 + 1] = k / N; }
    for (let i = 0; i < M - 1; i++) for (let k = 0; k < N; k++) { const a = i * W + k, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); } // ściany zwrócone na zewnątrz
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    this.c = Array.from({ length: M }, () => new THREE.Vector3()); this.rx = new Float32Array(M); this.ry = new Float32Array(M);
    this.cs = new Float32Array(W); this.sn = new Float32Array(W); for (let k = 0; k < W; k++) { const a = k / N * Math.PI * 2; this.cs[k] = Math.cos(a); this.sn[k] = Math.sin(a); }
    this.up = new THREE.Vector3(); this.smooth = 0.5;
    this.blendDir = null; this.blendUpto = 0; // u nasady nogi normalne ciągną do normalnej tułowia: cieniowanie bez szwu
  }

  /**
   * Rozłóż M przekrojów na krzywej przez punkty kontrolne (pts, promienie boczne rx i pionowe ry).
   * Krzywa dośrodkowa Catmulla-Roma: przy nierównych odstępach punktów nie robi pętli ani ostrych „płetw".
   */
  fromControls(pts, rx, ry) {
    const K = pts.length, M = this.M, a0 = _t, a3 = _s;
    for (let i = 0; i < M; i++) {
      const f = i / (M - 1) * (K - 1), j = Math.min(K - 2, Math.floor(f)), u = f - j;
      const p1 = pts[j], p2 = pts[j + 1];
      const p0 = j > 0 ? pts[j - 1] : a0.copy(p1).multiplyScalar(2).sub(p2), p3 = j + 2 < K ? pts[j + 2] : a3.copy(p2).multiplyScalar(2).sub(p1);
      const d01 = Math.max(1e-3, Math.sqrt(p0.distanceTo(p1))), d12 = Math.max(1e-3, Math.sqrt(p1.distanceTo(p2))), d23 = Math.max(1e-3, Math.sqrt(p2.distanceTo(p3)));
      const t1 = d01, t2 = t1 + d12, t3 = t2 + d23, t = t1 + (t2 - t1) * u, c = this.c[i];
      for (let q = 0; q < 3; q++) { // osobno x, y, z
        const g = q === 0 ? 'x' : q === 1 ? 'y' : 'z', v0 = p0[g], v1 = p1[g], v2 = p2[g], v3 = p3[g];
        const A1 = (t1 - t) / t1 * v0 + t / t1 * v1, A2 = (t2 - t) / (t2 - t1) * v1 + (t - t1) / (t2 - t1) * v2, A3 = (t3 - t) / (t3 - t2) * v2 + (t - t2) / (t3 - t2) * v3;
        const B1 = (t2 - t) / t2 * A1 + t / t2 * A2, B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3;
        c[g] = (t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2;
      }
      const e = u * u * (3 - 2 * u); this.rx[i] = rx[j] + (rx[j + 1] - rx[j]) * e; this.ry[i] = ry[j] + (ry[j + 1] - ry[j]) * e;
    }
  }

  /** Przelicz wierzchołki. upRef: gdzie jest grzbiet na początku krzywej. */
  build(upRef) {
    const M = this.M, W = this.N + 1, c = this.c, P = this.pos, Nn = this.nor; const up = this.up.copy(upRef);
    for (let i = 0; i < M; i++) {
      // kierunek liczony z szerszego okna i wygładzany wzdłuż krzywej: na ostrych zgięciach (kark, staw) przekroje
      // nie wchodzą w siebie i nie robią zagnieceń
      _t.subVectors(c[Math.min(M - 1, i + 2)], c[Math.max(0, i - 2)]); if (_t.lengthSq() < 1e-10) _t.set(0, 0, 1); _t.normalize();
      if (i > 0) _t.multiplyScalar(1 - this.smooth).addScaledVector(_tp, this.smooth).normalize(); _tp.copy(_t);
      // grzbiet przenosimy wzdłuż krzywej bez skręcania (rzut poprzedniego „w górę" na płaszczyznę przekroju)
      up.addScaledVector(_t, -up.dot(_t)); if (up.lengthSq() < 1e-8) up.set(0, 1, 0).addScaledVector(_t, -_t.y); up.normalize();
      _s.crossVectors(up, _t).normalize();
      const lim = this.blendDir ? this.blendUpto * M : 0, bw = i < lim ? 0.9 * (1 - i / lim) : 0;
      const rx = this.rx[i], ry = this.ry[i], cx = c[i].x, cy = c[i].y, cz = c[i].z, irx = 1 / Math.max(1e-4, rx), iry = 1 / Math.max(1e-4, ry);
      for (let k = 0; k < W; k++) {
        const cs = this.cs[k], sn = this.sn[k], o = (i * W + k) * 3; // k=0 to grzbiet, połowa obwodu to brzuch
        P[o] = cx + _s.x * rx * sn + up.x * ry * cs; P[o + 1] = cy + _s.y * rx * sn + up.y * ry * cs; P[o + 2] = cz + _s.z * rx * sn + up.z * ry * cs;
        _n.set(_s.x * sn * irx + up.x * cs * iry, _s.y * sn * irx + up.y * cs * iry, _s.z * sn * irx + up.z * cs * iry).normalize();
        if (bw > 0) _n.lerp(this.blendDir, bw).normalize();
        Nn[o] = _n.x; Nn[o + 1] = _n.y; Nn[o + 2] = _n.z;
      }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
  }
}

const hex = (c) => '#' + c.toString(16).padStart(6, '0');

/** Futro tułowia: u = od zadu do głowy, v = dookoła (0 i 1 grzbiet, 0.5 brzuch). */
export function furTexture(C, pattern = 'tabby') {
  const W = 256, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = hex(C.orange); g.fillRect(0, 0, W, H);
  if (pattern === 'tabby') {
    g.fillStyle = hex(C.dark);
    const band = (u, w, reach, slant) => { // pręga: szersza na grzbiecie, zwęża się w dół boków
      for (const top of [0, H]) { const dir = top ? -1 : 1; g.beginPath(); g.moveTo((u - w) * W, top); g.lineTo((u + w) * W, top);
        g.quadraticCurveTo((u + w * 0.6 + slant * 0.5) * W, top + dir * reach * H * 0.6, (u + slant) * W, top + dir * reach * H); g.quadraticCurveTo((u - w * 0.6 + slant * 0.5) * W, top + dir * reach * H * 0.6, (u - w) * W, top); g.fill(); }
    };
    [[0.12, 0.016, 0.24], [0.2, 0.02, 0.3], [0.285, 0.02, 0.33], [0.37, 0.021, 0.34], [0.455, 0.021, 0.34], [0.54, 0.02, 0.33], [0.62, 0.019, 0.3], [0.7, 0.016, 0.26], [0.8, 0.013, 0.2], [0.88, 0.011, 0.17]].forEach(([u, w, r], i) => band(u, w, r, (i % 2 ? 0.012 : -0.012)));
    g.fillRect(0.06 * W, 0, 0.72 * W, H * 0.018); g.fillRect(0.06 * W, H * 0.982, 0.72 * W, H * 0.018); // ciemna linia wzdłuż grzbietu
  } else if (pattern === 'patch') {
    g.fillStyle = hex(C.dark);
    for (const [u, v, ru, rv] of [[0.22, 0.08, 0.1, 0.13], [0.5, 0.92, 0.12, 0.12], [0.5, -0.08, 0.12, 0.12], [0.22, 1.08, 0.1, 0.13], [0.68, 0.22, 0.07, 0.09], [0.36, 0.78, 0.06, 0.08], [0.9, 0.04, 0.07, 0.1], [0.9, 1.04, 0.07, 0.1]]) { g.beginPath(); g.ellipse(u * W, v * H, ru * W, rv * H, 0.3, 0, 7); g.fill(); }
  }
  // jasny spód: brzuch, pierś i podgardle, z miękką krawędzią
  const belly = (u0, u1, half) => { const gr = g.createLinearGradient(0, (0.5 - half) * H, 0, (0.5 + half) * H); const c = hex(C.cream);
    gr.addColorStop(0, c + '00'); gr.addColorStop(0.28, c + 'ff'); gr.addColorStop(0.72, c + 'ff'); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.fillRect(u0 * W, (0.5 - half) * H, (u1 - u0) * W, 2 * half * H); };
  if (pattern !== 'solid') { belly(0.08, 0.62, 0.2); belly(0.6, 1, 0.27); }
  else { g.fillStyle = hex(C.locket || C.cream); g.beginPath(); g.ellipse(0.74 * W, 0.5 * H, 0.05 * W, 0.07 * H, 0, 0, 7); g.fill(); } // jednolity kot: mała plamka na piersi
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

/** Futro ogona: u = od nasady do czubka. */
export function tailTexture(C, pattern = 'tabby') {
  const W = 128, H = 16, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = hex(C.orange); g.fillRect(0, 0, W, H);
  if (pattern === 'tabby') { g.fillStyle = hex(C.dark); for (let i = 0; i < 6; i++) g.fillRect((0.1 + i * 0.125) * W, 0, 0.055 * W, H); }
  if (pattern === 'patch') { g.fillStyle = hex(C.dark); g.fillRect(0.45 * W, 0, 0.55 * W, H); }
  if (pattern !== 'patch') { g.fillStyle = hex(pattern === 'solid' ? C.orange : C.cream); g.fillRect(0.86 * W, 0, 0.14 * W, H); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Futro nogi: u = od tułowia do łapy. Skarpetka na końcu. */
export function legTexture(C, pattern = 'tabby') {
  const W = 64, H = 16, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = hex(C.orange); g.fillRect(0, 0, W, H);
  if (pattern === 'tabby') { g.fillStyle = hex(C.dark); for (const u of [0.3, 0.44, 0.58, 0.7]) g.fillRect(u * W, 0, 0.045 * W, H); }
  if (pattern !== 'solid') { const gr = g.createLinearGradient(0.78 * W, 0, 0.9 * W, 0); gr.addColorStop(0, hex(C.cream) + '00'); gr.addColorStop(1, hex(C.cream) + 'ff'); g.fillStyle = gr; g.fillRect(0.78 * W, 0, 0.22 * W, H); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}


/** Sierść psa: jasny spód, ciemne siodło na grzbiecie. u = od zadu do karku. */
export function dogTexture(base, dark, light) {
  const W = 128, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = hex(base); g.fillRect(0, 0, W, H);
  for (const top of [0, H]) { const gr = g.createLinearGradient(0, top, 0, top + (top ? -1 : 1) * H * 0.3); gr.addColorStop(0, hex(dark) + 'ff'); gr.addColorStop(1, hex(dark) + '00'); g.fillStyle = gr; g.fillRect(0.12 * W, Math.min(top, top + (top ? -1 : 1) * H * 0.3), 0.6 * W, H * 0.3); }
  const gr = g.createLinearGradient(0, 0.3 * H, 0, 0.7 * H); gr.addColorStop(0, hex(light) + '00'); gr.addColorStop(0.35, hex(light) + 'ff'); gr.addColorStop(0.65, hex(light) + 'ff'); gr.addColorStop(1, hex(light) + '00');
  g.fillStyle = gr; g.fillRect(0.05 * W, 0.3 * H, 0.95 * W, 0.4 * H);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Futro głowy (kula: u dookoła, pyszczek przy u=0.25; v od czubka do brody). Pręgi na czole i policzkach. */
export function headTexture(C, pattern = 'tabby') {
  const W = 256, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = hex(C.orange); g.fillRect(0, 0, W, H);
  g.strokeStyle = hex(C.dark); g.fillStyle = hex(C.dark); g.lineCap = 'round';
  if (pattern === 'tabby') {
    const line = (u0, v0, u1, v1, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(u0 * W, v0 * H); g.lineTo(u1 * W, v1 * H); g.stroke(); };
    for (const du of [-0.075, -0.028, 0.028, 0.075]) line(0.25 + du, 0.06, 0.25 + du * 0.75, 0.33, 4.5); // „M” na czole
    for (const s of [-1, 1]) { line(0.25 + s * 0.13, 0.5, 0.25 + s * 0.2, 0.47, 3.5); line(0.25 + s * 0.13, 0.6, 0.25 + s * 0.21, 0.6, 3.5); } // policzki
    for (const u of [0.6, 0.68, 0.75, 0.82, 0.9]) line(u, 0.08, u, 0.5, 5); // tył głowy
  } else if (pattern === 'patch') { g.beginPath(); g.ellipse(0.4 * W, 0.2 * H, 0.1 * W, 0.2 * H, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0.78 * W, 0.3 * H, 0.09 * W, 0.2 * H, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
