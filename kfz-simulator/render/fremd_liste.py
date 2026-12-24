"""Verzeichnis der fremden Modelle: Maße und Urheber aus js/f/*.js nach js/f/liste.js und QUELLEN_MODELLE.md"""
import json, glob, os, re, sys
R = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = {}
for p in sorted(glob.glob(R + '/js/f/*.js')):
    n = os.path.basename(p)[:-3]
    if n.startswith('v_') or n == 'liste': continue
    s = open(p).read(); i = s.index(f'.{n} = '); d = json.loads(s[i + len(n) + 4:].rstrip().rstrip(';')); D[n] = dict(d['q'], cab=1 if 'cab' in d else 0, hb=1 if 'h' in d else 0)
open(R + '/js/f/liste.js', 'w').write('/* erzeugt von render/fremd_liste.py: Maße und Urheber der fremden Fahrzeugmodelle */\nglobalThis.KFZ.FREMDE = ' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
Z = ['# Fahrzeugmodelle anderer Urheber', '', 'Alle Modelle stehen unter der Lizenz CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/deed.de). Sie wurden über den offenen Datensatz Objaverse bezogen, auf Echtmaß gebracht, vereinfacht und in das Format des Simulators umgerechnet. Zeichen von Herstellern gehören ihren Inhabern.', '', '| Kennung | Titel | Urheber | Quelle |', '|---|---|---|---|'] + [f"| `{n}` | {q['von'][2]} | {q['von'][0]} | {q['von'][3]} |" for n, q in D.items()]
open(R + '/QUELLEN_MODELLE.md', 'w').write('\n'.join(Z) + '\n'); print(len(D), 'Modelle')
