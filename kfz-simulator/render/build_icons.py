"""Symbole -> js/icons.js. Aufruf: build_icons.py <Ordner @mdi/svg/svg> <projekt>. Material Design Icons (Pictogrammers), Apache 2.0; eigene Zeichnungen unter OWN."""
import sys, re, json, os
D, R = sys.argv[1:3]
M = dict(werkstatt='car-wrench', karriere='trophy', stadt='city-variant', lernen='school', test='clipboard-check', labor='flask', stand='chart-box', fs='fullscreen', fsx='fullscreen-exit', hilfe='help', text='format-size', kupplung='car-clutch', play='play', wuerfel='dice-5', pruef='certificate', weiter='chevron-right', zurueck='chevron-left', weit='arrow-right', ok='check', nein='close', idee='lightbulb-on', buch='book-open-variant', info='car-info', ziel='flag-checkered',
 aus='power', zuend='key-variant', motor='engine', motoraus='engine-off', licht='car-light-dimmed', fan='fan', heck='car-defrost-rear', schloss='car-door-lock', schlossauf='car-door-lock-open', fahrt='road-variant', schnell='fast-forward', ton='volume-high', stumm='volume-off', stand2='robot-industrial', rolle='car-cruise-control',
 lenk='steering', rad='tire', laden='battery-charging', tank='gas-station', funke='lightning-bolt', chip='chip', netz='lan', abs='car-brake-abs', esp='car-esp', sich='fuse-blade', oel='oil', batt='car-battery', temp='coolant-temperature', glueh='heating-coil', dpf='air-filter', bremsw='car-brake-alert', schrift='tag-text', foto='image', wuerfel3='cube-outline',
 scope='sine-wave', tablet='tablet-dashboard', druck='gauge', kolben='piston', leck='weather-windy', gas='molecule-co2', rauch='smoke', thermo='thermometer', bremse='car-brake-hold', mess='ruler', tropfen='car-brake-fluid-level', blitz='flashlight', endo='magnify-scan', kolb2='test-tube', hv='car-electric', notiz='pencil-plus', los='play-circle', pumpe='pump', turbo='car-turbocharger',
 leer='battery-10', lampe='car-light-alert', co='molecule-co', kalt='snowflake-thermometer', ventil='valve', takt='metronome', getr='car-shift-pattern', schlauch='pipe-leak', filter='filter', welle='car-cog', relais='electric-switch',
 lupe='magnify', loesch='trash-can', neu='refresh', anruf='phone', liste='format-list-numbered', kopie='content-copy', uhr='timer-sand', uhr5='clock-fast', kamera='video-switch', tag='weather-sunny', morgen='weather-sunset-up', abend='weather-sunset-down', nacht='weather-night', regen='weather-pouring', hupe='bullhorn', strasse='car-arrow-left', q0='quality-low', q1='quality-medium', q2='quality-high', karte='map-search',
 autos='car-multiple', kasse='cash-multiple', haus='warehouse', kauf='cart', gebr='recycle', verk='tag', repar='hammer-wrench', team='account-plus', raus='account-minus', bank='bank', umzug='truck-fast', handel='handshake', koffer='toolbox', orden='medal', holen='car-key', mond='weather-sunset', woche='calendar-week', kalender='calendar', blatt='leaf', ps='speedometer', antrieb='car-traction-control', haendler='truck-flatbed', leihen='hand-extended', stecker='power-plug', steckerab='power-plug-off', nah='image-search', zuruck='arrow-left', schritt='shoe-print', karteb='book-cog', frage='chat-question', stern='star', leiter='stairs-up', gluehb='lightbulb', drehz='engine', pause='pause', regler='tune', ampel='traffic-light', fehler='alert-octagon', skip='skip-next', cam2='camera')
_rad = lambda y, c: ''.join(f'<rect x="{x}" y="{y}" width="4.500" height="7" rx="1.300"{c}/>' for x in (3.5, 16))
_ax = lambda y, c: f'<path d="M8 {y + 3.5}h8" stroke="currentColor" stroke-width="1.700"{c}/>'
_o = ' opacity=".28"'
OWN = {
 'achsev': _rad(2.5, '') + _ax(2.5, '') + _rad(14.5, _o) + _ax(14.5, _o),
 'achseh': _rad(2.5, _o) + _ax(2.5, _o) + _rad(14.5, '') + _ax(14.5, ''),
 'dmm': '<path fill-rule="evenodd" d="M7 1.500h10A2 2 0 0 1 19 3.500v17a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-17a2 2 0 0 1 2-2M7.500 4v4.500h9V4zM12 10.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9M11.200 11.800h1.600v3.600h-1.600z"/>',
 'clamp': '<path d="M10.600 2A5 5 0 0 0 9.300 11M13.400 2a5 5 0 0 1 1.300 9" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/><path fill-rule="evenodd" d="M8.200 11.500h7.600l.7 9.300a1.600 1.600 0 0 1-1.600 1.700H9.100a1.600 1.600 0 0 1-1.600-1.700zM9.800 14v3h4.400v-3z"/>',
 'start': '<path d="M19.800 8.200A9 9 0 1 0 21 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M21.600 3.600l-.4 6.200-5.400-3zM12.900 6l-5 7h3.500l-1 5.300 5.700-7.600h-3.700L14.300 6z"/>',
 'gaspedal': '<path d="M8 2.500h8a1.500 1.500 0 0 1 1.500 1.700l-1.700 14.500a2 2 0 0 1-2 1.800h-3.600a2 2 0 0 1-2-1.800L6.500 4.200A1.500 1.500 0 0 1 8 2.500"/><path d="M9.300 6.500h5.400M9.600 10h4.800M10 13.500h4" stroke="var(--ib,#0d1a2b)" stroke-width="1.500" stroke-linecap="round"/>',
 'brempedal': '<path d="M4.500 6h15A1.500 1.500 0 0 1 21 7.500v8a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 15.500v-8A1.500 1.500 0 0 1 4.500 6"/><path d="M7 9v5M10.300 9v5M13.700 9v5M17 9v5" stroke="var(--ib,#0d1a2b)" stroke-width="1.500" stroke-linecap="round"/>',
 'ru': '<clipPath id="fr"><circle cx="12" cy="12" r="10"/></clipPath><g clip-path="url(#fr)"><path fill="#fff" d="M2 2h20v7H2z"/><path fill="#1c57a7" d="M2 8.700h20v6.700H2z"/><path fill="#d52b1e" d="M2 15.300h20V22H2z"/></g>',
 'en': '<clipPath id="fe"><circle cx="12" cy="12" r="10"/></clipPath><g clip-path="url(#fe)"><path fill="#012169" d="M2 2h20v20H2z"/><path stroke="#fff" stroke-width="3.600" d="M2 2l20 20M22 2L2 22"/><path stroke="#c8102e" stroke-width="1.400" d="M2 2l20 20M22 2L2 22"/><path stroke="#fff" stroke-width="6" d="M12 2v20M2 12h20"/><path stroke="#c8102e" stroke-width="3.400" d="M12 2v20M2 12h20"/></g>',
 'de': '<clipPath id="fd"><circle cx="12" cy="12" r="10"/></clipPath><g clip-path="url(#fd)"><path fill="#16181a" d="M2 2h20v7H2z"/><path fill="#d00" d="M2 8.700h20v6.700H2z"/><path fill="#ffce00" d="M2 15.300h20V22H2z"/></g>',
}
I, miss = {}, []
for k, n in M.items():
    f = f'{D}/{n}.svg'
    if not os.path.exists(f): miss.append(f'{k}:{n}'); continue
    I[k] = '<path d="' + '" /><path d="'.join(re.findall(r' d="([^"]+)"', open(f).read())) + '"/>'
I.update(OWN); print(len(I), 'Symbole, fehlt:', miss)
open(R + '/js/icons.js', 'w').write('/* erzeugt von render/build_icons.py. Material Design Icons (pictogrammers.com), Apache 2.0; dmm, clamp, start, Pedale und Flaggen eigene Zeichnungen */\n(globalThis.KFZ = globalThis.KFZ || {}).ICO = ' + json.dumps(I, separators=(',', ':')) + ';\n')
