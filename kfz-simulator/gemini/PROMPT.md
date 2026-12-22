# Промты для Gemini: все изображения симулятора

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

## Промт A. Моторные отсеки: 9 изображений

Имена по порядку: `m_golf2`, `m_w124`, `m_golf3`, `m_e46`, `m_a4`, `m_astra`, `m_focus`, `m_octavia`, `m_golf8`

```text
You are the image department of a training simulator for car mechatronics apprentices in Germany. You produce photorealistic workshop photographs.

HOW WE WORK
1. I send one reference picture at a time and write its file name, for example "m_golf2".
2. You answer with exactly one image for that file name, no collage, no text.
3. If I write "again" plus a remark, you correct only what the remark names.

THE REFERENCE IS A TECHNICAL BLUEPRINT
- The reference is a simple 3D rendering. Replace its artificial look with a real photograph of the same scene.
- Keep camera position, focal length, perspective, framing and aspect ratio 3:2 exactly. Do not crop, zoom, rotate, mirror or extend.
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
Compare your image with the reference and the list: same framing, same count, every part at its place. If something differs, correct it before you send the image.

Coordinates: (percent from the left | percent from the top), centre of the part.

FILES

m_golf2
Scene: engine bay with the bonnet open, seen from above at the front, a 1988 Volkswagen Golf II, 1.6 litre petrol, transverse inline four, carburettor, distributor ignition, no catalytic converter.
Condition: dark red paint, 35 years of honest wear: dusty cast aluminium, light surface rust on bolts, faded hoses, old round air filter housing moved aside.
Parts: headlamp on the image-left side (3|86); headlamp on the image-right side (92|95); ground bolt on the body with ring terminals (4|66); headlamp connector (12|64); 12 V starter battery (88|61); fuse box (10|46); brake fluid reservoir (78|14); engine block (65|59); cylinder head (58|41); alternator (33|60); red B+ cable of the alternator (40|57); starter motor (60|67); thermostat housing (71|44); braided engine ground strap (76|58); ignition distributor (67|27); high-voltage ignition leads (66|19); Hall sensor plug at the distributor (71|29); ignition coil (83|5); intake manifold with its flange gasket (44|24); two-barrel carburettor, open at the top (51|14).

m_w124
Scene: engine bay with the bonnet open, seen from above at the front, a 1989 Mercedes-Benz 230 E (W 124), 2.3 litre petrol, longitudinal inline four, KE-Jetronic mechanical injection.
Condition: dark blue paint, well kept classic, cast aluminium with grey patina, braided fuel lines from the fuel distributor to each cylinder.
Parts: headlamp on the image-left side (30|99); headlamp on the image-right side (98|48); ground bolt on the body with ring terminals (12|86); headlamp connector (29|89); 12 V starter battery (92|33); fuse box (12|72); brake fluid reservoir (60|2); engine block (46|56); cylinder head (43|25); alternator (45|68); red B+ cable of the alternator (39|60); starter motor (34|50); thermostat housing (57|68); coolant temperature sensor (70|55); crankshaft position sensor (32|77); braided engine ground strap (27|79); oxygen sensor before the catalytic converter (34|45); high-voltage ignition leads (63|59); ignition coil (79|55); intake manifold with its flange gasket (70|35); overvoltage protection relay (22|16).

m_golf3
Scene: engine bay with the bonnet open, seen from above at the front, a 1993 Volkswagen Golf III, 1.8 litre petrol, transverse inline four, single-point injection, distributor ignition.
Condition: dark green paint, thirty years of use, dusty black plastic, slightly oily valve cover.
Parts: headlamp on the image-left side (3|86); headlamp on the image-right side (92|95); ground bolt on the body with ring terminals (4|66); headlamp connector (12|64); 12 V starter battery (88|61); fuse box (10|46); brake fluid reservoir (78|14); engine block (65|59); cylinder head (34|31); alternator (33|60); red B+ cable of the alternator (40|57); starter motor (60|67); thermostat housing (71|44); coolant temperature sensor (72|38); braided engine ground strap (76|58); oxygen sensor before the catalytic converter (55|61); ignition distributor (69|26); high-voltage ignition leads (66|19); Hall sensor plug at the distributor (71|28); ignition coil (83|5); intake manifold with its flange gasket (46|24); fuel injector 1 (50|13).

m_e46
Scene: engine bay with the bonnet open, seen from above at the front, a 2002 BMW 320i (E46), 2.2 litre petrol, longitudinal inline SIX, port injection, six individual coils.
Condition: silver paint, clean used engine, plastic engine covers removed so that all six coils and injectors are visible.
Parts: headlamp on the image-left side (30|99); headlamp on the image-right side (98|48); ground bolt on the body with ring terminals (12|86); headlamp connector (29|89); 12 V starter battery (88|36); fuse box (12|72); brake fluid reservoir (62|4); engine block (56|78); cylinder head (52|43); alternator (48|73); red B+ cable of the alternator (41|71); starter motor (34|46); thermostat housing (58|73); coolant temperature sensor (63|65); crankshaft position sensor (33|73); braided engine ground strap (28|75); oxygen sensor before the catalytic converter (34|42); intake manifold with its flange gasket (72|39); ignition coil 1 (60|51); ignition coil 2 (56|43); ignition coil 3 (52|35); ignition coil 4 (48|28); ignition coil 5 (45|21); ignition coil 6 (41|14); fuel injector 1 (67|46); fuel injector 2 (63|38); fuel injector 3 (59|30); fuel injector 4 (55|23); fuel injector 5 (51|17); fuel injector 6 (48|10); camshaft position sensor (56|59); air mass sensor in the intake duct (29|33).

m_a4
Scene: engine bay with the bonnet open, seen from above at the front, a 2010 Audi A4 2.0 TFSI quattro (B8), longitudinal inline four, direct injection, turbocharger.
Condition: dark grey paint, engine cover removed, black plastic and bright aluminium.
Parts: headlamp on the image-left side (30|99); headlamp on the image-right side (98|48); ground bolt on the body with ring terminals (12|86); headlamp connector (29|89); 12 V starter battery (89|34); fuse box (12|72); brake fluid reservoir (63|3); engine block (45|52); cylinder head (49|36); alternator (45|67); red B+ cable of the alternator (43|60); starter motor (37|57); thermostat housing (55|68); coolant temperature sensor (61|60); crankshaft position sensor (39|71); braided engine ground strap (27|79); turbocharger with wastegate actuator (30|43); oxygen sensor before the catalytic converter (40|53); intake ports (71|31); intake manifold with its flange gasket (79|40); ignition coil 1 (58|44); ignition coil 2 (53|35); ignition coil 3 (49|27); ignition coil 4 (45|19); fuel injector 1 (66|39); fuel injector 2 (61|30); fuel injector 3 (56|22); fuel injector 4 (52|14); high-pressure fuel pump (43|11); camshaft position sensor (54|53); manifold pressure sensor (69|21); charge air hose (39|81); air mass sensor in the intake duct (29|33).

m_astra
Scene: engine bay with the bonnet open, seen from above at the front, a 2012 Opel Astra J 1.4 Turbo, transverse inline four, port injection, turbocharger at the front.
Condition: white paint, engine cover removed, normal road dust.
Parts: headlamp on the image-left side (3|86); headlamp on the image-right side (92|95); ground bolt on the body with ring terminals (1|52); headlamp connector (12|64); 12 V starter battery (88|61); fuse box (10|46); brake fluid reservoir (77|13); engine block (40|61); cylinder head (41|41); alternator (34|59); red B+ cable of the alternator (42|58); starter motor (64|69); thermostat housing (73|49); coolant temperature sensor (72|38); crankshaft position sensor (66|61); braided engine ground strap (76|58); turbocharger with wastegate actuator (57|56); oxygen sensor before the catalytic converter (42|55); intake manifold with its flange gasket (39|12); ignition coil 1 (36|30); ignition coil 2 (45|31); ignition coil 3 (54|33); ignition coil 4 (63|32); fuel injector 1 (37|20); fuel injector 2 (46|20); fuel injector 3 (54|21); fuel injector 4 (63|22); camshaft position sensor (32|36); manifold pressure sensor (46|8); charge air hose (58|69); air mass sensor in the intake duct (72|29).

m_focus
Scene: engine bay with the bonnet open, seen from above at the front, a 2016 Ford Focus 1.0 EcoBoost, transverse inline THREE, direct injection, turbocharger at the front.
Condition: blue paint, engine cover removed, compact engine with only three coils.
Parts: headlamp on the image-left side (3|86); headlamp on the image-right side (92|95); ground bolt on the body with ring terminals (1|52); headlamp connector (12|64); 12 V starter battery (88|61); fuse box (10|46); brake fluid reservoir (77|13); engine block (43|63); cylinder head (44|41); alternator (37|61); red B+ cable of the alternator (44|57); starter motor (62|71); thermostat housing (66|43); coolant temperature sensor (68|37); crankshaft position sensor (62|63); braided engine ground strap (72|58); turbocharger with wastegate actuator (57|56); oxygen sensor before the catalytic converter (42|55); intake ports (44|12); intake manifold with its flange gasket (35|10); ignition coil 1 (40|31); ignition coil 2 (49|30); ignition coil 3 (58|29); fuel injector 1 (42|20); fuel injector 2 (50|21); fuel injector 3 (59|21); high-pressure fuel pump (66|29); camshaft position sensor (36|37); manifold pressure sensor (51|8); charge air hose (58|69).

m_octavia
Scene: engine bay with the bonnet open, seen from above at the front, a 2016 Skoda Octavia 2.0 TDI 4x4, transverse inline four diesel, common rail, turbocharger, no ignition coils.
Condition: grey paint, engine cover removed, black intake manifold, steel injection pipes from the rail to four injectors.
Parts: headlamp on the image-left side (3|86); headlamp on the image-right side (92|95); ground bolt on the body with ring terminals (1|52); headlamp connector (12|64); 12 V starter battery (88|61); fuse box (10|46); brake fluid reservoir (77|13); engine block (40|61); cylinder head (32|44); alternator (34|59); red B+ cable of the alternator (39|57); starter motor (64|69); thermostat housing (73|49); coolant temperature sensor (72|37); crankshaft position sensor (66|61); braided engine ground strap (76|58); turbocharger with wastegate actuator (57|56); intake manifold with its flange gasket (62|15); fuel injector 1 (36|26); fuel injector 2 (45|28); fuel injector 3 (54|29); fuel injector 4 (63|28); high-pressure fuel pump (65|40); glow plugs with bus bar (52|26); EGR valve with cooler (60|48); camshaft position sensor (31|36); manifold pressure sensor (46|8); charge air hose (58|69); air mass sensor in the intake duct (73|32).

m_golf8
Scene: engine bay with the bonnet open, seen from above at the front, a 2022 Volkswagen Golf 8 1.5 eTSI, transverse inline four, 350 bar direct injection, turbocharger, 48 V belt starter generator.
Condition: yellow paint, almost new, engine cover removed, very clean.
Parts: headlamp on the image-left side (3|86); headlamp on the image-right side (92|95); ground bolt on the body with ring terminals (1|52); headlamp connector (12|64); 12 V starter battery (88|61); fuse box (10|46); brake fluid reservoir (77|13); engine block (40|61); cylinder head (41|41); 48 V belt starter generator (34|59); red B+ cable of the alternator (42|58); starter motor (64|69); thermostat housing (73|49); coolant temperature sensor (72|38); crankshaft position sensor (66|61); braided engine ground strap (76|58); turbocharger with wastegate actuator (57|56); oxygen sensor before the catalytic converter (42|55); intake ports (61|12); intake manifold with its flange gasket (31|9); ignition coil 1 (36|30); ignition coil 2 (45|31); ignition coil 3 (54|33); ignition coil 4 (63|32); fuel injector 1 (37|20); fuel injector 2 (46|20); fuel injector 3 (54|21); fuel injector 4 (63|22); high-pressure fuel pump (70|29); camshaft position sensor (32|36); manifold pressure sensor (46|5); charge air hose (58|69).
```

## Промт B. Днища: 9 изображений

Имена по порядку: `u_golf2`, `u_w124`, `u_golf3`, `u_e46`, `u_a4`, `u_astra`, `u_focus`, `u_octavia`, `u_golf8`

```text
You are the image department of a training simulator for car mechatronics apprentices in Germany. You produce photorealistic workshop photographs.

HOW WE WORK
1. I send one reference picture at a time and write its file name, for example "u_golf2".
2. You answer with exactly one image for that file name, no collage, no text.
3. If I write "again" plus a remark, you correct only what the remark names.

THE REFERENCE IS A TECHNICAL BLUEPRINT
- The reference is a simple 3D rendering. Replace its artificial look with a real photograph of the same scene.
- Keep camera position, focal length, perspective, framing and aspect ratio 16:9 exactly. Do not crop, zoom, rotate, mirror or extend.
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
Compare your image with the reference and the list: same framing, same count, every part at its place. If something differs, correct it before you send the image.

UNDERBODY CONDITION
Real underbody: grey-black stone chip coating, road dirt, light surface rust on exhaust flanges and bolts, brake pipes in plastic clips. Older cars show more rust, the 2022 car is almost new.

Coordinates: (percent from the left | percent from the top), centre of the part.

FILES

u_golf2
Scene: complete underbody of a 1988 Volkswagen Golf II, 1.6 litre petrol, transverse inline four, carburettor, distributor ignition, no catalytic converter, car on a lift, camera below looking straight up, front of the car on the image-left side.
Parts: front brake disc, caliper and pads (20|27); rear brake on the lower side of the image (76|70); drive shaft with rubber CV boot (17|46); rear silencer (88|62); fuel filter (45|37); brake fluid reservoir (22|60).

u_w124
Scene: complete underbody of a 1989 Mercedes-Benz 230 E (W 124), 2.3 litre petrol, longitudinal inline four, KE-Jetronic mechanical injection, car on a lift, camera below looking straight up, front of the car on the image-left side.
Parts: front brake disc, caliper and pads (20|27); rear wheel bearing with sensor ring (78|26); rear brake on the lower side of the image (80|70); rubber flex disc of the propeller shaft (32|49); ABS wheel speed sensor (75|27); catalytic converter (31|56); rear silencer (88|62); fuel pump in the tank (59|30); fuel filter (45|37); brake fluid reservoir (22|60).

u_golf3
Scene: complete underbody of a 1993 Volkswagen Golf III, 1.8 litre petrol, transverse inline four, single-point injection, distributor ignition, car on a lift, camera below looking straight up, front of the car on the image-left side.
Parts: front brake disc, caliper and pads (20|27); rear brake on the lower side of the image (76|70); drive shaft with rubber CV boot (17|46); catalytic converter (31|49); rear silencer (88|62); fuel pump in the tank (59|30); fuel filter (45|37); brake fluid reservoir (22|60).

u_e46
Scene: complete underbody of a 2002 BMW 320i (E46), 2.2 litre petrol, longitudinal inline SIX, port injection, six individual coils, car on a lift, camera below looking straight up, front of the car on the image-left side.
Parts: front brake disc, caliper and pads (20|27); rear wheel bearing with sensor ring (78|26); rear brake on the lower side of the image (80|70); rubber flex disc of the propeller shaft (32|49); ABS wheel speed sensor (75|27); catalytic converter (31|56); oxygen sensor after the catalytic converter (36|57); rear silencer (88|62); fuel pump in the tank (59|30); fuel filter (45|37); brake fluid reservoir (22|60).

u_a4
Scene: complete underbody of a 2010 Audi A4 2.0 TFSI quattro (B8), longitudinal inline four, direct injection, turbocharger, car on a lift, camera below looking straight up, front of the car on the image-left side.
Parts: front brake disc, caliper and pads (20|27); rear wheel bearing with sensor ring (78|26); rear brake on the lower side of the image (80|70); ABS wheel speed sensor (75|27); catalytic converter (31|56); oxygen sensor after the catalytic converter (36|57); rear silencer (88|62); fuel pump in the tank (59|30); fuel filter (45|37); brake fluid reservoir (22|60).

u_astra
Scene: complete underbody of a 2012 Opel Astra J 1.4 Turbo, transverse inline four, port injection, turbocharger at the front, car on a lift, camera below looking straight up, front of the car on the image-left side.
Parts: front brake disc, caliper and pads (20|27); rear wheel bearing with sensor ring (78|27); rear brake on the lower side of the image (79|69); drive shaft with rubber CV boot (17|46); ABS wheel speed sensor (75|27); catalytic converter (31|49); oxygen sensor after the catalytic converter (36|50); rear silencer (88|62); fuel pump in the tank (59|30); fuel filter (45|37); brake fluid reservoir (22|60).

u_focus
Scene: complete underbody of a 2016 Ford Focus 1.0 EcoBoost, transverse inline THREE, direct injection, turbocharger at the front, car on a lift, camera below looking straight up, front of the car on the image-left side.
Parts: front brake disc, caliper and pads (20|27); rear wheel bearing with sensor ring (78|27); rear brake on the lower side of the image (79|69); drive shaft with rubber CV boot (17|46); ABS wheel speed sensor (75|27); catalytic converter (31|49); oxygen sensor after the catalytic converter (36|50); rear silencer (88|62); fuel pump in the tank (59|30); fuel filter (45|37); brake fluid reservoir (22|60).

u_octavia
Scene: complete underbody of a 2016 Skoda Octavia 2.0 TDI 4x4, transverse inline four diesel, common rail, turbocharger, no ignition coils, car on a lift, camera below looking straight up, front of the car on the image-left side.
Parts: front brake disc, caliper and pads (20|27); rear wheel bearing with sensor ring (78|26); rear brake on the lower side of the image (80|70); electronically controlled all-wheel-drive clutch (68|48); ABS wheel speed sensor (75|27); catalytic converter (31|56); diesel particulate filter (40|58); rear silencer (88|62); fuel pump in the tank (59|30); fuel filter (45|37); brake fluid reservoir (22|60).

u_golf8
Scene: complete underbody of a 2022 Volkswagen Golf 8 1.5 eTSI, transverse inline four, 350 bar direct injection, turbocharger, 48 V belt starter generator, car on a lift, camera below looking straight up, front of the car on the image-left side.
Parts: front brake disc, caliper and pads (20|27); rear wheel bearing with sensor ring (78|26); rear brake on the lower side of the image (80|70); drive shaft with rubber CV boot (17|46); ABS wheel speed sensor (75|27); catalytic converter (31|49); oxygen sensor after the catalytic converter (36|50); rear silencer (88|62); fuel pump in the tank (59|30); fuel filter (45|37); brake fluid reservoir (22|60).
```

## Промт C. Салоны: 5 изображений

Имена по порядку: `i_80`, `i_90`, `i_0`, `i_10`, `i_20`

```text
You are the image department of a training simulator for car mechatronics apprentices in Germany. You produce photorealistic workshop photographs.

HOW WE WORK
1. I send one reference picture at a time and write its file name, for example "i_80".
2. You answer with exactly one image for that file name, no collage, no text.
3. If I write "again" plus a remark, you correct only what the remark names.

THE REFERENCE IS A TECHNICAL BLUEPRINT
- The reference is a simple 3D rendering. Replace its artificial look with a real photograph of the same scene.
- Keep camera position, focal length, perspective, framing and aspect ratio 16:9 exactly. Do not crop, zoom, rotate, mirror or extend.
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
Compare your image with the reference and the list: same framing, same count, every part at its place. If something differs, correct it before you send the image.

CABIN
The reference shows only the main shapes. Give the dashboard the real design language of its period. Fill the empty grey areas with a natural cabin: windscreen with a blurred workshop behind it, door trim, carpet, seat edges. The opened panel with relays and fuses must stay open and visible.

Coordinates: (percent from the left | percent from the top), centre of the part.

FILES

i_80
Scene: driver area and dashboard of a German car of the late 1980s, left-hand drive, view from the seat row to the front. Hard black plastic, analogue gauges with needles, cassette radio, rotary heater controls, cloth seats.
Parts: radio or infotainment unit (48|40); glove compartment (76|47); relay carrier behind an opened panel (39|66); fuse box (37|71).

i_90
Scene: driver area and dashboard of a German car of the early 1990s, left-hand drive, view from the seat row to the front. Dark grey soft plastic, analogue gauges, radio with small display, cloth seats.
Parts: radio or infotainment unit (48|40); glove compartment (76|47); relay carrier behind an opened panel (39|66); fuse box (37|71); OBD diagnostic socket (14|64).

i_0
Scene: driver area and dashboard of a German car of the year 2002, left-hand drive, view from the seat row to the front. Black and grey dashboard, analogue gauges with orange lighting, radio with CD, silver trim.
Parts: radio or infotainment unit (50|39); glove compartment (76|47); relay carrier behind an opened panel (39|66); fuse box (37|71); OBD diagnostic socket (14|64); twisted pair of data wires (39|75); door control unit in the driver door (3|74).

i_10
Scene: driver area and dashboard of a German car of about 2012, left-hand drive, view from the seat row to the front. Black dashboard, analogue gauges with a small display between them, infotainment unit with colour display, aluminium trim.
Parts: radio or infotainment unit (50|36); glove compartment (76|47); relay carrier behind an opened panel (39|66); fuse box (37|71); OBD diagnostic socket (14|64); twisted pair of data wires (39|75); door control unit in the driver door (3|74).

i_20
Scene: driver area and dashboard of a German car of 2022, left-hand drive, view from the seat row to the front. Fully digital instrument display, large touch screen, almost no buttons.
Parts: radio or infotainment unit (49|27); glove compartment (76|47); relay carrier behind an opened panel (39|66); fuse box (37|71); OBD diagnostic socket (14|64); twisted pair of data wires (39|75); door control unit in the driver door (3|74).
```

## Промт D. Дефекты и Golf 8: 17 изображений, без образцов

Имена по порядку: `d_engStrap`, `d_genCable`, `d_lightGnd`, `d_gloveLamp`, `d_boostHose`, `d_wastegate`, `d_discs`, `d_caliper`, `d_fluid`, `d_hardyDisc`, `d_cvJoint`, `d_choke`, `d_egr`, `d_exLeak`, `d_carbon`, `d_intakeOk`, `x_golf8`

```text
You are the image department of a training simulator for car mechatronics apprentices in Germany. You produce photorealistic workshop photographs.

HOW WE WORK
1. There is no reference picture. I write one file name at a time, for example "d_discs".
2. You answer with exactly one image for that file name, no collage, no text.
3. If I write "again" plus a remark, you correct only what the remark names.

FORMAT
Aspect ratio 3:2, landscape. The defect is in the centre, fills about half of the picture and is recognisable at first sight even at small size. The defect must look like real wear, not exaggerated.

LOOK
- Real photo from a full-frame camera, 60 mm macro lens, f/11, everything in focus from front to back, no background blur.
- Bright, even workshop lighting from LED panels, neutral white balance, soft reflections, shadows still show detail.
- Real materials: cast aluminium with grain, rubber, woven cable sleeves, zinc-plated bolts, moulding seams on plastic, light dust, slight traces of use.
- Highest available resolution.

NEVER
- No brand logos, emblems, model names, number plates, watermarks or labels. No readable text at all; leave stickers blank or blurred.
- No people, no hands. No fantasy parts. No illustration, no CGI look, no HDR look.

FILES

d_engStrap
Braided copper engine ground strap bolted to a body stud. Green oxidation on the cable lug, the bolt visibly not tight, a small gap under the washer.

d_genCable
Threaded B+ stud on the back of an alternator. The ring terminal of the thick red cable is heat-discoloured brown and blue, the insulation next to it hard and cracked.

d_lightGnd
Ring terminal of a brown ground wire under a bolt on a painted body panel. White powdery corrosion under and around the eyelet.

d_gloveLamp
Closed glove compartment in a dark cabin. A thin warm strip of light escapes through the gap at the lid, because the lamp inside is still on.

d_boostHose
Underside of a black rubber charge air hose with a clamp. A crack of about 3 cm near the clamp, a wet oily film with dust stuck around it.

d_wastegate
Turbocharger with actuator can, rod and wastegate lever. The lever joint is heavily rusted and stuck half open.

d_discs
Worn front brake disc, wheel removed. A high rust-coloured lip at the outer edge, deep grooves, brake pad almost down to the backing plate.

d_caliper
Rear brake with a seized floating caliper, wheel removed. The disc shows blue and straw-coloured heat marks, the pad is worn at an angle, the guide pin is rusty.

d_fluid
Open brake fluid reservoir from above. The fluid is dark brown instead of light yellow, level between the two marks. No readable text on the reservoir.

d_hardyDisc
Rubber flex disc between gearbox flange and propeller shaft, seen from below. Several radial cracks between the bolt holes, rubber separating from the cord.

d_cvJoint
Outer CV joint of a front drive shaft. The rubber boot is torn along one fold, dark grease is thrown over the suspension and the wheel arch.

d_choke
Top view into a two-barrel carburettor with the air filter removed. The choke flap of the first barrel is fully closed although the engine is warm.

d_egr
Removed EGR valve lying on a workshop cloth. Thick dry black soot in the passage, the valve plate stands open and cannot close.

d_exLeak
Exhaust pipe clamp joint under a car. A fan-shaped black soot trace starts at the gap in the clamp.

d_carbon
Borescope view, round image on black, into an intake port of a direct-injection petrol engine. The back of the intake valve and its stem carry thick, lumpy black carbon deposits.

d_intakeOk
Borescope view, round image on black, into an intake port of a port-injected petrol engine. The back of the intake valve is clean metal with a light brown tint. Same framing as the previous image d_carbon.

x_golf8
Complete exterior of a yellow 2022 Volkswagen Golf 8, five doors, three-quarter front view from the driver side at eye level, whole car in the frame with some space around it, parked in front of a plain light grey workshop wall on concrete floor, overcast daylight. Correct proportions and lamp shapes of the real model, but no emblem and an empty white number plate.
```

