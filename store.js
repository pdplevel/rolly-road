// Progress. Kept in the browser at once, and in the artifact's private database when that is available,
// so clearing Safari's data does not lose his balls and coins.
import { freshSkills } from './learn.js';
const KEY = 'rolly-road-v1';
const blank = () => ({ v: 1, rev: 0, coins: 0, level: 1, owned: ['flame', 'classic'], skin: 'flame', skills: freshSkills(), items: {}, opts: { rails: 'some', auto: false, music: true, name: '' }, totals: { q: 0, levels: 0, coins: 0 } });
const merge = d => { const b = blank(); if (d?.owned && !d.owned.includes('flame')) d = { ...d, owned: ['flame', ...d.owned], skin: 'flame' }; return { ...b, ...d, skills: { ...b.skills, ...d?.skills }, opts: { ...b.opts, ...d?.opts }, totals: { ...b.totals, ...d?.totals }, items: { ...d?.items } }; };
export const save = blank();
let ref = null, timer, busy = false, dirty = false;
const assign = d => { for (const k of Object.keys(save)) delete save[k]; Object.assign(save, merge(d)); };
try { const s = localStorage.getItem(KEY); if (s) assign(JSON.parse(s)); } catch {}

export function persist() {
  save.rev++; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {}
  dirty = true; clearTimeout(timer); timer = setTimeout(flush, 800);
}
async function flush() {
  if (!ref || busy || !dirty) return; busy = true; dirty = false;
  try { await ref.set({ json: JSON.stringify(save) }); } catch { dirty = true; }
  busy = false; if (dirty) timer = setTimeout(flush, 5000);
}
// Calls back if the database holds newer progress than this browser.
export async function connect(onNewer) {
  try {
    const db = await window.claude?.use?.('db'); if (!db) return; const r = db.doc('save/main');
    const snap = await r.get(), d = snap.exists ? JSON.parse(snap.data().json) : null;
    if (!d && snap.metadata?.fromCache) return;
    ref = r; if (d && d.rev > save.rev) { assign(d); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} onNewer(); } else if (save.rev > (d?.rev ?? 0)) { dirty = true; flush(); }
  } catch {}
}
export function reset() { const rev = save.rev; assign({}); save.rev = rev; persist(); }
