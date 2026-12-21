import * as THREE from './lib/three.module.min.js';
import * as audio from './audio.js';
import { save, persist, connect, reset } from './store.js';
import { SKILLS, makeLearner, drawFace } from './learn.js';
import { SKINS, paintSkin } from './skins.js';
import { makeTruck, isTruck } from './trucks.js';
import { PRAISE, PIC, SKIN_NAMES, written } from './content.js';
import { buildLevel, skyDome, dispose, tex, worldOf, WORLDS, BALL_R, PER_WORLD, GATE_COLORS } from './level.js';

const $ = id => document.getElementById(id), rand = n => Math.floor(Math.random() * n), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const learner = makeLearner(save), say = audio.say, fx = audio.fx;

// ---------- Scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
let ratio = Math.min(devicePixelRatio || 1, 2);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .3, 520), hemi = new THREE.HemisphereLight('#fff', '#999', 1.7), sun = new THREE.DirectionalLight('#fff', 2.1);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 22, bottom: -16, near: 1, far: 70 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
scene.add(hemi, sun, sun.target);
const ballMat = new THREE.MeshPhongMaterial({ shininess: 70, specular: '#777' }), ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 40, 28), ballMat); ballMesh.castShadow = true; scene.add(ballMesh);
const bubble = new THREE.Mesh(new THREE.SphereGeometry(BALL_R * 1.7, 28, 20), new THREE.MeshPhongMaterial({ color: '#bff0ff', transparent: true, opacity: .34, shininess: 120, depthWrite: false })); bubble.visible = false; scene.add(bubble);
const CN = 160, confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(.2, .3), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CN), bits = Array.from({ length: CN }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: Math.random() * 6 })); confetti.frustumCulled = false; scene.add(confetti);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1), NIL = new THREE.Matrix4().makeScale(0, 0, 0), A = {}, C = new THREE.Color();
for (let i = 0; i < CN; i++) { confetti.setMatrixAt(i, NIL); confetti.setColorAt(i, C.set(['#ff4b4b', '#ffcf2e', '#2aa9ff', '#37c96b', '#a04be0'][i % 5])); }
let bitAt = 0;
const burst = (pos, n = 60, pow = 7) => { for (let i = 0; i < n; i++) { const b = bits[bitAt++ % CN]; b.life = 1.6; b.p.copy(pos); b.v.set((Math.random() - .5) * pow * 1.4, pow * (.5 + Math.random() * .8), (Math.random() - .5) * pow * 1.4); } };

let L, sky, portrait = false;
function resize() { const w = innerWidth, h = innerHeight; portrait = h > w; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = portrait ? 74 : 56; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
let truck = null;
const wear = id => { if (truck) { dispose(truck); truck = null; } ballMesh.visible = !isTruck(id); if (isTruck(id)) { truck = makeTruck(id); truck.rotation.y = 2.6; scene.add(truck); return; } ballMat.map?.dispose(); ballMat.map = tex(paintSkin(id)); ballMat.needsUpdate = true; };

// ---------- Game state ----------
const b = { s: 3, u: 0, y: 0, vs: 0, vu: 0, vy: 0, ground: true };
const g = { mode: 'home', t: 0, paused: false, level: save.level, check: 0, falls: {}, assist: [], held: false, q: null, idle: 0, lastTouch: {}, got: 0, camH: 0, camY: 0, streak: 0, shake: 0 };
const hud = $('hud');

// Keeps a picture of the old level on top and fades it out while the new one appears.
function change(n) {
  if (L) { const f = $('fade'), v = renderer.domElement; draw(0); f.width = Math.round(v.width / 2); f.height = Math.round(v.height / 2); f.getContext('2d').drawImage(v, 0, 0, f.width, f.height); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  loadLevel(n);
}
function loadLevel(n) {
  if (L) { dispose(L.root); sky.geometry.dispose(); sky.material.map.dispose(); sky.material.dispose(); sky.removeFromParent(); }
  g.level = n; const name = (save.opts.name || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 9);
  L = buildLevel(n, { learner, rails: save.opts.rails, name: name.length > 1 ? name : '', spelling: save.skills.spelling.on }); scene.add(L.root); sky = skyDome(L.W.sky); scene.add(sky);
  scene.fog = new THREE.Fog(L.W.fog, 55, 190); hemi.color.set(L.W.hemi[0]); hemi.groundColor.set(L.W.hemi[1]); sun.color.set(L.W.sun); audio.setTheme(worldOf(n));
  Object.assign(b, { s: 3, u: 0, vs: 0, vu: 0, vy: 0, ground: true }); b.y = L.T.at(3).y + BALL_R;
  Object.assign(g, { check: 0, falls: {}, assist: [], q: null, idle: 0, lastTouch: {}, got: 0, camH: 0, camY: b.y, streak: 0, nQ: 0, spell: null, crunch: 0, pinWait: 0, far: 0, tries: 0 });
  $('question').hidden = $('word').hidden = true; $('ask').textContent = ''; tint();
}
const tint = () => document.documentElement.style.setProperty('--sky', L.W.sky[0]);

// ---------- Screens ----------
const show = id => { for (const s of ['home', 'shop', 'buy', 'end', 'pause', 'parents']) $(s).hidden = s !== id; hud.hidden = !!id && id !== 'pause'; };
const coinText = () => { for (const e of document.querySelectorAll('[data-coins]')) e.textContent = save.coins; };
const cheapest = () => SKINS.filter(s => !save.owned.includes(s.id)).sort((x, y) => !!y.truck - !!x.truck || x.price - y.price)[0]; // Trucks first.
const canBuy = () => { const c = cheapest(); return c && c.price <= save.coins; };
function home() {
  g.mode = 'home'; g.paused = false; if (!L || L.used || L.n !== g.level) change(g.level); audio.roll(0, false);
  $('levelName').textContent = `Level ${g.level}`; $('worldName').textContent = L.W.name; $('prev').disabled = g.level <= 1; $('next').disabled = g.level >= save.level;
  rides(); $('toShop').classList.toggle('glow', !!canBuy()); coinText(); show('home');
}
function play(n = g.level) {
  if (L.used || L.n !== n) change(n); L.used = true; g.mode = 'play'; g.paused = false; show(null); coinText();
  g.camH = L.T.at(3).h; g.cut = true; say(n > 1 && (n - 1) % PER_WORLD === 0 && n === save.level ? 'world' : null, 'go'); $('hand').hidden = false;
}
const pop = t => { const e = $('pop'); e.textContent = t; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); };
const earn = (n, i = 0) => { save.coins += n; save.totals.coins += n; g.got += n; coinText(); fx.coin(i); };

function askNow(repeat) {
  const q = g.q; if (!q) return; const box = $('ask'); $('question').hidden = false;
  if (!repeat) { box.textContent = ''; for (const f of q.show) {
    const S = 200, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = S;
    if (f.kind === 'group') { // Large pictures in rows of five, so they are easy to point at and count.
      const k = 110, col = Math.min(5, f.n), rows = Math.ceil(f.n / 5); c.width = col * k; c.height = rows * k; c.style.width = `min(${col * (rows > 1 ? 58 : 76)}px,${col * 7}vw)`; c.style.height = 'auto';
      for (let i = 0; i < f.n; i++) { x.save(); x.translate((i % 5) * k - 25, Math.floor(i / 5) * k - 25); drawFace(x, 160, { kind: 'emoji', e: f.e }); x.restore(); }
    } else drawFace(x, S, f);
    box.append(c);
  } const [lead, word] = written(q), w = document.createElement('b'); w.textContent = word; $('read').replaceChildren(lead + ' ', w); }
  g.idle = 0; return say(...q.say);
}
const doneAsking = () => { g.q = null; $('question').hidden = true; };

// ---------- Input: swipe or drag. A finger held down keeps the ball rolling. ----------
const view = $('view'); let ptr = null; const keys = {};
view.addEventListener('pointerdown', e => { ptr = { id: e.pointerId, x: e.clientX, y: e.clientY }; g.held = true; try { view.setPointerCapture(e.pointerId); } catch {} audio.init(); });
view.addEventListener('pointermove', e => {
  if (!ptr || e.pointerId !== ptr.id) return; const k = 1 / Math.min(innerWidth, innerHeight), dx = (e.clientX - ptr.x) * k, dy = (e.clientY - ptr.y) * k; ptr.x = e.clientX; ptr.y = e.clientY; swipe(dx, dy);
});
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, e => { if (ptr?.id === e.pointerId) { ptr = null; g.held = false; } if (n === 'pointerup') audio.init(); });
function swipe(dx, dy) {
  if (g.paused || (g.mode !== 'play' && g.mode !== 'finale')) return;
  g.idle = 0; b.vu = clamp(b.vu + dx * 30 * (b.ground ? 1 : .6), -11, 11);
  if (b.ground) b.vs = dy < 0 ? b.vs - dy * 24 : Math.max(b.vs - dy * 22, Math.min(b.vs, -4));
  if (b.vs > 2) $('hand').hidden = true;
}
addEventListener('keydown', e => { keys[e.key] = true; if (e.key.startsWith('Arrow')) e.preventDefault(); }); addEventListener('keyup', e => keys[e.key] = false);
for (const n of ['touchmove', 'gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(n, e => { if (!e.target.closest?.('.scroll')) e.preventDefault(); }, { passive: false });

// ---------- Simulation ----------
const touch = (e, name) => { const t = g.lastTouch[e]; if (t && g.t - t < .25) return; g.lastTouch[e] = g.t; fx[name](Math.min(1, Math.abs(b.vs) / 9)); if (name === 'boing' || name === 'crash' || name === 'crunch') g.shake = .25; };
const helped = s => g.assist.some(([a, z]) => s >= a && s <= z);

function step(dt) {
  g.t += dt; const T = L.T, live = g.mode === 'play' || g.mode === 'finale';
  L.ents.forEach(e => { if (Math.abs(e.s - b.s) < 75) e.update(g.t, dt); }); L.questions.forEach(q => q.update(dt)); loose(dt);
  if (!live) return; g.idle += dt;
  if (keys.ArrowUp) swipe(0, -dt * .9); if (keys.ArrowDown) swipe(0, dt * .9); if (keys.ArrowLeft) swipe(-dt * 1.2, 0); if (keys.ArrowRight) swipe(dt * 1.2, 0);

  let o = T.at(b.s, A); const prev = b.s;
  if (b.ground) {
    if (g.held && b.vs < 6 && b.vs > -.5) b.vs += 9 * dt; if (save.opts.auto && b.vs < 5) b.vs += 8 * dt;
    b.vs -= 13 * o.slope * dt; b.vs *= Math.exp(-.2 * dt); b.vu *= Math.exp(-2.3 * dt); b.vu -= o.curv * b.vs * b.vs * .3 * dt;
  } else b.vu *= Math.exp(-.8 * dt);
  // A wrong gate gives a short bounce that stops by itself.
  if (b.recoil) { if (b.vs < 0) b.vs = Math.min(0, b.vs + 4.5 * dt); if (b.vs >= 0) b.recoil = false; }
  let top = 15 + Math.min(3, L.n * .15);
  const q = g.q; if (q && b.s < q.s) top = clamp(6 + (q.s - b.s - 8) * .18, 6, 10); if (g.spell) top = 7.5 + g.spell.lvl * .7; if (b.vs > top) b.vs -= (b.vs - top) * Math.min(1, 4 * dt);
  if (g.mode === 'finale' && b.s < L.deck && b.vs < 12) b.vs += 20 * dt;
  for (const e of L.ents) if (e.ramp && b.s > e.ramp[0] && b.s < e.ramp[1]) { if (b.vs > 1 && b.vs < 14.5) b.vs = 14.5; if (helped(b.s)) b.vu -= b.u * 14 * dt; }
  const inside = Math.abs(b.u) <= o.w / 2; b.s = Math.max(1, b.s + b.vs * dt); b.u += b.vu * dt;

  // Nearby obstacles.
  if (g.mode !== 'fall') L.ents.forEach((e, i) => { if (Math.abs(e.s - b.s) < 6) { const n = e.hit(b); if (n) touch(i, n); if (n === 'crunch') { earn(1, g.crunch++ % 6); burst(ballMesh.position, 14, 4); } if (e.crush && !e.said && b.s > e.s) { e.said = true; if (!g.q) say('crush' + rand(3)); } } });
  o = T.at(b.s, A); const hw = o.w / 2, high = b.y - BALL_R - o.y, lim = hw - BALL_R;
  if ((o.rail || (helped(b.s) && o.floor)) && high < 1.4 && high > -.6 && Math.abs(b.u) > lim && inside) { const k = Math.sign(b.u); b.u = k * lim; if (b.vu * k > 0) { if (Math.abs(b.vu) > 3) touch('rail', 'thud'); b.vu *= -.35; } }
  // After three bounces, lean gently toward the right gate.
  if (q?.bounces > 2 && b.s < q.s) b.vu += clamp(q.gates.find(x => x.ok).u - b.u, -1.5, 1.5) * 7 * dt;
  gates(prev); o = T.at(b.s, A);

  // Height: gravity, landing and jumps.
  const on = o.floor && Math.abs(b.u) < o.w / 2 + .12, floorY = o.y + BALL_R; b.vy -= 23 * dt; b.y += b.vy * dt; const was = b.ground; b.ground = false;
  if (on && b.y <= floorY + (was && b.vy < b.vs * o.slope + .6 ? .14 : 0) && b.y > floorY - 1.1) { if (b.vy < -7) { fx.thud(clamp(-b.vy / 14, .4, 1)); g.shake = .2; } b.y = floorY; b.vy = b.vs * o.slope; b.ground = true; }
  if (bubble.visible && b.ground) { bubble.visible = false; fx.tap(); burst(ballMesh.position, 14, 3); }
  if (b.ground) for (let i = g.check + 1; i < T.checks.length && T.checks[i] <= b.s; i++) g.check = i;
  if (b.y < o.y - 7) return fell();

  if (g.q && b.s > g.q.s + 3) { g.q.done = true; doneAsking(); } // Past the gate: the question must not stay on screen.
  collect(); trails(); ask();
  if (g.mode === 'play' && b.s > L.finish) { g.mode = 'finale'; fx.win(); burst(T.pos(L.finish, 0, b.y + 2), 90, 9); g.pinWait = 0; g.pinAt = g.t; $('hand').hidden = true; }
  if (g.mode === 'finale') { pinHits(); if (b.s > L.end - 1.2) { b.s = L.end - 1.2; if (b.vs > 1) fx.thud(1); b.vs *= -.3; } if (b.s > L.deck) { g.pinWait += dt; b.vs *= Math.exp(-.7 * dt); } const last = Math.max(...L.pins.map(p => p.live ? 0 : p.s)); if (g.pinWait > 3 || (g.pinWait > .6 && g.t - g.pinAt > .5 && (b.s > last + 1 || b.vs < .5))) tally(); }
  // Carry him past a spot when he keeps trying and gets nowhere.
  if (b.s > g.far + 1 || g.q) { g.far = Math.max(g.far, b.s); g.tries = 0; } else if (g.idle < 1.5) g.tries += dt; if (g.tries > 12 && g.mode === 'play') return lift();
  if (g.idle > 7 && g.mode === 'play') { if (g.q) askNow(true); else if (b.vs < 1.5) { $('hand').hidden = false; say('swipe'); } g.idle = 0; }
}

const drop = s => { Object.assign(b, { s, u: 0, vs: 0, vu: 0, vy: -1, ground: false }); b.y = L.T.at(s).y + 6; bubble.visible = true; g.camY = b.y - 5; g.camH = L.T.at(s).h; g.idle = g.tries = 0; };
function lift() { const s = L.T.checks[g.check + 1]; g.tries = 0; if (!s) return; drop(s); fx.whoosh(); say('lift'); }
function fell() {
  const c = g.check, T = L.T, n = g.falls[c] = (g.falls[c] || 0) + 1, s = T.checks[c]; if (n > 2 && T.checks[c + 1]) return lift(); fx.fall();
  let help = false; if (n === 2) { help = true; const e = Math.min(T.length, (T.checks[c + 1] ?? T.length)); g.assist.push([s, e]); const m = new THREE.MeshLambertMaterial({ color: '#7dff9a', emissive: '#2fae55', side: THREE.DoubleSide }), arr = T.floor.map((f, i) => f && !T.rail[i] ? 1 : 0); for (const x of T.railMeshes(m, Math.floor(s * 2), Math.floor(e * 2), arr)) L.root.add(x); }
  drop(s); say(help ? 'rails' : 'oops' + rand(3));
}

function ask() {
  if (g.q || g.mode !== 'play') return; const q = L.questions[g.nQ]; if (q && b.s > q.s - 33) { g.nQ++; g.q = q; q.first = true; $('word').hidden = true; askNow(); }
}
function gates(prev) {
  for (const q of L.questions) {
    if (b.s < q.s - 3.2 || b.s > q.s + 1 || b.y > L.T.at(b.s, A).y + 2.5) continue; const k = q.gates.length, i = clamp(Math.floor(b.u / q.lw + k / 2), 0, k - 1), gt = q.gates[i], line = q.s - BALL_R;
    const lim = q.lw / 2 - BALL_R - .1, x = b.u - gt.u; if (b.s < q.s + .3 && b.s > q.s - .3 && Math.abs(x) > lim) { b.u = gt.u + Math.sign(x) * lim; if (b.vu * x > 0) b.vu *= -.2; }
    if (gt.open || b.s < line || prev > line + 1) continue;
    if (q.done) { gt.open = .01; continue; }
    if (gt.ok) {
      gt.open = .01; q.done = true; for (const z of q.gates) if (!z.open) z.open = .01; learner.record(q, q.first); persist(); fx.yes(); burst(L.T.pos(q.s, gt.u, b.y + 1.5), 60); b.vs = Math.max(b.vs, 13);
      g.streak = q.first ? g.streak + 1 : 0; earn(q.first ? 5 : 3, 5); pop(q.first ? '+5' : '+3'); say('praise' + rand(PRAISE.length), ...gt.praise); doneAsking();
    } else {
      b.s = line - .02; b.vs = -5; b.recoil = true; touch('gate', 'boing'); gt.wob = 1; g.idle = 0; q.bounces = (q.bounces || 0) + 1;
      if (!gt.tried) { gt.tried = true; q.first = false; gt.face.material.opacity = .28; gt.door.material.color.set('#7a8398'); gt.door.material.opacity = .75; q.told = g.t + 2; say(...gt.say, ...q.say); } else if (g.t - (q.told || 0) > 3) { q.told = g.t; say('again'); }
    }
  }
}
const coinHide = c => { c.got = true; };
function collect() {
  for (const c of L.coins) { if (c.got || Math.abs(c.s - b.s) > 1.1) continue; if (Math.abs(c.u - b.u) < 1.15 && Math.abs(c.pos.y - b.y) < 1.7) { coinHide(c); earn(1, g.coinN = g.t - (g.coinT || 0) < 1 ? (g.coinN || 0) + 1 : 0); g.coinT = g.t; } }
}
// Spelling: hit the tile with the next letter of the word.
function trails() {
  const p = L.ents.find(e => e.spell && !e.spell.over && b.s > e.spell.start)?.spell; g.spell = p; if (!p) return; const slot = i => p.slots[i];
  if (!p.slots) {
    say(p.own ? 'spellname' : 'spell_' + p.word, p.lvl ? null : 'letters'); const w = $('word'); w.textContent = '';
    if (!p.own) { const c = document.createElement('canvas'); c.width = c.height = 200; drawFace(c.getContext('2d'), 200, { kind: 'emoji', e: PIC[p.word] }); w.append(c); }
    p.slots = [...p.word].map(ch => { const e = document.createElement('span'); e.textContent = ch; w.append(e); return e; }); slot(0).classList.add('next'); w.hidden = false;
  }
  const r = p.rows.find(r => !r.done); if (!r?.ch || b.s < r.s - .8) return; const L_ = () => 'L' + p.word[p.i].toUpperCase();
  const t = r.tiles.reduce((a, x) => Math.abs(x.u - b.u) < Math.abs(a.u - b.u) ? x : a), hit = Math.abs(t.u - b.u) < 1.2 && b.y < L.T.at(b.s, A).y + 2.6;
  if (!hit && b.s < r.s + .8) return;
  r.done = true; for (const x of r.tiles) x.o.visible = false; learner.letter(hit && t.ok); persist();
  if (hit && t.ok) {
    burst(t.o.position, 24, 5); slot(p.i).classList.remove('next'); slot(p.i).classList.add('on'); earn(1, p.i); const said = L_(); p.i++; p.hint = false;
    if (p.i < p.word.length) { slot(p.i).classList.add('next'); say(said); return; }
    const n = p.slips ? 5 : 10; p.rows.forEach(x => { x.done = true; x.tiles.forEach(y => y.o.visible = false); }); learner.spelled(p.word, true); persist(); earn(n, 6); pop('+' + n); fx.yes(); burst(ballMesh.position, 70); say(said, p.own ? 'speltname' : 'spelt_' + p.word);
  } else {
    p.slips++; p.hint = true; const e = slot(p.i); e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake');
    if (hit) { fx.boing(1); g.shake = .25; b.vs = Math.min(b.vs, 3); burst(t.o.position, 10, 3); } else fx.no();
    if (p.rows.filter(x => !x.done).length >= p.word.length - p.i) { p.fill(p.i); say('need', L_()); return; }
    p.rows.forEach(x => { x.done = true; x.tiles.forEach(y => y.o.visible = false); }); learner.spelled(p.word, false); persist(); say('almost');
  }
  p.over = true; g.spell = null; const lv = L; setTimeout(() => { if (L === lv) $('word').hidden = true; }, 2600);
}
// Crates and pins that have been knocked loose.
function loose(dt) {
  const T = L.T;
  for (const list of [L.bodies, L.pins]) for (const p of list) {
    if (!p.live) continue; p.age = (p.age || 0) + dt; if (p.gone) continue; p.vy -= 20 * dt; p.s += p.vs * dt; p.u += p.vu * dt; p.y += p.vy * dt; const o = T.at(p.s, A), fl = o.y + (p.pin ? .38 : .5);
    if (p.pin && Math.abs(p.u) > o.w / 2 - .4) { p.u = Math.sign(p.u) * (o.w / 2 - .4); p.vu *= -.5; } if (p.pin && p.s > L.end - 1) { p.s = L.end - 1; p.vs *= -.4; }
    if (p.y < fl && o.floor && Math.abs(p.u) < o.w / 2 + .3 && p.y > fl - 1.2) { p.y = fl; p.vy *= -.35; const f = Math.exp(-4 * dt); p.vs *= f; p.vu *= f; p.spin[0] *= f; p.spin[1] *= f; }
    T.pos(p.s, p.u, p.y, p.o.position); if (p.pin) p.o.quaternion.setFromEuler(E.set(p.lean * Math.min(1, p.age * 5) * Math.PI / 2, p.turn + p.age * p.spin[0] * .2, 0, 'YXZ')); else { p.o.rotation.x += p.spin[0] * dt; p.o.rotation.z += p.spin[1] * dt; if (p.age > 1.6) { p.o.scale.setScalar(Math.max(.001, 1 - (p.age - 1.6) * 2)); if (p.age > 2.1) { p.gone = true; p.o.visible = false; } } }
  }
}
const knock = (p, vs, vu) => { p.live = true; p.vs = vs; p.vu = vu; p.vy = 2 + Math.random() * 2.5; p.lean = -1; p.turn = -L.T.at(p.s, A).h - Math.atan2(vu, Math.max(1, vs)); p.spin = [Math.random() * 4 - 2, 0]; g.pinAt = g.t; fx.pin(); };
function pinHits() {
  for (const p of L.pins) {
    if (!p.live) { const x = p.u - b.u, y = p.s - b.s, q = Math.hypot(x, y); if (q < BALL_R + .3) { const v = Math.hypot(b.vs, b.vu); knock(p, Math.max(3, (y / q) * v * 1.05), (x / q) * v * .8 + b.vu * .3); b.vs *= .93; g.shake = .2; } }
    else if (p.age < .32) for (const r of L.pins) if (!r.live) { const x = r.u - p.u, y = r.s - p.s, q = Math.hypot(x, y); if (q < .74 && Math.hypot(p.vs, p.vu) > 1.5) { knock(r, p.vs * .75 + y * 2, p.vu * .7 + x * 4); p.vs *= .6; p.vu *= .6; } }
  }
}
const wait = ms => new Promise(r => setTimeout(r, ms));
async function tally() {
  g.mode = 'tally'; const lv = L, down = lv.pins.filter(p => p.live); audio.roll(0, false); $('word').hidden = true;
  const ok = () => L === lv && g.mode === 'tally', hold = async ms => { do await wait(Math.min(ms, 100) || 0); while ((ms -= 100) > 0 || g.paused); };
  // A quick count: the number runs up while the pins pop, and the voice says only the total.
  const n = down.length, num = $('pop'); num.classList.remove('go'); num.classList.add('hold');
  for (let i = 0; i < n; i++) { const p = down[i]; p.gone = true; p.o.visible = false; burst(p.o.position, 8, 4); num.textContent = i + 1; earn(1, i); await hold(100); if (!ok()) return num.classList.remove('hold'); }
  num.classList.remove('hold'); if (n) pop(n); say(n === 10 ? 'strike' : 'pins' + n, 'done' + rand(3)); if (n === 10) burst(ballMesh.position, 120, 10); await hold(800); if (!ok()) return;
  save.totals.levels++; if (L.n >= save.level) save.level = L.n + 1; persist(); g.mode = 'end';
  $('endGot').textContent = '+' + g.got; $('endLevel').textContent = `Level ${L.n} done!`; $('endPins').replaceChildren(...L.pins.map((_, i) => { const e = document.createElement('i'); if (i < down.length) e.className = 'on'; return e; }));
  const c = cheapest(), can = canBuy(); rides(); $('endShop').classList.toggle('glow', !!can); $('goal').hidden = !c; if (c) { $('goalBall').src = thumbs[c.id]; $('goalBar').style.width = clamp(save.coins / c.price * 100, 0, 100) + '%'; $('goalText').textContent = `${Math.min(save.coins, c.price)} / ${c.price}`; }
  fx.win(); show('end');
}

// ---------- Drawing ----------
const eye = new THREE.Vector3(), look = new THREE.Vector3(), AX = new THREE.Vector3();
let spun = 0;
function draw(dt) {
  const T = L.T, o = T.at(b.s, A); T.pos(b.s, b.u, b.y, ballMesh.position); const ch = Math.cos(o.h), sh = Math.sin(o.h);
  if (g.mode === 'home') { ballMesh.rotation.y += dt * .8; }
  else if (!g.paused) { ballMesh.quaternion.premultiply(Q.setFromAxisAngle(AX.set(ch, 0, sh), -b.vs * dt / BALL_R)); ballMesh.quaternion.premultiply(Q.setFromAxisAngle(AX.set(sh, 0, -ch), b.vu * dt / BALL_R)); }
  if (truck) {
    const t = truck.userData; truck.position.copy(ballMesh.position);
    if (g.mode === 'home') { truck.rotation.set(0, truck.rotation.y + dt * .8, 0); t.wheels.forEach(w => w.steer.rotation.y = 0); }
    else if (!g.paused) {
      const e = 1 - Math.exp(-9 * dt); t.yaw += (clamp(Math.atan2(b.vu, Math.max(Math.abs(b.vs), 4)) * .9, -.6, .6) - t.yaw) * e; t.pitch += ((b.ground ? Math.atan(o.slope) : clamp(b.vy * .05, -.35, .45)) - t.pitch) * e;
      truck.rotation.set(t.pitch, -(o.h + t.yaw), t.yaw * .12); t.up.position.y = b.ground ? Math.sin(g.t * 26) * .012 * Math.min(1, Math.abs(b.vs) / 5) : .07; for (const w of t.wheels) { w.w.rotation.x -= b.vs * dt / .44; if (w.front) w.steer.rotation.y = -t.yaw * .7; }
    }
  }
  bubble.position.copy(ballMesh.position); bubble.scale.setScalar(truck ? 1.55 : 1);
  const k = 1 - Math.exp(-6 * dt); g.camH += (o.h - g.camH) * k; g.camY += ((b.ground ? b.y : Math.max(b.y, o.y - 3)) - g.camY) * (1 - Math.exp(-7 * dt)); g.shake = Math.max(0, g.shake - dt);
  if (g.mode === 'home') { spun += dt * .15; const a = Math.sin(spun) * .5 - .25, r = portrait ? 5.4 : 4.3; T.pos(b.s, 0, b.y, look); eye.set(look.x + Math.sin(a) * r, look.y + 1.5, look.z + Math.cos(a) * r); look.y += portrait ? .5 : .15; if (!portrait) { V.set(Math.cos(a), 0, -Math.sin(a)); look.addScaledVector(V, 1.1); } }
  else {
    const fin = g.mode === 'finale' || g.mode === 'tally' || g.mode === 'end', back = (portrait ? 8.6 : 7.4) + (fin ? 1.5 : 0) + clamp(b.vs, 0, 18) * .06, up = (portrait ? 5 : 4) + (fin ? 1.6 : 0), cu = b.u * .62, x = Math.sin(g.camH), z = -Math.cos(g.camH); T.pos(b.s, cu, g.camY, look);
    eye.set(look.x - x * back, g.camY + up, look.z - z * back); look.x += x * 5; look.z += z * 5; look.y = g.camY + .9; if (g.shake) eye.y += Math.sin(g.t * 70) * g.shake * .22;
  }
  if (g.mode === 'home' || g.cut) { cam.position.copy(eye); g.cut = false; } else cam.position.lerp(eye, 1 - Math.exp(-14 * dt)); cam.lookAt(look);
  sun.target.position.copy(ballMesh.position); sun.position.set(ballMesh.position.x + 8, ballMesh.position.y + 24, ballMesh.position.z + 19); sky.position.copy(cam.position);
  for (const c of L.scenery.children) { if (c.userData.follow) c.position.copy(cam.position); if (c.userData.far) { c.position.set(cam.position.x + 40, cam.position.y + 12, cam.position.z - 380); } }
  L.coins.forEach((c, i) => { if (c.got && c.gone) return; if (c.got) c.gone = true; if (Math.abs(c.s - b.s) > 95 && c.set) return; c.set = true; L.coinMesh.setMatrixAt(i, c.got ? NIL : M.compose(c.pos, Q.setFromEuler(E.set(0, g.t * 2.4 + i * .3, 0)), ONE)); }); L.coinMesh.instanceMatrix.needsUpdate = true;
  let any = false; bits.forEach((p, i) => { if (p.life <= 0) return; any = true; p.life -= dt; p.v.y -= 11 * dt; p.v.multiplyScalar(Math.exp(-1.2 * dt)); p.p.addScaledVector(p.v, dt); confetti.setMatrixAt(i, p.life <= 0 ? NIL : M.compose(p.p, Q.setFromEuler(E.set(p.r + p.life * 9, p.r * 2 + p.life * 7, 0)), ONE)); }); if (any) confetti.instanceMatrix.needsUpdate = true;
  $('bar').style.width = clamp(b.s / L.finish * 100, 0, 100) + '%'; if (!g.paused) { const on = g.mode === 'play' || g.mode === 'finale'; audio.roll(on ? b.vs : 0, b.ground, on && !!truck); }
  renderer.render(scene, cam);
}
let last = 0, acc = 0, slow = 0; const H = 1 / 120;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (document.hidden) return;
  if (!g.paused) { acc += dt; while (acc >= H) { step(H); acc -= H; } } draw(dt);
  // Lower the resolution if this iPad cannot keep up.
  if (g.mode === 'play') { slow = dt > .024 ? slow + 1 : Math.max(0, slow - .5); if (slow > 50 && ratio > 1) { ratio = Math.max(1, ratio - .35); slow = 0; resize(); } }
}

// ---------- Ball shop ----------
const thumbs = {};
function makeThumbs() {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(220, 220); const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, .1, 20), m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshPhongMaterial({ shininess: 70, specular: '#777' })), l = new THREE.DirectionalLight('#fff', 2.4);
  c.position.z = 4.1; l.position.set(-2, 4, 5); s.add(m, l, new THREE.HemisphereLight('#fff', '#a9b4d0', 1.8));
  for (const k of SKINS) { if (k.truck) { const t = makeTruck(k.id); t.scale.setScalar(.76); t.position.y = -.24; t.rotation.set(-.22, 2.5, 0); s.add(t); m.visible = false; r.render(s, c); thumbs[k.id] = r.domElement.toDataURL(); dispose(t); m.visible = true; continue; } m.material.map = tex(paintSkin(k.id)); m.material.needsUpdate = true; m.rotation.set(k.id === 'bug' ? .75 : .3, k.id === 'smile' || k.id === 'eight' ? 0 : -.5, 0); r.render(s, c); thumbs[k.id] = r.domElement.toDataURL(); m.material.map.dispose(); }
  m.geometry.dispose(); m.material.dispose(); r.dispose(); r.forceContextLoss();
}
// The button that opens the garage: what he rides now, with two others behind it and a swap sign.
function rides() {
  const other = f => SKINS.find(k => k.id !== save.skin && f(k)).id, side = [other(k => k.truck && k.id !== 'flame'), other(k => !k.truck && k.id !== 'classic')];
  for (const id of ['toShop', 'endShop']) $(id).innerHTML = side.map(k => `<img src="${thumbs[k]}" alt="">`).join('') + `<img class="now" src="${thumbs[save.skin]}" alt=""><svg viewBox="0 0 24 24"><path d="M16 2v4H3v4h13v4l6-6zM8 22v-4h13v-4H8v-4l-6 6z"/></svg>`;
}
function shop(from) {
  g.shopFrom = from; coinText(); show('shop'); const grid = $('balls'); grid.textContent = '';
  const redo = () => { persist(); wear(save.skin); const y = grid.scrollTop; shop(g.shopFrom); $('balls').scrollTop = y; };
  for (const k of SKINS) {
    const own = save.owned.includes(k.id), e = document.createElement('button'), im = new Image(), t = document.createElement('span'); im.src = thumbs[k.id]; im.alt = ''; im.draggable = false; e.append(im, t); e.setAttribute('aria-label', k.id);
    e.className = save.skin === k.id ? 'worn' : own ? 'own' : save.coins >= k.price ? 'can' : 'far'; t.textContent = own ? (save.skin === k.id ? '✓' : '') : k.price;
    e.onclick = () => {
      if (own) { save.skin = k.id; fx.tap(); say('skin_' + k.id); redo(); }
      else if (save.coins >= k.price) confirmBuy(k, redo);
      else { fx.no(); say('save'); e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }
    }; grid.append(e);
  }
}
// Nothing is bought until he taps the green button. It ignores taps for a moment, so a double tap cannot buy.
function confirmBuy(k, done) {
  const yes = $('buyYes'); $('buyPic').src = thumbs[k.id]; $('buyPrice').textContent = k.price; $('buy').hidden = false; fx.tap(); say('skin_' + k.id, 'buy'); const open = performance.now(); yes.classList.add('wait'); setTimeout(() => yes.classList.remove('wait'), 900);
  yes.onclick = () => {
    if (performance.now() - open < 900 || $('buy').hidden || save.owned.includes(k.id) || save.coins < k.price) return;
    $('buy').hidden = true; save.coins -= k.price; save.owned.push(k.id); save.skin = k.id; fx.win(); say('newride', 'skin_' + k.id); done();
  };
}
const lastBuy = () => SKINS.find(k => k.id === save.owned.filter(id => SKINS.find(x => x.id === id)?.price).at(-1));

// ---------- Parents ----------
function parents() {
  show('parents'); const box = $('skills'); box.textContent = ''; const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  for (const [k, d] of Object.entries(SKILLS)) {
    const s = save.skills[k], row = el('label', 'skill'), on = el('input'); on.type = 'checkbox'; on.id = 'on-' + k; on.checked = s.on; on.onchange = () => { s.on = on.checked; persist(); L.used = true; };
    const dotsEl = el('span', 'dots'); for (let i = 0; i <= d.max; i++) dotsEl.append(el('i', i <= s.lvl ? 'on' : '')); const mid = el('span', 'mid'); mid.append(el('b', '', d.name), el('small', '', d.steps[Math.min(s.lvl, d.max)]));
    row.append(on, mid, dotsEl, el('span', 'pct', s.tries ? `${Math.round(s.right / s.tries * 100)}% of ${s.tries}` : 'Not yet')); box.append(row);
  }
  const hard = Object.entries(save.items).filter(([k, v]) => /^[ln]/.test(k) && v.w > v.r).sort((x, y) => (y[1].w - y[1].r) - (x[1].w - x[1].r)).slice(0, 10).map(([k]) => k.slice(1));
  $('hard').textContent = hard.length ? 'Needs practice: ' + hard.join(', ') : save.totals.q ? 'No letter or number is missed more often than it is found.' : 'Progress shows here after the first few questions.';
  $('sum').textContent = `${save.totals.levels} level${save.totals.levels === 1 ? '' : 's'} finished, ${save.totals.q} questions answered.`;
  const lb = lastBuy(); $('refund').hidden = !lb; $('refundText').textContent = lb ? `Newest purchase: ${SKIN_NAMES[lb.id]}, ${lb.price} coins. Returning it gives the coins back.` : 'Nothing bought yet.';
  $('kid').value = save.opts.name; $('music').checked = save.opts.music; $('auto').checked = save.opts.auto; for (const r of document.querySelectorAll('[name=rails]')) r.checked = r.value === save.opts.rails; $('reset').textContent = 'Erase all progress'; $('reset').dataset.sure = '';
}
$('kid').oninput = e => { save.opts.name = e.target.value; persist(); L.used = true; }; $('music').onchange = e => { save.opts.music = e.target.checked; audio.setMusic(save.opts.music); persist(); }; $('auto').onchange = e => { save.opts.auto = e.target.checked; persist(); };
for (const r of document.querySelectorAll('[name=rails]')) r.onchange = () => { save.opts.rails = r.value; persist(); L.used = true; };
$('refund').onclick = () => { const k = lastBuy(); if (!k) return; save.owned = save.owned.filter(id => id !== k.id); save.coins += k.price; if (save.skin === k.id) { save.skin = 'flame'; wear('flame'); } persist(); coinText(); parents(); };
$('reset').onclick = e => { if (e.target.dataset.sure) { reset(); g.level = 1; wear(save.skin); L.used = true; parents(); } else { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to erase everything'; } };
// A parent holds the button for two seconds. A quick tap does nothing.
let hold; const pb = $('toParents'); pb.addEventListener('pointerdown', () => { pb.classList.add('holding'); hold = setTimeout(() => { pb.classList.remove('holding'); audio.init(); parents(); }, 2000); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) pb.addEventListener(n, () => { clearTimeout(hold); pb.classList.remove('holding'); });

const tap = (id, f) => $(id).addEventListener('click', () => { audio.init(); fx.tap(); f(); });
tap('play', () => play()); tap('prev', () => { g.level = Math.max(1, g.level - 1); home(); }); tap('next', () => { g.level = Math.min(save.level, g.level + 1); home(); });
tap('toShop', () => { shop('home'); say('shop'); }); tap('shopBack', () => { if (g.shopFrom === 'end') { rides(); show('end'); } else home(); }); tap('endShop', () => { shop('end'); say('shop'); });
tap('buyNo', () => { audio.hush(); $('buy').hidden = true; });
tap('endNext', () => { g.level = L.n + 1; play(); }); tap('endHome', () => { g.level = save.level; home(); }); tap('parentsBack', () => { save.opts.name = $('kid').value.trim(); persist(); home(); });
tap('pauseBtn', () => { g.paused = true; audio.hush(); audio.roll(0, false); show('pause'); }); tap('resume', () => { g.paused = false; show(null); if (g.q) askNow(true); }); tap('quit', () => { g.level = L.n; audio.hush(); home(); });
$('question').addEventListener('click', () => { audio.init(); askNow(true); });
document.addEventListener('visibilitychange', () => { audio.suspend(document.hidden); if (document.hidden && g.mode === 'play' && !g.paused) { g.paused = true; show('pause'); } });

// ---------- Start ----------
(async () => {
  await Promise.race([Promise.all([document.fonts.load('700 80px "Andika"', 'Aag4'), document.fonts.load('700 40px "Baloo 2"', 'Play')]).catch(() => {}), wait(3000)]);
  audio.setMusic(save.opts.music); makeThumbs(); wear(save.skin); g.level = save.level; home(); draw(0); $('loading').hidden = true; requestAnimationFrame(frame); audio.load('buddy');
  connect(() => { if (g.mode === 'home') { g.level = save.level; wear(save.skin); audio.setMusic(save.opts.music); L.used = true; if (!$('home').hidden) home(); } });
})();
// Used by the automated playtest in tools/playtest.js.
window.rolly = { b, g, save, step, draw, ask: askNow, play, home, swipe, shop, parents, loadLevel, learner, get L() { return L; }, get load() { return renderer.info.render; } };
