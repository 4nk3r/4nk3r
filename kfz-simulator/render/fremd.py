"""Fremde Fahrzeugmodelle (glTF, freie Lizenz) in das Format der Stadt umrechnen.
Aufruf mit dem Python von Blender: python render/fremd.py <Ordner mit GLB> <Projektordner> id [id ...]
Schreibt je Fahrzeug js/f/<id>.js (volle Auflösung mit Texturen, Rädern, Lenkrad, Haube) und js/f/v_<id>.js (Stufen für den Verkehr).
Achsen im Spiel: x rechts, y oben, z nach hinten, Maße in Metern, Ursprung am Boden mitten zwischen den Achsen."""
import sys, os, re, io, json, math, struct, base64
import numpy as np, bpy
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import umbau

# datei Name der GLB, L Länge in m, farbe Lackfarbe, lack Muster der Lackstoffe, maske: Lack steckt in einer Textur mit anderen Teilen
C124 = dict(seite=[[(-.70, .925), (-.735, .84), (-.735, .5), (-.70, .40), (-.62, .355), (.40, .355), (.475, .39), (.50, .47), (.52, .935)]], rechts=[[(1.36, .78), (1.54, .78), (1.56, .80), (1.56, .93), (1.54, .95), (1.36, .95), (1.34, .93), (1.34, .80), (1.36, .78)]],
    oben=[[(.60, -2.02), (.68, -1.7), (.735, -1.2), (.745, -.80)], [(0, -1.04), (.25, -1.01), (.5, -.93), (.745, -.80)], [(.60, 1.62), (.66, 1.75), (.665, 2.2), (.655, 2.36)], [(0, 1.60), (.35, 1.61), (.60, 1.62)]], hinten=[[(.505, .90), (.505, .53)], [(0, .53), (.505, .53)]], griffe=[(.36, .77)], auch='Bumper')
AUTOS = {
    'phoenix': dict(datei='phoenix71', L=4.87, farbe='#b8541a'), 'shvan': dict(datei='shvan92', L=5.15, farbe='#2f4a63'), 'sprinter': dict(lenk=(-.475, 1.504, -1.183, .19, .523), datei='sprinter06', L=5.91, ende=2.98, farbe='#ffffff', lack='x^', rad='Cylinder'),
    'dafcf': dict(lenk=(-.843, 2.04, -2.6, .225, .89), datei='dafcf', L=5.98, B=2.5, farbe='#ffffff', lack='x^'), 'lct': dict(datei='lct95', L=6.6, B=2.2, farbe='#e8e8e4'), 'md': dict(datei='md84', L=7.0, B=2.45, farbe='#3b4a3e'),
    'ace': dict(ueber=[('headlights_GLASS', (.03, .032, .035), 0, .03, .2, 2, None)], wegob='MODERNHATCH_INTERIOR', datei='ace11', L=4.04, farbe='#2c6da8', lack='MODERNHATCH_body', maske=1), 'milano': dict(datei='milano95', L=3.76, farbe='#14555c'), 'frvan': dict(wegob='void_void', datei='frvan', L=4.3, dreh=1, farbe='#9aa3a8', maske=1, lack='^body$'),
    'riverside': dict(datei='riverside88', L=4.6, farbe='#22364d'), 'doutrive': dict(datei='doutrive78', L=4.5, farbe='#a5231c'), 'saba': dict(datei='saba95', L=4.47, farbe='#d8b400'), 'kiri86': dict(datei='kiri86', L=4.4, farbe='#7e1719'),
    'kiri10': dict(wegob='interior_solar', datei='kiri10', L=4.55, farbe='#8b9299'), 'urban': dict(wegob='interior_dust', datei='urban10', L=4.32, dreh=1, farbe='#7a4b2a'), 'compact': dict(wegob='interior_w451', datei='compact07', L=2.7, farbe='#c9ccd0'), 'conquer': dict(datei='conquer89', L=4.7, farbe='#5b6a3a'),
    'sialia': dict(lenk=(-.286, .839, -.249, .185, .506, .07, .13), datei='sialia68', L=4.15, farbe='#a33a24'), 'asti': dict(datei='asti89', L=3.9, farbe='#b51f1c'), 'libeccio': dict(ueber=[('headlight.*corr_lights', (.02, .022, .025), 0, .03, .12, 2, None), ('headlight.*corr_glass', (.02, .022, .025), 0, .03, .12, 2, None)], sw=[(.47, .61, .052, .06), (.6, .61, .052, .06)], wegob='corr_interior', datei='libeccio91', L=4.4, farbe='#3c3f45'), 'exterm': dict(wegob='door_interior', datei='exterm00', L=4.65, dreh=1, farbe='#b3191b'),
    'sigil': dict(wegob='interior_void', datei='sigil07', L=4.75, farbe='#5d6870'), 'negot': dict(datei='negot80', L=5.2, farbe='#24463a'), 'eugene': dict(datei='eugene65', L=4.4, farbe='#a9791c'), 'fairh': dict(datei='fairh80', L=5.2, farbe='#8f9488'),
    'lightb': dict(datei='lightb85', L=4.75, farbe='#8a2d22'), 'lasley': dict(datei='lasley67', L=3.05, farbe='#2e5b3c'), 'bokaroo': dict(datei='bokaroo67', L=4.3, farbe='#66724e'), 'lct07': dict(wegob='interior_VOID', datei='lct07', L=6.6, B=2.2, farbe='#e4e6e6'),
    'golf2': dict(kzn=(('KS', 'GD 86'), .47, .80), ueber=[('white led', (.02, .022, .025), 0, .03, .12, 2, None), ('red led|yellow led', (1, 1, 1), 0, .08, 1, 1, [(.5, [('o', .45), ('r', .55)]), (.5, [('r', .62), ('w', .38)])]), ('chromium', (.7, .71, .73), 1, .12, 1, 0, None)], sw=[(.51, .63, .088, .07), (.335, .63, .066, .06)], aussen='color.?20', datei='x_golf2b', L=3.985, dreh=1, farbe='#a51c1c', lack='color.?20', rad='guma', glasvorn='clear'), 'ce124': dict(kzn=(('HG', 'CE 300'), .42, .74), fugen=dict(C124, leisten=[(-.93, 1.02, .50, .555, (.02, .021, .023), .011)]), wegkasten=('Undeneath', (-175, -380, 100, 175, 400, 230)), innenab=.1, datei='x_w124a', L=4.655, farbe='#1f2c49'), 'm3': dict(kzn=(('M', 'EM 333'), .47, .765), wegob='^Object_(186|188|190|192|194|196) ', datei='x_e46a', L=4.49, dreh=1, farbe='#c9ccd0', lack='Car_Paint', kreis=[(-1.6, -.4, .37), (1.4, -.4, .37)], keinrad='Car_Paint|Plastic_ext|Glass|Window', gerade=1), 'astra': dict(kzn=(('GG', 'OP 140'), .5, .66), ueber=[('^Object_(4|22|30|36|52|70) glass', (.02, .022, .025), 0, .03, .12, 2, None)], wegraum='plastic|aluminum|rubber|black|chrome', datei='astragtc', L=4.466, dreh=1, farbe='#e9ebec', lack='bodypaint', weg='22$', rad='Object_(44|46|57|58|60|62)$', reifen='Object_58', max=230000), 'focusst': dict(lenk=(-.332, .967, -.38, .18, .403, .1, .13), datei='x_focus', L=4.36, farbe='#1f4e9c', lack='^body1', farben='focus', kreis=[(10.9, .8, .82), (4.1, .8, .82)], keinrad='^body1|bump_plastic'),
    'muell': dict(datei='zivil', nur='^garbage', dreh=1, L=8.4, B=2.5, farbe='#ffffff', lack='x^', schief=1, kreis='auto', radius=.5), 'abschlepp': dict(wegdreieck=(-.96, .98, -3.2, .96, 2.3, -1.74), datei='zivil', nur='^towtruck', L=8.0, B=2.4, farbe='#ffffff', lack='x^', schief=1, kreis='auto', radius=.43), 'post': dict(datei='zivil', nur='^postvan', L=5.0, B=1.9, farbe='#ffffff', lack='x^', schief=1, kreis='auto', radius=.33),
    'ducato': dict(datei='x_ducato', L=5.41, B=2.05, farbe='#b9261f'), 'golf4': dict(schild='^License', ueber=[('Headlight_glass.*GlassHeadlight', (.02, .022, .025), 0, .03, .12, 2, None), ('Headlight_inner.* Glass$', (.5, .52, .55), 0, .05, .12, 2, None)], wegob='Cube.065', datei='x_r32', L=4.17, farbe='#1f3f86', lack='^Paint'), 't3': dict(datei='x_t3', L=4.57, farbe='#ffffff', lack='x^', kreis='auto'), 'scania4': dict(fenster=[(-1.12, 2.2, -3.4, 1.12, 2.98, -3.0), (-1.4, 2.22, -3.02, -1.1, 2.98, -2.16), (1.1, 2.22, -3.02, 1.4, 2.98, -2.16)], datei='x_scania5', L=6.0, dreh=1, B=2.55, farbe='#ffffff', lack='x^', rad='^Ruota'), 'scania': dict(datei='scania', L=7.0, B=2.55, farbe='#8f1d1d', lack='car_paint|steel_painted', rad='kerek', schief=1, dreh=1), 'felicia': dict(glatt='Metal_White|Blinker', glattohne='^Object_(27|59|64|65|66|28|30) ', kzn=(('MR', 'FE 98'), .385, .70), zulack='^Object_80 ', ueber=[('^Object_65 ', (.3, .31, .33), 1, .28, 1, 0, None), ('^Object_57 ', (1, 1, 1), .6, .2, 1, 0, [(1, [('w', 1)])]), ('Glass.001', (.02, .022, .025), 0, .03, .1, 2, None), ('Back_lights', (1, 1, 1), 0, .1, 1, 1, [(.45, [('o', .5), ('r', .5)]), (.55, [('r', .65), ('w', .35)])]), ('Turn_Lights', (.9, .4, .05), 0, .1, .75, 3, None)], wegraum='Blinker|Carpet|Black_Void|Metallic|Palubka|skodalogo|Material', wegob='^Object_(17|22|24|46|47|48|87|88|90|92|94|96|98|100|102|104|105|107) ', datei='x_felicia', L=3.88, dreh=1, farbe='#d9dadb', lack='Metal_White', radstoff='Material.00[12]$'),
    'octavia': dict(kzn=(('KS', 'RS 214'), .47, .8), ueber=[('textura_2', (1, 1, 1), 0, .07, 1, 1, [(.62, [('r', .7), ('r', .3)]), (.38, [('r', .3), ('o', .25), ('w', .25), ('r', .2)])])], datei='octrs', dreh=1, L=4.685, farbe='#69737a', lack='^kastle', farben='octavia', umbau='octavia', rad='^x$', radstoff='^(kola|guma|RS_guma)', max=260000),
    'stadtbus': dict(teilen=('standard111$', 0, 0, '_hinten'), wegdreieck=(-.97, .75, -4.5, 1.0, 1.62, -3.92), datei='townbus', L=10.4, B=2.5, farbe='#ffffff', lack='x^', rad='^x$', radstoff='^material(_4)?$', reifen='material', grau='^material(_4)?$', weg='^1616', ueber=[('^Object_21 light', (.95, .9, .75), 0, .4, 1, 0, None), ('standard1111$', (.55, .012, .012), 0, .1, 1, 1, None), ('standard11$', (.09, .092, .1), .3, .45, 1, 0, None), ('_hinten', (.6, .02, .015), 0, .1, 1, 1, None), ('material_7', (.42, .43, .45), 0, .5, 1, 0, None), ('standard111$', (.85, .33, .03), 0, .1, 1, 3, None)]),
    'bus': dict(sicht=13000, dreh=1, datei='ecoline', L=11.95, B=2.5, farbe='#dfe3e6', lack='^bodi', farben='ecoline', umbau='spiegeln', rad=r'hitam_abu-material\.004|putih-material\.002', reifen='hitam_abu', ueber=[(r'^gloss-material\.002', (1, 1, 1), .3, .1, 1, 2, [(1, [('o', .18), ('w', .82)])]), (r'^gloss-material\.001', (1, 1, 1), 0, .08, 1, 1, [(.3, [('o', 1)]), (.5, [('r', 1)]), (.2, [('w', 1)])]), ('^gloss', (.85, .33, .03), 0, .1, 1, 3, None)]),
    'a4': dict(schild='extra_parts', kz=('KS', 'AV 418'), schildkasten=[(.407, .008, .466, .272, 1), (.416, .29, .466, .556, 1)], wegob='Interior\\.001', datei='x_a4b5', L=4.48, farbe='#1c2742', lack='^hull', maske=1, maskenfarbe=(12, 18, 44), dreh=1),
    'e36': dict(sicht=20000, schild='license_plate_image', kz=('KS', 'TI 318'), schildkasten=[(0, 0, 1, 1, 0)], ueber=[('headlight_cover', (.02, .022, .025), 0, .03, .1, 2, None), ('frosted_glass', (.75, .77, .8), 1, .12, 1, 0, None), ('DialWhite|Blinkers', (.9, .42, .06), 0, .15, .9, 3, None), ('foglights', (.02, .022, .025), 0, .03, .12, 2, None)], dicht=[('Seat|seat|Leather|console|Console|Vents|wiper|speaker|door|Seatbelt|floormat|Visor|ceiling|underbody', .16), ('Dash|Steering|Shifter|Pedal|mirror', .35), ('', .95)], rad='[FR][LR]_(tire|rim|rotor(?!_car))', reifen='tire_tread', datei='e36ti', L=4.21, farbe='#b3151c', lack='^car_paint', max=230000),
    'e46': dict(kzn=(('F', 'CI 320'), .47, .765), deckelhub=4, deckel='^Object_24[02468] ', zulack='^deckel', wegkasten=('Alu_ext|Chrome', (-2, 2.2, -.9, -.02, 3, -.35)), datei='x_e46a', wegob='^Object_(186|188|190|192|194|196) ', L=4.488, dreh=1, farbe='#aeb4b9', lack='Car_Paint', kreis=[(-1.6, -.4, .37), (1.4, -.4, .37)], keinrad='Car_Paint|Plastic_ext|Glass|Window', gerade=1),
    'w124': dict(kzn=(('KS', 'MB 230'), .42, .74), fugen=dict(C124, leisten=[(-.93, 1.02, .37, .575, (.075, .085, .105))]), innenab=.1, datei='x_w124a', wegkasten=('Undeneath', (-175, -380, 100, 175, 400, 230)), L=4.655, farbe='#5d1f22'),
    'ev': dict(ohnehaube=1, ueber=[('LED_PHARE|Material.00[34]', (.8, .82, .85), 0, .1, 1, 2, None), ('Material.007|Material.002', (.6, .012, .012), 0, .1, 1, 1, None), ('Glass', (.015, .017, .02), 0, .04, 1, 0, None)], datei='tm3', L=4.694, farbe='#e9ebec', lack='^CAR_PAINT', rad='wheel|^cal'),
    'golf8': dict(sicht=16000, ueber=[], datei='golf232', L=4.284, farbe='#c99a12', lack='^Meshpart39', farben='golf8', umbau='golf8', kreis=[(6.58, 1.22, 1.26), (-2.81, 1.22, 1.26)], keinrad='Meshpart39|Meshpart4', gerade=1, reifen='Meshpart[27]M', max=260000),
    'focus': dict(lenk=(-.33, .967, -.38, .18, .403, .1, .13), datei='x_focus', L=4.36, farbe='#0f4fae', lack='^body1', farben='focus', kreis=[(10.9, .8, .82), (4.1, .8, .82)], keinrad='^body1|bump_plastic'),
    'bmw1': dict(lenk=(-.335, .885, -.18, .185, .36, .09, .13), datei='bmw1', L=4.24, dreh=1, farbe='#ffffff', lack='x^'), 'mustang': dict(wegob='Interior_0|Interior_Interior', datei='mustang67', L=4.66, farbe='#ffffff', lack='x^'), 'ambulanz': dict(datei='ambulanz', L=5.6, farbe='#ffffff', lack='x^'), 'vwt3': dict(ueber=[('backlight_white', (.85, .33, .03), 0, .1, .9, 3, None), ('backlight_yellow', (.8, .8, .8), 0, .1, .9, 4, None), ('backlight_red', (.5, .012, .012), 0, .08, .9, 1, None), ('search_light', (.85, .33, .03), 0, .12, .9, 3, None)], wegob='dashboard_|steering_wheel', datei='vwt3', L=4.57, farbe='#c98a16', lack='x^'),
}
# Modelle ohne Stoffwerte: Farbe linear, Metall, Rauheit, Deckkraft nach dem Namen des Stoffs, dazu bei Bedarf die Leuchte
FARBEN = {'ecoline': [(r'^kaca', (.02, .025, .03), 0, .04, .5), (r'^Lamp', (.9, .9, .9), 0, .1, 1), (r'hitam_abu', (.03, .031, .033), 0, .8, 1), (r'^hitam', (.012, .012, .013), .1, .35, 1), (r'^putih', (.62, .63, .65), .6, .3, 1), (r'^inter', (.085, .11, .19), 0, .85, 1), (r'', (1, 1, 1), 0, .35, 1)],
    'golf8': [(r'FrontGlass', (.02, .022, .025), 0, .03, .12, 2), (r'WhiteGlass', (.9, .9, .9), 0, .08, .5, 4), (r'RearGlass', (.42, .01, .01), 0, .05, .66, 1), (r'part48', (.9, .55, .2), 0, .1, .7, 3), (r'part43', (.02, .025, .025), 0, .04, .34), (r'part4[69]', (.72, .73, .75), 1, .1, 1), (r'caliper', (.3, .31, .32), .7, .45, 1), (r'disc', (.5, .5, .5), .95, .35, 1), (r'part[27]M', (.012, .012, .013), 0, .85, 1), (r'part[135]M', (.1, .1, .11), .6, .5, 1), (r'Saas', (.35, .02, .02), .3, .25, 1), (r'accent', (.62, .63, .65), .95, .22, 1), (r'part39', (1, 1, 1), 0, .4, 1), (r'', (.012, .012, .013), .1, .42, 1)],
    'octavia': [(r'^sklo', (.02, .025, .025), 0, .04, .32), (r'uni_sklo', (.02, .022, .025), 0, .03, .12, 2), (r'textura_2', (.42, .012, .01), 0, .06, .72, 1), (r'blinkr', (.95, .95, .9), 0, .2, 1, 3), (r'svetla_uni', (.2, .205, .215), .9, .2, 1), (r'^chrom|zrcatka', (.72, .73, .75), 1, .08, 1), (r'cerny_chrom|klavir', (.012, .012, .014), .2, .12, 1), (r'znak', (.5, .51, .53), 1, .15, 1), (r'poznavacka', (.8, .8, .8), 0, .4, 1), (r'kola_cerna', (.36, .37, .39), .9, .28, 1), (r'srouby', (.5, .5, .5), .9, .3, 1), (r'guma', (.012, .012, .013), 0, .85, 1), (r'keramik', (.006, .006, .007), 0, .3, 1), (r'^kastle', (1, 1, 1), 0, .4, 1), (r'plasty', (.022, .023, .025), 0, .62, 1), (r'', (.028, .029, .031), 0, .72, 1)],
    'focus': [(r'window|^glass|black_glass', (.03, .04, .04), 0, .05, .4), (r'detail_glass_red|tail_light', (.45, .01, .01), 0, .08, .8), (r'detail_glass|reverse', (.8, .8, .8), 0, .06, .3), (r'tire|rubber|weather', (.012, .012, .013), 0, .85, 1), (r'inner_rim|M_0132', (.05, .05, .055), .5, .5, 1), (r'rim1|metal|LightGray', (.45, .46, .48), .9, .3, 1), (r'chrome|reflector|textured_ref|mirror|emblem', (.7, .71, .73), 1, .12, 1), (r'headliner', (.25, .25, .24), 0, .9, 1), (r'^body1', (1, 1, 1), 0, .4, 1), (r'Color_C', (.35, .02, .02), 0, .5, 1), (r'', (.03, .031, .033), 0, .65, 1)]}
RAD = re.compile(r'wheel|tyre|pneu|jante|kerek|tire(?!d)|felge|reifen', re.I); KEINRAD = re.compile(r'flap|steer|spare|arch|house|volant|wheelwell|chock', re.I); LENK = re.compile(r'steering_?wheel|steerwheel|volant|lenkrad', re.I); HAUBE = re.compile(r'^(hood|bonnet|capot)', re.I)
VORN = re.compile(r'headl|front|grill|hood|bonnet|phare|_f[lr]\b|_f[lr]_|windshield|windscreen(?!rear)|capot|dash|steer', re.I); HINTEN = re.compile(r'tail|rear|trunk|_r[lr]\b|_r[lr]_|stop|brakel|revers|exhaust|cargodoor', re.I)
LOGO = re.compile(r'GENERIC_BADGES|wordmark|_logo|emblem', re.I)
b64 = lambda a: base64.b64encode(a.tobytes() if hasattr(a, 'tobytes') else a).decode()


def glb(pfad):
    d = open(pfad, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); rest = d[20 + n + 8:]; bilder = []
    for im in j.get('images', []): v = j['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); bilder.append(rest[o:o + v['byteLength']])
    return j, bilder


def licht(name, mat):
    """1 Rücklicht, 2 Scheinwerfer, 3 Blinker, 4 Rückfahrlicht; nur durchsichtige Teile und solche mit eigenem Leuchtstoff"""
    s = name + ' ' + mat
    if re.search(r'turn|indicator|blink', s, re.I): return 3
    if re.search(r'revers', s, re.I): return 4
    if re.search(r'tail|stop|brakel|red_glass', s, re.I): return 1
    if re.search(r'headl|phare|lampa', s, re.I): return 2
    return 0


def lesen(cfg, ordner):
    """alle Dreiecke in Spielachsen: Listen je Dreiecksecke"""
    pfad = f"{ordner}/{cfg['datei']}.glb"; j, bilder = glb(pfad); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=pfad); mats = {}
    for i, m in enumerate(j['materials']): mats.setdefault(re.sub(r'\.\d{3}$', '', m['name']), i); mats[m['name']] = i
    for m in j['materials']:  # ältere Ausgabe mit Glanzwerten umrechnen
        sg = m.get('extensions', {}).get('KHR_materials_pbrSpecularGlossiness')
        if sg and not m.get('pbrMetallicRoughness'): m['pbrMetallicRoughness'] = dict(baseColorFactor=sg.get('diffuseFactor', [1, 1, 1, 1]), metallicFactor=0, roughnessFactor=max(.35, 1 - sg.get('glossinessFactor', .5) * .55), **({'baseColorTexture': sg['diffuseTexture']} if 'diffuseTexture' in sg else {}))
    if 'farben' in cfg:
        for m in j['materials']: f, me_, ro, al, *lw = next(q[1:] for q in FARBEN[cfg['farben']] if re.search(q[0], m['name'])); m.update({'licht': lw[0] if lw else 0} if any(len(q) > 5 for q in FARBEN[cfg['farben']]) else {}); m['pbrMetallicRoughness'] = dict(baseColorFactor=[*f, al], metallicFactor=me_, roughnessFactor=ro); m['alphaMode'] = 'BLEND' if al < 1 else 'OPAQUE'
    if 'glatt' in cfg: umbau.glaetten(bpy, cfg)
    T = []; MO = [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.polygons) and re.search(cfg.get('nur', ''), o.name)]; voll = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in MO); quote = cfg.get('max', 130000) / voll
    if quote < .8:
        for o in MO:
            n = len(o.data.polygons)
            if n > 60: w = o.modifiers.new('w', 'WELD'); w.merge_threshold = 1e-4 * max(o.dimensions) / max(1e-9, max(abs(x) for x in o.matrix_world.to_scale())); mo = o.modifiers.new('d', 'DECIMATE'); mo.ratio = min(1, max(next((q for m, q in cfg.get('dicht', []) if re.search(m, o.name)), quote), 60 / n)); mo.use_collapse_triangulate = True
        dg = bpy.context.evaluated_depsgraph_get(); print('ausgedünnt von', voll, 'auf', f'{quote:.0%}')
    for o in MO:
        me = o.evaluated_get(dg).to_mesh() if quote < .8 else o.data; me.calc_loop_triangles(); W = np.array(o.matrix_world); co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); P = co.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]; nl = len(me.loops)
        nn = np.empty(nl * 3); me.corner_normals.foreach_get('vector', nn); N = nn.reshape(-1, 3) @ np.linalg.inv(W[:3, :3]); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); vi = np.empty(nl, int); me.loops.foreach_get('vertex_index', vi); uv = np.zeros((nl, 2))
        if me.uv_layers.active: q = np.empty(nl * 2); me.uv_layers.active.uv.foreach_get('vector', q); uv = np.nan_to_num(q.reshape(-1, 2))
        n = len(me.loop_triangles); tl = np.empty(n * 3, int); me.loop_triangles.foreach_get('loops', tl); tm = np.empty(n, int); me.loop_triangles.foreach_get('material_index', tm); idx = vi[tl].reshape(-1, 3)
        for k in np.unique(tm):
            m = o.data.materials[k] if k < len(o.data.materials) else None; s = tm == k; e = tl.reshape(-1, 3)[s].reshape(-1); T.append(dict(o=o.name, m=mats.get(m.name, mats.get(re.sub(r'\.\d{3}$', '', m.name), 0)) if m else 0, P=P[idx[s].reshape(-1)], N=N[e], U=uv[e]))
    T = umbau.deckel(T, cfg, None)
    T = umbau.saeubern(T, cfg, lambda t: j['materials'][t['m']]['name'])
    T = umbau.stoffe(T, cfg, j, bilder)
    if 'umbau' in cfg: T = getattr(umbau, cfg['umbau'])(T, lambda t: j['materials'][t['m']]['name'])
    return j, bilder, T


def ausrichten(T, cfg):
    if cfg.get('schief'):  # steht schräg im Raum: kleinstes umschreibendes Rechteck suchen
        A = np.concatenate([t['P'] for t in T])[::7, :2]; wi = lambda g: (np.cos(g), np.sin(g)); fl = [(np.prod(np.ptp(A @ np.array([[c, -s_], [s_, c]]), axis=0)), g) for g in np.radians(np.arange(0, 90, .5)) for c, s_ in [wi(g)]]; c, s_ = wi(min(fl)[1] + np.radians(cfg.get('dw', 0))); D = np.array([[c, -s_, 0], [s_, c, 0], [0, 0, 1]])
        for t in T: t['P'] = t['P'] @ D; t['N'] = t['N'] @ D
    A = np.concatenate([t['P'] for t in T]); lo, hi = np.percentile(A, .02, axis=0), np.percentile(A, 99.98, axis=0); lang = 0 if (hi - lo)[0] > (hi - lo)[1] else 1; mitte = (lo + hi) / 2
    v = [t['P'][:, lang].mean() for t in T if VORN.search(t['o']) and not HINTEN.search(t['o'])]; h = [t['P'][:, lang].mean() for t in T if HINTEN.search(t['o'])]
    s = cfg.get('vorn') or (np.sign(np.mean(v) - np.mean(h)) if v and h else np.sign(np.mean(v) - mitte[lang]) if v else 1); k = cfg['L'] / (hi - lo)[lang]
    # Blender: z oben. vorn liegt bei s * lang. Spiel: z = -s * lang, y = oben, x = rechts von vorn gesehen in Fahrtrichtung
    s = -s if cfg.get('dreh') else s; f = np.zeros(3); f[lang] = s; oben = np.array([0, 0, 1.]); rechts = np.cross(f, oben); M = np.stack([rechts, oben, -f])
    for t in T: t['P'] = ((t['P'] - mitte) @ M.T) * k; t['N'] = t['N'] @ M.T
    q = lambda y, z: ((np.array([mitte[0], y, z] if lang else [y, mitte[1], z]) - mitte) @ M.T) * k
    cfg['_kreis'] = [(*q(y, z)[[2, 1]], r * k) for y, z, r in cfg['kreis']] if isinstance(cfg.get('kreis'), list) else None
    return k


def raeder(T, cfg, mt):
    """Radteile nach Seite und Achse trennen, Achsen von vorn nach hinten"""
    rm = re.compile(cfg['rad'], re.I) if 'rad' in cfg else RAD; KR = cfg.get('_kreis')
    if cfg.get('kreis') == 'auto':  # Räder im Gesamtnetz: Kreise um die tiefsten Stellen
        A = np.concatenate([t['P'] for t in T]); u = A[A[:, 1] < A[:, 1].min() + .04]; zz = np.sort(u[:, 2]); g = np.argmax(np.diff(zz)); KR = [(float(np.mean([zz[0], zz[g]])), 0, 0), (float(np.mean([zz[g + 1], zz[-1]])), 0, 0)]; ra = cfg.get('radius', .325); KR = [(z, A[:, 1].min() + ra, ra * 1.04) for z, _, _ in KR]
    if KR:
        R, rest = [], []; B2 = np.percentile(np.abs(np.concatenate([t['P'] for t in T])[:, 0]), 98); kr = re.compile(cfg.get('keinrad', 'x^'), re.I)
        for t in T:
            c = t['P'].reshape(-1, 3, 3).mean(1); k = np.zeros(len(c), bool)
            if not kr.search(mt[t['m']]['name']):
                for z, y, ra in KR: k |= ((c[:, 2] - z) ** 2 + (c[:, 1] - y) ** 2 < ra * ra) & (np.abs(c[:, 0]) > B2 * .6)
            for w, L in ((k, R), (~k, rest)):
                if w.any(): e = np.repeat(w, 3); L.append(dict(t, P=t['P'][e], N=t['N'][e], U=t['U'][e]))
        T = R + rest
    elif 'radstoff' in cfg: rs = re.compile(cfg['radstoff']); R = [t for t in T if rs.search(mt[t['m']]['name'])]
    else: R = [t for t in T if rm.search(t['o']) and not KEINRAD.search(t['o'])]
    assert R, 'keine Räder gefunden'; Z = np.concatenate([t['P'].reshape(-1, 3, 3).mean(1) for t in R]); z = np.sort(Z[:, 2]); g = np.where(np.diff(z) > .25)[0]; gr = [(z[a], z[b]) for a, b in zip([0, *(g + 1)], [*g, len(z) - 1])]; gr = [q for q in gr if q[1] - q[0] > .3]
    ax = []
    for a, b in gr:
        teil = {-1: [], 1: []}
        for t in R:
            c = t['P'].reshape(-1, 3, 3).mean(1); ok = (c[:, 2] >= a - .01) & (c[:, 2] <= b + .01)
            for s in (-1, 1):
                k = np.repeat(ok & (np.sign(c[:, 0]) == s), 3)
                if k.any(): teil[s].append(dict(t, P=t['P'][k], N=t['N'][k], U=t['U'][k]))
        nur = [t for t in teil[1] if re.search(cfg.get('reifen', r'tire|tyre|pneu|gumm|rubber'), t['o'] + ' ' + mt[t['m']]['name'], re.I)] or teil[1]; V = np.concatenate([t['P'] for t in nur]); lo, hi = V.min(0), V.max(0); ax.append(dict(z=(lo[2] + hi[2]) / 2, r=(hi[1] - lo[1]) / 2, y=(lo[1] + hi[1]) / 2, x=(lo[0] + hi[0]) / 2, teil=teil[1], breit=hi[0] - lo[0]))
    if cfg.get('gerade'): ax[0].update(teil=[dict(t, P=t['P'] + np.array([ax[0]['x'] - ax[1]['x'], 0, ax[0]['z'] - ax[1]['z']])) for t in ax[1]['teil']], breit=ax[1]['breit'])  # vorn eingeschlagen: Hinterrad übernehmen
    ids = {id(t) for t in R}; return ax, [t for t in T if id(t) not in ids]


def indiziert(P, N, U, M=None):
    """doppelte Punkte zusammenlegen; Verweise als Abstand zum höchsten bisherigen, 7 Bit je Byte"""
    K_ = np.concatenate([np.round(P * 2000), np.round(N * 60), np.round(U * 4096), *([np.asarray(M)[:, None]] if M is not None else [])], 1).astype(np.int64); _, erst, inv = np.unique(K_, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    t = inv.reshape(-1, 3); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; fl = t.reshape(-1); _, f = np.unique(fl, return_index=True); folge = fl[np.sort(f)]; neu = np.full(len(erst), -1); neu[folge] = np.arange(len(folge)); J = neu[fl]; aus = bytearray(); hoch = 0
    for v in J.tolist():
        d = hoch - v; hoch += d == 0
        while d > 127: aus.append(d & 127 | 128); d >>= 7
        aus.append(d)
    e = erst[folge]; return e, bytes(aus), len(J)


def packen(P, N, U, k, M=None):
    g = np.cross(P[1::3] - P[::3], P[2::3] - P[::3]); f = (g * (N[::3] + N[1::3] + N[2::3])).sum(1) < 0; I = np.arange(len(P)).reshape(-1, 3); I[f] = I[f][:, ::-1]; I = I.reshape(-1); P, N, U = P[I], N[I], U[I]; M = None if M is None else np.asarray(M)[I]
    e, i, a = indiziert(P, N, U, M); q = dict(a=a, p=b64((P[e] / k * 32767).round().astype('<i2')), n=b64((N[e] * 127).round().astype('i1')), u=b64((np.clip(U[e], 0, 1) * 65535).round().astype('<u2')), i=b64(i))
    if M is not None: q['m'] = b64(M[e].astype('u1'))
    return q


def bild(d, gr, art='RGB', q=82):
    im = Image.open(io.BytesIO(d)); im = im.convert(art); m = max(im.size)
    if m > gr: im = im.resize((max(1, round(im.width * gr / m)), max(1, round(im.height * gr / m))), Image.LANCZOS)
    return im


def webp(im, q=82): z = io.BytesIO(); im.save(z, 'WEBP', quality=q, method=6, alpha_quality=90); return b64(z.getvalue())


def lackmaske(im, farbe=None):
    """heller, ungesättigter Lack in einer Mischtextur: Alpha 0 heißt voll einfärben, 255 gar nicht"""
    if farbe:  # einfarbiger dunkler Lack: vormultipliziert, Bild + (1 - Alpha) x Wagenfarbe, so bleiben die Ränder sauber
        a = np.asarray(im.convert('RGB')).astype(float); m = np.clip(1.6 - np.abs(a - np.array(farbe)).max(2) / 14, 0, 1)[..., None]; return Image.fromarray(np.dstack([(a * (1 - m)).astype('u1'), (255 - m[..., 0] * 254).astype('u1')]), 'RGBA')
    a = np.asarray(im.convert('RGB')).astype(float); mx, mn = a.max(2), a.min(2); m = np.clip((mx - 95) / 60, 0, 1) * np.clip(1 - (mx - mn) / 40, 0, 1); return Image.fromarray(np.dstack([a.astype('u1'), (255 - m * 254).astype('u1')]), 'RGBA')


def verkleiden(id_, T, mt, cfg, lack):
    """Rahmen und Schwellen in Wagenfarbe, die in den Fahrgastraum zeigen, bekommen den dunklen Stoff der Verkleidung. Lage des Raums aus js/innenraum.js"""
    q = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'innenraum.js'), encoding='utf-8').read(); m = re.search(r'\n  %s: \{[^\n]*?a: \[([-\d.]+), ([-\d.]+), ([-\d.]+)\][^\n]*?d: ([\d.]+), t: ([\d.]+)' % id_, q)
    if not m: return T
    _, ey, ez, d, tief = map(float, m.groups()); lk = 'lkw: 1' in m.group(0); R = []; vor, zur = (tief + .1, .7) if lk else (tief + .2, 1.3); neu = next((i for i, x in enumerate(mt) if x['name'] == 'Verkleidung'), None)
    if neu is None: neu = len(mt); mt.append(dict(name='Verkleidung', pbrMetallicRoughness=dict(baseColorFactor=[.03, .031, .034, 1], metallicFactor=0, roughnessFactor=.85)))
    if 'wegraum' in cfg:  # Bauteile, die ganz im Fahrgastraum liegen: alter Innenraum
        W = []; a, b = np.array([-d - .03, ey - (1.5 if lk else 1.15), ez - tief - .12]), np.array([d + .03, ey + .4, ez + (.75 if lk else 1.5)])
        for t in T:
            if re.search(cfg['wegraum'], mt[t['m']]['name']) and mt[t['m']].get('alphaMode') != 'BLEND':
                k = np.ones(len(t['P']) // 3, bool)
                for i, lo, hi, n in umbau.je_insel(t, 2e-4):
                    if (lo > a).all() and (hi < b).all() and hi[1] < ey + .12: k[i] = False  # höher liegen Fensterrahmen und Säulen
                if not k.any(): continue
                t = umbau.teil(t, k)
            W.append(t)
        T = W
    if 'wegdreieck' in cfg: a, b = np.array(cfg['wegdreieck'][:3]), np.array(cfg['wegdreieck'][3:]); T = [umbau.teil(t, k) if not k.all() else t for t in T for c in [t['P'].reshape(-1, 3, 3).mean(1)] for k in [~((c > a).all(1) & (c < b).all(1)) if mt[t['m']].get('alphaMode') != 'BLEND' else np.ones(len(c), bool)] if k.any()]
    for t in T:
        if not lack.search(mt[t['m']]['name']) or mt[t['m']].get('alphaMode') == 'BLEND': R.append(t); continue
        c = t['P'].reshape(-1, 3, 3).mean(1); n = t['N'].reshape(-1, 3, 3).mean(1); r = c - np.array([0, ey - .15, 0]); r[:, 2] = 0; r /= np.maximum(np.linalg.norm(r, axis=1, keepdims=True), 1e-9)
        k = (np.abs(c[:, 0]) < d + .1) & (c[:, 1] > ey - .75) & (c[:, 1] < ey + (1.6 if lk else .5)) & (c[:, 2] > ez - vor) & (c[:, 2] < ez + zur) & (((n * r).sum(1) < -.3) | (n[:, 2] > .25) & (c[:, 2] < ez - .25) & (c[:, 1] > ey - cfg.get('innenab', .4)) & (np.abs(c[:, 0]) < d + .04))
        k &= ~((n[:, 1] > .5) & (c[:, 1] > ey - .4) & (c[:, 2] < ez - .5))  # Haube vor der Scheibe bleibt Lack
        for w, x in ((k, neu), (~k, t['m'])):
            if w.any(): e = np.repeat(w, 3); R.append(dict(t, m=x, P=t['P'][e], N=t['N'][e], U=t['U'][e]))
    return R


def bauen(id_, ordner, ziel):
    cfg = AUTOS[id_]; j, bilder, T = lesen(cfg, ordner); T = [t for t in T if not LOGO.search(j['materials'][t['m']]['name'] + ' ' + t['o']) and not ('weg' in cfg and re.search(cfg['weg'], j['materials'][t['m']]['name']))]; ausrichten(T, cfg); ax, T = raeder(T, cfg, j['materials'])
    boden = min(a['y'] - a['r'] for a in ax); hinten = np.mean([a['z'] for a in ax[1:]]); z0 = (ax[0]['z'] + hinten) / 2; ver = np.array([0, boden, z0])
    for t in T: t['P'] = t['P'] - ver
    for a in ax: a['z'] -= z0; a['y'] -= boden
    T = umbau.fenster(T, cfg, j, bilder); LR = None
    if 'lenk' in cfg: T, *LR = umbau.lenkrad(T, cfg)
    A_ = np.concatenate([t['P'] for t in T])
    if 'aussen' in cfg: umbau.nach_aussen(T, cfg['aussen'], lambda t: j['materials'][t['m']]['name'], A_[:, 1].max(), -A_[:, 2].min(), np.ptp(A_[:, 2]))
    T = umbau.schilder(T, cfg, j, bilder)
    T = umbau.fugen(T, cfg, j, re.compile(cfg.get('lack', r'^(body|bodycolor|carpaint|.*_body|bodypaint|paint)$'), re.I))
    T = verkleiden(id_, T, j['materials'], cfg, re.compile(cfg.get('lack', r'^(body|bodycolor|carpaint|.*_body|bodypaint|paint)$'), re.I))
    T = umbau.scheinwerfer(T, cfg, j['materials']); T = umbau.hinter_glas(T, j['materials'], re.compile(cfg.get('lack', r'^(body|bodycolor|carpaint|.*_body|bodypaint|paint|Metal_White)$') if id_ != 'felicia' else 'Metal_White', re.I)) if id_ in ('golf8', 'octavia') else T; umbau.kammern(T)
    lp = re.compile(cfg.get('lack', r'^(body|bodycolor|carpaint|.*_body|bodypaint|paint)$'), re.I); mt = j['materials']; tex = []; texi = {}
    def bildnr(i, gr, art, q):
        if i is None: return None
        s = j['textures'][i]['source'] if 'source' in j['textures'][i] else None
        if s is None: return None
        if (s, art) not in texi:
            im = bild(bilder[s], gr, 'RGB'); im = lackmaske(im, cfg.get('maskenfarbe')) if art == 'maske' else im; texi[(s, art)] = len(tex); tex.append(webp(im, q))
        return texi[(s, art)]
    alle = np.concatenate([t['P'] for t in T]); k = float(np.abs(alle).max()) * 1.001; S = []; Sk = {}; G = {}
    def stoff(m, li, rad=0):
        if (m, li, rad) in Sk: return Sk[(m, li, rad)]
        d = mt[m]; p = d.get('pbrMetallicRoughness', {}); c = p.get('baseColorFactor', [1, 1, 1, 1]); glas = d.get('alphaMode') == 'BLEND'; tr = lambda q: (q or {}).get('index'); bt = tr(p.get('baseColorTexture')); lack = 1 if lp.search(d['name']) and not glas and not rad else 0; mas = lack and cfg.get('maske') and bt is not None
        q = dict(c=[round(x, 3) for x in c], me=round(p.get('metallicFactor', 1), 3), ro=round(p.get('roughnessFactor', 1), 3)); a = bildnr(bt, 1024, 'maske' if mas else 'RGB', 80); o = bildnr(tr(p.get('metallicRoughnessTexture')), 512, 'RGB', 78); n = bildnr(tr(d.get('normalTexture')), 512, 'RGB', 82)
        for n_, w in (('t', a), ('o', o), ('n', n)):
            if w is not None: q[n_] = w
        if rad and not glas and not re.search('tyre|tire(?!d)|pneu|reifen|rubber|brake|cali', d['name'], re.I):  # helle Felgen: Aluminium statt weißer Farbe
            h_ = float(np.mean(c[:3])) * d.get('hell_rad', 1)
            if h_ > .16: q.update(me=.9, ro=.34, c=[round(x * min(1, .42 / h_), 3) for x in c[:3]] + list(c[3:])); q.pop('o', None)
        if lack: q['l'] = (3 if 'maskenfarbe' in cfg else 2) if mas else 1
        if glas: q['g'] = 1
        if d['name'] == 'Kennzeichen': q['kz'] = 1  # bleibt beim Lackieren unberührt
        if li: q['li'] = li
        Sk[(m, li, rad)] = len(S); S.append(q); return Sk[(m, li, rad)]
    def sammeln(L, rolle):
        for t in L: li = mt[t['m']]['licht'] if 'licht' in mt[t['m']] else 2 if 'glasvorn' in cfg and re.search(cfg['glasvorn'], mt[t['m']]['name']) and t['P'][:, 2].mean() < -cfg['L'] * .36 and np.ptp(t['P'][:, 0]) < .5 else licht(t['o'], mt[t['m']]['name']) if mt[t['m']].get('alphaMode') == 'BLEND' or re.search('phare|headl|light', mt[t['m']]['name'], re.I) else 0; G.setdefault((rolle, stoff(t['m'], li, int(rolle[0] == 'r'))), []).append(t)
    lr = [t for t in T if LENK.search(t['o'])]; ha = [] if 'ohnehaube' in cfg else [t for t in T if HAUBE.search(t['o'])]; rest = [t for t in T if not any(t is x for x in lr + ha)]; info = {}
    if lr:
        V = np.concatenate([t['P'] for t in lr]); mi = (V.min(0) + V.max(0)) / 2; ac = np.linalg.svd(V - V.mean(0), full_matrices=False)[2][2]; ac = ac if ac[2] > 0 else -ac; mi, ac = LR or (mi, ac); H = alle[:, 1].max(); auge = [mi[0], min(H - .13, mi[1] + .33), mi[2] + .5]; info['cab'] = dict(a=[round(float(x), 3) for x in auge], l=[round(float(x), 4) for x in mi], ln=[round(float(x), 4) for x in ac])
        lr[:] = [dict(t, P=t['P'] - mi) for t in lr]  # Kopie: der Verkehr braucht die Lage im Wagen
    if ha:
        V = np.concatenate([t['P'] for t in ha]); info['h'] = [0, round(float(np.percentile(V[:, 1], 97)), 3), round(float(V[:, 2].max()), 3)]; pv = np.array(info['h'])
        ha[:] = [dict(t, P=t['P'] - pv) for t in ha]  # Kopie: der Verkehr braucht die Lage im Wagen
    sammeln(rest, 'k'); sammeln(lr, 's'); sammeln(ha, 'h'); arten = []
    HR = {}
    for t in (t for a in ax for t in a['teil']):  # Helligkeit der Räder dort messen, wo sie im Bild liegen
        b = (mt[t['m']].get('pbrMetallicRoughness', {}).get('baseColorTexture') or {}).get('index')
        if b is not None: im = np.asarray(bild(bilder[j['textures'][b]['source']], 512, 'RGB')).astype(float).mean(2) / 255; u = t['U'].reshape(-1, 3, 2).mean(1) % 1; HR.setdefault(t['m'], []).append(im[((1 - u[:, 1]) % 1 * im.shape[0]).astype(int).clip(0, im.shape[0] - 1), (u[:, 0] * im.shape[1]).astype(int).clip(0, im.shape[1] - 1)] ** 2.2)
    for m, L in HR.items(): mt[m]['hell_rad'] = float(np.percentile(np.concatenate(L), 70))
    for i, a in enumerate(ax):  # gleiche Räder nur einmal ablegen
        for t in a['teil']: t['P'] = (t['P'] - np.array([a['x'], a['y'] + boden, a['z'] + z0]))
        n = sum(len(t['P']) for t in a['teil']); w = next((q for q, (m, b) in enumerate(arten) if m == n and abs(b - a['breit']) < .03), None)
        if w is None: w = len(arten); arten.append((n, a['breit'])); sammeln(a['teil'], f'r{w}')
        a['w'] = w
    teile = []
    for (rolle, s), L in G.items():
        P, N, U = (np.concatenate([t[x] for t in L]) for x in 'PNU'); tx = any(x in S[s] for x in 'ton'); U = np.stack([U[:, 0], 1 - U[:, 1]], 1)
        if tx:  # Kacheln außerhalb 0 bis 1 je Dreieck zurückholen
            D = U.reshape(-1, 3, 2); D = D - np.floor(D.mean(1, keepdims=True) + 1e-6); U = D.reshape(-1, 2)
        else: U = np.zeros_like(U)
        teile.append(dict(r=rolle, s=s, **packen(P, N, U, k)))
    lo, hi = alle.min(0), alle.max(0); hi[2] = cfg.get('ende', hi[2])  # ende: verirrte Punkte hinter dem Heck zählen nicht zur Länge
    r = float(np.mean([a['r'] for a in ax])); q = dict(L=round(float(hi[2] - lo[2]), 3), B=cfg.get('B') or round(float(np.percentile(np.abs(alle[:, 0]), 98.5) * 2), 3), H=round(float(np.percentile(alle[:, 1], 99.7)), 3), wb=round(float(hinten - (ax[0]['z'] + z0)), 3), r=round(r, 3), tr=round(float(ax[0]['x']), 3), vo=round(float(-lo[2]), 3), col=cfg['farbe'], ax=[[round(float(a['z']), 3), round(float(a['x']), 3), a['w'], round(float(a['r']), 3)] for a in ax])
    ex = j['asset'].get('extras', {}); q['von'] = [re.sub(r' \(http.*', '', ex.get('author', '')), re.sub(r' \(http.*', '', ex.get('license', '')), ex.get('title', ''), ex.get('source', '')]
    os.makedirs(ziel + '/js/f', exist_ok=True); hd = dict(k=round(k, 5), q=q, s=S, t=tex, p=teile, **info); open(f'{ziel}/js/f/{id_}.js', 'w').write(f'/* erzeugt von render/fremd.py aus "{q["von"][2]}" von {q["von"][0]}, {q["von"][1]} */\n(globalThis.KFZ.FREMD = globalThis.KFZ.FREMD || {{}}).{id_} = ' + json.dumps(hd, separators=(',', ':')) + ';\n')
    n = sum(p['a'] for p in teile) // 3; stufen(id_, ziel, j, bilder, T, ax, lp, cfg, q); print(id_, 'Achsen', len(ax), 'r', q['r'], 'L', q['L'], 'B', q['B'], 'H', q['H'], 'wb', q['wb'], 'Dreiecke', n, 'Stoffe', len(S), 'Teile', len(teile), 'cab' in info and 'Innenraum' or '', 'h' in info and 'Haube' or '', os.path.getsize(f'{ziel}/js/f/{id_}.js') // 1000, 'kB', os.path.getsize(f'{ziel}/js/f/v_{id_}.js') // 1000, 'kB', flush=True)


def stufen(id_, ziel, j, bilder, T, ax, lp, cfg, q):
    """Verkehr: ein Netz mit gemeinsamer Bildtafel (nah), eines nur mit Punktfarben (fern), dazu das Rad"""
    mt = j['materials']; TA = 1024; tafel = Image.new('RGBA', (TA, TA), (40, 40, 42, 255)); rm = []; nutz = {}
    for t in [*T, *[x for a in ax for x in a['teil']]]: nutz[t['m']] = nutz.get(t['m'], 0) + len(t['P'])
    bt = lambda m: (mt[m].get('pbrMetallicRoughness', {}).get('baseColorTexture') or {}).get('index'); mit = sorted([m for m in nutz if bt(m) is not None and 'source' in j['textures'][bt(m)]], key=lambda m: -nutz[m]); platz = {}; zellen = [(x * 512, y * 512, 512) for y in (0, 1) for x in (0, 1)][:3] + [(512 + x * 128, 512 + y * 128, 128) for y in range(3) for x in range(4)]
    for m in mit:
        if not zellen: break
        x, y, g = zellen.pop(0); c = mt[m]['pbrMetallicRoughness'].get('baseColorFactor', [1, 1, 1, 1]); im = Image.open(io.BytesIO(bilder[j['textures'][bt(m)]['source']])).convert('RGB').resize((g, g), Image.LANCZOS); im = lackmaske(im, cfg.get('maskenfarbe')) if lp.search(mt[m]['name']) and cfg.get('maske') else im.convert('RGBA'); a = np.asarray(im).astype(float).copy(); a[:, :, :3] += (255 - a[:, :, 3:]) * bool('maskenfarbe' in cfg and lp.search(mt[m]['name'])); a[:, :, :3] *= np.array(c[:3]) ** (1 / 2.2); tafel.paste(Image.fromarray(a.astype('u1'), 'RGBA'), (x, y)); platz[m] = (x, y, g)
    farbe = {}  # Stoffe ohne Bild: Farbfeld in der letzten Zeile
    for i, m in enumerate([m for m in nutz if m not in platz]):
        d = mt[m]; c = d.get('pbrMetallicRoughness', {}).get('baseColorFactor', [1, 1, 1, 1]); l = lp.search(d['name']) and d.get('alphaMode') != 'BLEND'; f = (255, 255, 255, 1) if l else (*[int(255 * min(1, x) ** (1 / 2.2)) for x in c[:3]], 255); x, y = 512 + (i % 32) * 16, 960 + (i // 32) * 16; tafel.paste(f, (x, y, x + 16, y + 16)); farbe[m] = ((x + 8) / TA, (y + 8) / TA)
    pal, pk = [], {}
    def mat(t):
        d = mt[t['m']]; p = d.get('pbrMetallicRoughness', {}); gl = d.get('alphaMode') == 'BLEND'; li = d['licht'] if 'licht' in d else licht(t['o'], d['name']) if gl or re.search('phare|headl|light', d['name'], re.I) else 0; l = bool(lp.search(d['name'])) and not gl; e = ([14, 18, 20] if gl and not li else [255, 255, 255]) + [8 if gl else int(255 * (p.get('roughnessFactor', .6) if 'metallicRoughnessTexture' not in p else .6)), int(255 * (min(.6, p.get('metallicFactor', 0)) if 'metallicRoughnessTexture' not in p else .1)), 255 if l else 0, 255 if l or gl else 0, li, 255]; s = tuple(e)
        if s not in pk: pk[s] = len(pal); pal.append(e)
        return pk[s]
    def netz(L):
        P, N, U, M = [], [], [], []
        for t in L:
            m = t['m']; u = np.stack([t['U'][:, 0], 1 - t['U'][:, 1]], 1)
            if m in platz: D = u.reshape(-1, 3, 2); D = np.clip(D - np.floor(D.mean(1, keepdims=True) + 1e-6), .004, .996).reshape(-1, 2); x, y, g = platz[m]; u = (D * g + np.array([x, y])) / TA
            else: u = np.tile(farbe[m], (len(u), 1))
            P.append(t['P'] + t['N'] * .008 if mt[m]['name'] == 'Kennzeichen' else t['P']); N.append(t['N']); U.append(u); M.append(np.full(len(u), mat(t)))
        return [np.concatenate(x) for x in (P, N, U, M)]
    def frei(P):
        """Dreiecke, von deren Mitte aus wenigstens eine Richtung ins Freie führt; Innenraum und verdeckte Lagen fallen weg, bevor ausgedünnt wird"""
        from mathutils.bvhtree import BVHTree
        T3 = P.reshape(-1, 3, 3); B = BVHTree.FromPolygons(P.tolist(), np.arange(len(P)).reshape(-1, 3).tolist()); m = T3.mean(1); g = np.cross(T3[:, 1] - T3[:, 0], T3[:, 2] - T3[:, 0]); g /= np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-12); aus = np.zeros(len(T3), bool)
        for h in (.12, .55, 1.45):
            for a in np.arange(0, 6.28, .785 if h < 1 else 3.14):
                d = np.array([np.cos(a) * np.cos(h), np.sin(h), np.sin(a) * np.cos(h)])
                for i in np.nonzero(~aus & (np.abs(g @ d) > .08))[0]: aus[i] = B.ray_cast((m[i] + d * .003).tolist(), d.tolist(), 20)[0] is None
        return aus
    def duenn(L, ziel_, rand_=0, raster=1000):
        """Dreieckszahl mit Blender senken, Bildlage und Stoff bleiben erhalten"""
        P, N, U, M = L; n = len(P) // 3
        if n <= ziel_: return L
        _, e, inv = np.unique(np.round(P * raster).astype(np.int64), axis=0, return_index=True, return_inverse=True); f = inv.reshape(-1, 3); ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); einmal = np.zeros(len(f), bool); einmal[np.unique(np.sort(f, 1), axis=0, return_index=True)[1]] = True; ok &= einmal | (raster == 1000); f = f[ok]; k3 = np.repeat(ok, 3); me = bpy.data.meshes.new('d'); me.from_pydata(P[e].tolist(), [], f.tolist()); uv = me.uv_layers.new(); uv.uv.foreach_set('vector', U[k3].reshape(-1)); at = me.attributes.new('m', 'INT', 'FACE'); at.data.foreach_set('value', M[k3][::3].astype('i4')); o = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(o); mo = o.modifiers.new('d', 'DECIMATE'); mo.ratio = ziel_ / len(f)
        if rand_:  # offene Ränder der Blechteile stehen lassen, sonst klaffen Fugen
            K2 = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); k2, zahl = np.unique(K2, axis=0, return_counts=True); rand = np.unique(k2[zahl == 1]); g_ = o.vertex_groups.new(name='frei'); g_.add(np.setdiff1d(np.arange(len(e)), rand).tolist(), 1, 'REPLACE'); mo.vertex_group = 'frei'; mo.vertex_group_factor = rand_
       
        d = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); d.calc_loop_triangles(); nt = len(d.loop_triangles); tv = np.empty(nt * 3, int); d.loop_triangles.foreach_get('vertices', tv); tl = np.empty(nt * 3, int); d.loop_triangles.foreach_get('loops', tl); tp = np.empty(nt, int); d.loop_triangles.foreach_get('polygon_index', tp); c = np.empty(len(d.vertices) * 3); d.vertices.foreach_get('co', c); c = c.reshape(-1, 3); u2 = np.empty(len(d.loops) * 2); d.uv_layers[0].uv.foreach_get('vector', u2); mm = np.empty(len(d.polygons), 'i4'); d.attributes['m'].data.foreach_get('value', mm)
        P2 = c[tv]; g = np.cross(P2[1::3] - P2[::3], P2[2::3] - P2[::3]); fl = np.linalg.norm(g, axis=1, keepdims=True); g = g / np.maximum(fl, 1e-12); s = np.zeros_like(c); np.add.at(s, tv, np.repeat(g * fl, 3, 0)); s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-12); g3 = np.repeat(g, 3, 0); sn = s[tv]; N2 = np.where((sn * g3).sum(1, keepdims=True) > .75, sn, g3); return [P2, N2, u2.reshape(-1, 2)[tl], np.repeat(mm[tp], 3)]
    gross = lambda t: np.linalg.norm(np.ptp(t['P'], axis=0)) > .12; aussen = [t for t in T if (re.search(r'hood|bonnet|haube|capot', t['o'], re.I) or not re.search(r'engine|suspension|_inner|doorcard|seat|dash|gearkn|exhaust_in|steer|transfer', t['o'], re.I)) and gross(t)]; nah = netz(aussen); nah = duenn([x[np.repeat(frei(nah[0]), 3)] for x in nah] if 'sicht' in cfg else nah, cfg.get('sicht', 9000), *((4, 160) if 'sicht' in cfg else ())); K_ = float(max(np.abs(nah[0]).max(), 1e-3)) * 1.001; fern = duenn(nah if 'sicht' in cfg else netz([t for t in aussen if np.linalg.norm(np.ptp(t['P'], axis=0)) > .35]), 1400, *((0, 22) if 'sicht' in cfg else ())); im = np.asarray(tafel); u = fern[2]; c = im[(u[:, 1] * TA).astype(int).clip(0, TA - 1), (u[:, 0] * TA).astype(int).clip(0, TA - 1)]
    fp, fk, fm = [], {}, []  # Punktfarben für die ferne Stufe
    for i in range(0, len(u), 3):
        a = c[i:i + 3].mean(0); p = pal[int(fern[3][i])]; l = 255 if p[5] and a[3] < 128 else 0; e = tuple([int(x // 16 * 16 + 8) if p[0] == 255 else y for x, y in zip(a[:3], p[:3])] + p[3:5] + [l] + p[6:])
        if e not in fk:
            if len(fp) >= 250: e = min(fk, key=lambda w: sum((x - y) ** 2 for x, y in zip(w[:3], e[:3])))
            else: fk[e] = len(fp); fp.append(list(e))
        fm += [fk[e]] * 3
    def reifen(L):  # Reifen (reicht an den Rand) und Felge einzeln, sonst verschwindet der Reifen beim Ausdünnen
        r = [np.linalg.norm(t['P'][:, 1:], axis=1).max() for t in L]; A = [t for t, x in zip(L, r) if x > .92 * max(r)]; B = [t for t, x in zip(L, r) if x <= .92 * max(r)]; T_ = [duenn(netz(q), 700 if not (A and B) else z_) for q, z_ in ((A, 320), (B, 420)) if q]; return [np.concatenate(x) for x in zip(*T_)]
    rad = [reifen(next(a for a in ax if a['w'] == w)['teil']) for w in sorted({a['w'] for a in ax})]; kr = 1.0; z = dict(k=round(K_, 5), q=q, c=pal, t=webp(tafel, 80), n=packen(*nah[:3], K_, nah[3]), f=dict(packen(*fern[:3], K_, np.array(fm)), c=fp), r=[packen(*r[:3], kr, r[3]) for r in rad]); del z['f']['u']
    open(f'{ziel}/js/f/v_{id_}.js', 'w').write(f'/* erzeugt von render/fremd.py: Verkehrsstufen zu {id_} */\n(globalThis.KFZ.FREMDV = globalThis.KFZ.FREMDV || {{}}).{id_} = ' + json.dumps(z, separators=(',', ':')) + ';\n')


if __name__ == '__main__':
    for i in sys.argv[3:]: bauen(i, sys.argv[1], sys.argv[2])
