/* Kundenannahme und einfache Arbeiten: Anrufe, Kunden am Tor, Gespräch, Preis, Termin, Abrechnung. Dazu der Arbeitsplatz (Klasse Platz) mit Regeln für jeden Handgriff.
   Ohne Oberfläche, in node prüfbar. Anzeige: annahme_ui.js (Gespräch), platz.js (3D), stadt_szene.js (Kunde auf dem Hof).
   Recht: nach dem Merkblatt der IHK Darmstadt für Hessen sind Öl- und Filterwechsel, Zündkerzen, Reifen, Glühlampen, Wischerblätter und Batteriepflege ohne Eintragung in die Handwerksrolle möglich, Arbeiten an der Bremse nicht.
   § 649 BGB Kostenanschlag, §§ 633, 634 BGB Mängel am Werk, § 8 AltölV Rücknahme, § 117 HwO Ordnungswidrigkeit. Preise, Zeiten und Wahrscheinlichkeiten sind Spielwerte. */
(function (G) {
  const K = G.KFZ, A = K.KAR, P = K.Kar.prototype, U = K.Leute, X = K.Zustand, t = (de, ru) => ({ de, ru }), { max, min, round, floor, abs } = Math, clamp = (x, a, b) => min(b, max(a, x)), H = U.hash;
  const benz = (V) => V.fuel !== 'diesel' && V.fuel !== 'el', kl = (V) => (V.kw > 170 ? 1.7 : 1) * (V.y > 2014 ? 1.25 : 1) * (V.zul >= 3500 ? 1.35 : 1), r5 = (x) => round(x / 5) * 5;
  /* ---------- Katalog ----------
     aw Vorgabezeit, teile Einkauf plus Aufschlag, rolle Eintragung nötig, g Ausrüstung, m Gewicht je Monat, w Beschreibung aus Kundensicht */
  const Z = (s) => s.trim().split('\n').map((l) => { const [de, ru] = l.split('|').map((x) => x.trim()); return t(de, ru); });
  const ART = {
    rad: { n: t('Räder wechseln', 'Сезонная смена колёс'), aw: 8, teile: () => 6, geht: () => true, m: (m) => [0.2, 0.3, 1.6, 2.6, 0.8, 0.3, 0.2, 0.3, 0.8, 3, 2.4, 0.8][m], w: Z(`
Es wird Zeit für die anderen Räder. Die liegen noch bei mir. | Пора менять колёса. Второй комплект у меня.
Mein Nachbar hat schon umgesteckt. Jetzt muss ich auch. | Сосед уже переобулся. Теперь и мне надо.
Ich wollte es selbst machen, aber mein Wagenheber ist ein Buch. | Хотелось сделать самостоятельно, но вместо домкрата у меня книга.`) },
    reifen: { n: t('Neue Reifen montieren und wuchten', 'Новые шины: монтаж и балансировка'), aw: 16, teile: (V) => r5((190 + V.kw * 1.6) * kl(V)), g: 'reifen', geht: () => true, platz: 'rad', m: (m) => [0.3, 0.5, 1.2, 1.2, 0.7, 0.5, 0.4, 0.5, 0.9, 1.4, 1.1, 0.5][m], w: Z(`
Der TÜV sagt, meine Reifen sind Slicks. | На техосмотре сказали, что у меня слики.
Ich brauche vier neue Reifen. Schwarze, wenn es geht. | Нужны четыре новые шины. Желательно чёрные.`) },
    bremsv: { n: t('Bremsen vorn erneuern', 'Замена передних тормозов'), aw: 14, teile: (V) => r5((58 + V.kw * 0.35) * kl(V)), scheiben: (V) => r5((92 + V.kw * 0.7) * kl(V)), rolle: 1, geht: () => true, platz: 'brems', m: () => 1, w: Z(`
Vorne schleift es beim Bremsen. Wie Kreide, nur lauter. | Спереди скрежещет при торможении. Как мел, только громче.
Es quietscht. Die Leute drehen sich schon um. | Скрипит. Люди уже оборачиваются.
Da leuchtet so ein Kreis mit Strichen links und rechts. | Горит какой-то кружок с чёрточками по бокам.`) },
    bremsh: { n: t('Bremsen hinten erneuern', 'Замена задних тормозов'), aw: 14, teile: (V) => r5((46 + V.kw * 0.25) * kl(V)), scheiben: (V) => r5((78 + V.kw * 0.5) * kl(V)), rolle: 1, geht: (V) => V.rear !== 'drum', platz: 'brems', m: () => 0.7, w: Z(`
Hinten reibt etwas, sobald ich bremse. | Сзади что-то трёт, как только торможу.
Meine Tochter sagt, hinten sind die Bremsen runter. Sie ist zwölf, aber sie hat recht. | Дочь говорит, сзади стёрлись тормоза. Ей двенадцать, но она права.`) },
    oel: { n: t('Öl und Filter wechseln', 'Замена масла и фильтра'), aw: 6, teile: (V) => r5((X.MENGE(V).oel * 11 + 14) * (V.kw > 170 ? 1.3 : 1)), g: 'oel', geht: (V) => V.fuel !== 'el', platz: 'oel', m: () => 1.8, w: Z(`
Im Display steht Service. Was will er von mir? | На экране написано Service. Чего она от меня хочет?
Er braucht neues Öl. Das alte sieht aus wie Lakritze. | Нужно новое масло. Старое похоже на лакрицу.
Letzter Ölwechsel? Da hatte ich noch einen anderen Partner. | Последняя замена масла? Это было ещё до развода.`) },
    batt: { n: t('Batterie erneuern', 'Замена аккумулятора'), aw: 4, teile: (V) => r5((V.y > 2009 ? 165 : 92) * (V.kw > 170 ? 1.25 : 1)), geht: (V) => V.fuel !== 'el', platz: 'batt', m: (m) => [2.4, 2, 1.2, 0.7, 0.5, 0.5, 0.6, 0.5, 0.7, 1.1, 1.7, 2.2][m], w: Z(`
Morgens macht er nur noch klack. | По утрам только щёлкает.
Der Pannendienst hat gesagt: Batterie. Dann ist er schnell weggefahren. | С аварийной службы сказали: аккумулятор. И быстро уехали.
Ich brauche jeden Morgen den Nachbarn mit dem Kabel. Er grüßt nicht mehr. | Каждое утро прошу соседа прикурить. Он перестал здороваться.`) },
    wisch: { n: t('Wischerblätter erneuern', 'Замена щёток стеклоочистителя'), aw: 1, teile: (V) => (V.y > 2004 ? 34 : 22), geht: () => true, platz: 'wisch', m: (m) => [1, 0.8, 0.8, 0.7, 0.5, 0.4, 0.4, 0.5, 1, 1.5, 1.5, 1.2][m], w: Z(`
Die Wischer verteilen den Regen nur gerecht. | Дворники просто честно распределяют дождь по стеклу.
Es rubbelt und schmiert. Bei Nacht sehe ich nichts mehr. | Дёргаются и мажут. Ночью ничего не видно.`) },
    lampe: { n: t('Scheinwerferlampe erneuern', 'Замена лампы фары'), aw: 2, teile: (V) => (V.y > 1994 ? 14 : 9), geht: (V) => V.y < 2017, platz: 'lampe', m: (m) => [1.4, 1.1, 0.8, 0.5, 0.4, 0.3, 0.3, 0.4, 0.8, 1.5, 1.8, 1.6][m], w: Z(`
Alle geben mir Lichthupe. Ich dachte erst, die sind nett. | Все моргают мне дальним. Сначала казалось, что это из вежливости.
Ein Auge ist zu. Also am Auto. | Один глаз не горит. То есть у машины.`) },
    luft: { n: t('Luftfilter erneuern', 'Замена воздушного фильтра'), aw: 2, teile: (V) => r5(18 * kl(V)), geht: (V) => V.fuel !== 'el', platz: 'luft', m: () => 0.7, w: Z(`
Im Serviceheft steht Luftfilter. Ich dachte, Luft ist kostenlos. | В сервисной книжке стоит воздушный фильтр. Казалось, воздух бесплатный.
Er zieht nicht mehr so richtig und war lange auf Feldwegen. | Машина хуже тянет, долго ездила по грунтовкам.`) },
    kerz: { n: t('Zündkerzen erneuern', 'Замена свечей зажигания'), aw: 6, teile: (V) => r5(V.cyl * (V.y > 2005 ? 14 : 6)), geht: (V) => benz(V), platz: 'kerz', m: () => 0.9, w: Z(`
Laut Heft sind die Zündkerzen dran. Brennen die von selbst ab? | По книжке пора менять свечи. Они сами догорают?
Kalt ruckelt er ein bisschen. Im Forum steht: Zündkerzen. | На холодную немного дёргается. На форуме пишут: свечи.`) },
  };
  for (const [id, a] of Object.entries(ART)) { a.id = id; a.platz ||= id; }

  /* ---------- Kundentypen: Preisgefühl pg (über 1 zahlt mehr), Geduld gd in Tagen, Vertrauen ---------- */
  const TYP = {
    nett: { pg: 1.12, top: 5, gd: 5, gr: Z(`
Guten Tag! Ich hoffe, ich störe nicht. | Добрый день! Надеюсь, не помешаю.
@Hallo, schön, dass jemand da ist. | Здравствуйте, хорошо, что кто-то есть.`), ja: Z(`
Wunderbar, so machen wir das. | Прекрасно, так и сделаем.`), nein: Z(`
Das ist mir leider zu viel. Trotzdem danke. | Для меня это дороговато. Всё равно спасибо.`), tag: Z(`
So lange kann ich leider nicht warten. | Столько я ждать, к сожалению, не могу.`) },
    eilig: { pg: 1.25, top: 4.7, gd: 1, gr: Z(`
@Kurz und schnell, ich stehe im Halteverbot. | Коротко и быстро, я на месте, где нельзя стоять.
Haben Sie zwei Minuten? Ich habe nur eine. | Есть две минуты? У меня только одна.`), ja: Z(`
Gut. Rufen Sie an, wenn er fertig ist. | Хорошо. Позвоните, когда будет готово.`), nein: Z(`
Nein. Dafür fahre ich zur Kette. | Нет. За такие деньги поеду в сетевой сервис.`), tag: Z(`
Zu spät. Ich brauche ihn früher. | Слишком поздно. Мне нужно раньше.`) },
    geizig: { pg: 0.88, top: 4.3, gd: 6, gr: Z(`
Was kostet bei Ihnen die Frage, was es kostet? | Сколько у вас стоит вопрос, сколько это стоит?
Ich habe im Internet gesehen, dass es billiger geht. | В интернете пишут, что можно дешевле.`), ja: Z(`
Na gut. Aber die alten Teile will ich zurück. | Ну ладно. Но старые детали верните мне.`), nein: Z(`
Für das Geld mache ich es selbst. Mit einem Video. | За эти деньги сделаю сам[/а]. По видео.`), tag: Z(`
Bis dahin ist mein Gutschein abgelaufen. | К тому времени у меня сгорит купон.`) },
    miss: { pg: 0.97, top: 4.4, gd: 4, gr: Z(`
Meine letzte Werkstatt hat mir ein Teil verkauft, das es gar nicht gibt. | В прошлом сервисе мне продали деталь, которой не существует.
Ich sage gleich dazu: Ich prüfe jede Rechnung. | Сразу говорю: я проверяю каждый счёт.`), ja: Z(`
Einverstanden. Schriftlich, bitte. | Согласие есть. Но, пожалуйста, письменно.`), nein: Z(`
Das dachte ich mir. Auf Wiedersehen. | Так и знал[/а]. До свидания.`), tag: Z(`
So lange? Da stimmt doch etwas nicht. | Так долго? Тут что-то не то.`) },
    besser: { pg: 1.0, top: 4.2, gd: 4, gr: Z(`
Ich weiß schon, was es ist. Sie müssen es nur noch machen. | Я уже знаю, в чём дело. Вам осталось только сделать.
Ich habe das studiert. Also Videos. | Я это изучал[/а]. По видео.`), ja: Z(`
Genau so hätte ich es auch gemacht. | Именно так я бы и сделал[/а].`), nein: Z(`
Im Forum kostet das die Hälfte. | На форуме это стоит вдвое дешевле.`), tag: Z(`
Das dauert doch nur zehn Minuten! | Это же дело десяти минут!`) },
    unsicher: { pg: 1.08, top: 5, gd: 5, gr: Z(`
Entschuldigung, ich kenne mich gar nicht aus. | Извините, я совсем не разбираюсь.
Vielleicht ist es auch nichts. Aber es macht mir Angst. | Может, это и ничего. Но мне страшно.`), ja: Z(`
Ja, bitte. Ist das gefährlich? Nein? Gut. | Да, пожалуйста. Это опасно? Нет? Хорошо.`), nein: Z(`
Oh. Das muss ich erst zu Hause besprechen. | Ой. Мне надо сначала обсудить дома.`), tag: Z(`
Kann ich so lange überhaupt fahren? Dann lieber woanders. | А можно столько ездить? Тогда лучше в другом месте.`) } };
  /* weitere Sätze aus reden.js */ for (const [k, S] of Object.entries(U.KUNDE.typ)) for (const [q, L] of Object.entries(S)) TYP[k][q].push(...L); for (const [k, L] of Object.entries(U.KUNDE.werk)) ART[k].w.push(...L);
  /** Sätze mit @ gelten nur am Tor, mit ~ nur am Telefon */ const ortOk = (c) => (l) => l.de[0] !== (c.art === 'tor' ? '~' : '@'), rein = (l) => (/^[@~]/.test(l.de) ? t(l.de.slice(1), l.ru) : l);
  const TYPEN = Object.keys(TYP), geschl = (x, w) => t(x.de, x.ru.replace(/\[([^\]/]*)\/([^\]]*)\]/g, (_, m, f) => (w ? f : m)));

  /* ---------- Fragen: Antwort hängt von den Tatsachen f ab ---------- */
  const FRAGE = {
    genau: { n: t('Was genau fällt Ihnen auf?', 'Что именно вы заметили?') }, alt: { n: t('Wann wurde das zuletzt gemacht?', 'Когда это делали в последний раз?') }, dabei: { n: t('Was bringen Sie mit?', 'Что у вас с собой?') }, eilt: { n: t('Bis wann brauchen Sie ihn?', 'К какому сроку нужна машина?') }, plausch: { n: t('Und sonst?', 'А в остальном как?') } };
  const ANT = {
    rad: { genau: (f) => (f.schloss ? t('Eine Schraube je Rad sieht anders aus, so ein Sternchen.', 'На каждом колесе один болт какой-то другой, звёздочкой.') : t('Nichts. Er fährt ganz normal.', 'Ничего. Едет нормально.')), alt: (f) => t(`Die Räder habe ich seit ${f.dot}.`, `Этот комплект у меня с ${f.dot} года.`), dabei: (f) => (f.schloss ? t('Die Räder. Und jetzt, wo Sie fragen: im Handschuhfach liegt eine komische Nuss. Ich lege sie auf den Sitz.', 'Колёса. И раз вы спросили: в бардачке лежит какая-то странная головка. Положу её на сиденье.') : t('Alle vier Räder liegen im Kofferraum.', 'Все четыре колеса в багажнике.')) },
    reifen: { genau: () => t('Bei Regen rutscht er wie auf Seife.', 'В дождь скользит как по мылу.'), alt: () => t('Die waren schon drauf, als ich ihn gekauft habe.', 'Они уже стояли, когда машина ко мне попала.'), dabei: () => t('Nur mich und die EC-Karte.', 'Только я и карта.') },
    bremsv: { genau: (f) => (f.sch ? t('Das Lenkrad zittert, wenn ich von der Autobahn abfahre.', 'Руль дрожит, когда съезжаю с автобана.') : t('Es kratzt nur beim Bremsen. Sonst ist Ruhe.', 'Скребёт только при торможении. Иначе тихо.')), alt: (f) => t(`Vor ungefähr ${f.tkm}.000 Kilometern.`, `Примерно ${f.tkm}.000 километров назад.`), dabei: () => t('Nichts. Teile haben Sie doch, oder?', 'Ничего. Детали же у вас есть?') },
    oel: { genau: (f) => (f.wenig ? t('Eine gelbe Kanne leuchtet manchmal in Kurven.', 'В поворотах иногда загорается жёлтая маслёнка.') : t('Nur die Anzeige.', 'Только надпись на экране.')), alt: (f) => t(`Laut Zettel vor ${f.tkm}.000 Kilometern.`, `По бирке ${f.tkm}.000 километров назад.`), dabei: () => t('Das Serviceheft. Kaffeeflecken sind mit dabei.', 'Сервисная книжка. С пятнами от кофе.') },
    batt: { genau: () => t('Es klackt, dann wird das Licht dunkel.', 'Щёлкает, и свет тускнеет.'), alt: () => t('Ich glaube, das ist noch die erste.', 'Кажется, она ещё родная.'), dabei: () => t('Den Radio-Code habe ich irgendwo.', 'Где-то у меня есть код от магнитолы.') },
    wisch: { genau: () => t('Auf der Fahrerseite bleibt genau vor meinem Auge ein Streifen.', 'На стороне водителя остаётся полоса прямо перед глазами.'), alt: () => t('Gemacht? Kann man die wechseln?', 'Делали? А их разве меняют?'), dabei: () => t('Einen Schirm.', 'Зонтик.') },
    lampe: { genau: (f) => (f.links ? t('Links vorn ist es dunkel. Also von mir aus gesehen.', 'Слева спереди темно. Если смотреть с моего места.') : t('Rechts vorn geht nichts mehr.', 'Справа спереди не горит.')), alt: () => t('Die andere Seite war im Frühjahr dran.', 'Другую сторону меняли весной.'), dabei: () => t('Eine Lampe von der Tankstelle. Passt die?', 'Лампа с заправки. Подойдёт?') },
    luft: { genau: () => t('Er hustet, wenn ich Gas gebe.', 'Покашливает, когда нажимаю газ.'), alt: () => t('Laut Heft: nie.', 'По книжке: никогда.'), dabei: () => t('Nur Staub.', 'Только пыль.') },
    kerz: { genau: () => t('Kalt schüttelt er sich, warm ist alles gut.', 'На холодную трясётся, на горячую всё хорошо.'), alt: (f) => t(`Ungefähr vor ${f.tkm}.000 Kilometern.`, `Примерно ${f.tkm}.000 километров назад.`), dabei: () => t('Den Ausdruck aus dem Forum.', 'Распечатка с форума.') } };
  ANT.bremsh = ANT.bremsv;
  const EILT = [Z(`
Heute. Morgen früh muss ich los. | Сегодня. Завтра утром мне ехать.
Am liebsten sofort, ich brauche ihn heute noch. | Лучше сейчас, машина нужна сегодня.
Heute. Ich habe keinen zweiten. | Сегодня. Второй у меня нет.
Bis heute Abend, sonst laufe ich. | До вечера, иначе пойду пешком.`), Z(`
Ein, zwei Tage kann ich warten. | День-два могу подождать.
Morgen, spätestens übermorgen. | Завтра, самое позднее послезавтра.
So lange nehme ich das Fahrrad. Aber nicht ewig. | Пока поезжу на велосипеде. Но не вечно.`), Z(`
Es eilt nicht. Diese Woche wäre gut. | Не срочно. Хорошо бы на этой неделе.
Machen Sie es, wenn es passt. Nur nicht erst nächsten Monat. | Делайте, когда удобно. Только не в следующем месяце.
Ich habe Zeit, ich arbeite zu Hause. | Время есть, я работаю дома.`)], ENDE = [Z(`
Schade. | Жаль.
Dann eben nicht. | Ну нет так нет.
@Und dafür bin ich hergekommen? | И ради этого я сюда ехал[/а]?
Na gut, es gibt ja noch andere. | Ладно, есть и другие.
Hm. Trotzdem einen schönen Tag. | Хм. Всё равно хорошего дня.`), Z(`
Danke für die ehrliche Auskunft. | Спасибо за честный ответ.
Gut, dass Sie es gleich sagen. | Хорошо, что вы сразу сказали.
Das weiß ich zu schätzen. Dann frage ich dort. | Ценю. Тогда спрошу там.
Ehrlich. Kommt selten vor. | Честно. Редкость.`)];

  Object.defineProperty(P, 'an', { get() { return (this.s.an ||= { q: [], n: 0, A: [], id: 1, verp: 0 }); }, configurable: true });
  Object.assign(P, {
    /* ---------- Kontakte ---------- */
    /** Neuer Tag: wie viele melden sich, wann, womit. Hängt an Ruf, Preis und Lage, nicht daran, was der Betrieb kann */
    anTag() {
      const a = this.an, s = this.s; a.q = a.q.filter((c) => c.art === 'tel' && c.st === 'verpasst' && c.tag >= s.day - 2); const m = this.date().m, soll = (2.3 + (this.rolle ? 1.6 : 0) + s.site * 1.1) * this.demand, n = min(9, floor(soll) + (this.rnd() < soll % 1 ? 1 : 0)); for (let i = 0; i < n; i++) this.kontakt({ m });
      a.q.sort((x, y) => x.t - y.t);
      /* vereinbarte Termine: der Wagen kommt, sechs Prozent erscheinen nicht */ for (const o of a.A) if (o.st === 'termin' && o.tag <= s.day) { if (this.rnd() < 0.06) { o.st = 'weg'; this.say(t(`Nicht erschienen: ${this.kname(o)}, ${ART[o.w].n.de}.`, `Клиент не приехал: ${this.kname(o)}, ${ART[o.w].n.ru}.`), 1); } else { o.st = 'da'; this.say(t(`${this.kname(o)} hat den Wagen gebracht: ${ART[o.w].n.de}.`, `${this.kname(o)}: машина во дворе, ${ART[o.w].n.ru}.`)); } }
      /* liegen gelassen: nach drei Tagen holt der Kunde den Wagen ab */ for (const o of a.A) if (o.st === 'da' && s.day - o.tag > 3) { o.st = 'weg'; s.ruf = clamp(s.ruf - 0.15, 1, 5); this.say(t(`${this.kname(o)} hat den Wagen unrepariert wieder abgeholt.`, `${this.kname(o)}: машину забрали без ремонта.`), 1); } a.A = a.A.filter((o) => o.st !== 'weg');
    },
    kontakt(o = {}) {
      const a = this.an, s = this.s, m = o.m ?? this.date().m, i = 7000 + a.n++, p = U.person(i), c = { id: a.id++, i, art: this.rnd() < 0.55 ? 'tel' : 'tor', typ: TYPEN[floor(this.rnd() * TYPEN.length)], tag: s.day, t: round(this.cap * 0.82 * this.rnd()), st: 'neu' };
      const dia = o.w === 'diag' || !o.w && this.rnd() < 0.4 ? this.diagnose() : null; if (dia) { c.w = 'diag'; c.o = dia; c.veh = dia.veh; c.km = 60000 + round(this.rnd() * 1500) * 100; } else { const T0 = K.Markt.TYPEN; let V, id, w = o.w; for (let q = 0; q < 30; q++) { id = o.veh || T0[floor(this.rnd() * T0.length)]; V = K.VEHICLES[id]; if (A.VALUE[id] > 25000 && this.rnd() < 0.8) continue; if (!o.w) { const L = Object.values(ART).filter((x) => x.geht(V)); let x = this.rnd() * L.reduce((b, y) => b + y.m(m), 0); w = L.find((y) => (x -= y.m(m)) <= 0)?.id || 'oel'; } if (ART[w].geht(V)) break; } c.w = w; c.veh = id; c.km = round(V.km * (0.5 + 0.9 * this.rnd()) / 100) * 100; }
      const r = (k) => H(c.id * 13 + i, k); c.f = { schloss: r(1) < 0.4 ? 1 : 0, dot: 2026 - 1 - floor(r(2) * 9), profil: round((2.6 + r(3) * 5.4) * 10) / 10, sch: r(4) < 0.45 ? 1 : 0, tkm: 12 + floor(r(5) * 48), wenig: r(6) < 0.3 ? 1 : 0, links: r(7) < 0.5 ? 1 : 0, eilt: clamp(TYP[c.typ].gd + floor(r(8) * 3) - 1, 0, 7) }; void p; a.q.push(c); return c;
    },
    /** Diagnosefall als Anfrage: aus allen Aufträgen, auch solchen, für die Gerät oder Eintragung fehlt */
    diagnose() { const s = this.s, J = K.JOBS.filter((j) => !j.hv || this.rnd() < 0.3), j = J[floor(this.rnd() * J.length)]; if (j.hv) return { id: s.id++, kind: 'kunde', job: j.id, veh: 'ev', fault: j.faults[floor(this.rnd() * j.faults.length)], until: s.day + 5 }; const Vs = Object.values(K.VEHICLES).filter((v) => K.faultsFor(j, v).length); if (!Vs.length) return null; const v = Vs[floor(this.rnd() * Vs.length)], F = K.faultsFor(j, v), n = F.filter((f) => !s.stat.seen.includes(f)), L = n.length && this.rnd() < 0.6 ? n : F; return { id: s.id++, kind: 'kunde', job: j.id, veh: v.id, fault: L[floor(this.rnd() * L.length)], until: s.day + 5, vip: this.rnd() < 0.12 && s.ruf > 3.5 }; },
    kname(o) { const p = U.person(o.i); return p.n; },
    /** Wer ist jetzt dran? vor: sofort den Nächsten holen (die Zeit vergeht auch ohne Arbeit) */
    anDa(vor) { const a = this.an, s = this.s, da = a.q.filter((c) => c.st === 'da'); for (const c of a.q) if (c.st === 'neu' && c.t <= s.aw) { c.st = 'da'; c.seit = s.aw; da.push(c); } if (vor && !da.length) { const c = a.q.find((q) => q.st === 'neu'); if (c) { c.st = 'da'; c.seit = s.aw; da.push(c); } } return da; },
    /** Wer am Telefon für heute zugesagt hat, ist noch unterwegs. vor: jetzt ankommen lassen */
    anKommt(vor) { const L = this.an.A.filter((o) => o.st === 'faehrt' && (vor || this.s.aw >= o.an || this.s.day > o.tag)); for (const o of vor ? L.slice(0, 1) : L) { o.st = 'da'; this.say(t(`${this.kname(o)} ist mit dem Wagen da: ${ART[o.w].n.de}.`, `${this.kname(o)}: машина во дворе, ${ART[o.w].n.ru}.`)); } return L.length; },
    /** Zeit vergeht: am Tor wartet niemand ewig, das Telefon verstummt */
    anWarten() { const a = this.an, s = this.s; for (const c of a.q) { if (c.st !== 'da') continue; if (c.art === 'tel' && s.aw - c.seit >= 1) { c.st = 'verpasst'; a.verp++; } else if (c.art === 'tor' && s.aw - c.seit >= 7) { c.st = 'weg'; s.ruf = clamp(s.ruf - 0.02, 1, 5); this.say(t(`${this.kname(c)} hat vor dem Tor gewartet und ist wieder gefahren.`, `${this.kname(c)}: клиент подождал у ворот и уехал.`), 1); } } a.q = a.q.filter((c) => c.st !== 'weg'); },
    /** Zugesagte Diagnosen: fehlt Gerät, bleibt der Auftrag liegen, bis es da ist */
    anLock() { for (const o of this.s.offers) if (o.zus) { const L = this.solvable(o.fault, undefined, K.VEHICLES[o.veh]) ? [] : this.lacks({ ...K.JOBS.find((j) => j.id === o.job), faults: [o.fault] }, K.VEHICLES[o.veh]); if (L.length) o.lock = L; else delete o.lock; } },
    verpasst(c) { c.st = 'verpasst'; this.an.verp++; },

    /* ---------- Gespräch ---------- */
    gespraech(c, rueck) { const p = U.person(c.i), T0 = { c, p, V: K.VEHICLES[c.veh], log: [], gef: [], ende: 0, sag: (x, h) => T0.log.push({ v: 1, x: geschl(x, p.w), h }) }; if (rueck && H(c.id, 77) < 0.35) { T0.sag(t('Ach, Sie. Ich war schon woanders. Danke für den Rückruf.', 'А, это вы. Я уже в другом сервисе. Спасибо, что перезвонили.')); T0.ende = 1; this.an.q = this.an.q.filter((q) => q !== c); return T0; }
      const satz = (w, L) => T0.sag(rein(this.stapel('k.' + w, L, ortOk(c)))); satz(c.typ, TYP[c.typ].gr); if (c.w === 'diag') { const j = K.JOBS.find((q) => q.id === c.o.job); const tx = typeof j.txt === 'function' ? j.txt(T0.V || K.VEHICLES.golf8) : j.txt; T0.sag(t(tx.de.replace(/[„“]/g, ''), tx.ru.replace(/[«»„“]/g, ''))); } else { satz(c.w, ART[c.w].w); } return T0; },
    fragen: (T0) => (T0.c.w === 'diag' ? ['eilt', 'plausch'] : ['genau', 'alt', 'dabei', 'eilt', 'plausch']),
    /** Frage stellen. Liefert die Antwort; dabei klärt, ob das Felgenschloss dabei ist */
    frageK(T0, q) { const c = T0.c; T0.log.push({ v: 0, x: FRAGE[q].n }); if (!T0.gef.includes(q)) T0.gef.push(q); if (q === 'eilt') { const e = c.f.eilt < 1 ? 0 : c.f.eilt < 3 ? 1 : 2; T0.sag(this.stapel('k.eilt' + e, EILT[e])); } else if (q === 'plausch') T0.sag(U.marotte(T0.p, T0.log.length)); else T0.sag((ANT[c.w][q] || ANT[c.w].genau)(c.f)); if (q === 'dabei' && c.f.schloss) c.f.nuss = 1; },
    /** Richtpreis netto: Teile plus Arbeit */
    richt(c) { const a = ART[c.w], V = K.VEHICLES[c.veh]; return { teile: a.teile(V), aw: a.aw, eur: round(a.teile(V) + a.aw * this.s.rate / 10) }; },
    /** Was spricht dagegen? rolle: gesetzlich, g: Gerät fehlt, platz: Hof voll */
    huerden(c) { const L = []; if (c.w === 'diag') { const j = K.JOBS.find((q) => q.id === c.o.job); if (!this.rolle && !['light', 'start'].includes(j.id)) L.push({ id: 'rolle' }); const v = j.hv ? null : K.VEHICLES[c.o.veh]; if (!this.solvable(c.o.fault, undefined, v)) L.push({ id: 'g', g: this.lacks({ ...j, faults: [c.o.fault] }, v) }); return L; } const a = ART[c.w]; if (a.rolle && !this.rolle) L.push({ id: 'rolle' }); if (a.g && !this.n(a.g)) L.push({ id: 'g', g: [a.g] }); if (c.w === 'bremsh' && K.VEHICLES[c.veh].y > 2011 && !this.n('obd')) L.push({ id: 'g', g: ['obd'] }); return L; },
    /** Angebot: tag Tage bis zum Termin, f Preisfaktor. Liefert true, wenn angenommen */
    angebotK(T0, tag, f = 1) {
      const c = T0.c, s = this.s, ty = TYP[c.typ], x = (L, w) => rein(this.stapel(`k.${c.typ}.${w}`, L, ortOk(c))), aus = () => { T0.ende = 1; this.an.q = this.an.q.filter((q) => q !== c); this.spend(1); };
      if (c.w === 'diag') { T0.log.push({ v: 0, x: tag ? t(`Bringen Sie ihn ${tag > 1 ? 'in ' + tag + ' Tagen' : 'morgen'}.`, `Привозите ${tag > 1 ? 'через ' + tag + ' дня' : 'завтра'}.`) : t('Ich sehe ihn mir heute an.', 'Посмотрю сегодня.') }); if (tag > c.f.eilt) { T0.sag(x(ty.tag, 'tag')); aus(); return false; } T0.sag(x(ty.ja, 'ja')); const o = c.o; o.until = s.day + tag + 4; o.i = c.i; if (c.art === 'tor') o.geholt = 1; o.zus = 1; if (this.huerden(c).some((h) => h.id === 'rolle')) o.schwarz = 1; s.offers.push(o); this.anLock(); aus(); return true; }
      const R = this.richt(c), preis = r5(R.eur * f); T0.log.push({ v: 0, x: t(`${tag > 1 ? `In ${tag} Tagen` : tag ? 'Morgen' : 'Heute'}, zusammen ${preis} €.`, `${tag > 1 ? `Через ${tag} дня` : tag ? 'Завтра' : 'Сегодня'}, всего ${preis} €.`) }); if (tag > c.f.eilt) { T0.sag(x(ty.tag, 'tag')); if ((T0.nt = (T0.nt || 0) + 1) > 1) aus(); return false; }
      const lim = ty.pg * (0.94 + 0.05 * (s.ruf - 3)) + 0.14 * H(c.id, 5) - (T0.np || 0) * 0.09; if (f > lim) { T0.sag(x(ty.nein, 'nein')); if ((T0.np = (T0.np || 0) + 1) > 1 || f > lim * 1.25) aus(); return false; }
      T0.sag(x(ty.ja, 'ja')); this.an.A.push({ id: c.id, i: c.i, w: c.w, veh: c.veh, km: c.km, f: c.f, typ: c.typ, preis, tag: s.day + tag, st: tag || c.art === 'tel' && s.aw > this.cap * 0.7 ? 'termin' : c.art === 'tel' ? 'faehrt' : 'da', an: s.aw + 2, ...(ART[c.w].rolle && !this.rolle ? { schwarz: 1 } : {}) }); if (this.an.A.at(-1).st === 'termin' && !tag) this.an.A.at(-1).tag = s.day + 1; aus(); return true;
    },
    /** Ablehnen. art: nein, kollege (an eine andere Werkstatt verweisen), darf (gesetzlicher Grund) */
    absage(T0, art) { const c = T0.c, s = this.s; T0.log.push({ v: 0, x: { nein: t('Das übernehme ich nicht.', 'Я за это не возьмусь.'), kollege: t('Das kann ich hier nicht. Der Kollege in der Schillerstraße hat das Gerät dafür.', 'Здесь я это не сделаю. У коллеги на Schillerstraße есть нужное оборудование.'), darf: t('Bremsen und größere Reparaturen darf ich ohne Meisterbetrieb nicht machen. Gehen Sie damit bitte zu einem Betrieb mit Eintragung.', 'Тормоза и крупный ремонт без мастера мне делать нельзя. Обратитесь в мастерскую с допуском.') }[art] }); T0.sag(rein(this.stapel('k.' + (art === 'nein' ? 'aus' : 'rat'), ENDE[art === 'nein' ? 0 : 1], ortOk(c)))); /* Ehrlichkeit spricht sich herum, macht aber keinen Spitzenruf */ s.ruf = clamp(s.ruf + (art === 'nein' ? -0.01 : this.huerden(c).length && s.ruf < 3.6 ? 0.008 : 0), 1, 5); T0.ende = 1; this.an.q = this.an.q.filter((q) => q !== c); this.spend(1); },

    /* ---------- Abrechnung einer einfachen Arbeit ---------- */
    svTeile(o, sch) { const a = ART[o.w], V = K.VEHICLES[o.veh]; return round((a.teile(V) + (sch ? a.scheiben?.(V) || 0 : 0)) * this.buyF); },
    /** pl: abgeschlossener Arbeitsplatz. Liefert Aufstellung für den Bericht */
    svFertig(o, pl) {
      const s = this.s, B = pl.bilanz(), ek = this.svTeile(o, pl.sch), Q = [], aw = max(1, round((ART[o.w].aw + (pl.sch ? 4 : 0)) * this.tf + pl.mehr)); const zus = pl.sch ? round((ART[o.w].scheiben?.(K.VEHICLES[o.veh]) || 0) + 0.4 * s.rate) : 0, offen = zus && !pl.z.x.zusage; const eur = o.preis + (offen ? 0 : zus); if (ek) { this.book(t(`Teile: ${ART[o.w].n.de}`, `Детали: ${ART[o.w].n.ru}`), -ek, 'teile'); Q.push([t('Teileeinkauf', 'Закупка деталей'), -ek]); }
      const boese = B.F.find((f) => f.st > 2), stern = clamp((TYP[o.typ]?.top ?? 5) - (offen ? 0.3 : 0) - B.F.reduce((a, f) => a + [0, 0.4, 1.2, 3][f.st], 0) - max(0, o.preis / (this.richt(o).eur || 1) - 1.15) * 2 + (pl.tipps || 0) * 0.2, 1, 5); this.book(t(`${ART[o.w].n.de}, ${K.vname(o.veh, 'de')}`, `${ART[o.w].n.ru}, ${K.vname(o.veh, 'ru')}`), eur, 'kunde'); s.yr += eur; Q.push([t('Rechnung', 'Счёт клиенту'), eur]); if (offen) Q.push([t(`Scheiben ohne Zusage verbaut: ${zus} € zahlt die Kundschaft nicht (§ 649 Abs. 2 BGB)`, `Диски поставлены без согласия: ${zus} € клиент не платит (§ 649 Abs. 2 BGB)`), 0]);
      if (boese) { const sch = 180 + round(H(o.id, 9) * 60) * 10; this.book(t(`Haftung: ${boese.n.de}`, `Ответственность: ${boese.n.ru}`), -sch, 'kfz'); Q.push([boese.folge, -sch]); s.ruf = clamp(s.ruf - 0.35, 1, 5); }
      if (o.schwarz && H(o.id * 7 + s.seed % 997, 3) < 0.16) { const b = 900 + round(H(o.id, 12) * 26) * 50; this.book(t('Bußgeld: Handwerk ohne Eintragung (§ 117 HwO)', 'Штраф: ремесло без допуска (§ 117 HwO)'), -b, 'priv'); Q.push([t('Die Handwerkskammer hat nachgefragt. Bußgeld ohne Eintragung', 'Ремесленная палата проверила. Штраф за работу без допуска'), -b]); }
      const w = 0.16 / (1 + s.rn * 0.02) + 0.05; s.ruf = clamp(s.ruf + (stern - s.ruf) * w, 1, 5); s.rn++; s.stat.sv = (s.stat.sv || 0) + 1; const xp = round((14 + ART[o.w].aw * 3) * (B.score / 100)); this.gain(xp); this.an.A = this.an.A.filter((q) => q !== o); this.spend(aw); this.check(); return { Q, B, xp, aw, stern: round(stern * 2) / 2 };
    },
    /** Eigener Wagen: nur Teile und Zeit, das Ergebnis geht in den Zustand */
    svEigen(c, id, pl) { const V = K.VEHICLES[c.veh], Z0 = this.zustand(c), B = pl.bilanz(), w = { bel0: 'bremsv', bel1: 'bremsh', oel: 'oel' }[id], ek = round((ART[w].teile(V) + (pl.sch ? ART[w].scheiben(V) : 0)) * this.buyF), aw = max(1, round(ART[w].aw * this.tf + pl.mehr)); this.book(t(`${ART[w].n.de}: ${K.vname(c.veh, 'de')}`, `${ART[w].n.ru}: ${K.vname(c.veh, 'ru')}`), -ek, 'kfz'); if (!B.F.some((f) => f.st > 2)) X.behebe(Z0, V, id); else if (id === 'oel') { X.behebe(Z0, V, 'oel'); Z0.lko = 0.002; } this.gain(round(10 * B.score / 100)); this.spend(aw); this.check(); return { Q: [[t('Teile', 'Детали'), -ek]], B, aw, xp: round(10 * B.score / 100) }; },
  });
  const sp = P.spend; P.spend = function (aw) { sp.call(this, aw); if (this.s.an) { this.anWarten(); this.anKommt(); } };
  const nd = P.nextDay; P.nextDay = function () { const s = this.s; for (const o of s.offers) if (o.zus && o.until <= s.day + 1) { s.ruf = clamp(s.ruf - 0.12, 1, 5); this.say(t(`Zugesagt, aber nicht erledigt: ${K.vname(o.veh, 'de')}. Die Kundschaft ist verärgert.`, `Обещано, но не сделано: ${K.vname(o.veh, 'ru')}. Клиент недоволен.`), 1); } nd.call(this); if (this.s.an) { this.anKommt(); this.anTag(); } };
  /* Diagnoseaufträge kommen über die Annahme, nicht mehr von selbst auf die Liste */ const fi = P.fill; P.fill = function () { if (!this.s.an) return fi.call(this); };
  /* Schwarzarbeit bei Diagnoseaufträgen */ const se = P.settle; P.settle = function (r) { const o = this.s.cur, e = se.call(this, r); if (e && o?.schwarz && H(o.id * 7 + this.s.seed % 997, 3) < 0.16) { const b = 900 + round(H(o.id, 12) * 26) * 50; this.book(t('Bußgeld: Handwerk ohne Eintragung (§ 117 HwO)', 'Штраф: ремесло без допуска (§ 117 HwO)'), -b, 'priv'); e.B.push([t('Bußgeld ohne Eintragung', 'Штраф за работу без допуска'), -b]); } return e; };
  K.Service = { ART, TYP, FRAGE, TYPEN };
})(globalThis);
