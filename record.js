/* Makes a forest record out of ring widths someone has measured, so a place without public records
   can be checked too. Reads a table with a tree, a year and a width on each line, or the .rwl files
   that tree ring labs use. */
import { detrend } from './date.js';
const SKIP = 4, LEAST = 5;

/* one entry per tree, with its ring widths in order and the year of the last one */
export function trees(text) {
  const by = {}, put = (t, y, w) => { (by[t] ||= {})[y] = w; }, lines = text.split(/\r?\n/).filter(l => l.trim());
  const rows = lines.map(l => l.split(/[;,\t]/).map(c => c.trim().replace(/^"|"$/g, ''))).filter(c => c.length >= 3);
  if (rows.length > lines.length / 2) { const head = rows[0].map(c => c.toLowerCase()), at = (n, i) => { const k = head.findIndex(c => c.includes(n)); return k < 0 ? i : k; }, T = at('tree', 0), Y = at('year', 1), W = head.findIndex(c => /width|mm/.test(c)), w = W < 0 ? 2 : W; for (const c of rows) if (/^\d{4}$/.test(c[Y]) && c[w] !== '' && +c[w] >= 0) put(c[T], +c[Y], +c[w]); }
  else { const fine = / -9999\s*$/m.test(text), stop = fine ? -9999 : 999, unit = fine ? .001 : .01; for (const l of lines) { /* .rwl, a name, a first year and up to ten widths. 999 ends a tree in hundredths of a mm, -9999 in thousandths */
    const m = l.match(/^(.{8})\s*(-?\d{3,4})((?:\s+-?\d+)+)\s*$/); if (!m) continue; const t = m[1].trim(); m[3].trim().split(/\s+/).forEach((v, i) => { if (+v === stop) { for (const y in by[t]) by[t][y] *= unit; } else put(t, +m[2] + i, Math.max(0, +v)); });
  } }
  return Object.values(by).flatMap(q => { const y = Object.keys(q).map(Number).sort((a, b) => a - b), w = []; for (let i = y[0]; i <= y.at(-1); i++) { if (q[i] === undefined) return []; w.push(q[i]); } return w.length > SKIP + 9 ? [{ w, end: y.at(-1) }] : []; });
}

/* the average good and bad years of those trees, wherever at least three of them have a ring */
export function record(list, about) {
  const m = {}, v = []; for (const t of list) detrend(t.w).slice(SKIP).forEach((x, i) => (m[t.end - t.w.length + 1 + SKIP + i] ||= []).push(x));
  const ys = Object.keys(m).map(Number).filter(y => m[y].length >= 3).sort((a, b) => a - b); if (list.length < LEAST || ys.length < 9) return null;
  for (let y = ys[0]; y <= ys.at(-1); y++) v.push(m[y] && m[y].length >= 3 ? Math.round(m[y].reduce((a, b) => a + b, 0) / m[y].length * 32) : -128);
  return { from: ys[0], v, min: 9, trees: list.length, ...about };
}
