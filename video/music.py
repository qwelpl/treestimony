"""Background music made in code, so there is no licence question. One continuous piece that never repeats a bar:
soft held chords, a plucked line that gets busier towards the results, and a slow tune. music.py OUT.wav SECONDS"""
import sys, wave, numpy as np
SR = 44100; LEN = float(sys.argv[2]); n = int(LEN * SR); out = np.zeros((n, 2)); r = np.random.default_rng(12)
BEAT = 60 / 84; BAR = 4 * BEAT
# G major, warm. Root, then three upper notes.
CH = dict(G=[43, 59, 62, 67], Em=[40, 59, 64, 67], C=[36, 60, 64, 67], D=[38, 57, 62, 66], Am=[45, 60, 64, 69], Bm=[47, 59, 62, 66], Cadd=[36, 62, 64, 67], G7=[43, 59, 62, 66], F=[41, 57, 60, 65])
WALK = "Em C G D Em Am C D G Bm C D Em C Am D G G7 C D Em Bm C G Am C D D G Em C D Bm Em C Am G D Em C Cadd G Am D C D G Cadd G C D G Em C G D G C G G".split()
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
energy = lambda s: np.interp(s / LEN, [0, .05, .09, .28, .36, .6, .82, .93, 1], [.15, .2, .45, .4, .7, .8, 1, .6, .2])
def put(s, w, amp, pan=0.):
    a = int(s * SR); w = w[:max(0, n - a)]; out[a:a + len(w), 0] += amp * w * (1 - pan) ** .5; out[a:a + len(w), 1] += amp * w * (1 + pan) ** .5
def pad(s, d, f, amp, pan):
    t = np.arange(int((d + 2.5) * SR)) / SR; w = sum(np.sin(2 * np.pi * f * (1 + e) * t + p) + .25 * np.sin(4 * np.pi * f * (1 + e) * t) for e, p in ((-.003, 0), (.003, 1.3))) / 2
    put(s, w * np.minimum(1, t / 1.2) * np.where(t < d, 1, np.cos(np.clip((t - d) / 2.5, 0, 1) * np.pi / 2) ** 2), amp, pan)
def pluck(s, m, amp, pan, d=1.4):
    t = np.arange(int(d * SR)) / SR; f = hz(m); w = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (3.2 + 2.6 * k)) / k for k in (1, 2, 3, 4)); put(s, w * np.minimum(1, t / .004), amp, pan)
bar = 0; last = 74
while bar * BAR < LEN:
    s = bar * BAR; c = CH[WALK[bar % len(WALK)]]; e = energy(s)
    for i, m in enumerate(c[1:]): pad(s, BAR, hz(m), .035, (-.5, .1, .5)[i])
    pad(s, BAR, hz(c[0]), .06, 0)
    if e > .3:
        pluck(s, c[0] + 12, .12 * e, 0, 2)
        if e > .6: pluck(s + 2.5 * BEAT, c[0] + 12, .08 * e, 0, 1.5)
    for k in range(8):  # fresh pattern in each bar
        if r.random() < (.25 + .65 * e) * (1 if k % 2 == 0 else .8): pluck(s + k * BEAT / 2 + r.normal(0, .004), c[1 + r.integers(3)] + 12 * r.integers(0, 2), .05 + .05 * e, r.uniform(-.6, .6))
    if s > 8 and s < LEN - 8:
        for b in (0, 1.5, 3) if r.random() < .5 else (0, 2):
            opts = [m + o for m in c[1:] for o in (0, 12) if 66 <= m + o <= 83]; last = min(opts, key=lambda m: abs(m - last) + r.uniform(0, 5)); pluck(s + b * BEAT, last, .075 + .05 * e, .15, 2.4)
    bar += 1
wet = np.zeros_like(out)  # a little room
for d, g in ((.031, .3), (.047, .26), (.083, .2), (.127, .15), (.19, .1), (.29, .06)): k = int(d * SR); wet[k:] += g * out[:-k, ::-1]
out = out + .7 * wet; t = np.arange(n) / SR; out *= (np.minimum(1, t / 1.5) * np.clip((LEN - t) / 4, 0, 1))[:, None]; out = np.tanh(out * 1.3); out *= .6 / np.abs(out).max()
with wave.open(sys.argv[1], "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype("<i2").tobytes())
