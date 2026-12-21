// Picks questions, adapts their difficulty, and draws the pictures on the gates.
import { NUM, PIC, LETTERS, COUNTABLES, VEHICLES, SPELL, SOUNDS, RHYMES, SHAPES } from './content.js';

export const SKILLS = {
  counting: { name: 'Counting', max: 2, steps: ['Up to 4', 'Up to 6', 'Up to 10'] },
  numerals: { name: 'Reading numbers', max: 3, steps: ['1 to 5', '1 to 10', '11 to 20', 'What comes after'] },
  letters: { name: 'Letters', max: 3, steps: ['Capitals, two choices', 'Capitals, three choices', 'Lowercase', 'Look-alikes such as b and d'] },
  shapes: { name: 'Shapes', max: 2, steps: ['Basic', 'Rectangle, oval, diamond', 'Five, six and eight sides'] },
  compare: { name: 'More and fewer', max: 2, steps: ['Big difference', 'Small difference', 'More or fewer'] },
  pattern: { name: 'Patterns', max: 2, steps: ['AB', 'AAB and ABB', 'ABC'] },
  sounds: { name: 'First sounds', max: 1, steps: ['Two choices', 'Three choices'], after: 8 },
  rhymes: { name: 'Rhymes', max: 1, steps: ['Two choices', 'Three choices'], after: 14 },
  addition: { name: 'Adding', max: 2, steps: ['Up to 5', 'Up to 10', 'Numbers only'], needs: ['counting', 1] },
  spelling: { name: 'Spelling', max: 3, steps: ['Two letters to choose from', 'Three letters', 'Letters that move', 'Moving look-alikes'], road: true }
};
export const freshSkills = () => Object.fromEntries(Object.keys(SKILLS).map(k => [k, { lvl: 0, recent: [], right: 0, tries: 0, on: true }]));

const R = Math.random, int = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const COLORS = ['#e8413c', '#2577e3', '#f5a50b', '#2ba84a', '#8e44c9'];

const LOOKS = { b: 'dpq', d: 'bpq', p: 'bdq', q: 'pdb', m: 'nw', n: 'mhu', u: 'nv', v: 'uw', w: 'mv', i: 'lj', l: 'it', e: 'ac', a: 'eo', c: 'oe', o: 'ca', h: 'nb', t: 'fl', f: 't', r: 'n', k: 'xh', s: 'z', g: 'qy', y: 'vg', x: 'k' };
const thing = () => R() < .5 ? pick(VEHICLES) : pick(Object.keys(COUNTABLES)); // Cars and trucks come up often.
export function makeLearner(save) {
  let last = [];
  const stat = k => save.items[k] || { r: 0, w: 0 };
  // Prefer items he has missed or not seen yet.
  const choose = (list, key) => {
    const w = list.map(x => { const s = stat(key(x)); return 1 + (s.r + s.w === 0 ? 2 : 0) + Math.max(0, s.w * 2 - s.r) * 1.5; });
    let r = R() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) if ((r -= w[i]) <= 0) return list[i];
    return list[list.length - 1];
  };
  const nears = (n, lo, hi, k, gap = 1) => {
    const c = []; for (let i = lo; i <= hi; i++) if (Math.abs(i - n) >= gap) c.push(i);
    return shuffle(c).sort((a, b) => Math.abs(a - n) - Math.abs(b - n) + (R() - .5) * 4).slice(0, k);
  };
  // Harder after five right in the last six, easier after three misses in the last four.
  const move = (s, ok, max) => {
    s.recent = [...s.recent, ok ? 1 : 0].slice(-6); const n = s.recent.length, sum = a => a.reduce((x, y) => x + y, 0);
    if (n >= 6 && sum(s.recent) >= 5 && s.lvl < max) { s.lvl++; s.recent = []; } else if (n >= 4 && sum(s.recent.slice(-4)) <= 1 && s.lvl > 0) { s.lvl--; s.recent = []; }
  };
  const text = t => ({ kind: 'text', t: String(t) }), group = (e, n) => ({ kind: 'group', e, n }), pic = w => ({ kind: 'emoji', e: PIC[w] });
  const build = (skill, item, say, right, wrongs, show = []) =>
    ({ skill, item, say, show, options: shuffle([{ praise: [], ...right, ok: true }, ...wrongs]) });

  const make = {
    numerals(l) {
      if (l === 3) {
        const n = int(1, 15), num = x => ({ face: text(x), say: ['isn' + x] });
        return build('numerals', 'n' + (n + 1), ['after' + n], { ...num(n + 1), praise: ['n' + (n + 1)] }, nears(n + 1, 1, 20, 2).map(num), [text(n), text('?')]);
      }
      const [lo, hi] = [[1, 5], [1, 10], [11, 20]][l], list = []; for (let i = lo; i <= hi; i++) list.push(i);
      const n = choose(list, x => 'n' + x), num = x => ({ face: text(x), say: ['isn' + x] });
      return build('numerals', 'n' + n, ['findn' + n], { ...num(n), praise: ['n' + n] }, nears(n, lo, hi, l ? 2 : 1).map(num));
    },
    counting(l) {
      const [lo, hi] = [[1, 4], [1, 6], [3, 10]][l], n = int(lo, hi), w = thing(), k = l ? 2 : 1;
      if (R() < .5) {
        const f = x => ({ face: group(PIC[w], x), say: ['isn' + x] });
        return build('counting', 'c' + n, ['dots' + n], { ...f(n), praise: ['n' + n] }, nears(n, lo, hi, k).map(f), [text(n)]);
      }
      const f = x => ({ face: text(x), say: ['isn' + x] });
      return build('counting', 'c' + n, ['many_' + w], { ...f(n), praise: ['n' + n] }, nears(n, lo, hi, k).map(f), [group(PIC[w], n)]);
    },
    letters(l) {
      const L = choose(Object.keys(LETTERS), x => 'l' + x), looks = { B: 'DPQ', D: 'BPQ', P: 'BDQ', Q: 'PDB', M: 'NW', N: 'MU', U: 'NV', V: 'UW', W: 'MV', I: 'LT', L: 'IT', E: 'FC', F: 'ET', C: 'OG', O: 'CQ' };
      const pool = shuffle((l === 3 && looks[L] ? [...looks[L]] : Object.keys(LETTERS)).filter(x => x !== L)).slice(0, l ? 2 : 1);
      const f = x => ({ face: text(l > 1 ? x.toLowerCase() : x), say: ['isL' + x] });
      return build('letters', 'l' + L, ['findL' + L], { ...f(L), praise: ['L' + L] }, pool.map(f), [pic(LETTERS[L])]);
    },
    shapes(l) {
      const pool = SHAPES.slice(0, l + 1).flat(), s = l ? choose(pool, x => 's' + x) : pick(pool), c = shuffle(COLORS);
      // An oval beside a circle, or a square beside a rectangle, is a fair question only at the harder steps.
      const o = shuffle(pool.filter(x => x !== s)).slice(0, l ? 2 : 1), f = (x, i) => ({ face: { kind: 'shape', shape: x, color: c[i] }, say: ['is_' + x] });
      return build('shapes', 's' + s, ['shape_' + s], { ...f(s, 0), praise: ['is_' + s] }, o.map((x, i) => f(x, i + 1)));
    },
    compare(l) {
      const e = PIC[thing()], few = l === 2 && R() < .5, a = int(1, l ? 6 : 3), b = a + (l ? int(1, 2) : int(3, 5));
      const [y, n] = few ? [a, b] : [b, a], f = x => ({ face: group(e, x), say: ['isn' + x] });
      return build('compare', few ? 'fewer' : 'more', [few ? 'fewer' : 'more'], { ...f(y), praise: ['n' + y] }, [f(n)]);
    },
    pattern(l) {
      const [a, b, c] = shuffle(['🔴', '🔵', '🟡', '🟢', '⭐', '🚗', '🐸', '🍎']), forms = [[[a, b, a, b], a], ...(l === 1 ? [[[a, a, b, a, a], b], [[a, b, b, a, b], b]] : []), ...(l === 2 ? [[[a, b, c, a, b], c]] : [])];
      const [seq, y] = l ? pick(forms.slice(1)) : forms[0], em = e => ({ kind: 'emoji', e }), f = e => ({ face: em(e), say: ['keep'] });
      return build('pattern', 'pat' + l, ['pattern'], f(y), (l === 2 ? [a, b] : [y === a ? b : a]).map(f), [...seq.map(em), text('?')]);
    },
    sounds(l) { return wordQ('sounds', SOUNDS, 'snd_', l); },
    rhymes(l) { return wordQ('rhymes', RHYMES, 'rhy_', l); },
    addition(l) {
      const b = int(1, l ? 3 : 2), a = int(1, l ? 7 : 5 - b), n = a + b, e = PIC[thing()], f = x => ({ face: text(x), say: ['isn' + x] });
      return build('addition', 'a' + n, [`add${a}_${b}`], { ...f(n), praise: ['n' + n] }, nears(n, 1, l ? 10 : 5, l ? 2 : 1).map(f), l === 2 ? [text(a), text('+'), text(b)] : [group(e, a), text('+'), group(e, b)]);
    }
  };
  function wordQ(skill, groups, pre, l) {
    const g = pick(groups), [w, y] = shuffle(g), others = shuffle(groups.filter(x => x !== g)).slice(0, l ? 2 : 1).map(pick), f = x => ({ face: pic(x), say: ['w_' + x] });
    return build(skill, pre + w, [pre + w], { ...f(y), praise: ['w_' + y] }, others.map(f), [pic(w)]);
  }

  return {
    next(force) {
      const seen = save.totals.q, ok = Object.keys(SKILLS).filter(k => {
        const d = SKILLS[k], s = save.skills[k];
        return !d.road && s.on && seen >= (d.after || 0) && (!d.needs || save.skills[d.needs[0]].lvl >= d.needs[1]);
      });
      let pool = ok.length ? ok : Object.keys(SKILLS).filter(k => !SKILLS[k].road && save.skills[k].on);
      if (!pool.length) pool = ['counting'];
      const fresh = pool.filter(k => !last.includes(k)), k = force || pick(fresh.length ? fresh : pool);
      last = [...last, k].slice(-Math.min(2, pool.length - 1) || pool.length);
      return make[k](Math.min(save.skills[k].lvl, SKILLS[k].max));
    },
    // The word for a spelling road. A word he did not finish comes back next time.
    spell(name) {
      const lvl = Math.min(save.skills.spelling.lvl, SKILLS.spelling.max), list = SPELL[lvl > 1 ? 1 : 0], word = name || (SPELL.flat().includes(save.missed) ? save.missed : choose(list, x => 'w' + x));
      const wrong = ch => { const up = ch !== ch.toLowerCase(), low = ch.toLowerCase(), near = [...(LOOKS[low] || '')], far = [...'abcdefghijklmnoprstuvwxyz'].filter(x => x !== low && !near.includes(x) && !word.toLowerCase().includes(x)); const out = shuffle(lvl > 2 ? near : []).concat(shuffle(far)).slice(0, lvl ? 2 : 1); return up ? out.map(x => x.toUpperCase()) : out; };
      return { word, own: !!name, lvl, wrong };
    },
    letter(ok) { const s = save.skills.spelling; s.tries++; if (ok) s.right++; move(s, ok, SKILLS.spelling.max); },
    spelled(word, ok) { const it = save.items['w' + word] ||= { r: 0, w: 0 }; ok ? it.r++ : it.w++; save.missed = ok ? '' : word; },
    record(q, first) {
      const s = save.skills[q.skill], it = save.items[q.item] ||= { r: 0, w: 0 };
      s.tries++; save.totals.q++; if (first) { s.right++; it.r++; } else it.w++;
      move(s, first, SKILLS[q.skill].max);
    }
  };
}

const ROWS = { 1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [3, 2], 6: [3, 3], 7: [4, 3], 8: [4, 4], 9: [3, 3, 3], 10: [5, 5] };
export function shapePath(c, shape, x, y, r) {
  c.beginPath();
  const poly = (n, rot = -Math.PI / 2) => { for (let i = 0; i < n; i++) c.lineTo(x + r * Math.cos(rot + i * 2 * Math.PI / n), y + r * Math.sin(rot + i * 2 * Math.PI / n)); };
  if (shape === 'circle') c.arc(x, y, r * .95, 0, 7);
  else if (shape === 'oval') c.ellipse(x, y, r, r * .6, 0, 0, 7);
  else if (shape === 'square') c.rect(x - r * .82, y - r * .82, r * 1.64, r * 1.64);
  else if (shape === 'rectangle') c.rect(x - r, y - r * .52, r * 2, r * 1.04);
  else if (shape === 'triangle') { c.moveTo(x, y - r * .9); c.lineTo(x + r, y + r * .8); c.lineTo(x - r, y + r * .8); }
  else if (shape === 'diamond') { c.moveTo(x, y - r); c.lineTo(x + r * .72, y); c.lineTo(x, y + r); c.lineTo(x - r * .72, y); }
  else if (shape === 'star') for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .45 : r, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); }
  else if (shape === 'heart') { c.moveTo(x, y + r * .9); c.bezierCurveTo(x - r * 1.5, y - r * .1, x - r * .75, y - r * 1.15, x, y - r * .4); c.bezierCurveTo(x + r * .75, y - r * 1.15, x + r * 1.5, y - r * .1, x, y + r * .9); }
  else if (shape === 'octagon') poly(8, Math.PI / 8); else poly({ pentagon: 5, hexagon: 6 }[shape]);
  c.closePath();
}
export const LETTER_FONT = '"Andika","Comic Sans MS",sans-serif';
export function drawFace(c, S, f) {
  c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const glyph = (t, x, y, size, font, color) => {
    c.font = `${font === LETTER_FONT ? 700 : 400} ${size}px ${font}`; c.fillStyle = color || '#1c2440';
    const m = c.measureText(t); c.fillText(t, x + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  };
  const EM = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  if (f.kind === 'text') glyph(f.t, S / 2, S / 2, S * (f.t.length > 1 ? .62 : .78), LETTER_FONT);
  else if (f.kind === 'emoji') glyph(f.e, S / 2, S / 2, S * .68, EM);
  else if (f.kind === 'shape') { shapePath(c, f.shape, S / 2, S / 2, S * .37); c.fillStyle = f.color; c.fill(); }
  else if (f.kind === 'group') {
    const rows = ROWS[f.n], most = Math.max(...rows), cell = Math.min(S * .94 / most, S * .9 / rows.length, S * .5);
    rows.forEach((n, r) => { for (let i = 0; i < n; i++) glyph(f.e, S / 2 + (i - (n - 1) / 2) * cell, S / 2 + (r - (rows.length - 1) / 2) * cell, cell * .78, EM); });
  }
  c.restore();
}
