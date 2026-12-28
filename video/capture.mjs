/* Takes the pictures of the real app used in the video. Serve web/ first. Usage: node video/capture.mjs http://127.0.0.1:8099/ */
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright-core'), OUT = new URL('assets/', import.meta.url).pathname;
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }), p = await b.newPage({ viewport: { width: 1100, height: 953 }, deviceScaleFactor: 1.4, reducedMotion: 'reduce' });
await p.goto(process.argv[2]); await p.evaluate(() => Treestimony.heroReady); await p.addStyleTag({ content: '.stage{position:static!important}#tested,#work,footer{display:none}.yours{padding-bottom:900px}' });
const at = async (sel, off, n) => { await p.evaluate(([s, o]) => scrollTo(0, document.querySelector(s).getBoundingClientRect().top + scrollY - o), [sel, off]); await p.waitForTimeout(250); await p.screenshot({ path: OUT + n + '.png' }); };
await at('#yours', -60, 'app1'); await p.locator('#samples button').nth(0).click(); await p.waitForFunction(() => /red mark/.test(document.getElementById('hint').textContent)); await at('#yours', -60, 'app2');
await p.click('#go'); await p.waitForSelector('#result:not([hidden])'); await at('#stage', 90, 'app3'); await at('#result', 250, 'app4'); 
fs.writeFileSync(OUT + 'sheet.png', Buffer.from((await p.evaluate(async () => (await Treestimony.sheet()).toDataURL('image/png'))).split(',')[1], 'base64'));
const thumbs = JSON.parse(fs.readFileSync(new URL('../web/cases/samples.json', import.meta.url))).map(q => q.thumb); await p.click('#all'); await p.waitForFunction(() => document.querySelectorAll('.pile figure').length === 4 && !document.getElementById('all').disabled);
const r = await p.evaluate(() => ({ best: Treestimony.state.last.best, own: [...document.querySelectorAll('.pile figcaption')].map(e => +e.textContent) })); fs.writeFileSync(new URL('load.json', import.meta.url), JSON.stringify({ best: r.best, logs: r.own.map((best, i) => ({ best, thumb: thumbs[i] })) })); console.log(JSON.stringify(r)); await at('#result', 60, 'load'); await b.close();
