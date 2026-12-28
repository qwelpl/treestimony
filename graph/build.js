/* Asks Graphify for a map of this project's code and follows every claim the page makes from
   the function that shows it down to the one that works it out. Stops with an error if a
   claim no longer has a path or a test, so the page can't cite code that isn't there. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const ROOT = new URL('..', import.meta.url).pathname, G = ROOT + 'graphify-out/graph.json', run = (...a) => execFileSync(process.env.GRAPHIFY || 'graphify', a, { cwd: ROOT, encoding: 'utf8' });
if (!process.argv.includes('--keep')) run('extract', '.', '--code-only', '--no-cluster');
const g = JSON.parse(fs.readFileSync(G)), links = g.links || g.edges, node = Object.fromEntries(g.nodes.map(n => [n.id, n]));
const find = (name, dir = 'web/') => { const n = g.nodes.find(n => n.label === name + '()' && n.source_file.startsWith(dir)); if (!n) throw Error('Graphify has no function called ' + name); return n; };
const line = n => +n.source_location.slice(1), src = f => fs.readFileSync(ROOT + f, 'utf8').split('\n');
/* the comment above a function, first sentence only */
function note(n) {
  const s = src(n.source_file); let i = line(n) - 2; if (!/\*\/\s*$/.test(s[i] || '')) return ''; let j = i; while (j >= 0 && !s[j].includes('/*')) j--;
  const t = s.slice(j, i + 1).join(' ').replace(/\/\*+|\*\//g, '').replace(/\s+/g, ' ').trim(), k = t.split(/(?<=\.) /)[0].replace(/\.$/, ''); return k[0].toUpperCase() + k.slice(1) + '.';
}
/* the lines of a function, as they are in the repository */
function code(n) { const s = src(n.source_file), a = line(n) - 1; let d = 0, out = []; for (let i = a; i < s.length && out.length < 60; i++) { out.push(s[i]); for (const c of s[i].replace(/'[^']*'|`[^`]*`|\/.*?\//g, '')) d += c === '{' ? 1 : c === '}' ? -1 : 0; if (d <= 0) break; } return out.join('\n'); }
/* every test, by name, with the functions it uses */
const cases = [...new Set(g.nodes.map(n => n.source_file).filter(f => f.startsWith('test/')))].flatMap(f => fs.readFileSync(ROOT + f, 'utf8').split(/^(?=test\()/m).filter(t => t.startsWith('test(')).map(t => ({ f, name: t.match(/^test\((['"])(.*?)\1/)[2], body: t })));
/* everything a function calls, directly or further down */
const under = id => { const seen = new Set([id]), q = [id]; while (q.length) { const u = q.shift(); for (const l of links) if (l.source === u && /calls/.test(l.relation) && !seen.has(l.target) && node[l.target].source_file.startsWith('web/')) { seen.add(l.target); q.push(l.target); } } return [...seen]; };
const spec = JSON.parse(fs.readFileSync(ROOT + 'graph/data.json')), used = new Set(), claims = [];
for (const c of spec.claims) {
  const [a, b] = c.path.map(p => find(p)), ids = [];
  /* breadth first over "calls" links only, the same links `graphify path` prints */
  const back = { [a.id]: null }, q = [a.id]; while (q.length && !(b.id in back)) { const u = q.shift(); for (const l of links) if (l.source === u && /calls/.test(l.relation) && !(l.target in back)) { back[l.target] = u; q.push(l.target); } }
  if (!(b.id in back)) throw Error(`No path from ${c.path[0]} to ${c.path[1]}`);
  for (let u = b.id; u; u = back[u]) ids.unshift(u); for (const v of c.via) if (!ids.includes(find(v).id)) throw Error(`${v} is no longer on the way to ${c.path[1]}`);
  const files = [...new Set(links.filter(l => ids.includes(l.target) && node[l.source]?.source_file.startsWith('test/')).map(l => node[l.source].source_file))]; const tests = ids.slice().reverse().flatMap(i => cases.filter(t => files.includes(t.f) && new RegExp('\\b' + node[i].label.replace('()', '') + '\\(').test(t.body))).slice(0, 2); if (!tests.length) throw Error('Nothing tests ' + c.says);
  const rests = [...new Set([...ids, ...ids.slice(1).flatMap(under), ...(c.needs === undefined ? [] : claims[c.needs].rests)])]; rests.forEach(i => used.add(i));
  claims.push({ says: c.says, ids, rests, chain: [...ids.map(i => ({ name: node[i].label, what: note(node[i]), where: `${node[i].source_file}, line ${line(node[i])}`, code: code(node[i]) })), { name: 'Its tests', what: [...new Set(tests.map(t => t.name))].map(t => t[0].toUpperCase() + t.slice(1) + '.').join(' '), where: files.join(', '), code: tests[0].body.trim() }, { name: 'The data behind it', what: c.data + '.', where: '' }] });
}
/* a picture of the whole map: pull linked nodes together, push the rest apart */
const keep = g.nodes.filter(n => /\.(js|py)$/.test(n.source_file) && n.file_type === 'code' && (/\(\)$|\.(js|py)$/.test(n.label))), at = Object.fromEntries(keep.map((n, i) => [n.id, [Math.cos(i * 2.4) * Math.sqrt(i) * 9, Math.sin(i * 2.4) * Math.sqrt(i) * 9]])), E = links.filter(l => at[l.source] && at[l.target] && l.source !== l.target);
const on = new Set(claims.flatMap(c => c.ids));
for (let t = 0; t < 400; t++) {
  const f = Object.fromEntries(keep.map(n => [n.id, [0, 0]])), cool = 1 - t / 400;
  for (const a of keep) for (const b of keep) if (a.id < b.id) { const p = at[a.id], q = at[b.id], x = p[0] - q[0], y = p[1] - q[1], d = x * x + y * y + 1, k = (on.has(a.id) && on.has(b.id) ? 9000 : 900) / d; /* functions on a claim's path get room for their names */ f[a.id][0] += x * k; f[a.id][1] += y * k; f[b.id][0] -= x * k; f[b.id][1] -= y * k; }
  for (const l of E) { const p = at[l.source], q = at[l.target], x = q[0] - p[0], y = q[1] - p[1], k = .035; f[l.source][0] += x * k; f[l.source][1] += y * k; f[l.target][0] -= x * k; f[l.target][1] -= y * k; }
  for (const n of keep) { const v = f[n.id], p = at[n.id]; v[0] -= p[0] * .012; v[1] -= p[1] * .02; const m = Math.hypot(...v) || 1, s = Math.min(m, 12 * cool + .2) / m; p[0] += v[0] * s; p[1] += v[1] * s; }
}
const X = keep.map(n => at[n.id][0]), Y = keep.map(n => at[n.id][1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), index = Object.fromEntries(keep.map((n, i) => [n.id, i]));
const map = { nodes: keep.map(n => ({ t: n.label, f: n.source_file, x: +((at[n.id][0] - x0) / (x1 - x0)).toFixed(3), y: +((at[n.id][1] - y0) / (y1 - y0)).toFixed(3) })), links: E.map(l => [index[l.source], index[l.target]]) };
for (const c of claims) { c.ids = c.ids.map(i => index[i]); c.rests = c.rests.map(i => index[i]).filter(i => i !== undefined); }
keep.forEach((n, i) => { if (used.has(n.id)) map.nodes[i].what = note(n); });
/* functions a claim rests on that no test uses, not even through another function */
const direct = links.filter(l => node[l.source]?.source_file.startsWith('test/') && node[l.target]).map(l => l.target), covered = new Set(direct.flatMap(under)), bare = [...used].filter(i => !covered.has(i)).map(i => node[i].label + ' in ' + node[i].source_file);
console.log(bare.length ? 'No test reaches ' + bare.join(', ') : 'Every function a claim rests on is reached by a test');
fs.writeFileSync(ROOT + 'web/trace.json', JSON.stringify({ total: [g.nodes.length, links.length], map, claims })); console.log(`${g.nodes.length} nodes, ${links.length} links, ${claims.length} claims traced`); for (const c of claims) console.log(c.says, '|', c.chain.map(q => q.name).join(' > '));
