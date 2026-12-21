// The road: a centre line sampled every half metre, plus the meshes built from it.
// Everything in the game is placed by s (distance along the road) and u (distance right of centre).
import * as THREE from './lib/three.module.min.js';
export const DS = .5;
const lerp = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);

export class Track {
  constructor() { this.x = [0]; this.y = [0]; this.z = [0]; this.h = [0]; this.w = [6]; this.slope = [0]; this.curv = [0]; this.floor = [1]; this.rail = [1]; this.checks = [3]; }
  get length() { return (this.x.length - 1) * DS; }
  // rise: height change. lip: a jump ramp, steepest at its end. gap: no floor. drop: step down before the piece starts.
  add({ len, turn = 0, rise = -.025 * len, w, rail = true, gap = false, lip = false, drop = 0, check = false }) {
    const n = Math.max(1, Math.round(len / DS)), k = this.x.length - 1, y0 = this.y[k] - drop, w0 = this.w[k], w1 = w ?? w0;
    let h = this.h[k], py = y0; if (check) this.checks.push(this.length + 1);
    for (let i = 1; i <= n; i++) {
      const t = i / n, dh = turn / n * Math.PI / 2 * Math.sin(Math.PI * (i - .5) / n); h += dh;
      const j = this.x.length - 1, y = y0 + rise * (lip ? t * t : Math.abs(rise) > len * .04 ? smooth(t) : t);
      this.x.push(this.x[j] + Math.sin(h) * DS); this.z.push(this.z[j] - Math.cos(h) * DS); this.y.push(y); this.h.push(h);
      this.slope.push((y - py) / DS); py = y; this.curv.push(dh / DS); this.w.push(lerp(w0, w1, smooth(Math.min(1, i * DS / Math.min(5, len)))));
      this.floor.push(gap ? 0 : 1); this.rail.push(rail && !gap ? 1 : 0);
    }
    return this.length;
  }
  at(s, o = {}) {
    const m = this.x.length - 1, f = Math.max(0, Math.min(m - .001, s / DS)), i = Math.floor(f), t = f - i, solid = this.floor[i], j = this.floor[i + 1] === solid ? i + 1 : i;
    o.x = lerp(this.x[i], this.x[i + 1], t); o.z = lerp(this.z[i], this.z[i + 1], t); o.y = lerp(this.y[i], this.y[j], t); o.h = lerp(this.h[i], this.h[i + 1], t);
    o.w = lerp(this.w[i], this.w[i + 1], t); o.slope = this.slope[i]; o.curv = this.curv[i]; o.floor = solid; o.rail = this.rail[i]; return o;
  }
  pos(s, u, y, v = new THREE.Vector3()) { const o = this.at(s, _o); return v.set(o.x + Math.cos(o.h) * u, y, o.z + Math.sin(o.h) * u); }
  place(obj, s, u = 0, dy = 0) { const o = this.at(s, _o); obj.position.set(o.x + Math.cos(o.h) * u, o.y + dy, o.z + Math.sin(o.h) * u); obj.rotation.y = -o.h; return obj; }
  runs(arr, a = 0, b = arr.length - 1) { const r = []; let st = -1; for (let i = a; i <= b + 1; i++) { const on = i <= b && arr[i]; if (on && st < 0) st = i; if (!on && st >= 0) { if (i - 1 > st) r.push([st, i - 1]); st = -1; } } return r; }
  // Sweeps strips along the road. Each strip is a pair of [side offset, height] corners; hw adds half the road width.
  sweep(a, b, strips, uvScale) {
    const P = [], U = [], I = [];
    for (const [[u0, y0, s0], [u1, y1, s1], v0, v1] of strips) {
      const base = P.length / 3;
      for (let i = a; i <= b; i++) {
        const c = Math.cos(this.h[i]), s = Math.sin(this.h[i]), hw = this.w[i] / 2, A = u0 + s0 * hw, B = u1 + s1 * hw;
        P.push(this.x[i] + c * A, this.y[i] + y0, this.z[i] + s * A, this.x[i] + c * B, this.y[i] + y1, this.z[i] + s * B);
        U.push(v0 === null ? A / 6 + .5 : v0, i * DS * uvScale, v1 === null ? B / 6 + .5 : v1, i * DS * uvScale);
        if (i < b) { const q = base + (i - a) * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  floorMeshes(top, side) {
    const out = [];
    for (const [a, b] of this.runs(this.floor)) {
      const m = new THREE.Mesh(this.sweep(a, b, [[[0, 0, -1], [0, 0, 1], null, null]], 1 / 6), top); m.receiveShadow = true;
      out.push(m, new THREE.Mesh(this.sweep(a, b, [[[0, 0, 1], [-.25, -.7, 1], 0, 1], [[-.25, -.7, 1], [.25, -.7, -1], 0, 1], [[.25, -.7, -1], [0, 0, -1], 0, 1]], .25), side));
      for (const i of [a, b]) { // End caps, so the road looks solid at a jump.
        const c = Math.cos(this.h[i]), s = Math.sin(this.h[i]), hw = this.w[i] / 2, g = new THREE.BufferGeometry(), q = [[-hw, 0], [hw, 0], [hw - .25, -.7], [-hw + .25, -.7]];
        g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap(([u, y]) => [this.x[i] + c * u, this.y[i] + y, this.z[i] + s * u]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); out.push(new THREE.Mesh(g, side));
      }
    }
    return out;
  }
  railMeshes(mat, a, b, arr = this.rail) {
    return this.runs(arr, a, b).map(([p, q]) => {
      const S = []; for (const k of [-1, 1]) { const f = (u, y) => [k * u, y, k]; S.push([f(-.04, -.1), f(-.04, .42), 0, .4], [f(-.04, .42), f(.3, .42), .4, .7], [f(.3, .42), f(.3, -.3), .7, 1]); }
      const m = new THREE.Mesh(this.sweep(p, q, S, .5), mat); m.castShadow = true; return m;
    });
  }
}
const _o = {};
