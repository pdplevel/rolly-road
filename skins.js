// Ball designs, painted on a 1024x512 canvas that wraps the sphere. Prices are in coins.
const TAU = Math.PI * 2;
const dots = (c, col, n, r, seed = 1) => { let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; c.fillStyle = col; for (let i = 0; i < n; i++) { const y = 60 + R() * 392, k = 1 / Math.max(.3, Math.sin(y / 512 * Math.PI)); c.beginPath(); c.ellipse(R() * 1024, y, r * k * (.6 + R() * .8), r * (.6 + R() * .6), 0, 0, TAU); c.fill(); } };
const fill = (c, col) => { c.fillStyle = col; c.fillRect(0, 0, 1024, 512); };
const wedge = (c, cols) => cols.forEach((k, i) => { c.fillStyle = k; c.fillRect(i * 1024 / cols.length, 0, 1024 / cols.length + 1, 512); });
const line = (c, col, w, f) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let x = 0; x <= 1024; x += 8) c.lineTo(x, f(x)); c.stroke(); };
const vert = (c, col, w, xs) => { c.fillStyle = col; xs.forEach(x => c.fillRect(x - w / 2, 0, w, 512)); };
const caps = (c, col, h) => { c.fillStyle = col; c.fillRect(0, 0, 1024, h); c.fillRect(0, 512 - h, 1024, h); };
const poly = (c, x, y, r, n, rot, sx = 1) => { c.beginPath(); for (let i = 0; i < n; i++) c.lineTo(x + sx * r * Math.cos(rot + i * TAU / n), y + r * Math.sin(rot + i * TAU / n)); c.closePath(); c.fill(); };

export const SKINS = [
  ['classic', 0, c => { fill(c, '#1468e0'); c.fillStyle = '#fff'; c.fillRect(0, 176, 1024, 160); c.fillStyle = '#ff4b33'; c.fillRect(0, 206, 1024, 100); c.fillStyle = '#ffd22e'; for (let i = 0; i < 4; i++) { poly(c, 128 + i * 256, 256, 74, 3, 0); } caps(c, '#ffd22e', 60); }],
  ['beach', 20, c => { wedge(c, ['#ff4b4b', '#fff', '#ffcf2e', '#fff', '#2aa9ff', '#fff', '#37c96b', '#fff']); caps(c, '#fff', 40); }],
  ['soccer', 30, c => { fill(c, '#f6f6f6'); c.fillStyle = '#1b1b22'; for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const y = [120, 256, 392][r], s = 1 / Math.sin(y / 512 * Math.PI); poly(c, i * 205 + (r % 2 ? 102 : 0) + 40, y, 48, 5, -Math.PI / 2, s); } caps(c, '#1b1b22', 26); line(c, '#b9bcc6', 5, x => 188 + 14 * Math.sin(x / 32.6)); line(c, '#b9bcc6', 5, x => 324 + 14 * Math.sin(x / 32.6)); }],
  ['melon', 40, c => { fill(c, '#3fae3a'); for (let i = 0; i < 9; i++) { c.fillStyle = '#17651f'; c.beginPath(); for (let y = 0; y <= 512; y += 16) c.lineTo(i * 113.8 + 26 + 14 * Math.sin(y / 22 + i), y); for (let y = 512; y >= 0; y -= 16) c.lineTo(i * 113.8 + 68 + 14 * Math.sin(y / 19 + i * 2), y); c.fill(); } }],
  ['basket', 50, c => { fill(c, '#ee7a22'); dots(c, '#d96512', 500, 4); vert(c, '#2a1a12', 16, [0, 256, 512, 768, 1024]); line(c, '#2a1a12', 16, () => 256); }],
  ['bug', 60, c => { fill(c, '#e8272c'); c.fillStyle = '#1b1b22'; for (const [x, y] of [[90, 170], [250, 300], [120, 380], [390, 170], [380, 390], [600, 180], [740, 300], [620, 390], [890, 170], [900, 380]]) { c.beginPath(); c.ellipse(x, y, 46, 40, 0, 0, TAU); c.fill(); } vert(c, '#1b1b22', 18, [512, 0, 1024]); c.fillRect(0, 0, 1024, 90); c.fillStyle = '#fff'; for (const x of [420, 604]) { c.beginPath(); c.ellipse(x, 66, 60, 24, 0, 0, TAU); c.fill(); } }],
  ['tennis', 60, c => { fill(c, '#cfee35'); dots(c, '#bfdf22', 400, 5); line(c, '#fff', 24, x => 256 + 150 * Math.sin(x / 1024 * TAU * 2)); }],
  ['cookie', 70, c => { fill(c, '#d99a52'); dots(c, '#c78640', 200, 14, 5); dots(c, '#4a2413', 46, 24, 9); }],
  ['smile', 80, c => { fill(c, '#ffd52e'); for (const x of [256, 768]) { c.fillStyle = '#2a1c10'; for (const d of [-52, 52]) { c.beginPath(); c.ellipse(x + d, 200, 20, 36, 0, 0, TAU); c.fill(); } c.strokeStyle = '#2a1c10'; c.lineWidth = 20; c.lineCap = 'round'; c.beginPath(); c.arc(x, 236, 96, .35, Math.PI - .35); c.stroke(); } }],
  ['earth', 80, c => { fill(c, '#1f7ae0'); c.fillStyle = '#3fb04d'; for (const [x, y, a, b, r] of [[190, 170, 110, 60, .3], [270, 330, 50, 100, .2], [540, 260, 70, 110, 0], [560, 140, 90, 40, .2], [740, 160, 160, 70, -.1], [880, 350, 70, 40, .2], [700, 250, 50, 60, 0]]) { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); } caps(c, '#fff', 44); c.globalAlpha = .55; dots(c, '#fff', 26, 26, 4); c.globalAlpha = 1; }],
  ['donut', 90, c => { fill(c, '#e0a35a'); c.fillStyle = '#ff78b8'; c.beginPath(); c.moveTo(0, 0); for (let x = 0; x <= 1024; x += 8) c.lineTo(x, 290 + 34 * Math.sin(x / 1024 * TAU * 7)); c.lineTo(1024, 0); c.fill(); let i = 0; for (let y = 60; y < 250; y += 38) for (let x = 20; x < 1024; x += 64) { c.save(); c.translate(x + (i * 37) % 30, y); c.rotate(i * 1.3); c.fillStyle = ['#fff', '#ffd22e', '#39c6ff', '#6be36b'][i++ % 4]; c.fillRect(-14, -5, 28, 10); c.restore(); } }],
  ['tiger', 100, c => { fill(c, '#ff962e'); c.fillStyle = '#231510'; for (let i = 0; i < 12; i++) for (const s of [0, 1]) { const x = i * 85 + (s ? 42 : 0); c.beginPath(); c.moveTo(x - 20, s ? 512 : 0); c.quadraticCurveTo(x + 26, s ? 380 : 130, x, s ? 290 : 220); c.quadraticCurveTo(x + 46, s ? 380 : 130, x + 26, s ? 512 : 0); c.fill(); } }],
  ['eight', 100, c => { fill(c, '#17171d'); for (const x of [256, 768]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, 256, 104, 0, TAU); c.fill(); c.fillStyle = '#17171d'; c.font = '700 160px "Andika",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('8', x, 264); } }],
  ['egg', 110, c => { fill(c, '#f3ecd2'); dots(c, '#3fb58a', 30, 40, 7); dots(c, '#2a8a68', 26, 18, 3); }],
  ['lava', 120, c => { fill(c, '#2a1414'); let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (const [w, col] of [[26, '#ff4a12'], [10, '#ffd23a']]) { s = 5; c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; for (let i = 0; i < 16; i++) { let x = R() * 1024, y = R() * 512; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) c.lineTo(x += (R() - .5) * 220, y += (R() - .5) * 160); c.stroke(); } } }],
  ['galaxy', 130, c => { const g = c.createLinearGradient(0, 0, 1024, 512); ['#2b1069', '#8a2bd1', '#1b3fae', '#e04bb0', '#2b1069'].forEach((k, i) => g.addColorStop(i / 4, k)); c.fillStyle = g; c.fillRect(0, 0, 1024, 512); dots(c, '#fff', 150, 5, 11); dots(c, '#ffe27a', 20, 11, 21); }],
  ['rainbow', 140, c => ['#ff3b3b', '#ff9a2e', '#ffe02e', '#3fce5a', '#2aa3ff', '#4a54e8', '#a04be0'].forEach((k, i) => { c.fillStyle = k; c.fillRect(0, i * 73.2, 1024, 74); })],
  ['gold', 200, c => { const g = c.createLinearGradient(0, 0, 0, 512); ['#fff3b0', '#ffc928', '#d98f0a', '#ffd84a', '#b87400'].forEach((k, i) => g.addColorStop(i / 4, k)); c.fillStyle = g; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#fff7cf'; for (let i = 0; i < 6; i++) { c.save(); c.translate(85 + i * 171, 256); c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 24 : 56; c.lineTo(r * Math.sin(k * Math.PI / 5), -r * Math.cos(k * Math.PI / 5)); } c.fill(); c.restore(); } }]
].map(([id, price, draw]) => ({ id, price, draw }));
SKINS.unshift(...[['flame', 0], ['dino', 40], ['shark', 70], ['fire', 100], ['police', 130], ['goldtruck', 250]].map(([id, price]) => ({ id, price, truck: true })));

export function paintSkin(id) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
  (SKINS.find(s => s.id === id && s.draw) || SKINS.find(s => s.draw)).draw(cv.getContext('2d')); return cv;
}
