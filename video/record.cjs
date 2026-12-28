// Steps through the video and pipes the frames to ffmpeg. node record.cjs OUT.mp4 MUSIC.wav [fps]   or   node record.cjs stills DIR t1 t2 ...
const { chromium } = require('playwright-core'), { spawn } = require('child_process'), fs = require('fs')
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] })
  const open = async () => { const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.2 }); p.on('pageerror', e => { console.error(e); process.exit(1) }); await p.addInitScript(`window.DATA=${fs.readFileSync(__dirname + "/data.json")}`); await p.goto('file://' + __dirname + '/index.html'); await p.waitForFunction(() => window.LEN && [...document.images].every(i => i.complete)); await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())])); return p }
  const shot = async (p, t) => { await p.evaluate(t => draw(t), t); return p.screenshot({ type: 'jpeg', quality: 93 }) }
  if (process.argv[2] === 'stills') { const p = await open(); for (const t of process.argv.slice(4)) fs.writeFileSync(`${process.argv[3]}/${t}.jpg`, await shot(p, +t)); console.log(await p.evaluate(() => [LEN, STARTS])); await b.close(); return }
  const fps = +(process.argv[4] || 30), P = await Promise.all([1, 2, 3, 4].map(open)), n = Math.round(await P[0].evaluate(() => LEN) * fps), done = {}; let next = 0, out = 0, wake = null
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', fps, '-c:v', 'mjpeg', '-i', '-', '-i', process.argv[3], '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', process.argv[2]], { stdio: ['pipe', 'inherit', 'inherit'] })
  const flush = async () => { while (done[out]) { const d = done[out]; delete done[out++]; if (!ff.stdin.write(d)) await new Promise(r => ff.stdin.once('drain', r)) } }
  let lock = Promise.resolve(); await Promise.all(P.map(async p => { while (next < n) { const i = next++; done[i] = await shot(p, i / fps); lock = lock.then(flush); if (i % 600 === 0) console.log(i, n) } })); await lock; await flush(); ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close()
})()
