/* Loads of logs cut together. Draws trees from the photo test, one photo of each, and asks for
   the shared last year. Every tree in the test was cut in 2024, so the true answer is 2023. */
import { together, verdict } from '../web/date.js';
export function loads(list, size, times = 2000, last = 2023, gap = 4) {
  let seed = 7; const rnd = n => (seed = seed * 48271 % 2147483647) % n, trees = {}; for (const o of list) if (o.mix) (trees[o.id.replace(/_[^_]*$/, '')] ||= []).push(o);
  const names = Object.keys(trees), r = { size, times, right: 0, caught: 0, accused: 0 };
  for (let t = 0; t < times; t++) {
    const left = names.slice(), logs = Array.from({ length: size }, () => { const q = trees[left.splice(rnd(left.length), 1)[0]], o = q[rnd(q.length)]; return { sc: o.mix.p.map((_, i) => ({ year: o.mix.y0 + i })), p: o.mix.p }; });
    const j = together(logs), v = verdict(j.sc, j.p, last - gap), h = verdict(j.sc, j.p, last); r.right += v.best === last; r.caught += v.says === 'against'; r.accused += h.says === 'against';
  }
  return r;
}
if (process.argv[2]?.endsWith('.json')) { const fs = await import('node:fs'), l = JSON.parse(fs.readFileSync(process.argv[2])).list, r = [1, 2, 3, 4, 5].map(s => loads(l, s)); for (const q of r) console.log(JSON.stringify(q)); if (process.argv[2].endsWith('sim/photos.json')) { const put = (f, o) => fs.writeFileSync(new URL(f, import.meta.url), JSON.stringify(o)), g = [1, 2, 3, 4, 6].map(gap => ({ gap, ...loads(l, 5, 2000, 2023, gap) })); put('loads.json', r); put('gaps.json', g); put('groups.json', ['T2', 'T4', 'T6'].map(t => ({ group: t, ...loads(l.filter(q => q.id.includes(t)), 4) }))); console.log(g.map(q => `${q.gap} years ${q.caught}`).join(', ')); } }
