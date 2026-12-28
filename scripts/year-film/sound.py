"""The sound of one year in one minute. No music: each month as it sounds, heard faintly through its door before you
are in it, and one temple bell on the blank paper, for the old year.
Usage: python sound.py <timeline.json> <folder of recordings> <out.wav>   (needs numpy, scipy and ffmpeg)

The recordings are field recordings from freesound.org, all Creative Commons 0:
  lake-edge 326097 (kvgarlic), distant-birds 267491 (snudio_records), wind-leaves 460114 (nickmaysoundmusic),
  light-rain 451152 (kyles), twilight-insects 407624 (aryanotstark), forest-deep 240588 (blaukreuz).
Everything else is made here: the bell, the snow wind, the river, the stone, the steps, the wings.
"""
import json, subprocess, sys
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
from scipy.io import wavfile

line, sounds, out = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
SR, T = 48000, line['seconds']
N, TAIL = SR * T, SR * 12
rng = np.random.default_rng(1827)
now = np.arange(N) / SR
db = lambda v: 10 ** (v / 20)
ease = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))
band = lambda x, lo, hi, order=2: sosfilt(butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x, axis=0)
low = lambda x, f, order=2: sosfilt(butter(order, f, 'lowpass', fs=SR, output='sos'), x, axis=0)
high = lambda x, f, order=2: sosfilt(butter(order, f, 'highpass', fs=SR, output='sos'), x, axis=0)
curve = lambda name, key: np.interp(now, np.arange(len(line[key][name])) / line['rate'], line[key][name])


def recording(name, start, keep=None):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{sounds}/{name}.m4a', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2)[int(start * SR):].astype(np.float64)
    return x if keep is None else x[:int(keep * SR)]


def level(x, to):
    """To the same loudness as the others, by its ordinary moments and not its loudest."""
    x = high(x, 60)
    frames = x[:len(x) // 4800 * 4800].reshape(-1, 4800, x.shape[1])
    return x * db(to) / (np.percentile(np.sqrt((frames ** 2).mean((1, 2))), 60) + 1e-9)


def wave(n, slow=0.35, floor=0.35):
    """Wind never blows evenly."""
    k = max(4, int(n / SR / slow))
    return floor + (1 - floor) * np.interp(np.arange(n), np.linspace(0, n, k), ease(0, 1, rng.random(k)))


def wind(n, lo, hi, slow):
    a, both = rng.standard_normal((n, 2)), rng.standard_normal((n, 1))
    return band(0.6 * a + 0.6 * both, lo, hi) * np.stack([wave(n, slow), wave(n, slow)], 1)


mix = np.zeros((N + TAIL, 2))
wet = np.zeros((N + TAIL, 2))


def bed(month, x, gain=0.0, leave=(0.42, 0.92), door=0.03):
    """A month's own sound: muffled while it is behind its door, open once you are in it, and gone as the next one nears."""
    s, deep = curve(month, 'near'), curve(month, 'deep')
    far = np.clip(np.log(np.maximum(s, 1e-6) / door) / np.log(1 / door), 0, 1)
    here = np.where(s >= 1, 1 - ease(*leave, deep), far ** 1.9)
    clear = np.where(s >= 1, 1.0, ease(0.45, 1.0, far))[:, None]
    first = np.argmax(here > 0.001)
    if month == 'rosa':
        first = 0
    y = np.zeros((N, 2)); m = min(len(x), N - first); y[first:first + m] = x[:m]
    mix[:N] += (y * clear + low(y, 520) * 1.5 * (1 - clear)) * (here * db(gain))[:, None]


def drop(t, x, gain=0.0, pan=0.0, echo=0.25):
    """One small sound at one moment."""
    i = int(t * SR); x = x if x.ndim == 2 else np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1) * 1.2
    if i < 0 or i + len(x) > len(mix):
        return
    mix[i:i + len(x)] += x * db(gain); wet[i:i + len(x)] += x * db(gain) * echo


def bell(f0=131.0, seconds=11.5):
    """A big bronze bell struck with a log: every tone is two, a little apart, so it breathes as it fades."""
    n = int(seconds * SR); t = np.arange(n) / SR; x = np.zeros((n, 2))
    for ratio, loud, ring, beat in [(1, 1, 9.0, 0.7), (1.98, 0.62, 5.2, 0.9), (2.44, 0.4, 3.8, 1.3), (3.02, 0.3, 2.8, 1.1), (3.96, 0.2, 1.9, 1.7), (5.1, 0.12, 1.2, 2.1), (6.6, 0.07, 0.7, 2.9), (8.9, 0.04, 0.35, 0)]:
        f = f0 * ratio
        for side in (0, 1):
            ph = rng.random(2) * 6.28
            x[:, side] += loud * np.exp(-t / ring * 2.2) * (0.62 * np.sin(2 * np.pi * f * t + ph[0]) + 0.38 * np.sin(2 * np.pi * (f + beat) * t + ph[1]))
    x *= (1 - np.exp(-t / 0.004))[:, None]
    knock = low(rng.standard_normal((n, 1)), 420) * np.exp(-t / 0.022)[:, None] * 2.2
    return (x + knock) * np.minimum(1, (seconds - t) / 2.5)[:, None] * 0.2


def bubble(f, ring, rise=0.35):
    t = np.arange(int(ring * 6 * SR)) / SR
    return np.sin(2 * np.pi * f * (t + rise * t * t / (2 * ring * 4))) * np.exp(-t / ring) * np.minimum(1, t / 0.0012)


def river(seconds):
    n = int(seconds * SR); x = np.zeros((n + SR, 2))
    for _ in range(int(150 * seconds)):
        f = 380 * 2 ** (rng.random() ** 1.3 * 2.9); b = bubble(f, 0.004 + 9 / f * rng.random()) * (420 / f) ** 0.7 * rng.random() ** 2
        i, p = rng.integers(n), rng.random(); x[i:i + len(b), 0] += b * np.sqrt(1 - p); x[i:i + len(b), 1] += b * np.sqrt(p)
    return x[:n] * 0.8 + wind(n, 450, 2600, 0.5) * 0.1


def wings(seconds, birds=70):
    n = int(seconds * SR); t = np.arange(n) / SR; x = np.zeros((n, 2))
    air = band(rng.standard_normal((n, 6)), 500, 3600)
    for i in range(birds):
        beat = np.clip(np.sin(2 * np.pi * (7.5 + 4 * rng.random()) * t + rng.random() * 6.28), 0, 1) ** 3
        near = np.exp(-((t - rng.random() * seconds) / (0.35 + 0.5 * rng.random())) ** 2); p = np.clip(rng.random() + (rng.random() - 0.5) * 0.8 * t / seconds, 0, 1)
        y = air[:, i % 6] * beat * near * (0.3 + rng.random()); x[:, 0] += y * np.sqrt(1 - p); x[:, 1] += y * np.sqrt(p)
    return x


def puff(seconds, lo, hi, shape=2.0):
    n = int(seconds * SR); u = np.arange(n) / n
    return band(rng.standard_normal(n), lo, hi) * (np.sin(np.pi * u ** 0.6) ** shape)


def crunch():
    n = int(0.16 * SR); t = np.arange(n) / SR; grains = np.zeros(n)
    for _ in range(26):
        i = int(rng.random() ** 1.5 * 0.1 * SR); grains[i:i + 180] += rng.standard_normal(180) * np.hanning(180) * rng.random()
    return band(grains, 700, 5200) * np.exp(-t / 0.06) + low(rng.standard_normal(n), 180) * np.exp(-t / 0.03) * 0.7


def tap():
    t = np.arange(int(0.22 * SR)) / SR
    return (np.sin(2 * np.pi * 1240 * t) * np.exp(-t / 0.018) + 0.6 * np.sin(2 * np.pi * 2130 * t) * np.exp(-t / 0.010) + 0.8 * np.sin(2 * np.pi * 310 * t) * np.exp(-t / 0.03)) * np.minimum(1, t / 0.0008)


at = line['arrive']
# The old year is rung out.
drop(0.12, bell(), -7.0, echo=0.5)
bed('rosa', level(wind(N, 170, 900, 0.9) + 0.05 * wind(N, 2200, 5200, 0.7), -29), -1, door=0.34) # nothing is heard on the blank paper
bed('ben', level(recording('lake-edge', 8), -27), 5)
bed('sarah', level(river(14), -27))
leaves = lambda start: high(recording('wind-leaves', start), 260, 4) # there is a town behind these leaves
bed('john', level(recording('distant-birds', 6), -28), -4)
bed('john', level(leaves(30), -36))
bed('tomas', level(wind(N, 260, 1150, 1.3), -30), 2)
bed('maya', level(recording('lake-edge', 45), -31), 4)
bed('maya', level(recording('distant-birds', 30, 25), -36))
bed('priya', level(recording('light-rain', 4), -25))
bed('daniel', level(recording('twilight-insects', 40), -28))
bed('amara', level(recording('forest-deep', 12), -28), leave=(0.6, 0.97))
bed('grace', level(leaves(70), -34))
bed('elijah', level(high(leaves(12), 350)[:100 * SR] + 0.5 * wind(int(100 * SR), 1800, 6500, 0.45), -26))
bed('walter', level(wind(N, 160, 620, 1.6), -36), leave=(0.18, 0.44))

# Ice knocks against ice.
for _ in range(9):
    f = 2300 + 2600 * rng.random(); t = np.arange(int(0.25 * SR)) / SR
    drop(at['sarah'] - 0.9 + 3 * rng.random(), (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.53 * t)) * np.exp(-t / 0.035) * np.minimum(1, t / 0.0006), -33, rng.random() * 1.2 - 0.6, 0.5)
# The stone: six times, each hop shorter and quieter than the last. The same seconds as in js/year-air.js.
for i, t in enumerate([0.02, 0.52, 0.97, 1.37, 1.72, 2.02]):
    k = 1 - i * 0.12; b = bubble(520 + 75 * i, 0.045 * k, 0.8); b[:len(b) // 3] += band(rng.standard_normal(len(b) // 3), 1500, 6000) * np.exp(-np.arange(len(b) // 3) / SR / 0.012) * 0.35
    drop(at['maya'] + t, b * k, -14, -0.3 + i * 0.1, 0.35)
# Feet in the snow, in the grass, and a staff on the steps.
for i, (month, t) in enumerate(line['steps']):
    fade = 1 - 0.55 * max(0, (t - at[month]) / 5)
    if month == 'rosa':
        drop(t, crunch() * fade, -17, 0.15, 0.1)
    if month == 'john':
        drop(t, puff(0.2, 900, 4200) * fade, -27, -0.2, 0.1)
    if month == 'amara' and i % 2:
        drop(t, tap() * fade, -24, 0.05, 0.6)
# The gates go by overhead.
for t in line['gates']:
    drop(t - 0.5, puff(1.0, 90, 420, 3), -15, 0, 0.2)
# Through the flock.
w = wings(3.6); drop(at['grace'] + 0.75, w * (np.sin(np.pi * np.arange(len(w)) / len(w)) ** 1.4)[:, None], -13, echo=0.15)
# Snow slips from the pine.
drop(at['walter'] - 0.4, puff(1.3, 500, 3800, 2.5), -30, -0.3, 0.3)

# A little of a valley around everything small.
n = int(2.6 * SR); room = low(rng.standard_normal((n, 2)), 5200) * np.exp(-np.arange(n) / SR / 0.55)[:, None]; room /= np.sqrt((room ** 2).sum(0))
mix += np.stack([fftconvolve(wet[:, c], room[:, c])[:len(mix)] for c in (0, 1)], 1) * 0.8
# What rings past the end is heard over the beginning, so the minute has no seam.
mix[:TAIL] += mix[N:N + TAIL]; mix = high(mix[:N], 45)
# The months at an easy listening level, and what is louder than them rounded off.
usual = np.percentile(np.sqrt((mix.reshape(-1, SR // 10, 2) ** 2).mean((1, 2))), 60)
mix = np.tanh(mix * db(-21) / usual / 0.8) * 0.8
wavfile.write(out, SR, (mix * 32767).astype(np.int16))
for m, t in sorted(at.items(), key=lambda q: q[1]):
    a = mix[int((t - 0.3) * SR):int((t + 1.6) * SR)]; print(f'{m} {20 * np.log10(np.sqrt((a ** 2).mean()) + 1e-9):.1f} dB', end='  ')
print(f'\nblank {20 * np.log10(np.sqrt((mix[-int(0.9 * SR):] ** 2).mean()) + 1e-9):.1f} dB, seam {np.abs(mix[0] - mix[-1]).max():.4f}')
