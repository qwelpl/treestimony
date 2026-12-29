"""The piano piece in the video, written for it and played on recordings of a real grand piano.
Each part starts with a scene. python video/music.py music.wav SAMPLES
SAMPLES holds v4, v7, v10 and v13, unpacked from the npm packages @audio-samples/piano-velocity4 and so on,
which are the Salamander Grand Piano by Alexander Holm (CC BY 3.0)."""
import glob, os, re, subprocess, sys
import numpy as np
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt
from fractions import Fraction

OUT, DIR, SR, LEN = sys.argv[1], sys.argv[2], 48000, 178.9
rng = np.random.default_rng(12)
N = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
midi = lambda s: N[s[0]] + (s[1] == '#') - (s[1] == 'b') + 12 * (int(s[-1]) + 1)

# ---------- the score. A bar is chord | melody, and a melody note is name:eighths ----------
INTRO = ['Am | E5:6 D5:2', 'F | C5:8', 'C/E | G4:4 C5:2 D5:2', 'G | B4:6 r:2', 'Am | E5:4 A5:3 G5:1', 'Dm7 | F5:4 E5:2 D5:2', 'Fmaj7 | A5:3 G5:1 E5:4', 'Gsus | D5:4 G5:4']
TITLE = ['F | A4:1 C5:1 G5:3 F5:1 E5:1 D5:1', 'C | E5:8']
VERSE = ['Am | E4:3 A4:1 B4:1 C5:3', 'F | A4:5 r:1 A4:1 B4:1', 'C | C5:3 B4:1 G4:4', 'G | D5:3 C5:1 B4:2 G4:2', 'Am | A4:3 C5:1 E5:3 D5:1', 'F | C5:5 A4:1 C5:2', 'Dm7 | D5:3 C5:1 A4:2 F4:2', 'G | G4:4 A4:2 B4:2',
         'Am7 | C5:1 E5:5 D5:1 C5:1', 'Fmaj7 | D5:3 C5:1 A4:4', 'C/E | G4:1 C5:1 E5:3 G5:1 E5:2', 'G | D5:6 r:2', 'F | A4:2 C5:2 F5:3 E5:1', 'G | D5:3 B4:1 D5:3 E5:1', 'Am | E5:4 r:1 C5:1 D5:1 E5:1', 'G/B | D5:4 G4:1 A4:1 B4:1 C5:1']
CHORUS = ['Fmaj7 | A4:1 C5:1 E5:3 D5:1 C5:1 D5:1', 'G | D5:3 B4:1 G4:2 D5:1 E5:1', 'Em7 | G5:3 E5:1 D5:1 E5:1 B4:2', 'Am | C5:5 A4:1 C5:1 D5:1', 'Dm7 | F5:3 E5:1 D5:1 C5:1 A4:2', 'G | B4:2 D5:2 G5:3 F5:1']
C1END = ['C | E5:5 D5:1 C5:1 G4:1', 'E7/G# | D5:4 B4:2 E4:2']
LOADS = ['Am | C5:2 A4:1 E5:3 r:2', 'Em7 | B4:2 G4:1 D5:3 r:2', 'Fmaj7 | A4:2 C5:1 G5:3 E5:2', 'C | E5:4 D5:2 C5:2', 'Dm7 | D5:1 F5:3 E5:2 D5:2', 'Gsus | C5:4 D5:2 B4:2']
BUILD = ['F | A4:3 C5:1 F5:4', 'G | B4:3 D5:1 G5:4', 'Am | C5:3 E5:1 A5:3 G5:1', 'G/B | G5:3 D5:1 B4:1 C5:1 D5:1 G4:1']
C2END = ['C | E5:3 G5:1 C6:3 B5:1', 'Am | A5:4 E5:2 C5:2']
ALERCE = ['Am | E4:5 A4:1 C5:2', 'Fmaj7 | A4:6 E4:2', 'C/G | G4:3 C5:1 E5:4', 'Asus2 | r:2 E5:1 A4:1 B4:1 C#5:1 D5:1 E5:1']  # leans on the A that leads to D
FINAL = CHORUS  # a whole step higher
OUTRO = ['C | E5:5 D5:1 C5:2', 'Fm6 | D5:4 C5:4', 'Cadd9 | G4:3 C5:1 D5:1 G5:3', 'Cend | C6:8']
#        bars, start, end, touch at the start and end, left hand, right hand, steps up
PARTS = [(INTRO, 0, 21.93, .36, .56, 'slow', 'one', 0), (TITLE, 21.93, 27.43, .52, .5, 'flow', 'two', 0), (VERSE, 27.43, 67.47, .36, .6, 'flow', 'one', 0),
         (CHORUS + C1END, 67.47, 89.69, .66, .62, 'wide', 'two', 0), (LOADS, 89.69, 105.15, .38, .46, 'light', 'one', 0), (BUILD, 105.15, 115.54, .5, .7, 'flow', 'two', 0),
         (CHORUS + C2END, 115.54, 136.32, .74, .66, 'wide', 'oct', 0), (ALERCE, 136.32, 149.05, .36, .66, 'bare', 'one', 0), (FINAL, 149.05, 165.85, .76, .84, 'roll', 'oct', 2), (OUTRO, 165.85, 177.2, .6, .24, 'slow', 'one', 2)]
KIND = {'': [0, 4, 7], 'm': [0, 3, 7], 'm7': [0, 3, 7, 10], 'maj7': [0, 4, 7, 11], '7': [0, 4, 7, 10], 'sus': [0, 5, 7], 'sus2': [0, 2, 7], 'm6': [0, 3, 7, 9], 'add9': [0, 4, 7, 14], 'end': [0, 4, 7]}

def chord(name):
    name, _, low = name.partition('/'); m = re.match(r'([A-G][#b]?)(.*)', name); at = lambda s: (N[s[0]] + (s[1:] == '#') - (s[1:] == 'b')) % 12
    root = at(m[1]); return root, KIND[m[2]], at(low) if low else root

notes = []  # start, end of the key, end of the pedal, pitch, touch
for bars, a, b, t0, t1, left, right, step in PARTS:
    n = len(bars); slow = np.array([1.0] * n)
    if bars is OUTRO: slow = np.array([1, 1.06, 1.2, 1.35])       # slows down to the end
    elif bars is ALERCE: slow = np.array([1, 1, 1, 1.08])
    edge = a + np.r_[0, np.cumsum(slow / slow.sum())] * (b - a)
    for i, bar in enumerate(bars):
        name, mel = [q.strip() for q in bar.split('|')]; root, kind, low = chord(name); s, e = edge[i], edge[i + 1]; E8 = (e - s) / 8; last = bars is OUTRO and i == n - 1
        lift = LEN if last else e + .04; v = t0 + (t1 - t0) * i / max(1, n - 1); put = lambda at, d, p, q, tune=False: notes.append((max(0, s + at * E8 + rng.normal(0, .007)), s + (at + d) * E8 if last else min(e, s + (at + d) * E8), lift, p + step, float(np.clip(q + rng.normal(0, .025), .08, 1)), tune))
        bass = 36 + low if low < 9 else 24 + low; tone = lambda k: 48 + root - (12 if root > 6 else 0) + (kind * 3)[k] + 12 * (k // len(kind)); three = len(kind)
        # left hand
        if last:
            for k, p in enumerate([24, 36, 43, 52, 55, 60, 64, 67]): put(k * .22, 8, p, .3 - .01 * k)
        elif left == 'slow':
            put(0, 8, bass, v); [put(k, 8 - k, p, v * .72) for k, p in zip([1, 2, 3, 5], [bass + 7 if low == root else bass + 12, tone(0) + 12 if tone(0) <= bass else tone(0), tone(1), tone(2)])]
        elif left == 'bare':
            put(0, 8, bass, v * 1.1); put(0, 8, bass - 12, v * .9); put(4, 4, tone(2), v * .6); put(5, 3, tone(1), v * .55)
        elif left == 'light':
            put(0, 3, bass + 12, v); [put(k, 1.5, tone(1 + j % 3), v * .66) for j, k in enumerate([1, 2, 3, 4, 5, 6, 7])]
        elif left == 'flow':
            for k, j in enumerate([None, 0, 1, 2, three, 2, 1, 2]): p = bass if j is None else tone(j); put(k, 8 - k, p, v * (1 if k == 0 else .8 if k == 4 else .66))
        elif left == 'wide':
            put(0, 8, bass, v); put(0, 8, bass - 12, v * .86); [put(k, 8 - k, tone(j), v * (.74 if k == 4 else .62)) for k, j in zip([1, 2, 3, 4, 5, 6, 7], [0, 2, three, three + 1, three, 2, 0])]
            put(4, 4, bass, v * .7)
        elif left == 'roll':
            put(0, 8, bass, v); put(0, 8, bass - 12, v * .92); put(4, 4, bass, v * .8); put(4, 4, bass - 12, v * .62)
            for k, j in enumerate([0, 1, 2, three, three + 1, three, 2, 1] * 2):
                if k % 8: put(k / 2, 4, tone(j), v * (.6 if k % 4 else .7))
        # right hand, the tune sings over the rest
        at, tones = 0, [(root + q) % 12 for q in kind]
        for w in mel.split():
            p, d = w.split(':'); d = float(d)
            if p != 'r':
                m = midi(p); strong = 1.12 if at in (0, 4) or d >= 3 else 1.0; q = min(1, (v * .92 + .12) * strong); put(at, d, m, q, True)
                if right == 'oct' and d >= 1: put(at, d, m - 12, q * .72)
                if right != 'one' and (d >= 3 or at == 0) or last:   # a chord note or two just under the tune
                    under = [x for x in range(m - 10, m - 2) if x % 12 in tones][-(2 if right == 'oct' or d >= 3 else 1):]; [put(at, d, x, q * .6) for x in under]
            at += d
        assert at == 8, bar

# ---------- the piano ----------
layer, cache = [(4, .0), (7, .38), (10, .6), (13, .8)], {}
def sample(vel, p):
    if (vel, p) not in cache:
        have = {midi(re.match(r'([A-G]#?\d)v', os.path.basename(f))[1]): f for f in glob.glob(f'{DIR}/v{vel}/**/*.ogg', recursive=True)}; k = min(have, key=lambda q: abs(q - p))
        x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', have[k], '-t', '14', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, 'f4').reshape(-1, 2)
        lead = np.argmax(np.abs(x).max(1) > .02 * np.abs(x).max()); x = x[max(0, lead - 60):]
        if k != p: r = Fraction(2 ** ((k - p) / 12)).limit_denominator(200); x = resample_poly(x, r.numerator, r.denominator, axis=0)
        cache[vel, p] = x / np.abs(x[:SR]).max()
    return cache[vel, p]
mix = np.zeros((int(LEN * SR) + SR, 2))
for s, e, lift, p, q, tune in notes:
    x = sample([v for v, m in layer if q >= m][-1], p); stop = max(e, min(lift, e + 1.6)); hold = int((stop - s) * SR); fade = int(.32 * SR); y = x[:hold + fade].copy()
    k = len(y) - hold
    if k > 0: y[hold:] *= (np.cos(np.linspace(0, np.pi, k)) * .5 + .5)[:, None]
    y[:48] *= np.linspace(0, 1, 48)[:, None]; i = int(s * SR); y = y[:len(mix) - i]; mix[i:i + len(y)] += y * (.12 + .88 * q ** 1.15) * (1.3 if tune else 1)
# the room
n = int(2.4 * SR); t = np.arange(n) / SR; ir = rng.normal(size=(n, 2)) * np.exp(-t / .42)[:, None]; ir = sosfilt(butter(2, [180, 4200], 'band', fs=SR, output='sos'), ir, axis=0); ir[:int(.018 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
wet = np.stack([fftconvolve(mix[:, c], ir[:, c])[:len(mix)] for c in (0, 1)], 1); mix = mix + .24 * wet
mix = sosfilt(butter(2, 32, 'high', fs=SR, output='sos'), mix, axis=0)[:int(LEN * SR)]
f = int(1.6 * SR); mix[-f:] *= (np.cos(np.linspace(0, np.pi, f)) * .5 + .5)[:, None]
mix /= np.abs(mix).max(); mix = np.tanh(1.5 * mix); mix *= .86 / np.abs(mix).max()
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', OUT], input=mix.astype('<f4').tobytes(), check=True)
print(len(notes), 'notes')
