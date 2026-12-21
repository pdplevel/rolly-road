// Monster trucks he can drive, and the toy cars they crush. The front of every vehicle points along -z.
import * as THREE from './lib/three.module.min.js';
const TAU = Math.PI * 2, cache = {}, geo = (k, f) => cache[k] ||= f();
const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o }), shiny = (color, o = {}) => new THREE.MeshPhongMaterial({ color, shininess: 80, specular: '#666', ...o });
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
// A side view, given as [forward, up] points, made into a solid of the given width.
const solid = (key, pts, width, bevel = .05) => geo(key, () => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: width - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 }).translate(0, 0, -(width - bevel * 2) / 2).rotateY(Math.PI / 2));

export const truckGeo = {
  body: () => solid('body', [[-.98, .16], [1, .16], [1.06, .34], [.98, .5], [.34, .56], [-.98, .56]], 1.02), glass: () => solid('glass', [[.36, .52], [.1, .88], [-.42, .88], [-.52, .52]], .84, .03), roof: () => solid('roof', [[.13, .86], [.06, .95], [-.42, .95], [-.47, .86]], .92, .03),
  tyre: () => geo('tyre', () => { const p = [], n = 15; for (let i = 0; i < n; i++) for (const [a, r] of [[0, .44], [.5, .44], [.6, .38], [.9, .38]]) p.push(new THREE.Vector2(r * Math.cos((i + a) / n * TAU), r * Math.sin((i + a) / n * TAU))); return new THREE.ExtrudeGeometry(new THREE.Shape(p), { depth: .28, bevelSize: .03, bevelThickness: .03, bevelSegments: 1 }).translate(0, 0, -.14).rotateY(Math.PI / 2); }),
  hub: () => geo('hub', () => new THREE.CylinderGeometry(.21, .21, .38, 6).rotateZ(Math.PI / 2))
};
export const carGeo = {
  body: () => solid('cbody', [[-.9, .16], [.9, .16], [.94, .34], [.84, .42], [.4, .48], [-.9, .48]], .86, .05), glass: () => solid('cglass', [[.44, .46], [.18, .74], [-.4, .74], [-.62, .46]], .72, .04),
  wheels: z => geo('cw' + z, () => new THREE.CylinderGeometry(.18, .18, .9, 14).rotateZ(Math.PI / 2).translate(0, .18, z))
};
const flames = (c, a, b) => { for (const [col, k] of [[a, 1], [b, .6]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, 128); c.lineTo(0, 128 - 118 * k); for (let i = 0; i < 6; i++) { const x = i * 70 * k; c.quadraticCurveTo(x + 40 * k, 30, x + 96 * k, 128 - (100 - i * 12) * k); c.quadraticCurveTo(x + 40 * k, 100, x + 70 * k, 118); } c.lineTo(460 * k, 128); c.fill(); } };
const teeth = (c, y = 92) => { c.fillStyle = '#7a1420'; c.fillRect(0, y - 20, 200, 48); c.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(i * 25, y - 20); c.lineTo(i * 25 + 25, y - 20); c.lineTo(i * 25 + 12, y + 14); c.fill(); } };
const LOOK = {
  flame: { plate: '1', body: '#1558e8', hub: '#ffd22e', art: c => flames(c, '#ff5a1f', '#ffd22e'), exhaust: true },
  dino: { plate: '2', body: '#3faa35', hub: '#c8f06a', art: c => { c.fillStyle = '#2a7d27'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(220 + i * 34, 34 + (i * 37) % 70, 12 + i % 3 * 5, 0, TAU); c.fill(); } teeth(c); }, spikes: '#ffd22e', eyes: true },
  shark: { plate: '3', body: '#5d86a8', hub: '#e9f3fa', art: c => { c.fillStyle = '#e9f3fa'; c.fillRect(0, 84, 512, 44); teeth(c, 84); c.strokeStyle = '#33546e'; c.lineWidth = 8; for (const x of [240, 262, 284]) { c.beginPath(); c.moveTo(x, 26); c.lineTo(x - 8, 70); c.stroke(); } }, fin: '#5d86a8', eyes: true },
  fire: { plate: '4', body: '#e3211c', hub: '#fff', art: c => { c.fillStyle = '#fff'; c.fillRect(0, 74, 512, 18); c.fillStyle = '#ffd22e'; c.fillRect(0, 98, 512, 12); }, lights: ['#ff3b30', '#ff3b30'], ladder: true },
  police: { plate: '5', body: '#1d2233', hub: '#cfd8ea', art: c => { c.fillStyle = '#fff'; c.fillRect(150, 0, 210, 128); c.fillStyle = '#ffd22e'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 20 : 46, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(255 + r * Math.cos(a), 66 + r * Math.sin(a)); } c.fill(); }, lights: ['#ff3b30', '#2f7bff'] },
  goldtruck: { plate: '10', body: '#ffbf1f', hub: '#fff3b0', art: c => flames(c, '#fff3b0', '#fff'), exhaust: true, gold: true }
};
export function makeTruck(id) {
  const K = LOOK[id], g = new THREE.Group(), up = new THREE.Group(), add = (geom, m, x = 0, y = 0, z = 0, to = up) => { const o = new THREE.Mesh(geom, m); o.position.set(x, y, z); o.castShadow = true; to.add(o); return o; };
  const body = shiny(K.body, K.gold ? { specular: '#fff2b0', emissive: '#5a3a00' } : {}), dark = lam('#23262f'), chrome = shiny('#dfe6f2'), box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  add(truckGeo.body(), body); add(truckGeo.glass(), shiny('#22324a')); add(truckGeo.roof(), body); add(box(.6, .1, 1.5), dark, 0, .06); add(box(.84, .06, .62), dark, 0, .58, .68); add(box(1.08, .13, .12), chrome, 0, .22, -1.08);
  for (const k of [-1, 1]) {
    const art = add(new THREE.PlaneGeometry(1.86, .36), new THREE.MeshLambertMaterial({ transparent: true, map: paint(512, 128, c => { if (k < 0) { c.translate(0, 0); } else { c.translate(512, 0); c.scale(-1, 1); } K.art(c); }) }), k * .518, .36, 0); art.rotation.y = k * Math.PI / 2; art.castShadow = false;
    const lamp = add(new THREE.SphereGeometry(.1, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff6c8' }), k * .34, .4, -1.05); lamp.castShadow = false;
    if (K.eyes) { add(new THREE.SphereGeometry(.16, 16, 12), lam('#fff'), k * .26, .66, -.62); add(new THREE.SphereGeometry(.085, 12, 8), lam('#111'), k * .26, .68, -.75); }
    if (K.exhaust) { const e = add(new THREE.CylinderGeometry(.06, .06, .62, 10), chrome, k * .44, .84, .5); e.rotation.x = .16; }
    if (K.lights) add(box(.32, .13, .2), new THREE.MeshBasicMaterial({ color: K.lights[(k + 1) / 2] }), k * .18, 1.03, .16);
  }
  if (K.spikes) for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry(.12, .3, 6), lam(K.spikes), 0, [1.08, 1.08, .74, .72][i], [-.02, .3, .6, .88][i]);
  if (K.fin) { const f = add(solid('fin', [[.2, 0], [-.22, .5], [-.3, 0]], .12, .03), body, 0, .92, .1); f.castShadow = true; }
  if (K.ladder) { for (const k of [-1, 1]) add(box(.07, .07, 1.3), chrome, k * .2, .86, .62).rotation.x = -.18; for (let i = 0; i < 5; i++) add(box(.4, .05, .05), chrome, 0, .78 + i * .045, .12 + i * .25); }
  // The back is what he sees while driving, so it gets lights and a number plate.
  const back = add(new THREE.PlaneGeometry(.98, .4), new THREE.MeshLambertMaterial({ map: paint(256, 104, c => {
    c.fillStyle = K.body; c.fillRect(0, 0, 256, 104); c.save(); c.scale(.55, .8); K.art(c); c.restore(); c.fillStyle = '#ff2d2d'; for (const x of [10, 208]) { c.beginPath(); c.roundRect(x, 30, 38, 44, 10); c.fill(); }
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(82, 26, 92, 54, 12); c.fill(); c.fillStyle = '#1c2440'; c.font = '700 46px "Andika",sans-serif'; c.textAlign = 'center'; c.fillText(K.plate, 128, 70); }) }), 0, .36, 1.045); back.castShadow = false;
  g.add(up); const tyre = lam('#1c1d22'), hub = shiny(K.hub), wheels = [];
  for (const z of [-.66, .66]) for (const x of [-.62, .62]) { const steer = new THREE.Group(), w = new THREE.Group(); steer.position.set(x, -.1, z); add(truckGeo.tyre(), tyre, 0, 0, 0, w); add(truckGeo.hub(), hub, 0, 0, 0, w); steer.add(w); g.add(steer); wheels.push({ steer, w, front: z < 0 }); }
  g.rotation.order = 'YXZ'; g.userData = { wheels, up, yaw: 0, pitch: 0 }; return g;
}
export const isTruck = id => id in LOOK;

export const CAR_COLORS = ['#ff4b33', '#ffc21a', '#2aa9ff', '#7a4be0', '#37b85a', '#ff7ab8'];
export function makeCar(color) {
  const g = new THREE.Group(), add = (geom, m) => { const o = new THREE.Mesh(geom, m); o.castShadow = true; g.add(o); }; add(carGeo.body(), shiny(color)); add(carGeo.glass(), shiny('#22324a')); const t = lam('#1c1d22'); add(carGeo.wheels(-.55), t); add(carGeo.wheels(.55), t); return g;
}
