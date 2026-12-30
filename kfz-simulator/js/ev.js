/* Elektrofahrzeug K-E400: 400-V-System, Zwischenkreis, Isolationsnetz */
(function (G) {
  const K = (G.KFZ = G.KFZ || {});
  const t = (de, ru, en) => ({ de, ru, en });
  class Ev {
    constructor(fault) {
      this.fault = fault; this.U = 396; this.t = 0;
      this.ign = true; this.lvOff = false; this.plugOut = false; this.locked = false; this.gloves = false; this.fence = false;
      this.dc = 396;          // Zwischenkreisspannung
      this.testerOk = false; this.zero = false; this.recheck = false; this.shock = null;
      this.off = new Set();   // getrennte HV-Komponenten
      this.Y = { inv: 24e6, obc: 31e6, ekv: fault === 'hvComp' ? 21e3 : 18e6, ptc: fault === 'hvPtc' ? 27e3 : 22e6, cable: 60e6 };
      this.dtc = true;
    }
    get contactor() { return this.ign && !this.lvOff && !this.plugOut && !this.fault; }
    get stuckLive() { return !this.plugOut; } // ohne Servicestecker gilt die Batterieseite als aktiv
    step(dt) {
      this.t += dt;
      // passive Entladung des Zwischenkreises: C = 600 µF, R = 68 kΩ → τ ≈ 41 s
      if (this.ign && !this.lvOff && !this.plugOut) this.dc = this.U; else this.dc *= Math.exp(-dt / 41);
    }
    /** Isolationswiderstand HV gegen Fahrzeugmasse, Parallelschaltung aller angeschlossenen Teile */
    iso() { let g = 1 / this.Y.cable; for (const k of ['inv', 'obc', 'ekv', 'ptc']) if (!this.off.has(k)) g += 1 / this.Y[k]; return 1 / g; }
    static limit(U, ac) { return U * (ac ? 500 : 100); } // UN R100: 100 Ω/V DC, 500 Ω/V wenn AC-Kreise galvanisch verbunden sind
  }
  Ev.PARTS = {
    inv: { n: t('Leistungselektronik / Inverter', 'Инвертор', 'Power electronics / inverter'), e: 2350, aw: 26 },
    obc: { n: t('Ladegerät (OBC)', 'Бортовая зарядка (OBC)', 'On-board charger (OBC)'), e: 1480, aw: 22 },
    ekv: { n: t('Elektrischer Klimakompressor', 'Компрессор кондиционера', 'Electric A/C compressor'), e: 980, aw: 24 },
    ptc: { n: t('HV-PTC-Heizer', 'Нагреватель PTC', 'HV cabin heater (PTC)'), e: 420, aw: 18 },
  };
  K.Ev = Ev;
})(globalThis);
