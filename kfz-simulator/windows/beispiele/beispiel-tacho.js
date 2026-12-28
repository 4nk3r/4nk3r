/* Beispiel für einen Programm-Mod: misst die Zeit von 0 auf 100 km/h und die Höchstgeschwindigkeit.
   Пример программного мода: замеряет разгон до 100 км/ч и максимальную скорость. */
let start = null, max = 0;
Mod.an('takt', (dt, G) => {
  const v = G.v * 3.6; max = Math.max(max, v);
  if (v < 1) start = 0; else if (start !== null) { start += dt; if (v >= 100) { Mod.meldung('0–100 km/h: ' + start.toFixed(1) + ' s'); start = null; } }
});
Mod.knopf('Vmax', () => { Mod.meldung('max. ' + Math.round(max) + ' km/h'); max = 0; });
