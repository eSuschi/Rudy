// Proste szukanie drogi dla ludzi: punkty na chodnikach i placach, połączone tam, gdzie widać się nawzajem.
import * as THREE from 'three';
import { RAPIER, QF } from './physics.js';

const P = [
  // podwórko
  [0, 6], [-10.5, 9], [7, 10], [7.5, -2], [-10, -2.6], [-18, 0], [0, 20], [-20, 18], [20, 14], [22, 0], [20, -20], [0, -11.5], [-18, -12], [27.5, 0], [8.8, 5], [12, 9.5], [16, 0],
  // furtka i ulice
  [33.5, 0], [37, 0], [37, -20], [37, 20], [45, 0], [45, 2], [45, -12], [45, -27], [45, 12], [45, 27], [46.5, 6],
  // sklep, podwórko przy bloku, klatka
  [53, 1.4], [53, -1.6], [56.9, -3], [56.9, -6.9], [47, -11], [55.1, -12.6], [55.8, -15.2], [55.8, -18.5], [63.2, -11.5], [63, 2],
  // parking, garaże, kiosk, skwer
  [83.5, 2], [83.5, -11.5], [73, -11.6], [84, -20], [96, -20], [108, -20], [96, -8], [100, 2], [108, 2], [108, -10],
  // park
  [63, 10], [84, 10], [108, 10], [48, 12.4], [62, 12.4], [62, 29.2], [98, 29.2], [98, 12.4], [80, 12.8], [72, 13.5], [72, 29.2], [108, 29], [50, 22], [108, 20],
];

export class Nav {
  constructor(world) {
    this.world = world; this.nodes = P.map(([x, z]) => new THREE.Vector3(x, 0, z)); const n = this.nodes.length;
    this.adj = this.nodes.map(() => []);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const d = this.nodes[i].distanceTo(this.nodes[j]); if (d < 24 && this.los(this.nodes[i], this.nodes[j])) { this.adj[i].push([j, d]); this.adj[j].push([i, d]); } }
  }
  /** Czy człowiek przejdzie prosto z a do b (dwa promienie na szerokość ramion, na wysokości kolan i pasa). */
  los(a, b) {
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz); if (len < 0.05) return true;
    const ux = dx / len, uz = dz / len, f = QF.NO_DYNAMIC | QF.NO_KINEMATIC | QF.NO_SENSORS;
    for (const [o, y] of [[0.22, 0.5], [-0.22, 0.5], [0, 1.1]]) if (this.world.castRay(new RAPIER.Ray({ x: a.x - uz * o, y, z: a.z + ux * o }, { x: ux, y: 0, z: uz }), len, true, f)) return false;
    return true;
  }
  nearest(p) { let best = -1, bd = 1e9; for (let i = 0; i < this.nodes.length; i++) { if (!this.adj[i].length) continue; const d = this.nodes[i].distanceTo(p); if (d < bd && d < 30 && this.los(p, this.nodes[i])) { bd = d; best = i; } } return best; }
  /** Lista punktów od `from` do `to` (ostatni to cel). */
  route(from, to) {
    const a = new THREE.Vector3(from.x, 0, from.z), b = new THREE.Vector3(to.x, 0, to.z);
    if (this.los(a, b)) return [b];
    const s = this.nearest(a), e = this.nearest(b); if (s < 0 || e < 0) return [b];
    const n = this.nodes.length, dist = new Array(n).fill(1e9), prev = new Array(n).fill(-1), done = new Array(n).fill(false); dist[s] = 0;
    for (;;) { let u = -1, bd = 1e9; for (let i = 0; i < n; i++) if (!done[i] && dist[i] < bd) { bd = dist[i]; u = i; } if (u < 0 || u === e) break; done[u] = true; for (const [v, w] of this.adj[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; } }
    if (dist[e] > 1e8) return [b];
    const path = [b]; for (let u = e; u >= 0; u = prev[u]) path.unshift(this.nodes[u]);
    while (path.length > 1 && this.los(a, path[1])) path.shift(); // nie wracaj do punktu za plecami
    while (path.length > 2 && this.los(path[path.length - 3], b)) path.splice(path.length - 2, 1);
    return path;
  }
  /** Idź do celu drogą przez punkty. Zwraca odległość do celu w linii prostej. */
  go(agent, target, dt, speed, stopAt) {
    agent.navT = (agent.navT || 0) - dt;
    if (agent.navT <= 0 || !agent.navPath || !agent.navPath.length) { agent.navPath = this.route(agent.pos, target); agent.navT = 0.7; }
    const path = agent.navPath; while (path.length > 1 && agent.dist(path[0]) < 0.7) path.shift();
    const last = path.length === 1;
    agent.goto(last ? target : path[0], dt, speed, last ? stopAt : 0.2);
    return agent.dist(target);
  }
}
