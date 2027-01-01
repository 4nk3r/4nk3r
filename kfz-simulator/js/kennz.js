/* Kennzeichen: jedes Fahrzeug bekommt aus seiner Kennung ein eigenes Schild, ohne dass etwas gespeichert werden muss.
   Aufbau nach Anlage 2 und 4 FZV: Unterscheidungszeichen, ein oder zwei Buchstaben, bis zu vier Ziffern, höchstens acht Stellen. Gesperrte Buchstabenpaare bleiben außen vor.
   Rot (06, § 41 FZV) für Händler und Werkstätten, Kurzzeitkennzeichen (03 oder 04, § 42 FZV) mit gelbem Feld. MBR für Mainbrück ist erfunden. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), BU = 'ABCDEFGHJKLMNPRSTUVWXYZ', NIE = new Set(['HJ', 'KZ', 'NS', 'SA', 'SS', 'AH', 'HH', 'IS', 'SD']);
  /* Häufigkeit der Herkunft auf den Straßen von Mainbrück */ const ORT = [['MBR', 46], ['F', 11], ['OF', 8], ['HU', 6], ['MTK', 5], ['DA', 5], ['GG', 4], ['FB', 3], ['HG', 3], ['WI', 3], ['AB', 2], ['GI', 1], ['MZ', 1], ['KS', 1], ['FD', 1]], SUM = ORT.reduce((a, o) => a + o[1], 0);
  const wuerfel = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
  /** id: Kennung, v: Fahrzeug aus K.VEHICLES oder null, o.art: rot, kurz, ohne; o.ort erzwingt die Zulassungsstelle. Liefert { ort, rest, art } */
  K.kennz = (id, v, o = {}) => {
    const r = wuerfel('kz' + id); for (let i = 0; i < 4; i++) r(); let x = r() * SUM, ort = o.ort || ORT.find((q) => (x -= q[1]) <= 0)?.[0] || 'MBR'; if (o.art === 'ohne') return { ort: '', rest: '', art: 'ohne' }; if (o.art === 'rot' || o.art === 'kurz') { ort = 'MBR'; return { ort, rest: (o.art === 'rot' ? '06' : r() < 0.5 ? '03' : '04') + String(100 + Math.floor(r() * 899)), art: o.art }; }
    const H = v && v.y && v.y < 1996 && r() < 0.45 ? 'H' : v?.fuel === 'el' ? 'E' : '', b = () => BU[Math.floor(r() * BU.length)]; let w = b(); if (r() < 0.84) { do w = b() + b(); while (NIE.has(w)); } const frei = 8 - ort.length - w.length - H.length, n = Math.min(frei, [1, 2, 3, 3, 3, 4, 4][Math.floor(r() * 7)]); return { ort, rest: `${w} ${Math.max(1, Math.floor(r() * (10 ** n - 1)) + 1)}${H}`, art: 'n' };
  };
  K.kennzText = (q) => (q.art === 'ohne' ? '' : `${q.ort}${q.art === 'n' ? ' ' : '-'}${q.rest}`);
  /** Eigener Wagen: zugelassen auf den Betrieb, mit Kurzzeit- oder rotem Kennzeichen, sonst ohne */
  K.kennzEigen = (c, s) => K.kennz('c' + c.id, K.VEHICLES[c.veh], c.zul ? (c.leih || c.alt ? {} : { ort: 'MBR' }) : (c.kk ?? -1) >= s.day ? { art: 'kurz' } : s.q?.includes('rot') ? { art: 'rot' } : { art: 'ohne' });
  /** Kundenwagen: an der Person, damit Stammkunden ihr Schild behalten */
  K.kennzKunde = (o) => K.kennz('k' + (o.i ?? o.id) + o.veh, K.VEHICLES[o.veh]);
  /** Wagen aus einer Anzeige: beim Händler rot, sonst das alte Schild oder keines */
  K.kennzAnzeige = (l, art) => K.kennz('a' + l.s, K.VEHICLES[l.veh], art ? { art } : {});
  /* Lage am Modell, je Schild: x, y, Art (1 einzeilig 520 x 110, 2 zweizeilig 255 x 130), z, Neigung. Zuerst vorn, dann hinten */
  K.KZO = {
    a4: [0, 0.438, 1, -2.212, 0, 0, 0.764, 1, 2.197, 0],
    abschlepp: [0, 0.64, 1, -3.359, 0.05, 0, 0.74, 1, 4.165, 0.139],
    ace: [0, 0.4, 1, -2.102, -0.051, 0, 0.8, 1, 1.803, -0.004],
    ambulanz: [0, 0.444, 2, -2.433, -0.05, 0, 0.49, 2, 2.884, 0.079],
    asti: [0, 0.44, 1, -2.01, -0.018, 0, 0.759, 1, 1.812, -0.02],
    astra: [0, 0.5, 1, -2.31, -0.05, 0, 0.66, 1, 2.161, -0.124],
    bmw1: [0, 0.46, 1, -2.096, -0.001, 0, 0.491, 1, 2.104, 0.14],
    bokaroo: [0, 0.56, 1, -1.985, -0.05, -0.4, 0.619, 2, 2.217, 0.14],
    bus: [0, 0.569, 1, -5.266, 0, 0, 0.569, 1, 6.511, 0.002],
    ce124: [0, 0.42, 1, -2.182, -0.048, 0, 0.74, 1, 2.418, 0.316],
    compact: [0, 0.42, 1, -1.344, 0.05, 0, 0.77, 1, 1.265, -0.14],
    conquer: [0, 0.485, 2, -2.162, -0.05, -0.324, 0.746, 2, 2.445, 0],
    dafcf: [0, 0.445, 1, -3.138, -0.05, 0, 0.78, 1, 2.737, -0.141],
    doutrive: [0, 0.419, 1, -2.211, -0.05, 0, 0.618, 2, 2.139, 0.14],
    ducato: [0, 0.5, 1, -2.665, -0.05, -0.45, 0.9, 1, 2.637, 0.005],
    e36: [0, 0.42, 1, -2.09, 0.05, 0, 0.71, 2, 2.17, 0],
    e46: [0, 0.47, 1, -2.144, 0.05, 0, 0.765, 1, 2.249, -0.14],
    eugene: [0, 0.545, 1, -2.1, 0, 0.543, 0.527, 2, 2.155, 0.14],
    ev: [0, 0.42, 1, -2.275, -0.05, 0, 0.8, 1, 2.375, -0.14],
    exterm: [0, 0.4, 1, -2.315, 0.018, 0, 0.68, 1, 2.207, -0.14],
    fairh: [0, 0.42, 1, -2.454, -0.05, 0, 0.693, 2, 2.574, -0.14],
    felicia: [0, 0.385, 1, -2.081, 0, 0, 0.7, 1, 1.762, -0.038],
    focus: [0, 0.47, 1, -2.226, 0.05, 0, 0.8, 1, 2.032, -0.14],
    focusst: [0, 0.47, 1, -2.226, 0.05, 0, 0.8, 1, 2.032, -0.14],
    frvan: [0, 0.498, 1, -2.32, 0.036, -0.45, 0.62, 1, 1.83, -0.009],
    golf2: [0, 0.47, 1, -2.07, -0.001, 0, 0.8, 1, 1.868, -0.14],
    golf4: [0, 0.435, 1, -2.127, 0, 0, 0.469, 1, 2.027, 0],
    golf8: [0, 0.5, 1, -2.191, 0, 0, 0.72, 1, 2.022, 0.012],
    kiri10: [0, 0.446, 1, -2.206, 0.05, 0, 0.8, 1, 2.263, -0.073],
    kiri86: [-0.34, 0.449, 1, -2.09, -0.05, 0, 0.68, 1, 2.236, -0.14],
    lasley: [0, 0.31, 1, -1.502, 0.05, 0, 0.498, 2, 1.479, -0.14],
    lct: [-0.45, 0.642, 1, -3.16, -0.051, 0.232, 0.663, 1, 3.312, -0.139],
    lct07: [0, 0.55, 1, -3.017, 0.05, -0.015, 0.635, 1, 3.244, -0.105],
    libeccio: [0, 0.43, 1, -2.325, 0.05, 0, 0.8, 1, 1.946, -0.107],
    lightb: [0, 0.495, 1, -2.214, -0.05, 0.279, 0.869, 2, 2.368, -0.034],
    m3: [0, 0.47, 1, -2.145, 0.05, 0, 0.765, 1, 2.25, -0.14],
    md: [0, 0.69, 1, -3.16, 0, -0.556, 1.235, 2, 3.51, 0],
    milano: [0, 0.385, 1, -1.946, -0.05, 0, 0.734, 1, 1.703, -0.14],
    muell: [0, 0.58, 1, -3.585, 0.051, 0, 0.62, 1, 4.681, 0],
    mustang: [0, 0.3, 1, -2.143, 0.049, 0, 0.534, 2, 2.338, 0.14],
    negot: [0, 0.357, 1, -2.475, -0.05, 0, 0.65, 2, 2.472, -0.14],
    octavia: [0, 0.47, 1, -2.246, 0.041, 0, 0.8, 1, 2.349, -0.12],
    phoenix: [0, 0.36, 1, -2.238, -0.05, 0, 0.513, 2, 2.534, 0.14],
    post: [0, 0.55, 1, -2.433, 0.05, 0, 0.66, 1, 2.483, 0.04],
    riverside: [0, 0.339, 1, -2.281, -0.05, 0, 0.399, 2, 2.259, 0.14],
    saba: [0, 0.3, 1, -2.29, -0.05, 0, 0.57, 1, 2.14, 0.14],
    scania: [0, 0.6, 1, -3.356, -0.051, 0, 0.74, 1, 3.574, 0.14],
    scania4: [0, 0.595, 1, -3.4, -0.051, 0, 0.8, 1, 1.875, -0.139],
    shvan: [0.008, 0.493, 2, -2.341, -0.05, 0.008, 0.541, 2, 2.769, 0.083],
    sialia: [0, 0.42, 1, -1.898, 0.05, 0.009, 0.564, 2, 2.124, -0.14],
    sigil: [0.019, 0.432, 1, -2.356, 0, 0.019, 0.77, 1, 2.325, -0.14],
    sprinter: [0, 0.435, 1, -2.749, -0.025, -0.42, 0.64, 1, 2.951, 0.14],
    stadtbus: [0, 0.4, 1, -4.816, -0.05, 0, 1.02, 1, 5.51, 0],
    urban: [0, 0.5, 1, -2.123, -0.05, 0, 0.819, 1, 2.146, 0.14],
    vwt3: [0, 0.62, 1, -2.365, 0.05, 0, 0.454, 1, 2.158, -0.003],
    w124: [0, 0.42, 1, -2.182, -0.048, 0, 0.74, 1, 2.418, 0.316] };
})(globalThis);
