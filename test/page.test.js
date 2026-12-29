/* Drives the real page in Chrome. Skipped when no Chrome or playwright-core is installed. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const ROOT = new URL('../web/', import.meta.url).pathname, CHROME = process.env.CHROME || '/usr/bin/google-chrome';
let chromium = null; try { ({ chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright-core')); } catch { /* not installed */ }
const skip = !chromium || !fs.existsSync(CHROME), T = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', wasm: 'application/wasm', webp: 'image/webp', jpg: 'image/jpeg' };
let srv, b, url; const bad = [];
const open = async (o = {}) => { const p = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', ...o }); p.on('pageerror', e => bad.push(e.message)); await p.goto(url); await p.evaluate(() => Treestimony.heroReady); return p; };
before(async () => { if (skip) return; srv = http.createServer((q, s) => { const f = ROOT + (q.url.split('?')[0].slice(1) || 'index.html'); if (!fs.existsSync(f)) { s.writeHead(404).end(); return; } s.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }); await new Promise(r => srv.listen(0, r)); url = `http://127.0.0.1:${srv.address().port}/`; b = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] }); });
after(async () => { if (skip) return; await b.close(); srv.close(); assert.deepEqual(bad, []); });

test('the first log gives its answer in one tap', { skip }, async () => {
  const p = await open(); await p.click('#ask'); await p.waitForSelector('#stamp:not([hidden])'); assert.match(await p.textContent('#h'), /last ring says 2023/); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
});
test('the stored rings of the first log are what the reader finds now', { skip }, async () => {
  const p = await open(), r = await p.evaluate(async () => { const T = Treestimony; await T.takePhoto('cases/hero.jpg', { lat: -31.2, lon: -55.8 }); await T.askMine(); return [T.state.reading.rings.length, T.state.last.best, T.state.last.says, (await (await fetch('cases/hero.json')).json()).rings.length]; });
  assert.equal(r[0], r[3]); assert.equal(r[1], 2023); assert.equal(r[2], 'against');
});
test('the slider starts on the papers year and locks in at the right one', { skip }, async () => {
  const p = await open(); assert.match(await p.textContent('#match'), /don't match|not the whole/); await p.locator('#slide').fill('2023'); assert.match(await p.textContent('#match'), /locks in at 2023/);
});
test('the tool starts with a sample, and your own photo needs a place first', { skip }, async () => {
  const p = await open(); await p.waitForFunction(() => /sample log/.test(document.getElementById('hint').textContent)); await p.locator('#file').setInputFiles(ROOT + 'cases/log-1.jpg'); await p.waitForFunction(() => /red mark/.test(document.getElementById('hint').textContent)); await p.click('#go'); assert.match(await p.textContent('#place'), /Tap the map/);
});
test('four logs asked as one load give the true year and not a year too late', { skip }, async () => {
  const p = await open(); await p.waitForFunction(() => /sample log/.test(document.getElementById('hint').textContent)); await p.click('#all'); await p.waitForFunction(() => document.querySelectorAll('.pile figure').length === 4);
  assert.match(await p.textContent('#result h3'), /These trees were still growing after 2019$/); assert.match(await p.textContent('#result'), /last ring fits 2023 best/); await p.fill('#claim', '2022'); await p.click('#go'); await p.waitForSelector('#result:not([hidden])'); assert.doesNotMatch(await p.textContent('#result h3'), /still growing/); await p.fill('#claim', '2023'); await p.click('#go'); await p.waitForFunction(() => !/still growing/.test(document.querySelector('#result h3').textContent));
});
test('a file that is not a photo is refused kindly', { skip }, async () => {
  const p = await open(); await p.locator('#file').setInputFiles({ name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('no') }); await p.waitForFunction(() => /couldn't be opened/.test(document.getElementById('hint').textContent));
});
test('an honest date is not called false, and the middle of the sea has no forests', { skip }, async () => {
  const p = await open(), r = await p.evaluate(async () => { const T = Treestimony, at = { lat: -31.2, lon: -55.8 }; document.getElementById('claim').value = 2023; await T.takePhoto('cases/hero.jpg', at); document.getElementById('claim').value = 2023; await T.askMine(); const a = T.state.last.says; return [a, T.askRings(Array(60).fill(1).map((_, i) => 1 + i % 3), { lat: 0, lon: -30, sp: '' }, 2000, { fromCentre: true }).none]; });
  assert.notEqual(r[0], 'against'); assert.equal(r[1], 'far');
});
test('moving the centre throws the old answer away', { skip }, async () => {
  const p = await open(); await p.locator('#samples button').first().click(); await p.waitForFunction(() => /red mark/.test(document.getElementById('hint').textContent)); await p.click('#go'); await p.waitForSelector('#result:not([hidden])'); await p.click('#photo', { position: { x: 150, y: 150 } }); assert.equal(await p.isVisible('#result'), false);
});
test('the evidence sheet is a full picture', { skip }, async () => {
  const p = await open(), n = await p.evaluate(async () => { const T = Treestimony; await T.takePhoto('cases/hero.jpg', { lat: -31.2, lon: -55.8 }); await T.askMine(); const c = await T.sheet(); return [c.width, c.height]; }); assert.equal(n[0], 1240); assert.ok(n[1] > 1300 && n[1] <= 1754, String(n[1]));
});
test('tapping code on the map names the sentences that rest on it', { skip }, async () => {
  const p = await open(); await p.waitForSelector('#web'); const at = await p.evaluate(async () => { const t = await (await fetch('trace.json')).json(), n = t.map.nodes.find(q => q.t === 'verdict()'), b = document.getElementById('web').getBoundingClientRect(); return { x: 24 + n.x * (b.width - 48), y: 26 + n.y * (b.height - 52) }; });
  await p.locator('#web').click({ position: at }); assert.match(await p.textContent('#fall'), /verdict\(\) in web\/date\.js.*would fall/);
});
test('every claim can be followed to code, a test and data', { skip }, async () => {
  const p = await open(); await p.waitForSelector('.claims button'); for (let i = 0; i < 4; i++) { await p.locator('.claims button').nth(i).click(); assert.ok(await p.locator('.chain li').count() >= 4); assert.match(await p.textContent('.chain'), /test\.js/); }
});
test('the same photo cannot count twice in a load', { skip }, async () => {
  const p = await open(), n = await p.evaluate(async () => { const T = Treestimony, at = { lat: -31.2, lon: -55.8 }; await T.takePhoto('cases/hero.jpg', at); await T.askMine(); [...document.querySelectorAll('#result button')].find(b => /Add a log/.test(b.textContent)).click(); await T.takePhoto('cases/hero.jpg', at); return [document.getElementById('hint').textContent, T.state.last]; });
  assert.match(n[0], /already in the load/); assert.equal(n[1], null);
});
test('the three harder sample logs do not call an honest year false', { skip }, async () => {
  const p = await open(), says = await p.evaluate(async () => { const T = Treestimony, at = { lat: -31.2, lon: -55.8 }, year = document.getElementById('claim'), go = async y => { year.value = y; await T.askMine(); return T.state.last.says; }; for (const i of [1, 2, 3]) { if (i > 1) [...document.querySelectorAll('#result button')].find(b => /Add a log/.test(b.textContent)).click(); await T.takePhoto(`cases/log-${i}.jpg`, at); await T.askMine(); } return [T.state.last.load, await go(2023), await go(2019)]; });
  assert.deepEqual([says[0], says[1] === 'against', says[2]], [3, false, 'against']);
});
test('an answer goes away when the place, the kind of tree or the year changes', { skip }, async () => {
  const p = await open(), n = await p.evaluate(async () => { const T = Treestimony, $ = i => document.getElementById(i), out = [], go = async () => { await T.askMine(); return !$('result').hidden; }; await T.takePhoto('cases/hero.jpg', { lat: -31.2, lon: -55.8 }); out.push(await go()); $('kind').dispatchEvent(new Event('change')); out.push($('result').hidden); out.push(await go()); $('claim').value = 2018; $('claim').dispatchEvent(new Event('input')); out.push($('result').hidden); out.push(await go()); $('where').open = true; $('map').click(); $('map').click(); out.push($('result').hidden); return out; });
  assert.deepEqual(n, [true, true, true, true, true, true]);
});
test('the sheet of a load marks the late rings on every log', { skip }, async () => {
  const p = await open(), red = await p.evaluate(async () => { const T = Treestimony, at = { lat: -31.2, lon: -55.8 }; await T.takePhoto('cases/hero.jpg', at); await T.askMine(); [...document.querySelectorAll('#result button')].find(b => /Add a log/.test(b.textContent)).click(); await T.takePhoto('cases/log-3.jpg', at); const c = await T.sheet(), g = c.getContext('2d'), n = [0, 0]; for (const i of [0, 1]) { const d = g.getImageData(75 + i * 524, 250, 500, 500).data; for (let j = 0; j < d.length; j += 4) if (d[j] > 240 && d[j + 1] < 110 && d[j + 2] < 90) n[i]++; } return n; });
  assert.ok(red.every(n => n > 1500), String(red));
});
test('a file that would not open leaves nothing to ask about', { skip }, async () => {
  const p = await open(), n = await p.evaluate(async () => { const T = Treestimony, at = { lat: -31.2, lon: -55.8 }; await T.takePhoto('cases/hero.jpg', at); await T.askMine(); await T.takePhoto(new File(['no'], 'a.heic')); await T.askMine(); return [document.getElementById('hint').textContent, document.getElementById('result').hidden, T.state.pic]; });
  assert.match(n[0], /Choose a photo first/); assert.equal(n[1], true); assert.equal(n[2], null);
});
test('near the pine records an unknown kind of tree is asked about, not judged', { skip }, async () => {
  const p = await open(), n = await p.evaluate(async () => { const T = Treestimony; await T.takePhoto('cases/hero.jpg', { lat: -31.2, lon: -55.8 }); document.getElementById('kind').value = ''; await T.askMine(); return [T.state.last.none, document.querySelector('#result h3').textContent]; }); assert.deepEqual(n, ['kind', 'What kind of tree is it?']);
});
test('two taps on the map set a place to within 60 km on a phone', { skip }, async () => {
  const p = await open(), at = await p.evaluate(async () => { const T = Treestimony, $ = i => document.getElementById(i), m = $('map'); await T.ready; $('where').open = true; await new Promise(r => setTimeout(r, 300)); const tap = (x, y) => { const r = m.getBoundingClientRect(); m.dispatchEvent(new MouseEvent('click', { clientX: Math.round(r.left + x * r.width) + 6, clientY: Math.round(r.top + y * r.height) + 6, bubbles: true })); }, r = m.getBoundingClientRect(); tap((-55.7 + 180) / 360, (84 + 31.2) / 144); const cx = (Math.round(r.left + (-55.7 + 180) / 360 * r.width) + 6 - r.left) / r.width * 360 - 180, cy = 84 - (Math.round(r.top + (84 + 31.2) / 144 * r.height) + 6 - r.top) / r.height * 144; const x = (-55.7 - cx) / 360 * 9 + .5, y = (cy + 31.2) / 144 * 9 + .5; m.dispatchEvent(new MouseEvent('click', { clientX: Math.round(r.left + x * r.width), clientY: Math.round(r.top + y * r.height), bubbles: true })); await new Promise(r => setTimeout(r, 100)); return T.state.where; });
  assert.ok(Math.abs(at.lat + 31.2) < .5 && Math.abs(at.lon + 55.7) < .5, JSON.stringify(at));
});

test('trees someone measured are kept on the device and used near where they grew', { skip }, async () => {
  const p = await open(); await p.evaluate(async () => { const T = Treestimony, $ = i => document.getElementById(i); await T.takePhoto('cases/hero.jpg', { lat: 50.2, lon: 5.1 }); $('where').open = true; document.querySelector('.own').open = true; $('kind').value = 'PS'; });
  await p.locator('#ownFile').setInputFiles(ROOT + 'cases/stand.csv'); await p.waitForFunction(() => /Added 10 trees/.test(document.getElementById('ownSay').textContent)); await p.reload(); await p.evaluate(() => Treestimony.heroReady); await p.waitForFunction(() => !document.getElementById('ownClear').hidden);
  assert.equal(await p.evaluate(() => { const w = Array.from({ length: 40 }, (_, i) => 1 + i % 3); return Treestimony.askRings(w, { lat: 50.2, lon: 5.1, sp: 'PS' }, 2010, {}).refs[0].name; }), 'stand');
});
