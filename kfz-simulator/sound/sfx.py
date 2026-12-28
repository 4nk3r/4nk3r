"""Geraeusche ausser Motor: Abschnitte echter Aufnahmen (FSD50K/Freesound, CC0 und CC BY) schneiden, Schleifen nahtlos machen, als MP3 packen.
Aufruf: sfx.py <ordner mit <id>.wav> <frei.json> <ausgabe wav> [projekt]    frei.json: Titel, Urheber, Lizenz je Nummer"""
import sys, os, json, base64, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, resample_poly, medfilt
SRC, META, OUT = sys.argv[1:4]; FS = 44100; rng = np.random.default_rng(3); os.makedirs(OUT, exist_ok=True)
def ld(i, a=0, b=None):
    x, sr = sf.read(f'{SRC}/{i}.wav'); x = x if x.ndim == 1 else x.mean(1); return x[int(a * sr):int(b * sr) if b else None]
def flt(x, lo=0, hi=0):
    if lo: x = sosfiltfilt(butter(2, lo / (FS / 2), 'high', output='sos'), x)
    if hi: x = sosfiltfilt(butter(2, hi / (FS / 2), output='sos'), x)
    return x
def denoise(x, n):
    """Grundrauschen aus einem ruhigen Stueck n=(a,b) der Aufnahme spektral abziehen"""
    N = 1024; h = 256; w = np.hanning(N); f = lambda y: np.array([np.fft.rfft(y[k:k + N] * w) for k in range(0, len(y) - N, h)]); q = np.abs(f(n)).mean(0) * 1.6; p = np.concatenate([np.zeros(N), x, np.zeros(N)]); X = f(p); m = np.abs(X); G = np.maximum(0.06, 1 - (q / (m + 1e-9)) ** 1.5); y = np.zeros(len(p)); s = np.zeros(len(p)) + 1e-6
    for k, Y in enumerate(X * G): y[k * h:k * h + N] += np.fft.irfft(Y) * w; s[k * h:k * h + N] += w * w
    return (y / s)[N:N + len(x)]
def shot(x, vor=0.004, aus=0.06, pk=0.9):
    a, b = int(vor * FS), int(aus * FS); x = x - x.mean(); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b) ** 1.5; return x / np.abs(x).max() * pk
def loop(x, sec, rms=0.12, xf=0.5):
    """periodisch: Ende weich in den Anfang; davor und dahinter periodisch verlaengert, damit der MP3-Versatz nicht hoerbar ist"""
    n, k = int(sec * FS), int(xf * FS); y = x[:n].copy(); t = np.linspace(0, 1, k); y[:k] = y[:k] * np.sqrt(t) + x[n:n + k] * np.sqrt(1 - t); y = y / np.sqrt((y ** 2).mean()) * rms; p = int(.1 * FS); return np.concatenate([y[-p:], y, y[:p]])
def textur(x, sec, rms=0.12, lo=30, hi=9000, glatt=31):
    """Rauschen mit dem gemessenen, von Toenen befreiten Spektrum der Aufnahme: Abrollen ohne Motor"""
    N = 4096; h = N // 4; w = np.hanning(N); M = [np.abs(np.fft.rfft(x[k:k + N] * w)) for k in range(0, len(x) - N, h)]; m = np.median(M, 0); m = medfilt(m, glatt); m = np.convolve(np.pad(m, 6, 'edge'), np.ones(13) / 13, 'valid'); e = np.array([q.sum() for q in M]); e = np.convolve(e / e.mean(), np.ones(5) / 5, 'same'); n = int(sec * FS) // h * h; y = np.zeros(n + N)
    for j, k in enumerate(range(0, n, h)): Y = m * rng.rayleigh(.8, len(m)) * np.exp(2j * np.pi * rng.random(len(m))) * np.clip(e[(j * 3) % len(e)], .75, 1.35); y[k:k + N] += np.fft.irfft(Y) * w
    y[:N] += y[n:n + N]; y = np.tile(y[:n], 3); y = flt(y, lo, hi)[n:2 * n]; y = y / np.sqrt((y ** 2).mean()) * rms; p = int(.1 * FS); return np.concatenate([y[-p:], y, y[:p]])
def onset(x, a, b, vor=.006): s = x[int(a * FS):int(b * FS)]; e = np.abs(s); j = int(np.argmax(e > .25 * e.max())); return int(a * FS) + max(0, j - int(vor * FS))
def von(i, a, b, dauer, **k): x = ld(i); o = onset(x, a, b); return shot(x[o:o + int(dauer * FS)], **k)
S, Q = {}, {}
def add(n, x, *ids): S[n] = x; Q[n] = [str(i) for i in ids]
# Fahrzeug
add('tuer_auf', shot(ld(147244, 3.0, 3.75)), 147244); add('tuer_zu', von(147244, 4.4, 4.9, .7), 147244); add('tuer_innen', von(128187, 5.9, 6.3, .8), 128187); add('zentral', shot(ld(35108, .05, .87)), 35108); add('schluessel', shot(ld(425652, 0, 1.55)), 425652); add('gurt', shot(ld(315735, .6, 2.9)), 315735)
add('handbremse', shot(denoise(ld(200974, .24, 1.0), ld(200974, 1.02, 1.2))), 200974); add('handbremse_los', shot(ld(316884, 8.4, 9.25)), 316884); add('haube_auf', shot(ld(86233, .68, 2.0)), 86233); add('haube_zu', shot(ld(379377, .78, 1.5)), 379377)
x = ld(249645); t = [onset(x, a, a + .5) for a in (3.2, 3.95, 4.7)]; add('relais', shot(flt(x, 150)[t[0]:t[0] + int(.09 * FS)], .001, .03), 249645)
y = ld(249646); add('blinker', shot(y[int(3.3 * FS):int(8.0 * FS)], .01, .05), 249646)
add('geblaese', loop(ld(431817, 8, 16), 6), 431817); add('luefter', loop(flt(ld(14118, 3.9, 5.9), 40), 1.4, xf=.4), 14118); add('luefter_an', shot(ld(14118, 1.5, 4.6), .05, .3, .5), 14118)
# Fahrt
add('rollen', textur(ld(404975, 13, 24), 5), 404975); add('rollen_stadt', textur(ld(176639, 6, 20), 5, hi=6000), 176639); add('kies', loop(ld(97605, 16, 22), 4.5), 97605); add('stoss', von(404975, 6.6, 7.2, .4), 404975); add('stoss2', von(404975, 11.2, 11.7, .35), 404975)
add('bremse', loop(ld(425861, 6.1, 7.95), 1.3, xf=.45), 425861); add('reifen', loop(ld(71739, 6, 9.2), 2.5), 71739); add('quietsch', shot(ld(217542, .3, 1.75), .01, .3), 217542); add('schleifen', loop(ld(391752, 2.98, 4.2), .8, xf=.35), 391752)
add('knacken', shot(flt(ld(67605, 0, .19), 200, 6000), .001, .05), 67605); add('schlag', shot(flt(ld(414848, .02, .7), 35, 2200), .002, .25), 414848)
# Werkstatt
add('ratsche', shot(ld(386206, .08, 1.05)), 386206); add('ratsche4', shot(denoise(ld(386205, 1.55, 3.95), ld(386205, 5.6, 5.95))), 386205); add('schlagschrauber', shot(ld(184895, 1.58, 2.25)), 184895); add('schlagschrauber5', shot(ld(184895, 2.45, 5.5)), 184895); add('buehne', shot(ld(118719, 0, 2.0), .03, .4), 118719)
p, q = ld(414763, .145, .3), ld(337363, 0, .15); k = np.zeros(max(len(p), len(q)) + 1500); k[:len(p)] += p / np.abs(p).max(); k[:len(q)] += q / np.abs(q).max() * .7; add('knack', shot(k, .0005, .06), 414763, 337363); add('metall', von(337353, 0, .1, .45), 337353)
add('stecker_an', shot(ld(265755, .4, .529), .002, .02), 265755); z = ld(131218); add('stecker_ab', shot(z[onset(z, 7.7, 8.4):][:int(.16 * FS)], .001, .05), 131218); w = flt(ld(412546), 500); o = onset(w, 1.1, 1.4, .002); add('dreh', shot(w[o:o + int(.08 * FS)], .001, .03), 412546); w = flt(ld(431840), 220); o = onset(w, .3, .6, .002); add('tipp', shot(w[o:o + int(.1 * FS)], .001, .05), 431840)
add('werkzeug', shot(ld(160076, .1, 1.3)), 160076); add('gluckern', shot(ld(106098, .1, 5.0), .01, .3), 106098); add('papier', shot(ld(426224, 1.1, 3.05), .01, .1), 426224); add('schrauben', shot(ld(81098, .04, 1.4), .01, .1), 81098); add('servo', shot(denoise(ld(18725, .08, .98), ld(18725, .0, .09))), 18725)
add('piep', shot(denoise(ld(136694, .012, .16), ld(136694, .22, .33)), .002, .04, .6), 136694); add('stift', shot(ld(257807, .2, 2.7)), 257807); add('funke', shot(ld(396240, .74, 1.12), .001, .08), 396240); add('freiton', shot(ld(266891), .01, .02, .5), 266891)
add('luft', loop(ld(211096, .2, 4.9), 4), 211096); add('druck_ab', shot(ld(390188, 5.6, 9.2), .002, .9), 390188); add('messpumpe', loop(ld(426818, 2, 7.4), 4.5), 426818); add('rollenstand', loop(ld(386132, 1.0, 2.95), 1.5, xf=.4), 386132); add('halle', loop(flt(ld(266626, 0, 13.6), 60), 12.4, xf=1.1), 266626)
# Stadt
add('hupe', shot(ld(164626, .8, 1.45), .003, .25), 164626); add('regen', loop(ld(369492, 1, 13.5), 11, xf=1), 369492); add('stadt', loop(flt(ld(176652, 13, 25.5), 50), 10.5, xf=1.5), 176652)
for n, x in S.items(): sf.write(f'{OUT}/{n}.wav', np.clip(x, -1, 1), FS)
print(len(S), 'Geraeusche,', round(sum(map(len, S.values())) / FS, 1), 's')
# Zutaten der Motorrechnung (js/sound.js): 24 kHz, mu-law
def mu(z): z = np.clip(z, -1, 1); m = np.sign(z) * np.log1p(255 * np.abs(z)) / np.log(256); return base64.b64encode(np.round((m + 1) * 127.5).astype('uint8').tobytes()).decode()
def kern(x, sec, xf=.3): y = loop(resample_poly(x, 80, 147), sec * 24000 / FS, .2, xf * 24000 / FS); p = int(.1 * FS); return mu(y[p:-p])
AIR = {'pu': kern(flt(ld(394731, 2, 6), 90, 5000), 2.4), 'zi': kern(flt(ld(415287, 1.2, 5.6), 700), 2.4), 'ai': kern(ld(431817, 8, 13), 2.4), 'ma': kern(flt(ld(81098, .25, 1.05), 150), .5, .2)}
for n, i in (('pu', 394731), ('zi', 415287), ('ai', 431817), ('ma', 81098)): Q['motor_' + n] = [str(i)]
if len(sys.argv) > 4:
    root = sys.argv[4]; M = json.load(open(META)); L = ['geblaese', 'luefter', 'rollen', 'rollen_stadt', 'kies', 'bremse', 'reifen', 'schleifen', 'luft', 'messpumpe', 'rollenstand', 'halle', 'regen', 'stadt']; D = {}
    for n, x in S.items(): br = '48k' if n in L else '64k'; D[n] = base64.b64encode(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{OUT}/{n}.wav', '-ac', '1', '-ar', '44100', '-b:a', br, '-map_metadata', '-1', '-f', 'mp3', '-'], capture_output=True, check=True).stdout).decode()
    J = {n: round((len(S[n]) - 2 * int(.1 * FS)) / FS, 5) for n in L}; ids = sorted({i for q in Q.values() for i in q}); SRCS = [dict(t=M[i][2].strip()[:70], by=M[i][4], lic='CC0 1.0' if M[i][3] == '0' else 'CC BY 3.0', u=f'https://freesound.org/s/{i}/', use=', '.join(n for n in Q if i in Q[n])) for i in ids]
    open(root + '/js/sfx_daten.js', 'w').write('/* erzeugt von sound/sfx.py: echte Aufnahmen (Freesound über FSD50K, CC0 und CC BY), MP3 Base64 */\nKFZ.SFXDATA = {\n' + ',\n'.join(f'{n}:"{d}"' for n, d in D.items()) + '\n};\n'); SRCS.insert(0, dict(t="car_engine_won't start.wav", by='KRAFTWERK2K1', lic='CC0 1.0', u='https://freesound.org/s/32416/', use='Anlassen')); from bankdatei import setze; setze(root + '/js/sounds.js', AIR); open(root + '/js/sfx_quellen.js', 'w').write('/* erzeugt von sound/sfx.py */\nglobalThis.KFZ.SFXLOOP = ' + json.dumps(J) + ';\nglobalThis.KFZ.SFXQ = [\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in SRCS) + '\n];\n'); print(sum(map(len, D.values())) // 1024, 'KB')
