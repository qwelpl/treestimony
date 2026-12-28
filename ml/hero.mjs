/* Reads the first log in a real browser with the shipped reader and stores the rings the
   opening animation draws. Usage: node ml/hero.mjs http://127.0.0.1:8099/ */
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright-core'), OUT = new URL('../web/cases/hero.json', import.meta.url);
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }), p = await b.newPage(); await p.goto(process.argv[2]);
const j = await p.evaluate(async () => { const T = Treestimony; await T.ready; await T.takePhoto('cases/hero.jpg', { lat: -31.2, lon: -55.8 }); await T.askMine(); const { reading: r, pic } = T.state, k = 1200 / pic.width; return { cx: +(r.cx * k).toFixed(1), cy: +(r.cy * k).toFixed(1), rings: r.rings.map(q => ({ mean: +(q.mean * k).toFixed(3), r: Array.from(q.r, v => +(v * k).toFixed(1)) })) }; });
fs.writeFileSync(OUT, JSON.stringify(j)); console.log(j.rings.length, 'rings'); await b.close();
