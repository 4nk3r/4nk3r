from prep import *
import pickle, base64, json
B = pickle.load(open('bank.pkl', 'rb'))
# Anlassen: Takt aus der Huellkurve
x = load(32416); a, b = 1.2, 8.4; y = sosfiltfilt(butter(2, 90 / (FS / 2), 'high', output='sos'), x)[int(a * FS):int(b * FS)]
e = np.sqrt(np.maximum(1e-9, sosfiltfilt(butter(2, 25 / (FS / 2), output='sos'), y ** 2))); e = np.log(e + 1e-4); e -= e.mean(); f = 9.5
ph = 2 * np.pi * f * np.arange(len(y)) / FS
for bw in (0.6, 1.0, 1.5):
    z = e * np.exp(-1j * ph); s = butter(2, bw / (FS / 2), output='sos'); z = sosfiltfilt(s, z.real) + 1j * sosfiltfilt(s, z.imag); ph = np.maximum.accumulate(ph + np.unwrap(np.angle(z)))
ph /= 2 * np.pi; fm = (ph[-1] - ph[0]) / (len(y) / FS); n = int((np.floor(ph[-1]) - np.ceil(ph[0])) // 4); n = min(n, 14); spc = round(FS * 4 / fm); q = np.ceil(ph[0]) + np.arange(n * spc) * 4 / spc; z = np.interp(np.interp(q, ph, np.arange(len(ph))), np.arange(len(y)), y); z = z / np.sqrt((z ** 2).mean()) * 0.16
B['cr'] = [dict(f=round(float(fm), 2), cyc=n, spc=spc, z=z)]; print('Anlassen', round(fm, 2), 'Takte/s =', round(fm * 30), '1/min bei 4 Zyl.,', n, 'Spiele', round(len(z) / FS, 2), 's')
k = z[:n * 4 * (spc // 4)].reshape(-1, spc // 4) if spc % 4 == 0 else np.array([z[int(i * spc / 4):int(i * spc / 4) + spc // 4] for i in range(n * 4)]); r = np.sqrt((k.reshape(len(k), -1)[:, :spc // 4 // 8 * 8].reshape(len(k), 8, -1) ** 2).mean((0, 2))); print('Pegel im Takt', (20 * np.log10(r / r.max())).round(1))
on = sosfiltfilt(butter(2, 90 / (FS / 2), 'high', output='sos'), x); g = np.sqrt(np.convolve(on ** 2, np.ones(240) / 240, 'same')); j = int(np.argmax(g > 0.25 * np.percentile(g, 99))); on = on[max(0, j - 60):j + int(0.16 * FS)]; on = on / np.abs(on).max() * 0.6; on *= np.minimum(1, np.arange(len(on))[::-1] / (0.06 * FS)); print('Einspuren bei', round(j / FS, 2), 's')
def mu(z):
    z = np.clip(z, -1, 1); m = np.sign(z) * np.log1p(255 * np.abs(z)) / np.log(256); return base64.b64encode(np.round((m + 1) * 127.5).astype('uint8').tobytes()).decode()
O = {}; tot = 0
for fam, L in B.items():
    O[fam] = []
    for l in L:
        z = np.array(l['z'], float); mc = max(3, int(2.0 * l['f'] / 4)); c = min(l['cyc'], max(mc, 8)) if fam != 'cr' else l['cyc']; z = z[:c * l['spc']]; pk = np.abs(z).max(); z = z if pk <= 1 else z / pk; O[fam].append(dict(f=l['f'], c=c, s=l['spc'], d=mu(z))); tot += len(z)
    print(fam, [(l['f'], l['c'], round(l['c'] * l['s'] / FS, 2)) for l in O[fam]])
U = json.load(open('quellen.json')); Q = [('32416', 'Anlassen'), ('162526', 'Leerlauf, Motorraum'), ('162525', 'Leerlauf, Auspuff'), ('162499', 'Hochdrehen, Motorraum'), ('162501', 'Hochdrehen, Auspuff'), ('370323', 'Leerlauf'), ('345557', 'Leerlauf'), ('381776', '2000 1/min'), ('370320', '2200 1/min'), ('386793', 'Diesel, Leerlauf'), ('401552', 'Diesel, Leerlauf'), ('401555', 'Diesel, 2000 1/min'), ('401551', 'Diesel, 3200 1/min')]
src = [dict(t=U[i][3].strip(), by=U[i][5], lic={'zero/1.0/': 'CC0 1.0', 'by/3.0/': 'CC BY 3.0'}[U[i][4]], u=f'https://freesound.org/s/{i}/', use=w) for i, w in Q]
open('../js/sounds.js', 'w').write('// Erzeugt aus freien Aufnahmen (Freesound, Datensatz FSD50K). d: mu-law, 24 kHz, Base64. f: Zündfrequenz Hz, c: Arbeitsspiele zu 4 Zündungen, s: Werte je Arbeitsspiel\nglobalThis.KFZ.BANK = ' + json.dumps({**O, 'on': mu(on), 'src': src}, ensure_ascii=False).replace('}, {', '},\n{') + ';\n'); print(round(tot / FS, 1), 's')
