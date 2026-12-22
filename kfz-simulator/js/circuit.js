/* Knotenpotentialverfahren (modified nodal analysis).
   Jede Quelle hat einen Innenwiderstand (Norton-Form), daher genügt eine Leitwertmatrix. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {});
  const GMIN = 1e-10; // Leckleitwert je Knoten, hält unverbundene Knoten lösbar

  class Net {
    constructor(ref) { this.ref = ref; this.els = []; this.map = new Map(); }
    n(name) {
      if (name === this.ref) return -1;
      let i = this.map.get(name);
      if (i === undefined) { i = this.map.size; this.map.set(name, i); }
      return i;
    }
    /** Widerstand */
    R(a, b, ohm, id) { this.els.push({ a, b, g: 1 / Math.max(ohm, 1e-6), e: 0, id }); return this; }
    /** Spannungsquelle a(+) gegen b(-) mit Innenwiderstand */
    V(a, b, volt, ri, id) { this.els.push({ a, b, g: 1 / ri, e: volt, id }); return this; }
    /** Stromquelle: Strom fließt durch das Element von a nach b */
    I(a, b, amp, id) { this.els.push({ a, b, g: 0, e: 0, i0: amp, id }); return this; }

    /* Die Leitwertmatrix ist symmetrisch und diagonaldominant: Elimination ohne Pivotsuche,
       Knoten mit den wenigsten Nachbarn zuerst. Bei baumartigen Bordnetzen nahezu lineare Laufzeit. */
    solve() {
      for (const x of this.els) { x.ia = this.n(x.a); x.ib = this.n(x.b); }
      const n = this.map.size, D = new Float64Array(n).fill(GMIN), b = new Float64Array(n), A = [];
      for (let i = 0; i < n; i++) A.push(new Map());
      for (const { ia, ib, g, e, i0 } of this.els) {
        if (ia === ib) continue;
        const q = g * e - (i0 || 0);
        if (ia >= 0) { D[ia] += g; b[ia] += q; }
        if (ib >= 0) { D[ib] += g; b[ib] -= q; }
        if (ia >= 0 && ib >= 0 && g > 0) { A[ia].set(ib, (A[ia].get(ib) || 0) + g); A[ib].set(ia, (A[ib].get(ia) || 0) + g); }
      }
      const buckets = [], done = new Uint8Array(n), order = [];
      const push = (i) => { const d = A[i].size; (buckets[d] = buckets[d] || []).push(i); };
      for (let i = 0; i < n; i++) push(i);
      while (order.length < n) {
        let d = 0; while (!buckets[d] || !buckets[d].length) d++;
        const k = buckets[d].pop(); if (done[k] || A[k].size !== d) continue;
        done[k] = 1; order.push(k); const nb = [...A[k]];
        for (const [i, gi] of nb) {
          const f = gi / D[k]; D[i] -= f * gi; b[i] += f * b[k]; A[i].delete(k);
          for (const [j, gj] of nb) if (j !== i) A[i].set(j, (A[i].get(j) || 0) + f * gj);
        }
        for (const [i] of nb) push(i);
      }
      const x = new Float64Array(n);
      for (let q = n - 1; q >= 0; q--) { const k = order[q]; let s = b[k]; for (const [i, g] of A[k]) s += g * x[i]; x[k] = s / D[k]; }
      this.x = x;
      this.cur = new Map();
      for (const x of this.els) {
        x.i = x.i0 !== undefined ? x.i0 : (this.v(x.a) - this.v(x.b) - x.e) * x.g;
        if (x.id) this.cur.set(x.id, x.i);
      }
      return this;
    }
    /** Potential gegen Bezugsknoten; null, wenn der Knoten nicht existiert */
    v(name) { if (name === this.ref) return 0; const i = this.map.get(name); return i === undefined ? 0 : this.x[i]; }
    /** Zweigstrom a→b */
    i(id) { return this.cur.get(id) || 0; }
  }
  K.Net = Net;
})(globalThis);
