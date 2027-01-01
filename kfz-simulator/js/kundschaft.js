/* Werkstattkundschaft mit Eigenleben: technisches Verständnis, Laune, Geld, Verhandeln, Reklamation, Zahlungsausfall.
   Nichts davon hängt am Kontostand oder Rang des Betriebs. Was jemand versteht oder besitzt, steht nirgends in der Anzeige, nur im Gespräch.
   Recht: § 635 BGB Nacherfüllung auf Kosten des Betriebs, § 647 BGB Werkunternehmerpfandrecht, §§ 1234, 1235 BGB Androhung und Versteigerung,
   § 286 BGB Verzug, §§ 688 ff. ZPO Mahnverfahren, Mindestgebühr 38 € (Nr. 1100 KV GKG, Stand 2026). Wahrscheinlichkeiten sind Spielwerte. */
(function (G) {
  const K = G.KFZ, P = K.Kar.prototype, U = K.Leute, X = K.KTEXT, t = (de, ru, en) => ({ de, ru, en }), { max, min, round, floor } = Math, clamp = (x, a, b) => min(b, max(a, x)), H = U.hash, eu = (x) => round(x) + ' €';
  const geschl = (x, w) => t(x.de, x.ru.replace(/\[([^\]/]*)\/([^\]]*)\]/g, (_, m, f) => (w ? f : m)), x.en);
  /** Feste Eigenschaften einer Person: wis 0 bis 3, geld und geiz 0 bis 1, ehr wie in leute.js */
  const PR = {}; function prof(i) { if (i === undefined || i === null) return null; if (PR[i]) return PR[i]; const h = (k) => H(i * 31 + 7, k), w = h(41); return (PR[i] = { i, wis: w < 0.34 ? 0 : w < 0.68 ? 1 : w < 0.9 ? 2 : 3, geld: h(42), geiz: h(43), ehr: U.person(i).ehr }); }
  /** Laune beim Besuch: -1, 0, 1 */ const laune = (c) => { const x = H(c.id * 17 + c.i, 44); return x < 0.22 ? -1 : x > 0.78 ? 1 : 0; };
  const MERKT = [0.3, 0.55, 0.85, 1], GRUND = { lohn: 0.045 };
  const gebuehr = (e) => (e <= 1000 ? 38 : e <= 1500 ? 41 : e <= 2000 ? 51.5 : e <= 3000 ? 62.75 : 63 + Math.ceil((e - 3000) / 1000) * 12); void GRUND;

  Object.assign(P, {
    kprof: prof, kLaune: laune,
    /** Satz aus kunden_text.js, in der Form der Person */
    ksatz(was, i, w, x = {}) { const L = w === undefined ? X[was] : X[was][w], s = geschl(this.stapel(`kt.${was}${w ?? ''}`, L), U.person(i).w), f = (q, en) => q.replace(/\{(\w+)\}/g, (_, k) => (typeof x[k] === 'number' ? (en ? '€' + x[k] : x[k] + ' €') : x[k] ?? '')); return t(f(s.de), f(s.ru), f(s.en, 1)); },
    /** Zusätzliche Sätze nach der Beanstandung, höchstens zwei */
    kPlus(c) { const q = prof(c.i), r = (k) => H(c.id * 23 + c.i, k), l = laune(c), L = []; if (c.stamm) L.push(this.ksatz('wieder', c.i)); if (l && r(51) < 0.6) L.push(this.ksatz('laune', c.i, l > 0 ? 1 : 0)); L.push(this.ksatz(c.w === 'diag' ? 'denkt' : 'dienst', c.i, q.wis)); if (r(52) < (q.geld < 0.25 ? 0.6 : 0.06)) L.push(this.ksatz('klamm', c.i)); return L.length > 2 ? [L[0], L.at(-1)] : L; },
    /** Spielraum beim Preis: Kasse, Geiz, Laune. Ahnungslose zahlen etwas mehr, Kundige kennen die Preise */
    kLim(c) { const q = prof(c.i); return 0.04 + (q.geld - 0.5) * 0.12 - (q.geiz - 0.5) * 0.1 + laune(c) * 0.04 + [0.05, 0, -0.03, -0.01][q.wis]; },
    /** Gegenangebot annehmen */
    handel(T0) { const g = T0.gegen; if (!g) return false; T0.log.push({ v: 0, x: t(`Gut, ${g.preis} €.`, `Ладно, пусть будет ${g.preis} €.`, `All right, €${g.preis}.`) }); return this.kNimm(T0, g.tag, g.preis); },

    /* ---------- Bezahlen ---------- */
    /** Trinkgeld nach Kasse, Geiz und Laune */
    kTrink(o, score) { const q = prof(o.i); if (!q || score < 88 || q.geld < 0.3) return 0; const x = (4 + q.geld * 34) * (1.15 - q.geiz) * (1 + (o.la || 0) * 0.5) * (score >= 97 ? 1.2 : 0.8) * (o.vip ? 1.8 : 1); return x < 4 ? 0 : round(x); },
    /** Hat die Person das Geld? Hängt an ihr und an der Summe */
    kKlamm(o, e) { const q = prof(o.i); if (!q || e < 40) return false; const p = (q.geld < 0.12 ? 0.42 : q.geld < 0.25 ? 0.18 : 0.008) * clamp(e / 260, 0.35, 1.5) + (q.ehr ? 0 : 0.035); return H(o.id * 29 + q.i, 53) < p; },
    /** Rechnung begleichen. false: Das Geld fehlt, der Wagen bleibt bis zur Entscheidung stehen */
    kundeZahlt(o, n, e) { if (!this.kKlamm(o, e)) { this.book(n, e, 'kunde'); return true; } const s = this.s; s.yr -= e; (s.ford ||= []).push({ id: s.id++, i: o.i, veh: o.veh, n, eur: e, rest: e, tag: s.day, st: 'pfand', geholt: o.geholt ? 1 : 0, oid: o.id }); const nn = U.person(o.i).n, x = this.ksatz('zahltnicht', o.i); this.say(t(`${nn} kann ${eu(e)} nicht bezahlen: „${x.de}“ Der Wagen bleibt vorerst hier. Entscheiden unter Kasse.`, `${nn} не может заплатить ${eu(e)}: «${x.ru}» Машина пока стоит у вас. Решить можно в «Деньгах».`, `${nn} can’t pay ${eu(e)}: “${x.en}” The car stays here for now. Decide under Money.`), 1); return false; },
    kEin(f, e, n) { this.book(n || t(`Nachgezahlt: ${f.n.de}`, `Вернули долг: ${f.n.ru}`, `Paid late: ${f.n.en}`), e, 'kunde'); this.s.yr += e; f.rest = round((f.rest - e) * 100) / 100; if (f.rest <= 0.01) f.st = 'zu'; },
    kGut(f) { const q = prof(f.i); return clamp(0.25 + q.geld * 1.3 + (q.ehr - 1) * 0.15, 0.08, 0.95); },
    /** Entscheidung über eine offene Rechnung. art: raten, rechnung, droh, mahn, gericht, weg */
    fordTu(id, art) {
      const s = this.s, f = (s.ford || []).find((q) => q.id === id); if (!f) return null; const kann = { raten: ['pfand'], rechnung: ['pfand'], droh: ['pfand'], mahn: ['offen'], gericht: ['offen'], weg: ['offen', 'titel', 'pfand'] }[art]; if (!kann?.includes(f.st)) return null; const raus = () => { if (f.geholt) s.bring.push({ id: f.oid, i: f.i, veh: f.veh, tag: s.day }); };
      if (art === 'droh') { if (s.day - f.tag < 7) return t('Erst eine Woche auf die Zahlung warten.', 'Сначала подождите неделю, вдруг заплатят.', 'Give them a week to pay first.'); f.st = 'droh'; f.bis = s.day + 30; } else if (art === 'raten') { f.st = 'raten'; f.r = Math.ceil(f.rest / 3); f.bis = s.day + 30; raus(); s.ruf = clamp(s.ruf + 0.02, 1, 5); } else if (art === 'rechnung') { f.st = 'frist'; f.bis = s.day + 14; raus(); s.ruf = clamp(s.ruf + 0.03, 1, 5); }
      else if (art === 'mahn') { if (f.m >= 2) return t('Zweimal gemahnt ist genug. Jetzt hilft nur der Mahnbescheid.', 'Два напоминания уже было. Дальше только через суд.', 'Two reminders is enough. Next step is the court.'); f.m = (f.m || 0) + 1; f.st = 'mahn'; f.bis = s.day + 7; } else if (art === 'gericht') { const g = gebuehr(f.rest); if (s.eur < g) return t('Zu wenig Geld für die Gerichtsgebühr.', 'Не хватает на судебный сбор.', 'Not enough for the court fee.'); this.book(t('Gerichtsgebühr Mahnbescheid', 'Судебный сбор за приказ об оплате', 'Court fee, payment order'), -g, 'fix'); f.g = g; f.st = 'gericht'; f.bis = s.day + 14; } else { if (f.st === 'pfand') raus(); f.st = 'zu'; this.say(t(`Ausgebucht: ${f.n.de}, ${eu(f.rest)}.`, `Долг списан: ${f.n.ru}, ${eu(f.rest)}.`, `Written off: ${f.n.en}, ${eu(f.rest)}.`)); }
      s.ford = s.ford.filter((q) => q.st !== 'zu'); this.spend(1); return null;
    },
    fordGeb: (f) => gebuehr(f.rest),
    fordTag() {
      const s = this.s; for (const f of s.ford || []) { const g = this.kGut(f), nn = U.person(f.i).n, r = this.rnd(), ab = () => { if (f.geholt) s.bring.push({ id: f.oid, i: f.i, veh: f.veh, tag: s.day }); }, da = f.bis !== undefined && s.day >= f.bis, gut = (e) => this.say(t(`${nn} hat ${eu(e)} bezahlt.`, `${nn}: пришли ${eu(e)}.`, `${nn} has paid ${eu(e)}.`)), aus = () => { f.st = 'offen'; delete f.bis; this.say(t(`${nn} hat nicht bezahlt. Offen: ${eu(f.rest)}.`, `${nn}: срок вышел, денег нет. Долг ${eu(f.rest)}.`, `${nn} hasn’t paid. Outstanding: ${eu(f.rest)}.`), 1); };
        if (f.st === 'pfand') { if (r < 0.03 + g * 0.16) { const e = f.rest; ab(); this.kEin(f, e); gut(e); } } else if (f.st === 'droh') { if (r < g * 0.08) { const e = f.rest; ab(); this.kEin(f, e); gut(e); } else if (da) { const e = f.rest; this.kEin(f, e, t(`Versteigerung nach § 1235 BGB: ${f.n.de}`, `Машину продали с торгов (§ 1235 BGB): ${f.n.ru}`, `Public auction (§ 1235 BGB): ${f.n.en}`)); this.say(t(`Der Wagen wurde versteigert. Du bekommst ${eu(e)}, der Rest gehört ${nn}.`, `Машину продали с торгов. Вам ${eu(e)}, остальное получает хозяин: ${nn}.`, `The car was auctioned. You get ${eu(e)}, the rest goes to ${nn}.`)); } }
        else if (f.st === 'raten') { if (da) { if (r < g + 0.2) { const e = min(f.r, f.rest); this.kEin(f, e); gut(e); f.bis = s.day + 30; } else aus(); } } else if (f.st === 'frist') { if (da) { if (r < g) { const e = f.rest; this.kEin(f, e); gut(e); } else aus(); } } else if (f.st === 'mahn') { if (da) { if (r < g * 0.55) { const e = f.rest; this.kEin(f, e); gut(e); } else aus(); } }
        else if (f.st === 'gericht' && da) { if (r < 0.3 + g * 0.6) { const e = f.rest; this.kEin(f, e); this.book(t('Gerichtsgebühr erstattet', 'Судебный сбор вернули', 'Court fee refunded'), f.g, 'fix'); gut(e); } else { f.st = 'titel'; delete f.bis; this.say(t(`${nn} hat auch nach dem Mahnbescheid nichts. Der Titel gilt 30 Jahre (§ 197 BGB).`, `${nn}: суд на вашей стороне, но взять нечего. Требование действует 30 лет (§ 197 BGB).`, `${nn} has nothing, court order or not. The title is good for 30 years (§ 197 BGB).`), 1); } } else if (f.st === 'titel' && r < 0.002) { const e = f.rest; this.kEin(f, e); gut(e); } }
      s.ford = (s.ford || []).filter((q) => q.st !== 'zu');
    },

    /* ---------- Nachwirkungen ---------- */
    /** Merkt die Person den Mangel sofort? */
    kMerkt(o, k = 21) { const q = prof(o.i); return !q || H(o.id * 5 + q.i, k) < MERKT[q.wis]; },
    kStamm(o, stern) { const s = this.s, L = (s.stamm ||= []); if (o.i === undefined || stern < 4) return; const e = L.find((q) => q.i === o.i); if (e) { e.n++; e.veh = o.veh; e.tag = s.day; } else L.push({ i: o.i, veh: o.veh, n: 1, tag: s.day }); if (L.length > 60) L.shift(); },
    kRez(o, stern) { if (o.i === undefined) return null; const q = prof(o.i), x = this.ksatz(stern >= 4 ? 'gut' : stern >= 2.5 ? 'mittel' : 'schlecht', o.i, q.wis), L = (this.s.rez ||= []); L.unshift({ i: o.i, st: round(stern * 2) / 2, x, tag: this.s.day, veh: o.veh }); L.length = min(L.length, 15); return x; },
    spaetTag() { const s = this.s; for (const q of s.spaet || []) { if (s.day < q.tag) continue; q.weg = 1; const nn = U.person(q.i).n, x = this.ksatz('spaet', q.i, prof(q.i).wis), v = (l) => K.vname(q.veh, l); s.ruf = clamp(s.ruf - (q.sv ? 0.25 : 0.1), 1, 5);
      if (q.sv) { this.book(t(`Haftung: ${q.n.de}`, `Платим за свою ошибку: ${q.n.ru}`, `Your fault: ${q.n.en}`), -q.eur, 'kfz'); this.say(t(`${nn}, ${v('de')}: ${q.f.de} Der Schaden kostet dich ${eu(q.eur)}.`, `${nn}, ${v('ru')}: ${q.f.ru} Ущерб за ваш счёт: ${eu(q.eur)}.`, `${nn}, ${v('en')}: ${q.f.en} The damage costs you ${eu(q.eur)}.`), 1); }
      else { s.offers.push({ id: s.id++, kind: 'kunde', job: q.job, veh: q.veh, fault: q.fault, until: s.day + 6, i: q.i, geholt: 1, zus: 1, nach: 1, frei: q.eur || 1, rate: q.rate, ...(q.befund ? { befund: 1 } : {}) }); this.say(t(`${nn}, ${v('de')}, ist wieder da: „${x.de}“ Nacherfüllung ist kostenlos (§ 635 BGB).`, `${nn}, ${v('ru')}, снова у вас: «${x.ru}» Переделывать придётся бесплатно (§ 635 BGB).`, `${nn}, ${v('en')}, is back: “${x.en}” Putting it right is on you (§ 635 BGB).`), 1); this.anLock?.(); } }
      s.spaet = (s.spaet || []).filter((q) => !q.weg); },
  });
  Object.defineProperty(P, 'fordP', { configurable: true, get() { return (this.s.ford || []).filter((f) => f.st === 'pfand' || f.st === 'droh').length; } });
  const pl0 = Object.getOwnPropertyDescriptor(P, 'places').get; Object.defineProperty(P, 'places', { configurable: true, get() { return max(1, pl0.call(this) - this.fordP); } });

  /* Diagnoseauftrag: bleibt der Fehler, entscheidet, ob es jemand merkt */
  const se = P.settle; P.settle = function (r) {
    const s = this.s, o = s.cur, q = o?.kind === 'kunde' ? prof(o.i) : null; if (!q) return se.call(this, r); const merkt = r.solved || this.kMerkt(o); let e;
    if (r.solved || merkt && o.nach) e = se.call(this, r);
    else if (merkt) { /* eine zweite Chance, bezahlt wird danach */ e = se.call(this, { ...r, chance: 1 }); if (e) { const x = this.ksatz('merkt', o.i, q.wis); s.bring = s.bring.filter((b) => b.id !== o.id); s.offers.push({ ...o, nach: 1, geholt: 1, zus: 1, until: s.day + 5 }); e.chance = 1; e.satz = x; this.say(t(`${U.person(o.i).n}: „${x.de}“ Du darfst einmal nachbessern (§ 635 BGB).`, `${U.person(o.i).n}: «${x.ru}» Можно один раз переделать (§ 635 BGB).`, `${U.person(o.i).n}: “${x.en}” You get one chance to put it right (§ 635 BGB).`), 1); } return e; }
    else { e = se.call(this, { ...r, blind: 1 }); if (e) { e.blind = 1; if (H(o.id * 3 + q.i, 24) < 0.7) (s.spaet ||= []).push({ i: o.i, job: o.job, veh: o.veh, fault: o.fault, rate: o.rate, befund: o.befund, eur: max(1, e.ein || 0), tag: s.day + 4 + floor(H(o.id, 25) * 22) }); } }
    /* unbezahlt bleibt der Wagen hier, nach unbemerktem Fehler geht er zurück */ if (e?.offen) s.bring = s.bring.filter((b) => b.id !== o.id); else if (e?.blind && o.geholt && !o.befund) s.bring.push({ id: o.id, i: o.i, veh: o.veh, tag: s.day });
    if (e) { e.rez = this.kRez(o, e.stars ?? 3); if (r.solved) this.kStamm(o, e.stars ?? 3); } return e;
  };
  const nd = P.nextDay; P.nextDay = function () { nd.call(this); this.fordTag(); this.spaetTag(); };
  K.Kundschaft = { prof, laune, gebuehr, MERKT };
})(globalThis);
