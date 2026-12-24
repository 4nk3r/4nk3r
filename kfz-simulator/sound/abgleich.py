"""Motorklang mit echten Aufnahmen vergleichen: Bandpegel in dB und Anteil der Ordnungen zwischen den Zündordnungen.
Aufruf: python3 sound/abgleich.py <Ordner mit WAV> <Ordner mit Modelltönen> (float32, 48 kHz, Name fahrzeug_drehzahl.raw). Die Aufnahmen dienen nur zum Messen und liegen nicht im Paket.
Freesound über FSD50K: 157142 cr4sht3st (CC0), 370277 biholao (CC0), 51834 timdrussell (CC BY 3.0), 401552 und 401555 GiocoSound (CC0), 112076 cheesepuff (CC0)"""
import sys, numpy as np, soundfile as sf
BD = [(20, 80), (80, 160), (160, 320), (320, 640), (640, 1280), (1280, 2560), (2560, 5120), (5120, 11500)]
# Aufnahme, von, bis in s, Drehzahl aus dem Abstand der halben Ordnungen, Zylinder, Modellton
R = [('157142', .1, 3.7, None, 8, 'phoenix_700'), ('370277', 2, 2.8, 850, 8, 'phoenix_850'), ('370277', 10.5, 10.8, 4287, 8, 'phoenix_4287'), ('370277', 12.5, 12.8, 5211, 8, 'phoenix_5211'), ('51834', 0, 10, 751, 6, 'dafcf_750'), ('401552', 0, 3, 837, 4, 'sprinter_837'), ('401555', 0, 2.8, 2008, 4, 'sprinter_2008'), ('112076', 0, .9, 1451, 12, 'saba_1451')]
def baender(x, fs): A = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2; f = np.fft.rfftfreq(len(x), 1 / fs); return [10 * np.log10(A[(f >= a) & (f < b)].sum() / A.sum() + 1e-9) for a, b in BD]
def zwischen(x, fs, rpm, cyl):
    n = 1 << 19; A = np.abs(np.fft.rfft(x * np.hanning(len(x)), n)); f = np.fft.rfftfreq(n, 1 / fs); g = rpm / 120; v = np.array([A[(f > k * g * .99 - 1) & (f < k * g * 1.01 + 1)].max() ** 2 for k in range(1, 33)]); z = np.arange(1, 33) % cyl == 0; return 10 * np.log10(v[~z].sum() / v[z].sum())
for i, a, b, rpm, cyl, m in R:
    x, sr = sf.read(f'{sys.argv[1]}/{i}.wav'); x = x.mean(1) if x.ndim > 1 else x; x = x[int(a * sr):int(b * sr)]; y = np.fromfile(f'{sys.argv[2]}/{m}.raw', '<f4')[96000:]
    for n, z, fs, r in (('Aufnahme', x, sr, rpm), ('Modell', y, 48000, float(m.split('_')[1]))): print(m.ljust(14), n.ljust(8), ' '.join('%4.0f' % v for v in baender(z, fs)), '| zwischen den Zündordnungen', '%.0f dB' % zwischen(z, fs, r, cyl) if r else '-')
