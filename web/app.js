import { detrend, verdict, together, near, km } from './date.js';
import { askRings, use } from './ask.js';
import { read, centre } from './reader.js';
import { trees as measured, record } from './record.js';

const $ = id => document.getElementById(id), MODEL = 'rings.onnx';
const NOW = new Date().getFullYear(), SURE = .95;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const get = (u, k) => fetch(u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r[k](); });
const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error(u)); i.src = u; });
const el = (t, p, kids) => { const n = Object.assign(document.createElement(t), p || {}); for (const k of [].concat(kids || [])) n.append(k); return n; };
const RED = '#ff3d1c', CREAM = '#fff3d6';

/* ---------- forests ---------- */
let forests = null, local = null;
const ready = Promise.all([get('ref/forests.json', 'json'), get('ref/forests.bin', 'arrayBuffer'), get('ref/local.json', 'json')]).then(([f, b, l]) => {
  const v = new Int8Array(b); let o = 0;
  for (const s of f) { s.from = s.from_; s.v = v.subarray(o, o += s.n); }
  use(f, l); forests = f; local = l;
});

const widthsOf = rings => rings.map((r, i) => r.mean - (i ? rings[i - 1].mean : 0));

/* ---------- drawing a log ---------- */
function ringPath(c, r, cx, cy, k) {
  const n = r.length; c.beginPath();
  for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI, q = r[i % n] * k; c.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
  c.closePath();
}
/* rings up to `shown` (may be a fraction); those after the papers' year in red */
function drawRings(c, rings, cx, cy, k, last, claim, shown, w) {
  const n = rings.length, yr = i => last - (n - 1 - i), first = claim == null ? n : rings.findIndex((_, i) => yr(i) > claim);
  if (first > 0 && shown > first) {
    const to = Math.min(n - 1, Math.floor(shown)); c.save(); ringPath(c, rings[to].r, cx, cy, k); const p = rings[first - 1].r, m = p.length;
    for (let i = m; i >= 0; i--) { const a = i / m * 2 * Math.PI, q = p[i % m] * k; c[i === m ? 'moveTo' : 'lineTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
    c.closePath(); c.fillStyle = '#ff3d1c78'; c.fill('evenodd'); c.restore();
  }
  for (let i = 0; i < n && i < shown; i++) {
    const over = claim != null && yr(i) > claim, fresh = Math.max(0, 1 - (shown - i - 1) / 2.5);
    ringPath(c, rings[i].r, cx, cy, k); c.strokeStyle = over ? RED : CREAM; c.globalAlpha = over ? 1 : .42 + .58 * fresh; c.lineWidth = (over ? 1.5 : 1.1 + 2 * fresh) * w; c.stroke();
  }
  c.globalAlpha = 1;
}

/* ---------- the first log ---------- */
let hero = null, heroPic = null, heroAns = null, run = 0;
function paintHero(shown) {
  const cv = $('log'), c = cv.getContext('2d'), k = cv.width / heroPic.width, h = heroPic.height * k;
  c.clearRect(0, 0, cv.width, cv.height); c.drawImage(heroPic, 0, 0, cv.width, h);
  if (shown > 0) drawRings(c, hero.rings, hero.cx * k, hero.cy * k, k, heroAns.best, 2019, shown, 2.4);
}
async function askHero() {
  await ready; if (!hero) return; const me = ++run, n = hero.rings.length, t0 = performance.now();
  if (innerWidth < 821) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  $('ask').disabled = true; $('stamp').hidden = true; $('year').className = 'year';
  const step = calm ? 0 : 175;
  await new Promise(done => { const f = t => { if (me !== run) return; const s = step ? Math.min(n, (t - t0) / step) : n, y = heroAns.best - n + Math.max(1, Math.ceil(s)); paintHero(s); $('year').textContent = y; $('year').classList.toggle('over', y > 2019); if (s < n) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
  if (me !== run) return;
  $('stamp').hidden = false; $('stamp').classList.add('pop'); $('h').textContent = `Its last ring says ${heroAns.best}.`;
  $('lead').textContent = `The red rings grew after the date on the permit. The tree was really cut in 2024, before that year's ring was done.`;
  $('ask').hidden = true; $('again').hidden = $('next').hidden = false;
}
const heroReady = Promise.all([get('cases/hero.json', 'json'), img('cases/hero.webp'), ready]).then(([j, p]) => {
  hero = j; heroPic = p; heroAns = askRings(widthsOf(hero.rings), { lat: -31.2, lon: -55.8, sp: 'PITA' }, 2019, { fromCentre: true, clear: hero.rings.map(r => r.sure ?? 1) }); paintHero(0); setupSlide();
}).catch(e => { console.error(e); $('fine').textContent = 'The example log could not load. Refresh the page to try again.'; });
$('ask').onclick = askHero; $('again').onclick = askHero;

/* ---------- the slider ---------- */
const shade = v => { const t = Math.max(0, Math.min(1, (v + 1.6) / 3.2)); return `rgb(${Math.round(92 + 150 * t)},${Math.round(52 + 168 * t)},${Math.round(22 + 140 * t)})`; };
let common = null;
function setupSlide() {
  const by = {}; for (const f of local) f.v.forEach((v, i) => { if (v !== -128) (by[f.from + i] = by[f.from + i] || []).push(v / 32); });
  common = {}; for (const y in by) common[y] = by[y].reduce((a, b) => a + b, 0) / by[y].length;
  const s = $('slide'); s.oninput = () => paintSlide(+s.value); paintSlide(+s.value);
  $('fit').replaceChildren(...Array.from({ length: 15 }, (_, i) => { const y = 2012 + i, q = heroAns.sc.find(a => a.year === y), d = el('div', {}, [el('i'), String(y)]); d.dataset.y = y; d.firstChild.style.height = Math.max(2, Math.max(0, q ? q.t : 0) / Math.max(...heroAns.sc.map(a => a.t)) * 92) + '%'; return d; }));
  paintSlide(+s.value);
}
function strip(cv, items, y0, y1, text) {
  const r = devicePixelRatio || 1, w = cv.clientWidth, h = cv.height / (cv._r || 1) || 92; cv._r = r; cv.width = w * r; cv.height = 92 * r; cv.style.height = '92px';
  const c = cv.getContext('2d'), s = w / (y1 - y0 + 1); c.scale(r, r); c.clearRect(0, 0, w, 92);
  for (const { y, v, over } of items) { if (y < y0 || y > y1) continue; const x = (y - y0) * s; if (v == null) { c.strokeStyle = '#17231d45'; c.lineWidth = 1; c.setLineDash([3, 4]); c.strokeRect(x + 1.5, 1, s - 3, 68); c.setLineDash([]); } else { c.fillStyle = shade(v); c.fillRect(x + .5, 0, s - 1, 70); } if (over) { c.fillStyle = '#b32a10'; c.fillRect(x + .5, 64, s - 1, 6); } }
  c.fillStyle = '#17231d'; c.font = '13px Instrument,sans-serif'; c.textAlign = 'center'; const gap = s > 60 ? 1 : s > 30 ? 2 : 5;
  if (text) for (let y = y0; y <= y1; y++) if (y % gap === 0) c.fillText(y, (y - y0 + .5) * s, 87);
}
function paintSlide(e) {
  if (!heroAns) return; const y0 = 1997, y1 = 2026, x = heroAns.x, rows = [];
  for (let y = y0; y <= y1; y++) rows.push({ y, v: common[y] });
  strip($('forest'), rows, y0, y1, true); strip($('mine'), Array.from(x, (v, i) => ({ y: e - x.length + 1 + i, v, over: e - x.length + 1 + i > 2019 })), y0, y1, true);
  $('sy').textContent = e; const best = heroAns.best, i = heroAns.sc.findIndex(s => s.year === e), t = heroAns.sc[i].t;
  $('match').textContent = e === best ? `It locks in at ${best}. No other year fits as well.` : t > 1.6 ? 'Some of it matches, but not the whole pattern.' : e === 2019 ? "The papers' year. The patterns don't match." : "The patterns don't match.";
  for (const d of $('fit').children) d.className = +d.dataset.y === e ? 'on' : '';
}

/* ---------- alerce ---------- */
let trees = [], at = 0;
const rough = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(77);
function discFrom(w) {
  const k = Array.from({ length: 7 }, (_, i) => [rough() * .05 / (i + 1), rough() * 6.28]); let s = 0; const all = w.reduce((a, b) => a + b, 0) * 1.04, off = all * .04;
  return w.map(v => { s += v; const f = (s + off) / (all + off); return { mean: f, r: Array.from({ length: 180 }, (_, a) => f * (1 + k.reduce((q, [m, p], i) => q + m * f * Math.cos((i + 1) * a / 180 * 6.283 + p), 0))) }; });
}
function paintDisc(ans) {
  const cv = $('disc'), c = cv.getContext('2d'), t = trees[at], W = cv.width, k = W * .43, g = t.disc, n = g.length;
  c.clearRect(0, 0, W, W); ringPath(c, g[n - 1].r.map(v => v * 1.055), W / 2, W / 2, k); c.fillStyle = '#4a2a1a'; c.fill();
  const x = detrend(t.w); for (let i = n - 1; i >= 0; i--) { ringPath(c, g[i].r, W / 2, W / 2, k); const v = Math.max(-1, Math.min(1, x[i] / 2)); c.fillStyle = `hsl(${19 + 5 * v},${54}%,${47 + 9 * v + (i > n * .9 ? 7 : 0)}%)`; c.fill(); if (i % 1 === 0) { c.strokeStyle = '#5b2a14'; c.globalAlpha = .5; c.lineWidth = .7; c.stroke(); c.globalAlpha = 1; } }
  if (ans && ans.says === 'against') { const cut = n - 1 - (ans.best - 1976); if (cut > 0) { c.save(); ringPath(c, g[n - 1].r, W / 2, W / 2, k); const p = g[cut].r; for (let i = p.length; i >= 0; i--) { const a = i / p.length * 6.28319, q = p[i % p.length] * k; c[i === p.length ? 'moveTo' : 'lineTo'](W / 2 + Math.cos(a) * q, W / 2 + Math.sin(a) * q); } c.closePath(); c.fillStyle = '#ff3d1ca0'; c.fill('evenodd'); c.restore(); } }
  $('capA').textContent = `${t.name}, ${t.country}. Drawn from measured rings.`;
}
function showTree() { paintDisc(); $('sayA').textContent = ''; }
$('askA').onclick = async () => {
  await ready; if (!trees.length) return; const t = trees[at], a = askRings(t.w, { ...t, sp: 'FICU' }, 1976, { skip: (f, d) => d < 5 || f.study === t.study });
  paintDisc(a); const s = $('sayA'), sm = el('small');
  if (a.says === 'against') { s.replaceChildren(`It was still alive in ${a.alive}.`, el('br'), el('b', { textContent: 'It could not have died before 1976.' }), sm); sm.textContent = `Scientists recorded its last ring as ${t.end}.`; }
  else if (a.says === 'fits') { const miss = t.end > 1976; s.replaceChildren(`It puts the last ring in ${a.best}.`, el('br'), miss ? 'That is wrong, and the app missed this one.' : 'These papers could be true.', sm); sm.textContent = `The scientists who sampled it recorded its last ring as ${t.end}.`; }
  else { s.replaceChildren("The rings don't settle it.", sm); sm.textContent = 'When the match is weak the app says so and does not guess.'; }
};
$('otherA').onclick = () => { at = (at + 1) % trees.length; showTree(); };
get('cases/alerce.json', 'json').then(t => { trees = t; for (const q of t) q.disc = discFrom(q.w); showTree(); });

/* ---------- your log ---------- */
/* pile holds every log of the load that has been read so far */
let pic = null, spot = null, where = null, reading = null, job = 0, last = null, pile = [], adding = false, busy = '';
const hint = t => { $('hint').textContent = t; };
function paintPhoto(rings, ans) {
  const cv = $('photo'), c = cv.getContext('2d'); if (!pic) { c.fillStyle = '#0f2c22'; c.fillRect(0, 0, cv.width, cv.height); return; }
  cv.width = pic.width; cv.height = pic.height; c.drawImage(pic, 0, 0); const w = pic.width / 520;
  if (rings) drawRings(c, rings.rings, rings.cx, rings.cy, 1, ans ? ans.best : 0, ans && ans.says === 'against' ? ans.claim : null, 999, w);
  if (spot) { c.strokeStyle = RED; c.lineWidth = 2.4 * w; c.beginPath(); c.arc(spot[0], spot[1], 7 * w, 0, 7); c.moveTo(spot[0] - 13 * w, spot[1]); c.lineTo(spot[0] + 13 * w, spot[1]); c.moveTo(spot[0], spot[1] - 13 * w); c.lineTo(spot[0], spot[1] + 13 * w); c.stroke(); }
}
async function takePhoto(src, place) {
  const me = ++job, more = adding; adding = false; if (!more) pile = []; reading = null; last = null; $('result').hidden = true; hint('Opening the photo.');
  try {
    const file = src instanceof Blob ? src : await get(src, 'blob'), b = await createImageBitmap(file, { imageOrientation: 'from-image' }), id = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer())), v => v.toString(16).padStart(2, '0')).join(''); if (me !== job) return;
    const s = Math.min(1, 2000 / Math.max(b.width, b.height)), cv = el('canvas', { width: Math.round(b.width * s), height: Math.round(b.height * s) }); const c = cv.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; c.drawImage(b, 0, 0, cv.width, cv.height);
    pic = cv; pic.id = id; pic.data = c.getImageData(0, 0, cv.width, cv.height); spot = centre(pic.data); pic.name = src instanceof Blob ? src.name : place && place.name;
    if (place && !more) { where = place; $('where').open = false; $('kind').value = 'PI'; $('claim').value = 2019; showPlace(); }
    paintPhoto(); hint('Is the red mark on the centre of the rings? If not, tap the centre.'); if (more) await askMine();
  } catch (e) { console.error(e); if (me !== job) return; pic = spot = null; adding = more; paintPhoto(); hint("That photo couldn't be opened. Try a JPG or PNG."); }
}
const ownPhoto = f => { if (!f) return; if (where && where.name && !adding) { where = null; $('kind').value = ''; $('claim').value = ''; $('place').textContent = 'Where did it grow?'; $('where').open = true; paintMap(); } takePhoto(f); };
$('file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; ownPhoto(f); };
$('photo').onclick = e => { if (!pic) return; const r = $('photo').getBoundingClientRect(); spot = [(e.clientX - r.left) / r.width * pic.width, (e.clientY - r.top) / r.height * pic.height]; job++; reading = null; $('result').hidden = true; $('go').disabled = false; paintPhoto(); hint('Centre set.'); };
let ortReady = null;
const loadOrt = () => ortReady = ortReady || new Promise((ok, no) => { const s = el('script', { src: 'ort.wasm.min.js' }); s.onload = () => { ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL('./', location.href).href; ok(ort); }; s.onerror = () => { ortReady = null; no(Error('ort')); }; document.head.append(s); });
async function askMine() {
  if (!pic) { hint('Choose a photo first.'); $('stage').scrollIntoView({ block: 'center' }); return; }
  if (!where) { $('place').textContent = 'Tap the map to show where it grew'; $('where').open = true; $('map').scrollIntoView({ block: 'center' }); return; }
  const claim = +$('claim').value; if (!(Number.isInteger(claim) && claim >= 1850 && claim <= NOW)) { $('result').hidden = true; hint(`Enter the year on the papers, from 1850 to ${NOW}.`); $('claim').focus(); return; }
  const me = job; $('go').disabled = true;
  try {
    if (!reading) { hint(busy || 'Reading the rings.'); $('stage').classList.add('reading'); await new Promise(r => setTimeout(r, 30)); const o = await loadOrt(); const r = await read(o, MODEL, pic.data, spot[0], spot[1]); if (me !== job) return; reading = r; }
    await ready; const place = { ...where, sp: $('kind').value };
    const id = pic.id, twin = pile.find(q => q.id === id && q.pic !== pic);
    if (twin) { hint('That photo is already in the load. Choose a different log.'); adding = true; return; }
    if (!pile.some(q => q.pic === pic)) { const t = el('canvas', { width: 160, height: 160 }), m = Math.min(pic.width, pic.height); t.getContext('2d').drawImage(pic, (pic.width - m) / 2, (pic.height - m) / 2, m, m, 0, 0, 160, 160); pile.push({ pic, id, thumb: t }); }
    Object.assign(pile.find(q => q.pic === pic), { rings: reading.rings, cx: reading.cx, cy: reading.cy });
    for (const q of pile) q.ans = q.rings.length ? askRings(widthsOf(q.rings), place, claim, { fromCentre: true, clear: q.rings.map(r => r.sure) }) : { none: 'few', rings: 0 };
    last = pile.find(q => q.pic === pic).ans; const good = pile.filter(q => !q.ans.none);
    if (good.length > 1) { const j = together(good.map(q => q.ans.mix)); last = { ...good[0].ans, ...(last.none ? {} : last), none: null, ...verdict(j.sc, j.p, claim, SURE), load: good.length }; }
    paintPhoto(reading, last.none ? null : last); hint(`${reading.rings.length} rings found. Tap the centre again if the lines look off.`); showResult(claim);
  } catch (e) { console.error(e); hint("The ring reader couldn't start. Check your connection and try again."); } finally { $('go').disabled = false; $('stage').classList.remove('reading'); }
}
$('go').onclick = askMine; $('claim').oninput = () => { $('result').hidden = true; };

function showResult(claim) {
  const r = $('result'), a = last, n = reading.rings.length; r.hidden = false; r.className = 'result ' + (a.says || ''); const first = a.refs && a.refs[0];
  const title = a.none === 'kind' ? 'What kind of tree is it?' : a.none === 'far' ? 'No measured forest is close enough' : a.none === 'faint' ? 'This photo is too rough to read' : a.none === 'few' ? 'Not enough rings to say' : a.says === 'against' ? `${a.load ? 'These trees were' : 'This tree was'} still growing after ${claim}` : a.says === 'fits' ? 'The rings agree with the papers' : "The rings don't settle it";
  const body = a.none === 'kind' ? 'The records near there only cover some trees. Choose the kind under the map and ask again.'
    : a.none === 'far' ? 'There is no ring record within 600 km of that place. Ring widths of ten trees from a stand nearby would do, and you can add them under the map.'
    : a.none === 'faint' ? `The app marked ${n} rings, but most are too faint to trust, so it won't guess. A clean cut or a quick sanding makes them show.`
    : a.none === 'few' && n < 6 ? 'No clear rings found. Is this the cut end of a log?'
    : a.none === 'few' ? `The app found ${n} rings. Away from forests it knows well, it needs at least 34 rings. If this isn't the whole end of a log, try another photo.`
    : a.says === 'against' ? a.load ? `The papers say they were cut in ${claim}. Read together, the ${a.load} logs give a chance of ${pct(a.after)} that they were alive after that. Their last ring fits ${a.best} best.` : `The papers say it was cut in ${claim}. The rings give a chance of ${pct(a.after)} that it was alive after that. Its last ring fits ${a.best} best.`
    : a.says === 'fits' ? `The best match for the last ring is ${a.best}, and the papers say ${claim}. Outer rings can be stripped off, so this does not prove the papers are right.`
    : a.best === claim ? `The best match is ${a.best}, the same year as the papers. One misread ring could change that, so the app says no more.`
    : a.best === claim + 1 ? `The best match is ${a.best}, only one year after the papers. One misread ring could explain that, so the app won't call them false.`
    : `The best match is ${a.best}, but other years fit nearly as well. The app stays quiet when it is less than 95% sure. ${a.load ? 'One more' : 'Another'} log from the same load can settle it.`;
  const kids = [el('h3', { textContent: title }), el('p', { textContent: body })];
  const facts = a.none ? null : table([...(a.load ? [] : [['Rings found', String(n)]]), ['Best match for the last ring', String(a.best)], ['Compared with', a.refs.length === 1 ? first.name : `${a.refs.length} forests, nearest ${first.name}`]]);
  if (a.load) kids.push(el('div', { className: 'pile' }, pile.map(q => el('figure', {}, [q.thumb, el('figcaption', { textContent: q.ans.none ? 'Not read' : q.ans.best })]))), el('p', { className: 'small', textContent: "Each log's own best match. Logs cut together share a last year, so the app weighs them as one." }));
  if (where.name && !a.none && !a.load && a.best !== 2023) kids.push(el('p', { className: 'small', textContent: "This sample was really cut in 2024, before that year's ring was done, so 2023 is right and this one log is off. That is why the app asks for more logs." }));
  if (a.says === 'against') kids.push(el('p', { className: 'small', textContent: 'A reason to call a tree ring lab, not proof on its own.' }));
  if (facts) kids.push(el('details', {}, [el('summary', { textContent: 'More detail' }), facts, el('p', { className: 'small', textContent: a.load ? 'Weighing a load as one only works if the logs really were cut together.' : 'Outer wood can be stripped off, so a match does not prove the papers right.' })]));
  const row = el('div', { className: 'row' }); if (a.none !== 'far' && a.none !== 'kind') row.append(el('button', { className: 'big' + (a.says === 'against' ? ' plain' : ''), textContent: 'Add a log from the same load', onclick: addLog })); if (!a.none) row.append(el('button', { className: 'big' + (a.says === 'against' ? '' : ' plain'), textContent: 'See the evidence sheet', onclick: saveSheet }), el('a', { className: 'link', href: '#work', textContent: 'Check our working', style: 'display:flex;align-items:center' })); kids.push(row);
  r.replaceChildren(...kids); r.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' }); drawTrace();
}
function addLog() { adding = true; hint(`${pile.length} ${pile.length === 1 ? 'log' : 'logs'} read. Choose the next one, or tap a sample.`); $('stage').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); }
const pct = v => v > .999 ? 'more than 99.9%' : v > .99 ? 'more than 99%' : Math.round(v * 100) + '%';
const table = rows => el('table', {}, el('tbody', {}, rows.map(q => el('tr', {}, q.map(t => el('td', { textContent: t }))))));

/* the first part of a file's fingerprint, so a lab can check it has the same one */
const print = async u => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await get(u, 'arrayBuffer'))).slice(0, 8), v => v.toString(16).padStart(2, '0')).join('');
/* one picture with the log, the result and a fingerprint of the photo, so it can be checked later */
async function sheet() {
  const a = last, W = 1240, H = 2400, cv = el('canvas', { width: W, height: H }), c = cv.getContext('2d'), P = $('photo'), id = pic.id, four = a.load ? pile : null;
  c.fillStyle = '#fbf6e8'; c.fillRect(0, 0, W, H); c.fillStyle = '#17231d'; c.textBaseline = 'top'; let y = 70;
  const write = (t, f, gap, col) => { c.font = f; c.fillStyle = col || '#17231d'; let l = ''; for (const w of t.split(' ')) { if (c.measureText(l + w).width > W - 150) { c.fillText(l, 75, y); y += gap; l = ''; } l += w + ' '; } c.fillText(l, 75, y); y += gap; };
  write('Treestimony evidence sheet', '30px Instrument,sans-serif', 50, '#55605a'); write($('result').querySelector('h3').textContent, '62px Young,serif', 72, a.says === 'against' ? '#b32a10' : '#17231d'); write($('result').querySelector('p').textContent, '29px Instrument,sans-serif', 42); y += 18;
  if (four) { /* every log of the load, with its own year and fingerprint */
    const n = Math.min(4, Math.max(2, Math.ceil(four.length / 2))), s = Math.min(500, (W - 150 - (n - 1) * 24) / n);
    four.forEach((q, i) => { const x = 75 + i % n * (s + 24), m = Math.min(q.pic.width, q.pic.height), t = y + Math.floor(i / n) * (s + 96); c.drawImage(q.pic, (q.pic.width - m) / 2, (q.pic.height - m) / 2, m, m, x, t, s, s);
      c.save(); c.beginPath(); c.rect(x, t, s, s); c.clip(); const k = s / m; drawRings(c, q.rings, x + (q.cx - (q.pic.width - m) / 2) * k, t + (q.cy - (q.pic.height - m) / 2) * k, k, q.ans.none ? 0 : q.ans.best, a.says === 'against' && !q.ans.none ? a.claim : null, 999, 1.2); c.restore(); c.font = '25px Instrument,sans-serif'; c.fillStyle = '#17231d'; c.fillText(q.ans.none ? 'Not read' : `${q.rings.length} rings, best year ${q.ans.best}`, x, t + s + 8); c.font = '17px Typed,monospace'; c.fillStyle = '#55605a'; c.fillText(q.id.slice(0, 32), x, t + s + 42); c.fillText(q.id.slice(32), x, t + s + 62); });
    y += Math.ceil(four.length / n) * (s + 96) + 14;
  } else { const k = Math.min((W - 150) / P.width, 860 / P.height); c.drawImage(P, 75, y, P.width * k, P.height * k); y += P.height * k + 34; }
  for (const tr of $('result').querySelectorAll('tr')) write(tr.cells[0].textContent + '   ' + tr.cells[1].textContent, '27px Instrument,sans-serif', 40);
  write(`Place entered. ${where.lat.toFixed(1)}, ${where.lon.toFixed(1)}. Checked on ${new Date().toISOString().slice(0, 16).replace('T', ' at ')} UTC.`, '27px Instrument,sans-serif', 40);
  if (a.load) write(`${a.load} logs weighed as one. The codes are the SHA-256 of each photo file.`, '27px Instrument,sans-serif', 40);
  if (a.says === 'against') write(four ? "Red rings grew after the year on the papers, by each log's own best year." : 'Red rings grew after the year on the papers.', '27px Instrument,sans-serif', 40, '#b32a10'); y += 8;
  write('A reason to look closer. It is not proof on its own, and a tree ring lab should confirm it. If the bark is gone, the newest rings may be missing.', '24px Instrument,sans-serif', 34, '#55605a'); write('A photo code shows the file was not changed later, not when or where it was taken.', '24px Instrument,sans-serif', 38, '#55605a');
  write(`To repeat this check, use ring reader ${await print(MODEL)}, forest records ${await print('ref/forests.bin')} and Rivera records ${await print('ref/local.json')}.${a.refs.some(f => !f.name.endsWith('Rivera') && a.close) ? ' It also used ring widths added on this device, so send that file too.' : ''}`, '17px Typed,monospace', 27, '#55605a'); if (!four) write(`SHA-256 of the photo file ${id}`, '17px Typed,monospace', 27, '#55605a'); const out = el('canvas', { width: W, height: Math.min(H, y + 50) }); out.getContext('2d').drawImage(cv, 0, 0); return out;
}
/* shown first, so it can be read before it is saved and still works where downloads are blocked */
async function saveSheet() {
  const b = await new Promise(async r => (await sheet()).toBlob(r, 'image/png')), u = URL.createObjectURL(b), d = $('sheet');
  $('sheetImg').src = u; $('sheetSave').href = u; d.onclose = () => URL.revokeObjectURL(u); d.showModal();
}

/* ---------- map ---------- */
let land = null, zoom = null; const ZOOM = 9, MAPHINT = $('mapHint').textContent;
const KINDS = { PI: 'Pine', PC: 'Spruce', AB: 'Fir', LA: 'Larch', PS: 'Douglas fir', TS: 'Hemlock', JU: 'Juniper', TH: 'Cedar (Thuja)', CD: 'Cedar (Cedrus)', FI: 'Alerce', AU: 'Austrocedrus', NO: 'Southern beech', QU: 'Oak', FA: 'Beech', FR: 'Ash', TE: 'Teak', TA: 'Bald cypress or yew' };
$('kind').append(...Object.entries(KINDS).map(([value, textContent]) => el('option', { value, textContent })));
function paintMap() {
  const cv = $('map'), r = devicePixelRatio || 1, w = cv.clientWidth; if (!w) return; const h = Math.round(w * .5); cv.width = w * r; cv.height = h * r; cv.style.height = h + 'px'; const c = cv.getContext('2d'); c.scale(r, r);
  const z = zoom ? ZOOM : 1, X = o => zoom ? ((o - zoom.lon) / 360 * z + .5) * w : (o + 180) / 360 * w, Y = l => zoom ? ((zoom.lat - l) / 144 * z + .5) * h : (84 - l) / 144 * h, dot = zoom ? 4 : 1.7; $('mapBack').hidden = !zoom;
  if (land) { c.fillStyle = '#24604a'; c.beginPath(); for (const p of land) { p.forEach(([o, l], i) => c[i && Math.abs(o - p[i - 1][0]) < 180 ? 'lineTo' : 'moveTo'](X(o), Y(l))); } c.fill('evenodd'); }
  const k = $('kind').value; if (forests) for (const f of forests.concat(local)) { const on = !k || f.sp.slice(0, 2) === k; c.fillStyle = on ? '#f1c987' : '#f1c98733'; c.fillRect(X(f.lon) - dot / 2, Y(f.lat) - dot / 2, dot, dot); }
  if (where) { c.strokeStyle = RED; c.fillStyle = RED; c.lineWidth = 2; c.beginPath(); c.arc(X(where.lon), Y(where.lat), 8, 0, 7); c.stroke(); c.beginPath(); c.arc(X(where.lon), Y(where.lat), 2.5, 0, 7); c.fill(); }
}
function showPlace() {
  paintMap(); if (!forests) return; const own = local.filter(f => km(where, f) < 120), all = own.concat(near({ ...where, sp: $('kind').value }, forests, { k: 9999 })), s = all.slice().sort((a, b) => (a.d || km(where, a)) - (b.d || km(where, b)))[0];
  $('place').textContent = all.length ? where.name ? 'It grew in Rivera, Uruguay' : own.length ? own[0].name.endsWith('Rivera') ? 'Near our Rivera pines' : `Near your ${own[0].name}` : `Nearest forest is ${s.name}` : 'No measured forest within 600 km';
}
/* forests someone measured themselves, kept on this device and used like our own three records */
const KEEP = 'treestimony-own', rivera = 3, saveOwn = () => { try { localStorage.setItem(KEEP, JSON.stringify(local.slice(rivera))); } catch { /* private window */ } }, showOwn = () => { $('ownClear').hidden = local.length === rivera; $('result').hidden = true; if (where) showPlace(); else paintMap(); };
async function addOwn(f) {
  await heroReady; const say = t => { $('ownSay').textContent = t; }, sp = $('kind').value; if (!where) return say('Tap the map first, to show where they grew.'); if (!sp) return say('Choose the kind of tree first.');
  const list = measured(await f.text()), r = record(list, { name: f.name.replace(/\.\w+$/, ''), sp, lat: where.lat, lon: where.lon }); if (!r) return say(`That file has ${list.length} trees the app can use. It needs at least five, with years that overlap.`);
  local.push(r); saveOwn(); showOwn(); say(`Added ${r.trees} trees, ${r.from} to ${r.from + r.v.length - 1}. Logs from within 120 km are now compared with them.`);
}
$('ownFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) addOwn(f); };
$('ownClear').onclick = () => { local.length = rivera; saveOwn(); showOwn(); $('ownSay').textContent = 'Removed.'; };
heroReady.then(() => { try { local.push(...JSON.parse(localStorage.getItem(KEEP) || '[]')); showOwn(); } catch { /* nothing saved */ } });
/* the first tap zooms in, the second sets the place, so a finger can hit the right forest */
$('map').onclick = e => {
  const r = $('map').getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, one = v => Math.round(v * 10) / 10;
  if (!zoom) { zoom = { lon: x * 360 - 180, lat: 84 - y * 144 }; $('mapHint').textContent = 'Now tap the place.'; paintMap(); return; }
  $('result').hidden = true; where = { lon: one(zoom.lon + (x - .5) * 360 / ZOOM), lat: one(zoom.lat - (y - .5) * 144 / ZOOM) }; $('mapHint').textContent = 'Place set. Tap again to move it.'; ready.then(showPlace);
};
$('mapBack').onclick = () => { zoom = null; $('mapHint').textContent = MAPHINT; paintMap(); };
$('where').ontoggle = paintMap;
$('kind').onchange = () => { $('result').hidden = true; return where ? showPlace() : paintMap(); };
get('ref/land.json', 'json').then(l => { land = l; paintMap(); }); ready.then(() => where ? showPlace() : paintMap());

/* the tool starts with a real log in place, so it can be tried straight away */
const takeFirst = q => { if (!pic && !job) takePhoto(q.photo, { lat: q.lat, lon: q.lon, name: 'Sample log' }).then(() => { if (job === 1) hint('This is a sample log. Ask it, or choose your own photo.'); }); };

/* a magnifier over the photo, because the last rings are the thinnest */
$('stage').onpointermove = e => {
  const cv = $('photo'), L = $('lens'), b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (!pic || e.pointerType === 'touch' || x < 0 || y < 0 || x > b.width || y > b.height) { L.style.opacity = 0; return; }
  const c = L.getContext('2d'), z = 42 * cv.width / b.width; c.clearRect(0, 0, 380, 380); c.drawImage(cv, x / b.width * cv.width - z, y / b.height * cv.height - z, z * 2, z * 2, 0, 0, 380, 380); L.style.opacity = 1; L.style.transform = `translate(${x - 95}px,${y - 95}px)`;
};
$('stage').onpointerleave = () => { $('lens').style.opacity = 0; };
for (const t of [$('stage'), $('drop')]) { t.ondragover = e => { e.preventDefault(); $('stage').classList.add('over'); }; t.ondragleave = () => $('stage').classList.remove('over'); t.ondrop = e => { e.preventDefault(); $('stage').classList.remove('over'); ownPhoto(e.dataTransfer.files[0]); }; }
/* results count up the first time they are seen */
const countUp = b => { const t = b.textContent, n = t.match(/^[\d,]+/)[0], to = +n.replace(/,/g, ''), t0 = performance.now(); if (calm) return; const f = now => { const k = Math.min(1, (now - t0) / 1100), v = Math.round(to * (1 - (1 - k) ** 3)); b.textContent = v.toLocaleString('en') + t.slice(n.length); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.disconnect(); $('nums').querySelectorAll('b').forEach(countUp); } }), { threshold: .4 }); seen.observe($('nums'));

/* ---------- samples, numbers, limits, trace ---------- */
get('cases/samples.json', 'json').then(s => $('samples').replaceChildren(...s.map((q, i) => { const b = el('button', { type: 'button', title: 'Sample log ' + (i + 1), onclick: () => takePhoto(q.photo, { lat: q.lat, lon: q.lon, name: 'Sample log ' + (i + 1) }) }); b.append(el('img', { src: q.thumb, alt: 'Sample log ' + (i + 1), width: 92, height: 92 })); return b; })) || takeFirst(s[0]) || ($('all').onclick = async () => {
  $('all').disabled = true; for (const [i, q] of s.entries()) { busy = `Reading log ${i + 1} of ${s.length}.`; adding = i > 0; await takePhoto(q.photo, { lat: q.lat, lon: q.lon, name: 'Sample log ' + (i + 1) }); if (!i) await askMine(); } $('all').disabled = false; busy = '';
}));
get('results.json', 'json').then(r => {
  $('need').replaceChildren(...r.need.map(([t, v]) => { const b = el('i'); b.style.width = v + '%'; return el('p', {}, [el('span', { textContent: t }), el('span', { className: 'track' }, [b]), el('b', { textContent: v + '%' })]); }));
  $('tests').replaceChildren(...r.tests.map(t => el('li', { textContent: t }))); $('nums').replaceChildren(...r.nums.map(([b, t]) => el('p', {}, [el('b', { textContent: b }), t])));
  $('limits').replaceChildren(...r.limits.map(t => el('li', { textContent: t }))); $('src').replaceChildren(...r.sources.flatMap(([t, u]) => [u ? el('a', { href: u, textContent: t }) : t, ' ']));
});
let trace = null, claimAt = 0, dot = -1;
function drawTrace() {
  if (!trace) return; const t = trace.claims[claimAt], fill = s => s.replace('{alive}', last && last.best || heroAns && heroAns.best || '').replace('{rings}', reading ? reading.rings.length : hero ? hero.rings.length : '').replace('{refs}', last && last.refs ? last.refs.length : local ? local.length : '');
  const pick = i => { claimAt = i; dot = -1; drawTrace(); $('trace').querySelectorAll('.claims button')[i].focus(); };
  $('trace').replaceChildren(el('div', { className: 'claims', role: 'group' }, trace.claims.map((q, i) => { const b = el('button', { textContent: fill(q.says), onclick: () => pick(i) }); b.setAttribute('aria-pressed', i === claimAt); return b; })), el('div', { className: 'under' }, [el('div', {}, [el('canvas', { id: 'web', onclick: tapWeb }), el('p', { id: 'fall', className: 'fall' })]), el('ol', { className: 'chain' }, t.chain.map(q => el('li', {}, [el('b', { textContent: q.name }), el('span', { textContent: q.what }), ...(q.code ? [el('details', {}, [el('summary', { textContent: q.name === 'Its tests' ? 'See the test' : 'See the code' }), el('span', { className: 'at', textContent: q.where || '' }), el('pre', { textContent: q.code, tabIndex: 0 })])] : [])])))]));
  paintWeb(t.ids, true); fallText();
}
/* turns the map around: from one piece of code to every sentence that would fall with it */
function tapWeb(e) {
  const cv = $('web'), b = cv.getBoundingClientRect(), w = b.width, h = b.height, x = e.clientX - b.left, y = e.clientY - b.top; let d = 26; dot = -1;
  trace.map.nodes.forEach((n, i) => { const q = Math.hypot(24 + n.x * (w - 48) - x, 26 + n.y * (h - 52) - y); if (q < d) { d = q; dot = i; } }); paintWeb(dot < 0 ? trace.claims[claimAt].ids : [dot]); fallText();
}
function fallText() {
  const p = $('fall'); if (dot < 0) { p.textContent = 'Bigger dots hold up more of the result. Tap one to see what would fall if that code were wrong.'; return; }
  const n = trace.map.nodes[dot], c = trace.claims.filter(q => q.rests.includes(dot)); p.replaceChildren(el('b', { textContent: `${n.t} in ${n.f}. ` }), n.what ? n.what + ' ' : '', c.length ? `If it were wrong, ${c.length === trace.claims.length ? 'every sentence' : c.length === 1 ? 'one sentence' : c.length + ' sentences'} here would fall. ` + c.map(q => q.says.replace('{rings} rings found', 'How many rings there are').replace('fits {alive} best', 'fits one year best').replace('{refs}', 'nearby')).join('. ') + '.' : 'No sentence in the result rests on it.');
}
/* the whole project as Graphify sees it, with this claim's path lit up */
let drawing = 0;
function paintWeb(ids, grow) {
  cancelAnimationFrame(drawing); if (grow && !calm) { const t0 = performance.now(), f = now => { const k = Math.min(1, (now - t0) / 650); paintMapOfCode(ids, k * (ids.length - 1)); if (k < 1) drawing = requestAnimationFrame(f); }; drawing = requestAnimationFrame(f); } else paintMapOfCode(ids, ids.length);
}
function paintMapOfCode(ids, upTo) {
  const cv = $('web'); if (!cv) return; const r = devicePixelRatio || 1, w = cv.clientWidth, h = Math.max(320, Math.min(520, w * .72)), m = trace.map, c = cv.getContext('2d'), P = m.nodes.map(n => [24 + n.x * (w - 48), 26 + n.y * (h - 52)]);
  cv.width = w * r; cv.height = h * r; cv.style.height = h + 'px'; c.scale(r, r); const line = (a, b) => { c.beginPath(); c.moveTo(...P[a]); c.lineTo(...P[b]); c.stroke(); };
  c.strokeStyle = '#17231d30'; c.lineWidth = 1; for (const [a, b] of m.links) line(a, b); P.forEach((p, i) => { const n = trace.claims.filter(q => q.rests.includes(i)).length; c.fillStyle = n ? '#8a4f1f' : '#17231d55'; c.beginPath(); c.arc(...p, 3 + n * .9, 0, 7); c.fill(); });
  c.strokeStyle = c.fillStyle = '#b32a10'; c.lineWidth = 4; ids.slice(1).forEach((b, i) => { const k = Math.min(1, upTo - i); if (k <= 0) return; const p = P[ids[i]], q = P[b]; c.beginPath(); c.moveTo(...p); c.lineTo(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k); c.stroke(); }); c.font = '600 15px Instrument,sans-serif'; c.textBaseline = 'middle';
  const used = []; ids.forEach((i, at) => { if (at > upTo + .01) return; let [x, y] = P[i]; const dotY = y, t = m.nodes[i].t, q = c.measureText(t).width, left = x + q + 20 > w; c.fillStyle = '#b32a10'; c.beginPath(); c.arc(x, dotY, 8, 0, 7); c.fill(); const L = left ? x - q - 18 : x + 11; while (used.some(u => Math.abs(u[1] - y) < 23 && L < u[0] + u[2] && u[0] < L + q + 6)) y += 23; used.push([L, y, q + 6]); c.fillStyle = '#f1c987e8'; c.fillRect(left ? x - q - 18 : x + 11, y - 11, q + 6, 22); c.fillStyle = '#17231d'; c.fillText(t, left ? x - q - 15 : x + 14, y); });
}
get('trace.json', 'json').then(async t => { trace = t; await heroReady; drawTrace(); }).catch(() => { $('work').hidden = true; });
addEventListener('resize', () => { paintMap(); paintSlide(+$('slide').value); if (trace) paintWeb(dot < 0 ? trace.claims[claimAt].ids : [dot]); });
paintPhoto(); hint('Your photo will show here.');
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
self.Treestimony = { askRings, widthsOf, ready, heroReady, get state() { return { last, reading, spot, pic, where, heroAns }; }, takePhoto, askMine, sheet };
