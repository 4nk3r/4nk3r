"""Aufnahmen in drehzahlfeste Schichten zerlegen: Zuendfrequenz verfolgen, auf konstante Drehzahl entzerren, an Arbeitsspielen ausrichten."""
import numpy as np, soundfile as sf, json, sys
from scipy.signal import resample_poly, butter, sosfiltfilt, medfilt
FS = 24000
def load(i, ch=None):
    x, sr = sf.read(f'w/{i}.wav'); x = x if x.ndim == 1 else (x.mean(1) if ch is None else x[:, ch])
    from math import gcd; g = gcd(sr, FS); return resample_poly(x, FS // g, sr // g)
def track(x, f0, f1, hop=0.01, win=0.16, H=6, slope=0.05, up=False):
    """Grundfrequenz ueber harmonische Summe und stetigen Pfad"""
    n = int(win * FS); N = 1 << 14; h = int(hop * FS); fr = np.arange(f0, f1, 0.25); P = []
    for a in range(0, len(x) - n, h):
        X = np.log(np.abs(np.fft.rfft(x[a:a + n] * np.hanning(n), N)) + 1e-4); s = np.zeros(len(fr)); k = np.arange(1, H + 1)
        for q in k: s += np.interp(fr * q, np.arange(len(X)) * FS / N, X) - 0.5 * (np.interp(fr * (q - 0.5), np.arange(len(X)) * FS / N, X) + np.interp(fr * (q + 0.5), np.arange(len(X)) * FS / N, X))
        P.append(s)
    P = np.array(P); m = len(fr); r = max(2, int(slope * fr.mean() / 0.25)); C = P[0].copy(); B = []
    for p in P[1:]:
        best = np.full(m, -1e9); arg = np.zeros(m, int)
        for d in range(0 if up else -r, r + 1):
            c = np.full(m, -1e9); c[max(0, d):m + min(0, d)] = C[max(0, -d):m - max(0, d)] - 0.6 * abs(d) / r; u = c > best; best[u] = c[u]; arg[u] = -d
        B.append(arg); C = best + p
    j = int(C.argmax()); path = [j]
    for a in B[::-1]: j = min(m - 1, max(0, j + a[j])); path.append(j)
    return np.arange(len(path)) * hop + win / 2, fr[np.array(path[::-1])]
def phase(x, t, f, k=1):
    """Phase der k-ten Zuendharmonischen verfeinern"""
    T = np.arange(len(x)) / FS; F = np.interp(T, t, f); ph = 2 * np.pi * np.cumsum(F) / FS
    for bw in (3.0, 5.0, 7.0):
        z = x * np.exp(-1j * k * ph); s = butter(2, bw / (FS / 2), output='sos'); z = sosfiltfilt(s, z.real) + 1j * sosfiltfilt(s, z.imag); ph = ph + np.unwrap(np.angle(z)) / k
        ph = np.maximum.accumulate(ph)
    return ph
def layer(i, t0, t1, f0, f1, ch=None, cyl=4, k=1, hp=25, name='', full=None):
    x = load(i, ch); x = sosfiltfilt(butter(2, hp / (FS / 2), 'high', output='sos'), x); pad = 0.25; a = max(0, int((t0 - pad) * FS)); b = min(len(x), int((t1 + pad) * FS)); y = x[a:b]
    t, f = track(y, f0, f1) if full is None else (full[0] - a / FS, full[1]); ph = phase(y, t, f, k) / 2 / np.pi; o = int((t0 * FS) - a); e = len(y) - int(b - t1 * FS); p = ph[max(0, o):e]; f_m = (p[-1] - p[0]) / (len(p) / FS)
    first = int(np.ceil(p[0])); n = (int(np.floor(p[-1])) - first) // cyl; spc = round(FS * cyl / f_m); q = first + np.arange(n * spc) * cyl / spc; idx = np.interp(q, ph, np.arange(len(ph))); z = np.interp(idx, np.arange(len(y)), y)
    env = np.sqrt(np.convolve(z ** 2, np.ones(2 * spc) / (2 * spc), 'same')) + 1e-6; z = z * (np.median(env) / env) ** 0.8; z = z / np.sqrt((z ** 2).mean()) * 0.16
    S = z[:n * spc].reshape(n, cyl, -1) if spc % cyl == 0 else z[:n * (spc - spc % cyl)].reshape(n, -1)
    print(f'{name:10s} {i} f {f_m:6.1f} Hz (Spur {f.min():.0f}..{f.max():.0f}) = {f_m * 120 / cyl:5.0f} 1/min, {n} Spiele, {len(z) / FS:.2f} s, Spitze {np.abs(z).max():.2f}', flush=True)
    return dict(f=round(float(f_m), 2), cyc=n, spc=spc, z=z.astype('float32'))
