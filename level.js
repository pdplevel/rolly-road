// Builds a level: the road, obstacles, coins, question gates, spelling tiles, bowling pins and scenery.
import * as THREE from './lib/three.module.min.js';
import { Track } from './track.js';
import { drawFace, LETTER_FONT } from './learn.js';
import { makeCar, truckGeo, carGeo, CAR_COLORS } from './trucks.js';

export const BALL_R = .55, PER_WORLD = 3;
const TAU = Math.PI * 2;
export const WORLDS = [
  { name: 'Sky City', sky: ['#2f8fef', '#c4ecff'], fog: '#c4ecff', ground: null, road: 'wood', side: '#a8652c', rail: ['#ffd22e', '#22252e'], sun: '#fff4dc', hemi: ['#dff2ff', '#b59a7a'] },
  { name: 'Candy Hills', sky: ['#ff8fc7', '#fff0d6'], fog: '#ffe3de', ground: '#ffb3d5', road: 'biscuit', side: '#8a4a2a', rail: ['#ff3f6e', '#ffffff'], sun: '#fff1e0', hemi: ['#fff0f6', '#e0a0b8'] },
  { name: 'Dino Jungle', sky: ['#35b0d8', '#e8f7c4'], fog: '#d3efc0', ground: '#4c9a3a', road: 'stone', side: '#6d6250', rail: ['#7ad12f', '#2f5a1c'], sun: '#fff6cf', hemi: ['#ecffe0', '#6b8a4a'] },
  { name: 'Sunset Sea', sky: ['#5a4fb8', '#ffb067'], fog: '#ffb987', ground: '#2577a8', road: 'dock', side: '#7a4a30', rail: ['#ffffff', '#e8413c'], sun: '#ffd9a8', hemi: ['#ffe0c8', '#6a6aa8'] },
  { name: 'Outer Space', sky: ['#0a0830', '#4a2490'], fog: '#2b1763', ground: null, road: 'metal', side: '#3b3f78', rail: ['#38e8ff', '#5b2fd0'], sun: '#ffffff', hemi: ['#c8c8ff', '#6a4ab0'] },
  { name: 'Truck Arena', sky: ['#2a78dc', '#ffe6bd'], fog: '#f6dcb4', ground: '#b9854f', road: 'dirt', side: '#6d4526', rail: ['#ffd22e', '#e8312a'], sun: '#fff0cf', hemi: ['#fff4e0', '#a87a50'] },
  { name: 'Toy Track', sky: ['#6cc4ff', '#fff3d8'], fog: '#e6f0ea', ground: '#4fae7c', road: 'orange', side: '#c9480a', rail: ['#ff8a1f', '#ff7410'], sun: '#fff6e4', hemi: ['#ffffff', '#c9a88a'] }
];
const ORDER = [5, 0, 6, 1, 5, 2, 6, 3, 5, 4, 6]; // Every other world is about trucks and cars.
export const worldOf = n => ORDER[Math.floor((n - 1) / PER_WORLD) % ORDER.length];

const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
export const tex = (cv, repeat) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const rngOf = seed => { let s = seed * 7919 + 17; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

function roadTexture(kind) {
  const rng = rngOf(3), S = 512, shade = (c, base, v) => { c.fillStyle = `hsl(${base[0] + (rng() - .5) * 6} ${base[1]}% ${base[2] + (rng() - .5) * v}%)`; };
  return tex(canvas(S, S, c => {
    if (kind === 'wood' || kind === 'dock') {
      const base = kind === 'wood' ? [31, 62, 64] : [22, 42, 56], n = 8;
      for (let i = 0; i < n; i++) for (const k of [0, 1]) {
        const x = i * S / n, y = k * 256 + (i % 2) * 128; shade(c, base, 9); for (const o of [0, -S]) c.fillRect(x, y + o, S / n, 256);
        c.strokeStyle = 'rgba(90,45,10,.16)'; c.lineWidth = 2; for (let g = 0; g < 3; g++) { const gx = x + 8 + rng() * 48; c.beginPath(); c.moveTo(gx, y); c.bezierCurveTo(gx + 8, y + 90, gx - 8, y + 170, gx, y + 256); c.stroke(); }
        c.strokeStyle = 'rgba(80,40,10,.4)'; c.lineWidth = 2; for (const o of [0, -S]) c.strokeRect(x, y + o, S / n, 256);
      }
    } else if (kind === 'biscuit') {
      c.fillStyle = '#efbd78'; c.fillRect(0, 0, S, S); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { shade(c, [34, 80, 73], 6); c.beginPath(); c.roundRect(i * 128 + 5, k * 128 + 5, 118, 118, 20); c.fill(); c.fillStyle = 'rgba(150,80,30,.35)'; for (const a of [40, 88]) for (const b of [40, 88]) { c.beginPath(); c.arc(i * 128 + a, k * 128 + b, 6, 0, TAU); c.fill(); } }
    } else if (kind === 'stone') {
      c.fillStyle = '#7d7462'; c.fillRect(0, 0, S, S); for (let r = 0; r < 4; r++) for (let i = -1; i < 4; i++) { shade(c, [42, 20, 66], 10); c.beginPath(); c.roundRect(i * 170 + (r % 2) * 85 + 5, r * 128 + 5, 160, 118, 26); c.fill(); }
    } else if (kind === 'dirt') {
      c.fillStyle = '#b07a45'; c.fillRect(0, 0, S, S); for (let i = 0; i < 900; i++) { c.fillStyle = rng() < .5 ? 'rgba(90,50,20,.16)' : 'rgba(255,220,170,.16)'; c.beginPath(); c.arc(rng() * S, rng() * S, 2 + rng() * 9, 0, TAU); c.fill(); }
      for (const x of [96, 330]) for (let y = 0; y < S; y += 32) { c.fillStyle = 'rgba(70,38,14,.38)'; for (const k of [0, 1]) { c.beginPath(); c.moveTo(x + k * 44, y + (k ? 0 : 12)); c.lineTo(x + 36 + k * 44, y + (k ? 12 : 0)); c.lineTo(x + 36 + k * 44, y + (k ? 26 : 14)); c.lineTo(x + k * 44, y + (k ? 14 : 26)); c.fill(); } }
    } else if (kind === 'orange') {
      c.fillStyle = '#ff7f16'; c.fillRect(0, 0, S, S); c.fillStyle = 'rgba(255,255,255,.13)'; for (const x of [70, 150, 344, 424]) c.fillRect(x, 0, 18, S); c.fillStyle = 'rgba(150,50,0,.2)'; c.fillRect(250, 0, 12, S);
      c.fillStyle = '#1f6fe5'; c.fillRect(0, 0, S, 46); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(0, 6, S, 6); c.fillStyle = '#174fa8'; for (const x of [110, 256, 402]) { c.beginPath(); c.arc(x, 26, 9, 0, TAU); c.fill(); }
    } else {
      c.fillStyle = '#5a60a8'; c.fillRect(0, 0, S, S); for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) { shade(c, [235, 32, 60], 6); c.beginPath(); c.roundRect(i * 256 + 5, k * 256 + 5, 246, 246, 24); c.fill(); c.strokeStyle = 'rgba(120,240,255,.55)'; c.lineWidth = 5; c.strokeRect(i * 256 + 46, k * 256 + 46, 164, 164); }
    }
  }), true);
}
const stripes = ([a, b]) => tex(canvas(128, 128, c => { c.fillStyle = a; c.fillRect(0, 0, 128, 128); c.fillStyle = b; for (const o of [-128, 0, 128]) { c.beginPath(); c.moveTo(0, o + 64); c.lineTo(128, o); c.lineTo(128, o + 64); c.lineTo(0, o + 128); c.fill(); } }), true);

const G = {}; // Shared geometry.
const geo = (k, f) => G[k] ||= f();
const box = (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), cyl = (a, b, h, n = 20) => geo(`c${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n)), ball = (r, a = 20, b = 14) => geo(`s${r},${a}`, () => new THREE.SphereGeometry(r, a, b));
const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; return o; };
export const GATE_COLORS = ['#2577e3', '#f58a07', '#8e44c9'];

function faceCanvas(face, frame, S = 384, full = false) {
  return canvas(S, S, c => { c.fillStyle = frame; if (full) c.fillRect(0, 0, S, S); c.beginPath(); c.roundRect(0, 0, S, S, 56); c.fill(); c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect(22, 22, S - 44, S - 44, 40); c.fill(); c.translate(32, 32); drawFace(c, S - 64, face); });
}

export function buildLevel(n, { learner, rails, name, plain, spelling = true }) {
  const rng = rngOf(n), T = new Track(), W = WORLDS[worldOf(n)], root = new THREE.Group(), ents = [], coins = [], questions = [], d = Math.min(1, (n - 1) / 20);
  const int = (a, b) => a + Math.floor(rng() * (b - a + 1)), pick = a => a[Math.floor(rng() * a.length)], railed = rails === 'lots' ? true : rails === 'few' ? false : null;
  const railMat = lam('#fff', { map: stripes(W.rail) });
  let dir = rng() < .5 ? 1 : -1; const turn = a => { const h = T.h[T.h.length - 1]; if (Math.abs(h) > .75) dir = -Math.sign(h); else if (rng() < .5) dir *= -1; return dir * a; };
  const open = p => railed ?? rng() > p, add = o => { root.add(o); return o; };
  const addCoins = (s0, s1, k, f = () => 0, lift = null) => { for (let i = 0; i < k; i++) { const t = k > 1 ? i / (k - 1) : .5; coins.push({ s: s0 + (s1 - s0) * t, u: f(t), lift: lift ? lift(t) : 0 }); } };
  const checker = tex(canvas(256, 64, c => { for (let i = 0; i < 16; i++) for (let k = 0; k < 4; k++) { c.fillStyle = (i + k) % 2 ? '#fff' : '#1c2440'; c.fillRect(i * 16, k * 16, 16, 16); } }));

  // Obstacles. Each has s, update(t, dt) and hit(ball), where hit returns a sound name when it touches.
  const hammer = (s, fast = 1) => {
    const g = T.place(new THREE.Group(), s), hw = T.at(s).w / 2, H = 6.6, L = 5.5, ph = rng() * TAU, red = lam('#e8413c'), grey = lam('#7a8398'), arm = new THREE.Group(); arm.position.y = H;
    for (const k of [-1, 1]) g.add(mesh(cyl(.16, .2, H + 1.6, 10), grey, k * (hw + .75), (H - 1.6) / 2, 0)); g.add(mesh(box(hw * 2 + 2.1, .3, .35), grey, 0, H, 0));
    const head = mesh(cyl(.85, .85, 2, 22), red, 0, -L, 0); head.rotation.z = Math.PI / 2; arm.add(mesh(cyl(.1, .1, L, 8), lam('#c98b4a'), 0, -L / 2, 0), head);
    for (const k of [-1, 1]) { const cap = mesh(cyl(.92, .92, .3, 22), lam('#ffd22e'), k * .9, -L, 0); cap.rotation.z = Math.PI / 2; arm.add(cap); }
    g.add(arm); add(g); let a = 0, v = 0; const A = Math.min(.95, .42 + hw * .13), w = 1.7 * fast;
    ents.push({ s, update(t) { a = A * Math.sin(w * t + ph); v = A * w * Math.cos(w * t + ph) * L; arm.rotation.z = a; }, hit(b) {
      const hu = L * Math.sin(a), hy = H - L * Math.cos(a), du = b.u - hu, h = b.y - T.at(b.s).y; if (Math.abs(b.s - s) > .85 + BALL_R || Math.abs(du) > 1 + BALL_R || Math.abs(h - hy) > 1.4) return;
      const k = Math.sign(du) || 1; b.u = hu + k * (1.02 + BALL_R); b.vu = k * Math.max(5, 4 + Math.abs(v)); b.vs *= .75; return 'boing';
    } });
  };
  const spinner = (s, fast = 1) => {
    const g = T.place(new THREE.Group(), s), hw = T.at(s).w / 2, L = hw - .55, w = pick([-1, 1]) * 1.25 * fast, bar = new THREE.Group(); let a = rng() * TAU;
    for (let i = 0; i < 6; i++) { const m = mesh(cyl(.3, .3, L / 3, 14), lam(i % 2 ? '#fff' : '#ff4b8b'), (i - 2.5) * L / 3, .62, 0); m.rotation.z = Math.PI / 2; bar.add(m); } g.add(mesh(cyl(.5, .6, 1.3, 18), lam('#4b57c9')), bar); add(g);
    ents.push({ s, update(t, dt) { a += w * dt; bar.rotation.y = a; }, hit(b) {
      const x = b.u, y = b.s - s; if (Math.hypot(x, y) > L + BALL_R + .3 || b.y - T.at(b.s).y > 1.7) return; const q = Math.hypot(x, y); let sound;
      if (q < .55 + BALL_R) { const nx = x / (q || 1), ny = y / (q || -1); b.u = nx * (.57 + BALL_R); b.s = s + ny * (.57 + BALL_R); const vn = b.vu * nx + b.vs * ny; if (vn < 0) { b.vu -= 1.6 * vn * nx; b.vs -= 1.6 * vn * ny; } if (Math.abs(nx) < .3) b.vu += 2 * (Math.sign(x) || 1); sound = 'boing'; }
      const al = x * Math.cos(a) + y * Math.sin(a), nx = -Math.sin(a), ny = Math.cos(a), pe = x * nx + y * ny, lim = .3 + BALL_R;
      if (Math.abs(al) < L + .2 && Math.abs(pe) < lim) { const k = Math.sign(pe) || 1, vn = b.vu * nx + b.vs * ny, want = w * al + k * 2.5; b.u += nx * (k * lim - pe); b.s += ny * (k * lim - pe); if ((vn - want) * k < 0) { b.vu += (want - vn) * nx; b.vs += (want - vn) * ny; sound = 'boing'; } }
      return sound;
    } });
  };
  const bumper = (s, u) => {
    const g = T.place(new THREE.Group(), s, u), top = mesh(ball(.95), lam(pick(['#ff4b4b', '#39b8ff', '#ff9f1c'])), 0, .75, 0); top.scale.y = .62; g.add(mesh(cyl(.45, .55, .9, 16), lam('#fff3d8'), 0, .4, 0), top); add(g); let sq = 0;
    ents.push({ s, update(t, dt) { sq = Math.max(0, sq - dt * 3); g.scale.set(1 + sq * .3, 1 - sq * .3, 1 + sq * .3); }, hit(b) {
      const x = b.u - u, y = b.s - s, q = Math.hypot(x, y), m = .9 + BALL_R; if (q > m || b.y - T.at(b.s).y > 1.7) return; const nx = q ? x / q : 1, ny = q ? y / q : 0; b.u = u + nx * m; b.s = s + ny * m; const vn = b.vu * nx + b.vs * ny; if (vn < 0) { b.vu -= 1.5 * vn * nx; b.vs -= 1.35 * vn * ny; } if (Math.abs(nx) < .35) b.vu += 3.5 * (Math.sign(x) || (u > 0 ? -1 : 1)); sq = 1; return 'boing';
    } });
  };
  const pusher = (s, side, ph) => {
    const g = T.place(new THREE.Group(), s), hw = T.at(s).w / 2, m = mesh(box(3, 1.5, 2), lam('#ff9f1c'), 0, .75, 0), face = mesh(box(.35, 1.7, 2.2), lam('#e8413c'), 0, .8, 0); g.add(m, face); add(g); let e = 0, ve = 0;
    ents.push({ s, update(t, dt) { const c = Math.sin(t * 1.5 + ph), v = Math.max(0, Math.min(1, c * 1.6 + .3)); ve = (v - e) / Math.max(dt, .001); e = v; const f = side * (hw - hw * 1.05 * e); face.position.x = f + side * .17; m.position.x = f + side * 1.8; }, hit(b) {
      const f = hw - hw * 1.05 * e; if (Math.abs(b.s - s) > 1.05 + BALL_R * .6 || b.u * side < f - BALL_R || e < .05 || b.y - T.at(b.s).y > 2) return; b.u = side * (f - BALL_R); b.vu = -side * (ve > .2 ? 7 : 2); return ve > .2 ? 'boing' : undefined;
    } });
  };
  const bodies = [];
  const crates = s => {
    const cm = lam('#fff', { map: tex(canvas(128, 128, c => { c.fillStyle = '#d99a4e'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#8a5524'; c.lineWidth = 14; c.strokeRect(7, 7, 114, 114); c.beginPath(); c.moveTo(12, 12); c.lineTo(116, 116); c.stroke(); })) });
    const hw = T.at(s).w / 2, k = Math.floor((hw * 2 - .6) / 1.1), set = [];
    for (let r = 0; r < 3; r++) for (let i = 0; i < k - r; i++) { const o = mesh(box(1, 1, 1), cm), u = (i - (k - r - 1) / 2) * 1.08; T.place(o, s, u, .5 + r * 1.01); add(o); const b = { o, s, u, y: o.position.y, vs: 0, vu: 0, vy: 0, live: false, r: .62 }; set.push(b); bodies.push(b); }
    let done = false; ents.push({ s, update() {}, hit(b) {
      if (done || b.s < s - .5 - BALL_R || b.s > s + 1.5 || b.y - T.at(b.s).y > 3) return; done = true;
      for (const c of set) { const near = Math.exp(-Math.abs(c.u - b.u) * .5); c.live = true; c.vs = b.vs * (.7 + Math.random() * .6) * (.5 + near); c.vu = (c.u - b.u) * 2.4 + (Math.random() - .5) * 4; c.vy = 3 + Math.random() * 6; c.spin = [Math.random() * 9, Math.random() * 9]; } b.vs *= .85; return 'crash';
    } });
  };
  const pad = s => {
    const o = T.at(s), pm = new THREE.MeshBasicMaterial({ transparent: true, map: tex(canvas(128, 128, c => { c.fillStyle = '#10b6ff'; c.beginPath(); c.roundRect(0, 0, 128, 128, 18); c.fill(); c.fillStyle = '#fff'; for (const y of [62, 112]) { c.beginPath(); c.moveTo(64, y - 46); c.lineTo(108, y - 6); c.lineTo(108, y + 4); c.lineTo(64, y - 24); c.lineTo(20, y + 4); c.lineTo(20, y - 6); c.fill(); } })) });
    const m = new THREE.Mesh(geo('pad', () => new THREE.PlaneGeometry(1, 1)), pm); m.scale.set(Math.min(4, o.w - 1.4), 3.4, 1); m.rotation.order = 'YXZ'; T.place(m, s, 0, .04); m.rotation.x = -Math.PI / 2 + Math.atan(o.slope); add(m);
    let used = 0; ents.push({ s, update(t, dt) { used -= dt; m.material.opacity = .9 + .1 * Math.sin(t * 7); }, hit(b) { if (Math.abs(b.s - s) < 1.8 && used <= 0 && b.vs > 0 && Math.abs(b.u) < o.w / 2) { used = 1.5; b.vs = Math.max(b.vs, 14); return 'whoosh'; } } });
  };

  // Parked cars to drive over. They flatten and bounce him into the air.
  const parked = (s, u) => {
    const o = makeCar(pick(CAR_COLORS)); T.place(o, s, u, 0); o.rotation.y += Math.PI / 2 * pick([-1, 1]); add(o); let flat = 0;
    ents.push({ s, update(t, dt) { if (flat && flat < 1) { flat = Math.min(1, flat + dt * 9); o.scale.set(1 + flat * .16, 1 - flat * .68, 1 + flat * .1); } }, hit(b) {
      if (flat || Math.abs(b.s - s) > .95 || Math.abs(b.u - u) > 1.45 || b.y - T.at(b.s).y > 1.7) return; flat = .01; b.vy = 5.2; b.ground = false; b.vs = Math.max(b.vs, 8); return 'crunch';
    } });
  };
  // Pieces of road.
  const w = () => 7 - d * 1.2, straight = (len, o = {}) => T.add({ len, w: w(), ...o });
  const BEATS = {
    cars() { const s = T.length, k = n > 6 ? 4 : 3; straight(15 + k * 4.4 + 5, { check: true, w: 7, rail: railed ?? true }); ents.push({ s: s + 4, crush: true, update() {}, hit() {} }); for (let i = 0; i < k; i++) for (const u of [-1.35, 1.35]) parked(s + 15 + i * 4.4, u); },
    curve() { const r = open(.25 + d * .4), s = T.length; straight(26, { turn: turn(.8), rail: r, check: true }); const k = rng() * 3; addCoins(s + 4, s + 24, 6, t => Math.sin(t * 5 + k) * 1.4); },
    slope() { const s = T.length; straight(6, { check: true }); straight(20, { rise: -5 }); straight(8); addCoins(s + 8, s + 26, 6); },
    crates() { straight(14, { check: true }); crates(T.length - 2); straight(10); },
    jump() {
      straight(8, { check: true }); const p = T.length; straight(6); pad(p + 1.5); const a = T.length, up = 1.7 + d * .5; straight(6, { rise: up, lip: true }); const g0 = T.length; straight(4 + Math.round(d * 5) / 2, { gap: true, rise: 0 }); const g1 = T.length;
      straight(11, { drop: up + .5, w: 8, rise: 0 }); ents.push({ s: a, ramp: [a, g0 + .5], update() {}, hit() {} }); addCoins(a + 2, g1 + 3, 6, () => 0, t => 1.1 * Math.sin(Math.PI * t) + .4); straight(4, { w: w() });
    },
    hammers() { const s = T.length, r = open(d * .6); straight(12, { check: true }); straight(16 + (d > .3 ? 8 : 0), { rail: r }); hammer(s + 13, .8 + d * .4); if (n > 3) hammer(s + 23, .8 + d * .5); addCoins(s + 15, s + 21, 3); straight(4); },
    bumpers() { const s = T.length; straight(30, { check: true, w: 8 }); const k = pick([-1, 1]); [10, 16, 22].forEach((x, i) => { bumper(s + x, k * (i % 2 ? -1.7 : 1.7)); addCoins(s + x, s + x, 1, () => k * (i % 2 ? 1.8 : -1.8)); }); if (d > .3) bumper(s + 27, 0); },
    narrow() { const s = T.length; straight(8, { check: true }); straight(18, { w: 4.2 - d * .8, rail: railed ?? n < 4, turn: d > .4 ? turn(.35) : 0 }); addCoins(s + 11, s + 24, 5); straight(6, { w: w() }); },
    spinner() { const s = T.length; straight(26, { check: true, w: 8.4 }); spinner(s + 14, .8 + d * .5); addCoins(s + 20, s + 24, 3); },
    pushers() { const s = T.length, k = pick([-1, 1]); straight(12, { check: true }); straight(16, { rail: open(d * .4) }); pusher(s + 13, k, 0); pusher(s + 21, -k, 2); addCoins(s + 15, s + 19, 2); }
  };
  const unlocked = ['curve', 'slope', 'crates', ...(n >= 2 ? ['jump', 'hammers'] : []), ...(n >= 3 ? ['bumpers', 'narrow'] : []), ...(n >= 4 ? ['spinner'] : []), ...(n >= 5 ? ['pushers'] : [])];
  const news = { 1: ['curve', 'crates'], 2: ['jump', 'hammers'], 3: ['bumpers', 'narrow'], 4: ['spinner'], 5: ['pushers'] }[n] || []; let bag = [...news], lastBeat;
  const beat = () => { if (!bag.length) bag = unlocked.filter(x => x !== lastBeat).sort(() => rng() - .5); lastBeat = bag.shift(); BEATS[lastBeat](); if (n > 7 && rng() < d * .5) BEATS[pick(['curve', 'slope', 'jump'])](); };

  const question = () => {
    const q = learner.next(plain), k = q.options.length, lw = 3.3, W2 = k * lw; T.add({ len: 26, check: true, w: 7 }); T.add({ len: 12, w: W2, rise: 0 }); const s = T.length - 3; T.add({ len: 6, rise: 0 }); T.add({ len: 6, w: w() });
    q.s = s; q.lw = lw; q.gates = q.options.map((o, i) => {
      const u = (i - (k - 1) / 2) * lw, col = GATE_COLORS[i], g = T.place(new THREE.Group(), s, u), m = lam(col), P = geo('panel', () => new THREE.PlaneGeometry(2.75, 2.75));
      const face = new THREE.Mesh(P, new THREE.MeshBasicMaterial({ map: tex(faceCanvas(o.face, col)), transparent: true })); face.position.set(0, 3.35, .2);
      const back = mesh(box(2.6, 2.6, .25), m, 0, 3.35, 0), door = new THREE.Mesh(geo('door', () => new THREE.PlaneGeometry(lw - .4, 1.95)), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false })); door.position.y = .98;
      g.add(face, back, door, mesh(box(lw - .1, .3, .4), m, 0, 2, 0)); for (const x of i ? [1] : [-1, 1]) g.add(mesh(cyl(.17, .17, 2.1, 12), lam('#fffdf6'), x * lw / 2, 1.05, 0));
      add(g); return { ...o, u, g, face, door, wob: 0, open: 0 };
    });
    q.update = dt => { for (const g of q.gates) { g.wob = Math.max(0, g.wob - dt * 1.6); g.g.rotation.z = Math.sin(g.wob * 22) * .09 * g.wob; if (g.open) { g.open = Math.min(1, g.open + dt * 3); g.door.scale.y = 1 - g.open * .999; g.door.position.y = .98 + g.open * .95; } } };
    questions.push(q);
  };
  const trail = () => {
    if (n % 2 === 0 && spelling) {
      // Rows of letters. One tile in each row is the next letter of the word. There are two spare rows, so he can miss twice.
      const sp = learner.spell(n % 6 === 0 ? name : ''), ways = sp.lvl ? 3 : 2, gap = 12, step = ways > 2 ? 2.35 : 3.1, count = sp.word.length + 2, s0 = T.length + 17; straight(19 + count * gap, { check: true, w: ways > 2 ? 8.2 : 7, rail: true });
      const looks = new Map(), look = (ch, i) => { const key = ch + i; if (!looks.has(key)) looks.set(key, new THREE.MeshBasicMaterial({ map: tex(faceCanvas({ kind: 'text', t: ch }, GATE_COLORS[i], 256, true)) })); return looks.get(key); };
      const sides = GATE_COLORS.map(c => lam(c)), rows = Array.from({ length: count }, (_, r) => ({ s: s0 + r * gap, tiles: Array.from({ length: ways }, (_, i) => { const o = mesh(box(1.75, 1.75, .4), [0, 1, 2, 3, 4, 5].map(() => sides[i])), base = (i - (ways - 1) / 2) * step; T.place(o, s0 + r * gap, base, 1.3); add(o); return { o, base, u: base, i }; }) }));
      // Puts the letters still needed on the rows ahead.
      const fill = at => rows.filter(r => !r.done).forEach((r, k) => { const ch = sp.word[at + k]; r.ch = ch; if (!ch) { r.tiles.forEach(t => t.o.visible = false); return; } const ok = Math.floor(rng() * ways), bad = sp.wrong(ch); r.tiles.forEach((t, i) => { t.ok = i === ok; t.ch = t.ok ? ch : bad.pop(); t.o.visible = true; t.o.material = [0, 1, 2, 3].map(() => sides[i]).concat(look(t.ch, i), sides[i]); }); });
      fill(0); const p = { ...sp, rows, fill, i: 0, slips: 0, start: s0 - 15, end: s0 + (count - 1) * gap + 1.5 };
      ents.push({ s: s0 + count * gap / 2, spell: p, wide: 99, hit() {}, update(t) {
        rows.forEach((r, k) => { if (r.done) return; const o = T.at(r.s), dx = sp.lvl > 1 ? Math.sin(t * 1.2 + k * 2) * (ways > 2 ? .55 : .8) : 0; for (const x of r.tiles) { x.u = x.base + dx; T.place(x.o, r.s, x.u, 1.3 + Math.sin(t * 3 + k) * .08); x.o.scale.setScalar(p.hint && x.ok && r === rows.find(q => !q.done) ? 1.08 + .1 * Math.sin(t * 9) : 1); } });
      } });
    } else {
      const k = Math.min(10, 4 + Math.ceil(n / 3) + int(0, 1)), s = T.length + 6, ph = rng() * 3; straight(12 + k * 2.4, { check: true, turn: n > 3 ? turn(.4) : 0 }); addCoins(s, s + (k - 1) * 2.4, k, t => Math.sin(t * k * .7 + ph) * 1.5);
    }
  };

  straight(14);
  addCoins(8, 13, 3); beat(); question(); BEATS.cars(); trail(); question(); beat(); if (n > 1) { beat(); question(); } if (worldOf(n) > 4) BEATS.cars();
  straight(8, { check: true }); const finish = T.length; straight(20, { w: 8, rise: -.6 }); const deck = T.length; straight(12, { w: 8, rise: 0 });

  // Finish arch and bowling pins.
  const arch = T.place(new THREE.Group(), finish), aw = T.at(finish).w / 2 + .5; for (const k of [-1, 1]) arch.add(mesh(cyl(.25, .25, 5, 14), lam('#fff'), k * aw, 2.5, 0)); arch.add(mesh(box(aw * 2 + .8, 1.3, .4), new THREE.MeshLambertMaterial({ map: checker }), 0, 5, 0)); add(arch);
  const pinG = geo('pin', () => new THREE.LatheGeometry([[0, 0], [.24, 0], [.36, .35], [.4, .62], [.3, 1], [.16, 1.32], [.15, 1.45], [.22, 1.62], [.21, 1.82], [.1, 1.95], [0, 1.97]].map(p => new THREE.Vector2(...p)), 18).translate(0, -.98, 0));
  const pinM = lam('#fff', { map: tex(canvas(8, 128, c => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, 8, 128); c.fillStyle = '#e8413c'; c.fillRect(0, 34, 8, 9); c.fillRect(0, 50, 8, 9); })) }), pins = [];
  for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) { const o = new THREE.Mesh(pinG, pinM); o.castShadow = true; const s = deck + 1 + r * 1.35, u = (i - r / 2) * 1.5; T.place(o, s, u, .98); add(o); pins.push({ o, s, u, y: o.position.y, vs: 0, vu: 0, vy: 0, live: false, r: .4, pin: true }); }
  const end = T.length, wall = mesh(box(8.6, 2.2, .6), lam('#fff', { map: checker }), 0, 0, 0); T.place(wall, end - .3, 0, 1); add(wall);

  const roadMat = new THREE.MeshLambertMaterial({ map: roadTexture(W.road), side: THREE.DoubleSide }), sideMat = lam(W.side, { side: THREE.DoubleSide }); railMat.side = THREE.DoubleSide;
  add(new THREE.Group().add(...T.floorMeshes(roadMat, sideMat), ...T.railMeshes(railMat)));

  // Coins are one instanced mesh.
  const coinTex = tex(canvas(128, 128, c => { c.fillStyle = '#ffc21a'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#ffe37a'; c.beginPath(); c.arc(64, 64, 50, 0, TAU); c.fill(); c.fillStyle = '#f0a400'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 15 : 34, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(64 + r * Math.cos(a), 64 + r * Math.sin(a)); } c.fill(); }));
  const coinMesh = new THREE.InstancedMesh(geo('coin', () => new THREE.CylinderGeometry(.5, .5, .13, 22).rotateX(Math.PI / 2)), [lam('#f0a400'), lam('#fff', { map: coinTex }), lam('#fff', { map: coinTex })], coins.length); coinMesh.frustumCulled = false; coinMesh.castShadow = true; add(coinMesh);
  coins.forEach(c => { c.pos = T.pos(c.s, c.u, T.at(c.s).y + .95 + c.lift); c.h = T.at(c.s).h; });
  // A coin above a gap has no road under it, so take its height from the ramp before it.
  coins.forEach(c => { if (!T.at(c.s).floor) c.pos.y = Math.max(c.pos.y, T.at(c.s).y + 1); });

  const scenery = makeScenery(worldOf(n), W, T, rng); add(scenery);
  return { n, T, W, root, ents, coins, coinMesh, questions, bodies, pins, finish, deck, end, railMat, scenery };
}

function makeScenery(id, W, T, rng) {
  const g = new THREE.Group(), pts = []; for (let i = 0; i < T.x.length; i += 8) pts.push([T.x[i], T.z[i], T.y[i]]);
  const low = Math.min(...T.y) - 14, clear = (x, z, r) => pts.every(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 > r * r), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Z = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
  const spots = (k, min, max) => { const o = []; for (let t = 0; o.length < k && t < k * 8; t++) { const p = pts[Math.floor(rng() * pts.length)], a = rng() * TAU, r = min + rng() * (max - min), x = p[0] + Math.cos(a) * r, z = p[1] + Math.sin(a) * r; if (clear(x, z, min)) o.push([x, z, p[2]]); } return o; };
  // parts: [geometry, material, height offset]. f gives each spot a scale, base height and tint.
  const scatter = (list, parts, f) => { const D = list.map(f); for (const [geom, mat, dy = 0] of parts) { const m = new THREE.InstancedMesh(geom, mat, list.length); list.forEach(([x, z], i) => { const { sx, sy = sx, y, tint } = D[i]; M.compose(V.set(x, y + dy * sy, z), Q.setFromAxisAngle(Y, i * 1.7), Z.set(sx, sy, sx)); m.setMatrixAt(i, M); if (tint && mat.userData.tint) m.setColorAt(i, C.set(tint)); }); m.frustumCulled = false; g.add(m); } };
  const tinted = o => { const m = lam('#fff', o); m.userData.tint = true; return m; }, any = a => a[Math.floor(rng() * a.length)];
  const cloud = (k, col, dy) => { const m = lam(col, { emissive: col, emissiveIntensity: .35 }), s = spots(k, 14, 75); scatter(s, [[geo('cl1', () => new THREE.SphereGeometry(3, 12, 8).scale(1.5, .6, 1)), m], [geo('cl2', () => new THREE.SphereGeometry(2.3, 12, 8).translate(3.2, -.3, .4)), m], [geo('cl3', () => new THREE.SphereGeometry(2, 12, 8).translate(-3.3, -.3, 0)), m]], p => ({ sx: .6 + rng() * 1, y: p[2] + dy + rng() * 18 })); };
  if (W.ground) { const c = new THREE.Mesh(new THREE.CircleGeometry(420, 48), lam(W.ground)); c.rotation.x = -Math.PI / 2; const e = pts[pts.length >> 1]; c.position.set(e[0], low, e[1]); g.add(c); }
  if (id === 0) {
    const win = tex(canvas(128, 256, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x * 7 + y * 5) % 6 ? '#8fc4e6' : '#ffe9a0'; c.fillRect(x * 32 + 7, y * 32 + 7, 18, 20); } }));
    scatter(spots(110, 13, 80), [[geo('tower', () => new THREE.BoxGeometry(9, 60, 9).translate(0, -30, 0)), tinted({ map: win })], [geo('roof', () => new THREE.BoxGeometry(9.8, 1.2, 9.8)), tinted()]], p => ({ sx: .7 + rng() * .8, y: p[2] - 5 + (rng() - .55) * 22, tint: any(['#ffd9a8', '#ffb3a0', '#bfe0ff', '#c9f0d2', '#fff', '#e2ccff']) })); cloud(34, '#fff', -16);
  } else if (id === 1) {
    scatter(spots(60, 9, 60), [[cyl(.28, .28, 16, 10), lam('#fff'), 8], [geo('lolly', () => new THREE.CylinderGeometry(3, 3, .9, 28).rotateX(Math.PI / 2)), tinted({ map: tex(canvas(128, 128, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 9; c.beginPath(); for (let a = 0; a < 19; a += .2) c.lineTo(64 + a * 3.3 * Math.cos(a), 64 + a * 3.3 * Math.sin(a)); c.stroke(); })) }), 17.5]], p => ({ sx: .7 + rng() * .5, y: low, tint: any(['#ff5c8a', '#8f6bff', '#39c6ff', '#ffb52e', '#58d68d']) }));
    scatter(spots(46, 24, 90), [[ball(9, 22, 14), tinted()]], () => ({ sx: 1 + rng(), sy: .6 + rng() * .5, y: low - 1, tint: any(['#ffd0e6', '#c9f2dc', '#fff0b8', '#e0d0ff']) }));
    scatter(spots(22, 12, 50), [[geo('ring', () => new THREE.TorusGeometry(2.4, 1.1, 14, 26)), tinted()]], p => ({ sx: .7 + rng() * .8, y: p[2] + (rng() - .3) * 14, tint: any(['#ff78b8', '#7a4526', '#ffe08a']) })); cloud(20, '#fff6fb', 6);
  } else if (id === 2) {
    scatter(spots(120, 9, 80), [[cyl(.6, .9, 9, 8), lam('#7b5232'), 4.5], [geo('leaf1', () => new THREE.IcosahedronGeometry(3.6, 1)), tinted({ flatShading: true }), 10.5], [geo('leaf2', () => new THREE.IcosahedronGeometry(2.6, 1).translate(2, 0, 1)), tinted({ flatShading: true }), 8.6]], () => ({ sx: .8 + rng() * .7, y: low, tint: any(['#3f9d3a', '#58b947', '#2f8644', '#86c440']) }));
    scatter(spots(7, 90, 150), [[geo('volc', () => new THREE.CylinderGeometry(7, 34, 46, 18).translate(0, 22, 0)), lam('#7a5a4c')], [geo('lava', () => new THREE.CylinderGeometry(6.4, 7.6, 3, 18).translate(0, 45, 0)), new THREE.MeshBasicMaterial({ color: '#ff6a1f' })]], () => ({ sx: .8 + rng() * .5, y: low }));
    // Long-neck dinosaurs standing among the trees.
    const dino = tinted(); scatter(spots(16, 13, 46), [[geo('d1', () => new THREE.SphereGeometry(3, 16, 12).scale(1.5, 1, 1).translate(0, 5, 0)), dino], [geo('d2', () => new THREE.CylinderGeometry(.7, 1.3, 9, 12).rotateZ(-.35).translate(5, 10, 0)), dino], [geo('d3', () => new THREE.SphereGeometry(1.3, 14, 10).scale(1.5, 1, 1).translate(7.2, 14.4, 0)), dino], [geo('d4', () => new THREE.ConeGeometry(1.3, 8, 10).rotateZ(1.75).translate(-7, 4.6, 0)), dino], [geo('d5', () => new THREE.CylinderGeometry(1.9, 2.2, 5, 10).scale(1.4, 1, .9).translate(0, 2, 0)), dino]], () => ({ sx: .8 + rng() * .4, y: low, tint: any(['#5fb6c9', '#a7c957', '#e6a15c', '#b58be0']) })); cloud(18, '#fff', 12);
  } else if (id === 3) {
    const isl = spots(34, 16, 90); scatter(isl, [[geo('isl', () => new THREE.SphereGeometry(7, 20, 10).scale(1, .22, 1)), lam('#f2d08c')], [geo('trunk', () => new THREE.CylinderGeometry(.3, .5, 9, 8).rotateZ(.12).translate(0, 5.5, 0)), lam('#94643c')], ...[0, 1, 2, 3, 4].map(k => [geo('frond' + k, () => new THREE.ConeGeometry(.9, 5, 5).scale(1, 1, .3).rotateZ(1.95).translate(-2.2, 9.4, 0).rotateY(k * TAU / 5)), lam('#2f9e54')])], () => ({ sx: .7 + rng() * .7, y: low }));
    scatter(spots(22, 12, 80), [[geo('hull', () => new THREE.CylinderGeometry(1.6, .9, 1.4, 4).scale(1.8, 1, .8)), tinted(), .5], [geo('sail', () => new THREE.ConeGeometry(2, 5.6, 3).scale(1, 1, .16)), lam('#fff'), 4.4]], () => ({ sx: .9 + rng() * .6, y: low, tint: any(['#e8413c', '#2577e3', '#ffd22e']) })); cloud(20, '#ffd9c2', 8);
    const sun = new THREE.Mesh(new THREE.CircleGeometry(34, 40), new THREE.MeshBasicMaterial({ color: '#ffe38a', fog: false })); sun.userData.far = true; g.add(sun);
  } else if (id > 4) {
    const wheel = [-.66, .66].flatMap(z => [-.62, .62].map(x => [x, z])), trucks = (list, f) => scatter(list, [[truckGeo.body(), tinted()], [truckGeo.glass(), lam('#22324a')], [truckGeo.roof(), tinted()], ...wheel.flatMap(([x, z], i) => [[geo('sw' + i, () => truckGeo.tyre().clone().translate(x, -.1, z)), lam('#1c1d22')], [geo('sh' + i, () => truckGeo.hub().clone().translate(x, -.1, z)), lam('#ffd22e')]])], f);
    const cars = (list, f) => scatter(list, [[carGeo.body(), tinted()], [carGeo.glass(), lam('#22324a')], [carGeo.wheels(-.55), lam('#1c1d22')], [carGeo.wheels(.55), lam('#1c1d22')]], f);
    if (id === 5) {
      const crowd = tex(canvas(256, 128, c => { c.fillStyle = '#aebbd6'; c.fillRect(0, 0, 256, 128); for (let y = 0; y < 5; y++) for (let x = 0; x < 13; x++) { const X = x * 20 + (y % 2) * 10 + 5, Y = y * 26 + 8; if (rng() < .12) continue; c.fillStyle = any(['#ff4b4b', '#ffd22e', '#2aa9ff', '#fff', '#37c96b', '#ff8a1f']); c.beginPath(); c.ellipse(X, Y + 15, 8, 10, 0, 0, TAU); c.fill(); c.fillStyle = any(['#f2c79c', '#8a5a3a', '#d9a06a']); c.beginPath(); c.arc(X, Y, 5.5, 0, TAU); c.fill(); } }));
      scatter(spots(26, 30, 75), [0, 1, 2].map(k => [geo('stand' + k, () => new THREE.BoxGeometry(26, 7 + k * 6, 6).translate(0, (7 + k * 6) / 2, k * 6 - 6)), lam('#fff', { map: crowd })]), () => ({ sx: .9 + rng() * .5, y: low }));
      trucks(spots(16, 13, 40), p => ({ sx: 3.4 + rng() * 2, y: low + 2.6, tint: any(CAR_COLORS) })); cars(spots(26, 11, 45), () => ({ sx: 2.6, sy: any([2.6, 1, 2.6]), y: low, tint: any(CAR_COLORS) }));
      scatter(spots(50, 10, 45), [0, 1, 2].map(k => [geo('tyres' + k, () => new THREE.TorusGeometry(1.5, .7, 10, 20).rotateX(Math.PI / 2).translate(0, .7 + k * 1.3, 0)), lam(k === 1 ? '#f4f4f4' : '#24252b')]), () => ({ sx: .8 + rng() * .5, y: low }));
      scatter(spots(24, 16, 70), [[ball(9, 22, 14), lam('#a87443')]], () => ({ sx: .8 + rng() * .8, sy: .4 + rng() * .3, y: low - 1 }));
      scatter(spots(12, 18, 60), [[cyl(.35, .5, 30, 10), lam('#8c97ad'), 15], [geo('flood', () => new THREE.BoxGeometry(7, 3.4, .8).translate(0, 31, 0)), new THREE.MeshBasicMaterial({ color: '#fffbe0' })]], () => ({ sx: 1, y: low })); cloud(16, '#fff', 14);
    } else {
      const abc = ['A', 'B', 'C', '1', '2', '3'].map((ch, i) => lam('#fff', { map: tex(faceCanvas({ kind: 'text', t: ch }, CAR_COLORS[i], 256, true)) })); abc.forEach((m, i) => scatter(spots(8, 12, 60), [[geo('block', () => new THREE.BoxGeometry(6, 6, 6).translate(0, 3, 0)), m]], () => ({ sx: .8 + rng() * .8, y: low })));
      cars(spots(34, 10, 50), () => ({ sx: 3 + rng() * 2.5, y: low, tint: any(CAR_COLORS) })); trucks(spots(12, 13, 45), () => ({ sx: 4 + rng() * 2, y: low + 3, tint: any(CAR_COLORS) }));
      scatter(spots(12, 20, 60), [[geo('loop', () => new THREE.CylinderGeometry(9, 9, 3.4, 40, 1, true).rotateX(Math.PI / 2).translate(0, 9, 0)), lam('#ff7f16', { side: THREE.DoubleSide })], [geo('loopfoot', () => new THREE.BoxGeometry(7, 1.2, 4.4)), lam('#1f6fe5'), .4]], () => ({ sx: .8 + rng() * .6, y: low }));
      scatter(spots(30, 12, 60), [[geo('cone', () => new THREE.ConeGeometry(1.2, 3.6, 18).translate(0, 1.8, 0)), lam('#ff5a1f')], [geo('coneband', () => new THREE.CylinderGeometry(.62, .86, .7, 18).translate(0, 1.6, 0)), lam('#fff')]], () => ({ sx: 1 + rng(), y: low })); cloud(16, '#fff', 12);
    }
  } else {
    const n = 1400, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = rng() * TAU, b = Math.acos(rng() * 2 - 1); p.set([Math.sin(b) * Math.cos(a) * 340, Math.cos(b) * 340, Math.sin(b) * Math.sin(a) * 340], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(p, 3)); const st = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff', size: 2.2, sizeAttenuation: false, fog: false })); st.userData.follow = true; g.add(st);
    const band = tex(canvas(64, 128, c => { for (let y = 0; y < 128; y += 16) { c.fillStyle = (y / 16) % 2 ? '#fff' : '#cfcfe8'; c.fillRect(0, y, 64, 16); } }));
    const pl = spots(40, 18, 90); scatter(pl, [[ball(4, 26, 18), tinted({ map: band })]], q => ({ sx: .5 + rng() * 1.5, y: q[2] - 14 + rng() * 34, tint: any(['#ff9a5c', '#6ad1ff', '#ff6fa8', '#ffe07a', '#8dffb0', '#b79bff']) }));
    scatter(spots(12, 24, 80), [[ball(4, 26, 18), tinted({ map: band })], [geo('sat', () => new THREE.TorusGeometry(6.6, .7, 4, 44).scale(1, 1, .2).rotateX(1.25)), lam('#ffe9b8', { emissive: '#6b5a30' })]], q => ({ sx: .8 + rng() * .8, y: q[2] - 8 + rng() * 26, tint: any(['#ffcf7a', '#ff8fb3']) }));
    scatter(spots(70, 9, 50), [[geo('rock', () => new THREE.IcosahedronGeometry(1.3, 0)), lam('#8d86b8', { flatShading: true })]], q => ({ sx: .4 + rng() * 1.1, y: q[2] - 12 + rng() * 22 }));
  }
  return g;
}
export function skyDome([a, b]) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.MeshBasicMaterial({ map: tex(canvas(4, 256, c => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(.15, a); g.addColorStop(.56, b); c.fillStyle = g; c.fillRect(0, 0, 4, 256); })), side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -1; return m;
}
export function dispose(root) {
  const keep = new Set(Object.values(G)); root.traverse(o => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } o.dispose?.(); }); root.removeFromParent();
}
