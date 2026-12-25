"""brabbel_pack.py <Ordner aus brabbel.py>: an Pausen und Lautstärketälern in Wortgruppen schneiden, js/voice/brabbel.js schreiben"""
import base64, json, os, re, subprocess, sys
import numpy as np, soundfile as sf
D = sys.argv[1]; A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); X = json.load(open(D + '/texte.json')); O = {}; ges = 0
# Zieltonhöhe in Hz (Median): etwas über natürlichen Stimmen, aber noch erwachsen
ZIEL = {'m_jung': 205, 'm_mitte': 158, 'm_tief': 122, 'm_nase': 195, 'w_jung': 255, 'w_mitte': 222, 'w_alt': 235, 'w_schrill': 275}
def grundton(x, sr):
    k = sr // 12000; y = x[:len(x) // k * k].reshape(-1, k).mean(1); fs = sr / k; P = []
    for i in range(0, len(y) - 600, 240):
        w = y[i:i + 600] * np.hanning(600)
        if (w ** 2).mean() < 2e-4: continue
        c = np.fft.irfft(np.abs(np.fft.rfft(w, 2048)) ** 2)[:600]; j = c[24:190].argmax() + 24
        if c[j] > .45 * c[0]: P.append(fs / j)
    return float(np.median(P))
def tiefer(x, sr, q):
    """Tonhöhe um q ändern, Klangfarbe (Formanten) nur um q^0,4, Tempo bleibt"""
    a = q ** .4; b = q ** .6; sf.write('/dev/shm/brab_a.wav', x, sr); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/dev/shm/brab_a.wav', '-af', f'asetrate={round(sr * a)},aresample={sr},rubberband=pitch={b}:tempo={1 / a}:formant=preserved:pitchq=quality', '/dev/shm/brab_b.wav'], check=True); return sf.read('/dev/shm/brab_b.wav')
def huelle(x, sr, h): n = len(x) // h; return 10 * np.log10((x[:n * h].reshape(n, h) ** 2).mean(1) + 1e-9)
for n, t in X.items():
    x, sr = sf.read(f'{D}/{n}.wav'); x = x if x.ndim == 1 else x.mean(1); tq = ZIEL[n] / grundton(x, sr); x, sr = tiefer(x, sr, tq); h = sr // 200; e = huelle(x, sr, h); e = np.convolve(e, np.ones(5) / 5, 'same'); ref = np.percentile(e, 90); laut = e > ref - 32; enden = re.findall(r'[.?!]', t)
    # Sprechabschnitte zwischen Pausen; so viele längste Pausen wie Satzenden
    J = np.flatnonzero(np.diff(np.r_[0, laut.astype(int), 0])).reshape(-1, 2); J = [list(j) for j in J if j[1] - j[0] > 8]; pausen = [(J[i + 1][0] - J[i][1], i) for i in range(len(J) - 1)]
    ende = {i for _, i in sorted(pausen, reverse=True)[:len(enden) - 1]}; satz = 0; C = []
    for i, (a, b) in enumerate(J):
        ist = i in ende or i == len(J) - 1; T = [a]
        # lange Abschnitte im tiefsten Tal teilen: 0,28 bis 0,95 s
        while b - T[-1] > 190:
            p = T[-1] + 60; q = min(T[-1] + 180, b - 55); k = p + int(np.argmin(e[p:q])); T.append(k)
        T.append(b)
        for k in range(len(T) - 1): C.append([T[k], T[k + 1], enden[min(satz, len(enden) - 1)] if ist and k == len(T) - 2 else ''])
        satz += ist
    L = []
    for a, b, z in C:
        if b - a < 24: continue
        y = x[max(0, a * h - h * 2):b * h + h * (12 if z else 3)].copy(); f = min(len(y) // 6, int(sr * .012)); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); r = np.sqrt((y[np.abs(y) > .01] ** 2).mean()); y *= .13 / r; y = np.tanh(y * 1.1) / 1.1
        sf.write('/dev/shm/brab.wav', y, sr); m = subprocess.run(['ffmpeg', '-v', 'error', '-i', '/dev/shm/brab.wav', '-af', 'highpass=f=70', '-ac', '1', '-ar', '24000', '-b:a', '40k', '-map_metadata', '-1', '-id3v2_version', '0', '-f', 'mp3', '-'], capture_output=True, check=True).stdout
        L.append({'e': z, 's': round(len(y) / sr, 3), 'd': base64.b64encode(m).decode()}); ges += len(m)
    O[n] = L; print(n, 'Tonhöhe mal', round(tq, 2), 'jetzt', round(grundton(x, sr)), 'Hz', round(len(x) / sr, 1), 's', len(L), 'Stücke', {k: sum(q['e'] == k for q in L) for k in ('', '.', '?', '!')}, 'Dauer', min(q['s'] for q in L), max(q['s'] for q in L), 'Sätze', satz, '/', len(enden))
open(A + '/js/voice/brabbel.js', 'w').write('/* Kauderwelsch der Figuren, erzeugt mit voice/brabbel.py und brabbel_pack.py (Qwen3-TTS, Apache 2.0). e Satzende, s Dauer, d MP3 */\n(globalThis.KFZ = globalThis.KFZ || {}).BRABBEL = ' + json.dumps(O, ensure_ascii=False, separators=(',', ':')) + ';\n'); print(ges // 1024, 'KB')
