/* Form der Landschaft: Der Plan (stadt_plan.js) ist ein ordentliches Raster, die Welt ist es nicht.
   welt(x, z) biegt den Plan: Gassen winden sich um den Markt, Landstraßen schwingen durch die Hügel, die Autobahn zieht weite Bögen.
   Verkehr, Ampeln, Höfe und Zusammenstöße rechnen weiter im Plan. Bild, Kamera und Fahrphysik laufen in der Welt. Ohne three.js, in node prüfbar. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), { sin, cos, exp, hypot, atan2, max, min } = Math, s1 = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  /* Drehung um einen Platz, nach außen abklingend: flächentreu, Straßen laufen schräg auf die Mitte zu. x, z, Winkel, Reichweite */
  const WIRBEL = [[2, 42, 0.44, 150], [-262, 138, -0.26, 92], [262, 236, 0.22, 84], [1048, 96, 0.3, 112], [2884, 92, -0.5, 138]];
  /** Plan nach Welt: [x, z] */
  function welt(x, z) {
    let u = 0, v = 0; /* Gewerbe am Nordrand und die Autobahn bleiben gerade oder gestreckt */ const nord = s1(-292, -110, z), alt = 1 - s1(425, 480, x), ost = s1(840, 905, x) * (1 - s1(1215, 1270, x)), land = s1(430, 520, x) * (1 - s1(785, 865, x)), fern = s1(1236, 1340, x), auto = fern * (1 - s1(2540, 2690, x)), stadt2 = s1(2640, 2740, x);
    if (nord > 0) { const w = nord * (alt + ost * 0.8); if (w > 0) { u += w * 14 * sin(z / 60 + x / 190 + 0.7); v += w * 13 * sin(x / 74 + z / 210 + 1.1); } if (land > 0) { v += nord * land * 28 * sin((x - 440) / 62); u += nord * land * 11 * sin(z / 64 + x / 120); } }
    if (auto > 0) { const la = s1(-60, 70, z); v += auto * 20 * sin((x - 1236) / 205) * s1(-225, -110, z); if (la > 0) { v += auto * la * 24 * sin(x / 47 + z / 260); u += auto * la * 13 * sin(z / 54 + x / 260); } }
    if (stadt2 > 0) { const w = stadt2 * s1(-190, -40, z); u += w * 13 * sin(z / 56 + x / 200 + 2); v += w * 13 * sin(x / 66 + z / 200); }
    let X = x, Z = z; for (const [a, b, w, R] of WIRBEL) { const dx = x - a, dz = z - b, q = (dx * dx + dz * dz) / (R * R); if (q > 6) continue; const t = w * exp(-q) * (1 - q * q / 36) ** 2 * nord, c = cos(t) - 1, s = sin(t); X += dx * c - dz * s; Z += dx * s + dz * c; }
    return [X + u, Z + v];
  }
  /** Höhe über dem Fluss in m. Altstadt und Hafen liegen eben, die zweite Stadt auf einem Rücken */
  function hoehe(x, z) {
    if (z < -232 || x < 452) return 0; const t = s1(-226, -120, z); let h = 0; const wald = s1(455, 560, x) * (1 - s1(760, 850, x)) * s1(5, 120, z); if (wald > 0) h += wald * (3.6 - 3.6 * cos((x - 455) / 62)) * (0.8 + 0.2 * sin(z / 90));
    const l = s1(1262, 1400, x) * (1 - s1(2380, 2560, x)) * s1(-50, 90, z); if (l > 0) h += l * (4.3 + 4.3 * sin(x / 90 + z / 180)); h += 12 * s1(2400, 2710, x) * (1 - s1(3190, 3420, x)) * t * (1 - s1(330, 620, z)); return h;
  }
  const E = 0.25;
  /** Ableitung: wohin zeigen ein Meter nach Osten und ein Meter nach Süden */
  const jac = (x, z) => { const a = welt(x + E, z), b = welt(x - E, z), c = welt(x, z + E), d = welt(x, z - E), k = 0.5 / E; return [(a[0] - b[0]) * k, (c[0] - d[0]) * k, (a[1] - b[1]) * k, (c[1] - d[1]) * k]; };
  /** Welt nach Plan, von einem Schätzwert aus */
  function plan(X, Z, x = X, z = Z) { for (let i = 0; i < 12; i++) { const p = welt(x, z), ex = X - p[0], ez = Z - p[1]; if (Math.abs(ex) + Math.abs(ez) < 1e-5) break; const J = jac(x, z), d = J[0] * J[3] - J[1] * J[2] || 1; x += (J[3] * ex - J[1] * ez) / d; z += (J[0] * ez - J[2] * ex) / d; } return [x, z]; }
  /** Richtung im Plan nach Welt und zurück, als Einheitsvektor */
  const richt = (x, z, dx, dz, J = jac(x, z)) => { const a = J[0] * dx + J[1] * dz, b = J[2] * dx + J[3] * dz, l = hypot(a, b) || 1; return [a / l, b / l]; }, richtPlan = (x, z, a, b, J = jac(x, z)) => { const d = J[0] * J[3] - J[1] * J[2] || 1, dx = (J[3] * a - J[1] * b) / d, dz = (J[0] * b - J[2] * a) / d, l = hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  /** Gieren: h im Plan nach Welt. Blickrichtung ist (-sin h, -cos h) */
  const gier = (x, z, h) => { const r = richt(x, z, -sin(h), -cos(h)); return atan2(-r[0], -r[1]); }, gierPlan = (x, z, h) => { const r = richtPlan(x, z, -sin(h), -cos(h)); return atan2(-r[0], -r[1]); };
  /** Mittlere Drehung ohne Scherung, für Dinge ohne Fahrtrichtung */
  const dreh = (x, z) => { const J = jac(x, z); return atan2(J[1] - J[2], J[0] + J[3]); };
  /** Gefälle in der Welt: Höhe je Meter nach Osten und Süden */
  const hang = (x, z) => { const a = (hoehe(x + 1, z) - hoehe(x - 1, z)) / 2, b = (hoehe(x, z + 1) - hoehe(x, z - 1)) / 2; if (!a && !b) return [0, 0]; const J = jac(x, z), d = J[0] * J[3] - J[1] * J[2] || 1; return [(a * J[3] - b * J[2]) / d, (b * J[0] - a * J[1]) / d]; };
  /* Schnelle Fassung für alles, was sich bewegt: Ableitung und Gefälle auf einem Netz von 6 m, erst berechnet, wenn jemand dort ist */
  const S = 6, X0 = -620, Z0 = -520, NX = 680, NZ = 190, T = new Float32Array(NX * NZ * 6), da = new Uint8Array(NX * NZ), eck = (i, j) => { const k = j * NX + i; if (!da[k]) { da[k] = 1; const x = X0 + i * S, z = Z0 + j * S; T.set([...jac(x, z), ...hang(x, z)], k * 6); } return k * 6; };
  const misch = (x, z, a, n, o) => { const u = (x - X0) / S, w = (z - Z0) / S, i = Math.floor(u), j = Math.floor(w); if (i < 0 || j < 0 || i >= NX - 1 || j >= NZ - 1) return null; const p = u - i, q = w - j, A = eck(i, j) + a, B = eck(i + 1, j) + a, C = eck(i, j + 1) + a, D = eck(i + 1, j + 1) + a; for (let k = 0; k < n; k++) o[k] = (T[A + k] * (1 - p) + T[B + k] * p) * (1 - q) + (T[C + k] * (1 - p) + T[D + k] * p) * q; return o; };
  const jacF = (x, z, o = [1, 0, 0, 1]) => misch(x, z, 0, 4, o) || jac(x, z), hangF = (x, z, o = [0, 0]) => misch(x, z, 4, 2, o) || hang(x, z);
  const J1 = [1, 0, 0, 1], H1 = [0, 0];
  /** Starrer Rahmen an einer Stelle, 4x4 spaltenweise: bildet den Plan rund um (x, z) auf die Welt ab. h: Fahrtrichtung im Plan, sonst mittlere Drehung. o: Zielfeld */
  function rahmen(x, z, h, o = new Float64Array(16)) {
    const p = welt(x, z), J = jacF(x, z, J1); let a; if (h === undefined) a = atan2(J[1] - J[2], J[0] + J[3]); else { const fx = -sin(h), fz = -cos(h); a = atan2(-(J[0] * fx + J[1] * fz), -(J[2] * fx + J[3] * fz)) - h; } const c = cos(a), s = sin(a), g = hangF(x, z, H1), y = hoehe(x, z), l = Math.sqrt(1 + g[0] * g[0] + g[1] * g[1]), ny = 1 / l, nx = -g[0] / l, nz = -g[1] / l;
    /* Drehung um die Hochachse, danach Kippen der Senkrechten auf die Hangnormale */ const k = 1 / (1 + ny), T = [1 - nx * nx * k, nx, -nx * nz * k, -nx, ny, -nz, -nx * nz * k, nz, 1 - nz * nz * k] /* Zeilen */, R = [c, 0, s, 0, 1, 0, -s, 0, c], M = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M.push(T[i * 3] * R[j] + T[i * 3 + 1] * R[3 + j] + T[i * 3 + 2] * R[6 + j]);
    o[0] = M[0]; o[1] = M[3]; o[2] = M[6]; o[3] = 0; o[4] = M[1]; o[5] = M[4]; o[6] = M[7]; o[7] = 0; o[8] = M[2]; o[9] = M[5]; o[10] = M[8]; o[11] = 0; o[12] = p[0] - M[0] * x - M[2] * z; o[13] = y - M[3] * x - M[5] * z; o[14] = p[1] - M[6] * x - M[8] * z; o[15] = 1; return o;
  }
  K.Form = { welt, plan, jac, hoehe, hang, richt, richtPlan, gier, gierPlan, dreh, rahmen, jacF, hangF, WIRBEL };
})(globalThis);
