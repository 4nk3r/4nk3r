"""js/sounds.js: Bausteine der Motorrechnung. pack.py liefert cr und on, sfx.py liefert pu, zi, ai und ma."""
import json, os
KOPF = '/* Bausteine der Motorrechnung (js/sound.js), mu-law, 24 kHz, Base64; geladen beim ersten Motorgeräusch. cr Anlasser: f Zündfrequenz Hz, c Arbeitsspiele zu 4 Zündungen, s Werte je Arbeitsspiel. on Einspuren, pu Pumpe, zi Zischen, ai Luftstrom, ma elektrische Maschine */\nglobalThis.KFZ.BANK = '
def setze(pfad, teile):
    alt = {}
    if os.path.exists(pfad): s = open(pfad, encoding='utf-8').read(); alt = json.loads(s[s.index('{', s.index('KFZ.BANK')):s.rindex('}') + 1])
    alt = {k: v for k, v in alt.items() if k in ('cr', 'on', 'pu', 'zi', 'ai', 'ma')}; alt.update(teile)
    open(pfad, 'w', encoding='utf-8').write(KOPF + json.dumps(alt, ensure_ascii=False, separators=(',', ':')) + ';\n')
