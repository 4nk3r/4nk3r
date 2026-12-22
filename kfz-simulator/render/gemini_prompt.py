"""Bildauftrag fuer Gemini erzeugen: gemini/PROMPT.md und die Vorlagenbilder.
Aufruf: python3 render/gemini_prompt.py <Ausgabeordner fuer Vorlagen>
Die Teilepositionen stammen aus js/hotspots.js, damit Bild und Trefferflaechen zusammenpassen."""
import json, os, subprocess, sys
from PIL import Image
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); os.makedirs(A + '/gemini', exist_ok=True)
JS = """globalThis.window=globalThis;for(const f of ['circuit','vehicles','car','faults'])require('%s/js/'+f+'.js');KFZ.T=x=>x;KFZ.L=a=>a;KFZ.PAGES={};require('%s/js/hotspots.js');process.stdout.write(JSON.stringify(KFZ.HOT))""" % (os.path.abspath(A), os.path.abspath(A))
HOT = json.loads(subprocess.run(['node', '-e', JS], capture_output=True, text=True, check=True).stdout)
N = {'battery': '12 V starter battery', 'engStrap': 'braided engine ground strap', 'starter': 'starter motor', 'generator': 'alternator', 'genCable': 'red B+ cable of the alternator', 'CKP': 'crankshaft position sensor', 'CMP': 'camshaft position sensor', 'CTS': 'coolant temperature sensor', 'MAF': 'air mass sensor in the intake duct', 'MAP': 'manifold pressure sensor', 'intakeGasket': 'intake manifold with its flange gasket', 'boostHose': 'charge air hose', 'wastegate': 'turbocharger with wastegate actuator', 'thermostat': 'thermostat housing', 'head': 'cylinder head', 'pistons': 'engine block', 'O2A': 'oxygen sensor before the catalytic converter', 'O2B': 'oxygen sensor after the catalytic converter', 'gpLight': 'ground bolt on the body with ring terminals', 'plugLight': 'headlamp connector', 'LPR': 'headlamp on the image-left side', 'LPL': 'headlamp on the image-right side', 'page:fuses': 'fuse box', 'fluid': 'brake fluid reservoir', 'carb': 'two-barrel carburettor, open at the top', 'dist': 'ignition distributor', 'DIST': 'Hall sensor plug at the distributor', 'COIL': 'ignition coil', 'wires': 'high-voltage ignition leads', 'ovpRelay': 'overvoltage protection relay', 'HPP': 'high-pressure fuel pump', 'intake': 'intake ports', 'GL': 'glow plugs with bus bar', 'EGR': 'EGR valve with cooler', 'padsFront': 'front brake disc, caliper and pads', 'bearing': 'rear wheel bearing with sensor ring', 'caliper': 'rear brake on the lower side of the image', 'WHL': 'ABS wheel speed sensor', 'cat': 'catalytic converter', 'exhaust': 'rear silencer', 'FP': 'fuel pump in the tank', 'filter': 'fuel filter', 'cv': 'drive shaft with rubber CV boot', 'hardy': 'rubber flex disc of the propeller shaft', 'HX': 'electronically controlled all-wheel-drive clutch', 'DPF': 'diesel particulate filter', 'radio': 'radio or infotainment unit', 'glovebox': 'glove compartment', 'relay': 'relay carrier behind an opened panel', 'page:can': 'OBD diagnostic socket', 'can': 'twisted pair of data wires', 'doorEcu': 'door control unit in the driver door'}
for k in range(1, 7): N[f'C{k}'] = f'ignition coil {k}'; N[f'INJ{k}'] = f'fuel injector {k}'
CAR = {
 'golf2': ('a 1988 Volkswagen Golf II, 1.6 litre petrol, transverse inline four, carburettor, distributor ignition, no catalytic converter', 'dark red paint, 35 years of honest wear: dusty cast aluminium, light surface rust on bolts, faded hoses, old round air filter housing moved aside'),
 'w124': ('a 1989 Mercedes-Benz 230 E (W 124), 2.3 litre petrol, longitudinal inline four, KE-Jetronic mechanical injection', 'dark blue paint, well kept classic, cast aluminium with grey patina, braided fuel lines from the fuel distributor to each cylinder'),
 'golf3': ('a 1993 Volkswagen Golf III, 1.8 litre petrol, transverse inline four, single-point injection, distributor ignition', 'dark green paint, thirty years of use, dusty black plastic, slightly oily valve cover'),
 'e46': ('a 2002 BMW 320i (E46), 2.2 litre petrol, longitudinal inline SIX, port injection, six individual coils', 'silver paint, clean used engine, plastic engine covers removed so that all six coils and injectors are visible'),
 'a4': ('a 2010 Audi A4 2.0 TFSI quattro (B8), longitudinal inline four, direct injection, turbocharger', 'dark grey paint, engine cover removed, black plastic and bright aluminium'),
 'astra': ('a 2012 Opel Astra J 1.4 Turbo, transverse inline four, port injection, turbocharger at the front', 'white paint, engine cover removed, normal road dust'),
 'focus': ('a 2016 Ford Focus 1.0 EcoBoost, transverse inline THREE, direct injection, turbocharger at the front', 'blue paint, engine cover removed, compact engine with only three coils'),
 'octavia': ('a 2016 Skoda Octavia 2.0 TDI 4x4, transverse inline four diesel, common rail, turbocharger, no ignition coils', 'grey paint, engine cover removed, black intake manifold, steel injection pipes from the rail to four injectors'),
 'golf8': ('a 2022 Volkswagen Golf 8 1.5 eTSI, transverse inline four, 350 bar direct injection, turbocharger, 48 V belt starter generator', 'yellow paint, almost new, engine cover removed, very clean')}
ERA = {'80': ('a German car of the late 1980s', 'hard black plastic, analogue gauges with needles, cassette radio, rotary heater controls, cloth seats'), '90': ('a German car of the early 1990s', 'dark grey soft plastic, analogue gauges, radio with small display, cloth seats'), '0': ('a German car of the year 2002', 'black and grey dashboard, analogue gauges with orange lighting, radio with CD, silver trim'), '10': ('a German car of about 2012', 'black dashboard, analogue gauges with a small display between them, infotainment unit with colour display, aluminium trim'), '20': ('a German car of 2022', 'fully digital instrument display, large touch screen, almost no buttons')}
FIND = [
 ('engStrap', 'Braided copper engine ground strap bolted to a body stud. Green oxidation on the cable lug, the bolt visibly not tight, a small gap under the washer.'),
 ('genCable', 'Threaded B+ stud on the back of an alternator. The ring terminal of the thick red cable is heat-discoloured brown and blue, the insulation next to it hard and cracked.'),
 ('lightGnd', 'Ring terminal of a brown ground wire under a bolt on a painted body panel. White powdery corrosion under and around the eyelet.'),
 ('gloveLamp', 'Closed glove compartment in a dark cabin. A thin warm strip of light escapes through the gap at the lid, because the lamp inside is still on.'),
 ('boostHose', 'Underside of a black rubber charge air hose with a clamp. A crack of about 3 cm near the clamp, a wet oily film with dust stuck around it.'),
 ('wastegate', 'Turbocharger with actuator can, rod and wastegate lever. The lever joint is heavily rusted and stuck half open.'),
 ('discs', 'Worn front brake disc, wheel removed. A high rust-coloured lip at the outer edge, deep grooves, brake pad almost down to the backing plate.'),
 ('caliper', 'Rear brake with a seized floating caliper, wheel removed. The disc shows blue and straw-coloured heat marks, the pad is worn at an angle, the guide pin is rusty.'),
 ('fluid', 'Open brake fluid reservoir from above. The fluid is dark brown instead of light yellow, level between the two marks. No readable text on the reservoir.'),
 ('hardyDisc', 'Rubber flex disc between gearbox flange and propeller shaft, seen from below. Several radial cracks between the bolt holes, rubber separating from the cord.'),
 ('cvJoint', 'Outer CV joint of a front drive shaft. The rubber boot is torn along one fold, dark grease is thrown over the suspension and the wheel arch.'),
 ('choke', 'Top view into a two-barrel carburettor with the air filter removed. The choke flap of the first barrel is fully closed although the engine is warm.'),
 ('egr', 'Removed EGR valve lying on a workshop cloth. Thick dry black soot in the passage, the valve plate stands open and cannot close.'),
 ('exLeak', 'Exhaust pipe clamp joint under a car. A fan-shaped black soot trace starts at the gap in the clamp.'),
 ('carbon', 'Borescope view, round image on black, into an intake port of a direct-injection petrol engine. The back of the intake valve and its stem carry thick, lumpy black carbon deposits.'),
 ('intakeOk', 'Borescope view, round image on black, into an intake port of a port-injected petrol engine. The back of the intake valve is clean metal with a light brown tint. Same framing as the previous image d_carbon.')]

RULES = """You are the image department of a training simulator for car mechatronics apprentices in Germany. You produce photorealistic workshop photographs.

HOW WE WORK
1. I send one reference picture at a time and write its file name, for example "{ex}".
2. You answer with exactly one image for that file name, no collage, no text.
3. If I write "again" plus a remark, you correct only what the remark names.

THE REFERENCE IS A TECHNICAL BLUEPRINT
- The reference is a simple 3D rendering. Replace its artificial look with a real photograph of the same scene.
- Keep camera position, focal length, perspective, framing and aspect ratio {ar} exactly. Do not crop, zoom, rotate, mirror or extend.
- Every listed part must stay at the listed place, at the same size and orientation, and must stay fully visible. The simulator uses these places as click targets. A shift of more than 2 % of the image width makes the picture unusable.
- Do not add, remove, merge or duplicate parts. The number of cylinders, coils, injectors, leads and pipes must match exactly.
- Do not cover parts with an engine cover, a cloth, tools, hands or deep shadow.

LOOK
- Real photo from a full-frame camera, 35 mm lens, f/11, everything in focus from front to back, no background blur.
- Bright, even workshop lighting from LED panels, neutral white balance, soft reflections, shadows still show detail.
- Real materials: cast aluminium with grain, rubber, woven cable sleeves, zinc-plated bolts, moulding seams on plastic, light dust, slight traces of use.
- Highest available resolution.

NEVER
- No brand logos, emblems, model names, number plates, watermarks or labels. No readable text at all; leave stickers blank or blurred.
- No people, no hands. No fantasy parts. No illustration, no CGI look, no HDR look.

CHECK BEFORE YOU ANSWER
Compare your image with the reference and the list: same framing, same count, every part at its place. If something differs, correct it before you send the image."""

def parts(k):
    h = HOT[k]; rows = {}
    for i, q in h['p'].items(): rows.setdefault(N[i] if i != 'generator' or k != 'm_golf8' else '48 V belt starter generator', []).append((round(q[1] / h['w'] * 100), round(q[2] / h['h'] * 100)))
    return '; '.join(f'{n} ({x}|{y})' for n, L in rows.items() for x, y in L)
def ref(k, ar):
    im = Image.open(f'{A}/img/{k}.webp').convert('RGB'); w, h = im.size; H = round(w * ar[1] / ar[0]); s = Image.new('RGB', (w, H)); o = (H - h) // 2 # fehlende Zeilen aus dem Rand fortsetzen
    s.paste(im.crop((0, 0, w, 1)).resize((w, max(1, o))), (0, 0)); s.paste(im.crop((0, h - 1, w, h)).resize((w, H - h - o + 1)), (0, o + h - 1)); s.paste(im, (0, o)); s.save(f'{OUT}/{k}.png')
L = {}
def group(t, ex, ar, blocks, extra=''): L[t] = RULES.replace('{ex}', ex).replace('{ar}', ar) + '\n\n' + extra + 'Coordinates: (percent from the left | percent from the top), centre of the part.\n\nFILES\n\n' + '\n\n'.join(blocks)
group('A', 'm_golf2', '3:2', [f'm_{v}\nScene: engine bay with the bonnet open, seen from above at the front, {c[0]}.\nCondition: {c[1]}.\nParts: {parts("m_" + v)}.' for v, c in CAR.items()])
group('B', 'u_golf2', '16:9', [f'u_{v}\nScene: complete underbody of {c[0]}, car on a lift, camera below looking straight up, front of the car on the image-left side.\nParts: {parts("u_" + v)}.' for v, c in CAR.items()], 'UNDERBODY CONDITION\nReal underbody: grey-black stone chip coating, road dirt, light surface rust on exhaust flanges and bolts, brake pipes in plastic clips. Older cars show more rust, the 2022 car is almost new.\n\n')
group('C', 'i_80', '16:9', [f'i_{e}\nScene: driver area and dashboard of {c[0]}, left-hand drive, view from the seat row to the front. {c[1][0].upper() + c[1][1:]}.\nParts: {parts("i_" + e)}.' for e, c in ERA.items()], 'CABIN\nThe reference shows only the main shapes. Give the dashboard the real design language of its period. Fill the empty grey areas with a natural cabin: windscreen with a blurred workshop behind it, door trim, carpet, seat edges. The opened panel with relays and fuses must stay open and visible.\n\n')
for v in CAR: ref('m_' + v, (3, 2)); ref('u_' + v, (16, 9))
for e in ERA: ref('i_' + e, (16, 9))
head = RULES.split('THE REFERENCE IS')[0].replace('1. I send one reference picture at a time and write its file name, for example "{ex}".', '1. There is no reference picture. I write one file name at a time, for example "d_discs".'); look = 'LOOK' + RULES.split('LOOK')[1].split('CHECK BEFORE')[0]
L['D'] = head + 'FORMAT\nAspect ratio 3:2, landscape. The defect is in the centre, fills about half of the picture and is recognisable at first sight even at small size. The defect must look like real wear, not exaggerated.\n\n' + look.replace('35 mm lens, f/11', '60 mm macro lens, f/11') + 'FILES\n\n' + '\n\n'.join(f'd_{k}\n{t}' for k, t in FIND) + '\n\nx_golf8\nComplete exterior of a yellow 2022 Volkswagen Golf 8, five doors, three-quarter front view from the driver side at eye level, whole car in the frame with some space around it, parked in front of a plain light grey workshop wall on concrete floor, overcast daylight. Correct proportions and lamp shapes of the real model, but no emblem and an empty white number plate.'
TIT = {'A': 'Промт A. Моторные отсеки: 9 изображений', 'B': 'Промт B. Днища: 9 изображений', 'C': 'Промт C. Салоны: 5 изображений', 'D': 'Промт D. Дефекты и Golf 8: 17 изображений, без образцов'}
FN = {'A': [f'm_{v}' for v in CAR], 'B': [f'u_{v}' for v in CAR], 'C': [f'i_{e}' for e in ERA], 'D': [f'd_{k}' for k, _ in FIND] + ['x_golf8']}
md = """# Промты для Gemini: все изображения симулятора

Всего 40 изображений в четырёх чатах. Промты написаны на английском, потому что так меньше риск неверно понятых технических терминов.

## Порядок работы

1. Открыть Gemini, выбрать создание изображений и самую сильную доступную модель.
2. Для каждого блока A, B, C, D начать **новый чат** и вставить промт целиком.
3. Прикрепить образец из архива, например `m_golf2.png`, и написать его имя: `m_golf2`. В блоке D образцы не нужны, достаточно имени.
4. Скачать результат в наибольшем размере и назвать так же: `m_golf2.png`.
5. Повторить для следующего имени. После 4 или 5 изображений начать новый чат с тем же промтом, иначе модель постепенно отходит от правил.

## Проверка перед сохранением

- Кадр не сдвинут и не обрезан: наложить на образец или сравнить углы.
- Число деталей верное: у BMW шесть катушек, у Focus три, у Octavia катушек нет.
- Нет надписей, эмблем и лишних деталей.
- Если что-то не так, написать `again` и замечание, например: `again: ignition coil 2 is missing at (45|31)`.

"""
for k in 'ABCD': md += f'## {TIT[k]}\n\nИмена по порядку: ' + ', '.join(f'`{f}`' for f in FN[k]) + f'\n\n```text\n{L[k]}\n```\n\n'
open(A + '/gemini/PROMPT.md', 'w').write(md)
print({k: len(v) for k, v in L.items()}, sum(map(len, FN.values())), 'Bilder,', len(os.listdir(OUT)), 'Vorlagen')
