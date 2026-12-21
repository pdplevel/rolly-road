// Spoken clips, sound effects, rolling noise and a quiet music loop. All Web Audio.
let ac, master, music, voice, sfx, rollGain, rollFilter, motor, motorGain, index, bytes, token = 0, musicOn = true, theme = 0;
const cache = new Map();

export async function init() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); ac.resume().catch(() => {});
  const g = v => { const n = ac.createGain(); n.gain.value = v; return n; };
  const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
  master = g(.9); master.connect(comp);
  music = g(0); voice = g(1.25); sfx = g(.55); for (const n of [music, voice, sfx]) n.connect(master);
  const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0); let b = 0;
  for (let i = 0; i < d.length; i++) { b = (b + .04 * (Math.random() * 2 - 1)) / 1.04; d[i] = b * 5; }
  const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
  rollFilter = ac.createBiquadFilter(); rollFilter.type = 'bandpass'; rollFilter.Q.value = .6; rollGain = g(0);
  motor = ac.createOscillator(); motor.type = 'sawtooth'; motor.frequency.value = 40; motorGain = g(0); const low = ac.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 340; motor.connect(low).connect(motorGain).connect(master); motor.start();
  src.connect(rollFilter).connect(rollGain).connect(master); src.start();
  setMusic(musicOn); loop();
}
export function load(name) {
  return Promise.all([fetch(`./voices/${name}.json`).then(r => r.json()), fetch(`./voices/${name}.mp3`).then(r => r.arrayBuffer())]).then(([i, b]) => { index = i; bytes = b; cache.clear(); }).catch(() => {});
}
export const suspend = on => { if (ac) (on ? ac.suspend() : ac.resume()).catch(() => {}); };
export const setMusic = on => { musicOn = on; if (music) music.gain.setTargetAtTime(on ? .16 : 0, ac.currentTime, .3); };
export const setTheme = t => theme = t;

function clip(k) {
  if (!cache.has(k)) {
    if (!ac || !bytes || !index[k]) return Promise.resolve(null);
    const [a, n] = index[k];
    cache.set(k, new Promise(r => ac.decodeAudioData(bytes.slice(a, a + n), r, () => r(null))));
  }
  return cache.get(k);
}
let playing = null;
export function hush() { token++; try { playing?.stop(); } catch {} playing = null; }
// Speaks the clips one after another. A newer call replaces an older one.
export async function say(...keys) {
  hush(); const my = token; if (!ac) return;
  const bufs = await Promise.all(keys.map(clip));
  music.gain.setTargetAtTime(musicOn ? .06 : 0, ac.currentTime, .1);
  for (const b of bufs) {
    if (my !== token) return; if (!b) continue;
    await new Promise(r => { const s = playing = ac.createBufferSource(); s.buffer = b; s.connect(voice); s.onended = r; s.start(); setTimeout(r, b.duration * 1000 + 400); });
  }
  if (my === token) { playing = null; music.gain.setTargetAtTime(musicOn ? .16 : 0, ac.currentTime, .5); }
}

function tone(f, len = .2, { type = 'sine', vol = .4, to, at = 0, out = sfx } = {}) {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
function noise(len, f, vol) {
  if (!ac || ac.state !== 'running') return;
  const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = vol;
  s.connect(q).connect(g).connect(sfx); s.start();
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], note = n => 523.25 * 2 ** (n / 12);
export const fx = {
  coin: (n = 0) => { const f = note(SCALE[n % SCALE.length]); tone(f, .12, { type: 'triangle' }); tone(f * 1.5, .25, { type: 'triangle', at: .06, vol: .3 }); },
  thud: (v = 1) => { tone(130, .16, { to: 50, vol: .6 * v }); noise(.08, 500, .5 * v); },
  boing: () => { tone(180, .28, { to: 520, vol: .45, type: 'triangle' }); tone(520, .2, { to: 240, at: .14, vol: .25 }); },
  crunch: () => { noise(.35, 2600, 1); tone(150, .22, { to: 45, vol: .7 }); for (const [f, at] of [[1900, .02], [1300, .07], [2400, .12]]) tone(f, .06, { type: 'square', vol: .07, at }); },
  crash: () => { noise(.3, 1800, .9); tone(200, .1, { to: 90, vol: .5 }); },
  whoosh: () => { noise(.5, 2500, .35); tone(260, .4, { to: 900, vol: .16 }); },
  fall: () => tone(700, .75, { to: 120, vol: .3 }),
  yes: () => [0, 4, 7, 12].forEach((n, i) => tone(note(n), .3, { at: i * .07, type: 'triangle', vol: .35 })),
  win: () => [0, 0, 0, 4, 7, 4, 7, 12].forEach((n, i) => tone(note(n), .32, { at: i * .12, type: 'triangle', vol: .4 })),
  tap: () => tone(660, .08, { type: 'triangle', vol: .3 }), no: () => tone(240, .2, { to: 170, type: 'triangle', vol: .35 }),
  pin: () => { tone(900 + Math.random() * 500, .07, { type: 'square', vol: .1 }); noise(.05, 3000, .3); }
};
export function roll(speed, ground, engine = false) {
  if (!ac) return; const v = Math.abs(speed);
  motorGain.gain.setTargetAtTime(engine ? .05 + Math.min(.06, v * .005) : 0, ac.currentTime, .08); motor.frequency.setTargetAtTime(38 + v * 5, ac.currentTime, .12);
  rollGain.gain.setTargetAtTime(ground ? Math.min(.3, v * .02) : 0, ac.currentTime, .05); rollFilter.frequency.setTargetAtTime(120 + v * 45, ac.currentTime, .05);
}
const TUNES = [[0, 4, 7, 4, 9, 7, 4, 2], [0, 7, 4, 7, 5, 9, 7, 4], [0, 3, 7, 10, 7, 3, 5, 7], [0, 4, 9, 7, 5, 4, 2, 7], [0, 7, 12, 7, 3, 10, 7, 3], [0, 0, 7, 5, 7, 9, 7, 5], [0, 4, 7, 12, 9, 7, 5, 2]], BASS = [0, -3, 5, -5];
let next = 0, step = 0;
function loop() {
  setInterval(() => {
    if (!ac || ac.state !== 'running' || !musicOn) { next = 0; return; }
    if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .3) {
      const at = next - ac.currentTime, root = BASS[(step >> 3) % 4], n = TUNES[theme][step % 8];
      if (step % 2 === 0 || step % 5 === 1) tone(note(n + (root % 12) - 12), .35, { at, type: 'triangle', vol: .5, out: music });
      if (step % 4 === 0) tone(note(root - 36), .5, { at, vol: .8, out: music });
      next += .21; step++;
    }
  }, 100);
}
