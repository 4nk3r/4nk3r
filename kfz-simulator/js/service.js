/* Kundenannahme und einfache Arbeiten: Anrufe, Kunden am Tor, Gespräch, Preis, Termin, Abrechnung. Dazu der Arbeitsplatz (Klasse Platz) mit Regeln für jeden Handgriff.
   Ohne Oberfläche, in node prüfbar. Anzeige: annahme_ui.js (Gespräch), platz.js (3D), stadt_szene.js (Kunde auf dem Hof).
   Recht: nach dem Merkblatt der IHK Darmstadt für Hessen sind Öl- und Filterwechsel, Zündkerzen, Reifen, Glühlampen, Wischerblätter und Batteriepflege ohne Eintragung in die Handwerksrolle möglich, Arbeiten an der Bremse nicht.
   § 649 BGB Kostenanschlag, §§ 633, 634 BGB Mängel am Werk, § 8 AltölV Rücknahme, § 117 HwO Ordnungswidrigkeit. Preise, Zeiten und Wahrscheinlichkeiten sind Spielwerte. */
(function (G) {
  const K = G.KFZ, A = K.KAR, P = K.Kar.prototype, U = K.Leute, X = K.Zustand, t = (de, ru, en) => ({ de, ru, en }), { max, min, round, floor } = Math, clamp = (x, a, b) => min(b, max(a, x)), H = U.hash;
  const benz = (V) => V.fuel !== 'diesel' && V.fuel !== 'el', kl = (V) => (V.kw > 170 ? 1.7 : 1) * (V.y > 2014 ? 1.25 : 1) * (V.zul >= 3500 ? 1.35 : 1), r5 = (x) => round(x / 5) * 5;
  /* ---------- Katalog ----------
     aw Vorgabezeit, teile Einkauf plus Aufschlag, rolle Eintragung nötig, g Ausrüstung, m Gewicht je Monat, w Beschreibung aus Kundensicht */
  const Z = (s) => s.trim().split('\n').map((l) => { const [de, ru, en] = l.split('|').map((x) => x.trim()); return t(de, ru, en); });
  const ART = {
    rad: { n: t('Räder wechseln', 'Переобуть по сезону', 'Swap the wheels'), aw: 8, teile: () => 6, geht: () => true, m: (m) => [0.2, 0.3, 1.6, 2.6, 0.8, 0.3, 0.2, 0.3, 0.8, 3, 2.4, 0.8][m], w: Z(`
Es wird Zeit für die anderen Räder. Die liegen noch bei mir. | Резина не по погоде. Вторая лежит в гараже, привезу с собой. | Time for the other wheels. I’ve had them in the shed all summer.
Mein Nachbar hat schon umgesteckt. Jetzt muss ich auch. | Весь двор уже переобулся, остал[ся/ась] я од[ин/на]. | My neighbour has already switched. Now I’m the odd one out.
Ich wollte es selbst machen, aber mein Wagenheber ist ein Buch. | Взял[ся/ась] сам[/а], но домкрат ушёл в асфальт. На этом и закончили. | I’d do it myself, but my jack is basically a book.`) },
    reifen: { n: t('Neue Reifen montieren und wuchten', 'Новая резина: поставить и отбалансировать', 'Fit and balance new tyres'), aw: 16, teile: (V) => r5((190 + V.kw * 1.6) * kl(V)), g: 'reifen', geht: () => true, platz: 'rad', m: (m) => [0.3, 0.5, 1.2, 1.2, 0.7, 0.5, 0.4, 0.5, 0.9, 1.4, 1.1, 0.5][m], w: Z(`
Der TÜV sagt, meine Reifen sind Slicks. | Эксперт на техосмотре посмотрел на шины и спросил, где протектор. | The inspector called my tyres slicks. He wasn’t being nice.
Ich brauche vier neue Reifen. Schwarze, wenn es geht. | Нужен комплект новой резины. Круглой, остальное неважно. | Four new tyres, please. Black, if you have them.`) },
    bremsv: { n: t('Bremsen vorn erneuern', 'Передние тормоза', 'Front brakes'), aw: 14, teile: (V) => r5((58 + V.kw * 0.35) * kl(V)), scheiben: (V) => r5((92 + V.kw * 0.7) * kl(V)), rolle: 1, geht: () => true, platz: 'brems', m: () => 1, w: Z(`
Vorne schleift es beim Bremsen. Wie Kreide, nur lauter. | Жму на тормоз, а спереди скребёт, будто лопатой по асфальту. | Something grinds at the front when I brake. Like chalk, but angry.
Es quietscht. Die Leute drehen sich schon um. | Свистит на весь квартал. Собаки оборачиваются. | It squeals. People turn round in the street.
Da leuchtet so ein Kreis mit Strichen links und rechts. | На щитке горит кружок в скобках. Красиво, но страшно. | There’s a light on: a circle with little dashes left and right.`) },
    bremsh: { n: t('Bremsen hinten erneuern', 'Задние тормоза', 'Rear brakes'), aw: 14, teile: (V) => r5((46 + V.kw * 0.25) * kl(V)), scheiben: (V) => r5((78 + V.kw * 0.5) * kl(V)), rolle: 1, geht: (V) => V.rear !== 'drum', platz: 'brems', m: () => 0.7, w: Z(`
Hinten reibt etwas, sobald ich bremse. | Торможу, и сзади шорох, как наждачкой. | Something rubs at the back whenever I brake.
Meine Tochter sagt, hinten sind die Bremsen runter. Sie ist zwölf, aber sie hat recht. | Дочка послушала и говорит: «Задним колодкам конец». Ей двенадцать, смотрит ролики про ремонт. | My daughter says the rear brakes are done. She’s twelve. She’s right.`) },
    oel: { n: t('Öl und Filter wechseln', 'Масло и фильтр', 'Oil and filter change'), aw: 6, teile: (V) => r5((X.MENGE(V).oel * 11 + 14) * (V.kw > 170 ? 1.3 : 1)), g: 'oel', geht: (V) => V.fuel !== 'el', platz: 'oel', m: () => 1.8, w: Z(`
Im Display steht Service. Was will er von mir? | Машина пишет «Service». Чем я её обидел[/а]? | It says Service on the screen. What does it want from me?
Er braucht neues Öl. Das alte sieht aus wie Lakritze. | Вытащил[/а] щуп, а там дёготь. Пора, наверное, менять. | It needs new oil. The old stuff looks like liquorice.
Letzter Ölwechsel? Da hatte ich noch einen anderen Partner. | Когда меняли масло? Дайте вспомнить, какой тогда был президент. | Last oil change? That was a different relationship.`) },
    batt: { n: t('Batterie erneuern', 'Новый аккумулятор', 'New battery'), aw: 4, teile: (V) => r5((V.y > 2009 ? 165 : 92) * (V.kw > 170 ? 1.25 : 1)), geht: (V) => V.fuel !== 'el', platz: 'batt', m: (m) => [2.4, 2, 1.2, 0.7, 0.5, 0.5, 0.6, 0.5, 0.7, 1.1, 1.7, 2.2][m], w: Z(`
Morgens macht er nur noch klack. | Поворачиваю ключ: щёлк. И тишина. | In the morning it goes click and that’s it.
Der Pannendienst hat gesagt: Batterie. Dann ist er schnell weggefahren. | Приезжала аварийка, завели от проводов, сказали «батарея» и пропали. | The breakdown man said “battery” and drove off rather quickly.
Ich brauche jeden Morgen den Nachbarn mit dem Kabel. Er grüßt nicht mehr. | Прикуриваю от соседа третью неделю. Он стал выходить из дома раньше меня. | I need my neighbour’s cables every morning. He’s stopped saying hello.`) },
    wisch: { n: t('Wischerblätter erneuern', 'Новые дворники', 'New wiper blades'), aw: 1, teile: (V) => (V.y > 2004 ? 34 : 22), geht: () => true, platz: 'wisch', m: (m) => [1, 0.8, 0.8, 0.7, 0.5, 0.4, 0.4, 0.5, 1, 1.5, 1.5, 1.2][m], w: Z(`
Die Wischer verteilen den Regen nur gerecht. | Дворники есть, толку нет: вода остаётся, скрип добавляется. | My wipers don’t clear the rain, they share it out.
Es rubbelt und schmiert. Bei Nacht sehe ich nichts mehr. | Возят грязь туда-сюда. Ночью еду почти вслепую. | They judder and smear. At night I can’t see a thing.`) },
    lampe: { n: t('Scheinwerferlampe erneuern', 'Лампа в фаре', 'New headlight bulb'), aw: 2, teile: (V) => (V.y > 1994 ? 14 : 9), geht: (V) => V.y < 2017, platz: 'lampe', m: (m) => [1.4, 1.1, 0.8, 0.5, 0.4, 0.3, 0.3, 0.4, 0.8, 1.5, 1.8, 1.6][m], w: Z(`
Alle geben mir Lichthupe. Ich dachte erst, die sind nett. | Все мне моргают. Полдня моргал[/а] в ответ, потом дошло. | Everybody flashes me. I thought they were being friendly.
Ein Auge ist zu. Also am Auto. | Машина стала одноглазой. | It’s got one eye shut. The car, I mean.`) },
    luft: { n: t('Luftfilter erneuern', 'Воздушный фильтр', 'New air filter'), aw: 2, teile: (V) => r5(18 * kl(V)), geht: (V) => V.fuel !== 'el', platz: 'luft', m: () => 0.7, w: Z(`
Im Serviceheft steht Luftfilter. Ich dachte, Luft ist kostenlos. | В книжке написано: воздушный фильтр. За воздух, оказывается, тоже платят. | The service book says air filter. I thought air was free.
Er zieht nicht mehr so richtig und war lange auf Feldwegen. | Тянет плохо. Мы всё лето по просёлкам, пылища стояла. | It’s lost its breath a bit. Lots of dirt tracks lately.`) },
    kerz: { n: t('Zündkerzen erneuern', 'Свечи', 'New spark plugs'), aw: 6, teile: (V) => r5(V.cyl * (V.y > 2005 ? 14 : 6)), geht: (V) => benz(V), platz: 'kerz', m: () => 0.9, w: Z(`
Laut Heft sind die Zündkerzen dran. Brennen die von selbst ab? | Пробег такой, что пора менять свечи. Мне хозяйственные не подойдут, я уже спрашивал[/а]. | The book says spark plugs. Don’t they just burn away on their own?
Kalt ruckelt er ein bisschen. Im Forum steht: Zündkerzen. | С утра подёргивается, потом расходится. Умные люди сказали: свечи. | It stutters a little when cold. The forum says spark plugs.`) },
  };
  for (const [id, a] of Object.entries(ART)) { a.id = id; a.platz ||= id; }

  /* ---------- Kundentypen: Preisgefühl pg (über 1 zahlt mehr), Geduld gd in Tagen, Vertrauen ---------- */
  const TYP = {
    nett: { pg: 1.12, top: 5, gd: 5, gr: Z(`
Guten Tag! Ich hoffe, ich störe nicht. | Здравствуйте! Можно к вам? | Hello! I hope this isn’t a bad moment.
@Hallo, schön, dass jemand da ist. | Ой, как хорошо, что открыто. | @Hi, lovely, somebody’s there.`), ja: Z(`
Wunderbar, so machen wir das. | Договорились, спасибо вам. | Wonderful, let’s do that.`), nein: Z(`
Das ist mir leider zu viel. Trotzdem danke. | Нет, столько сейчас не потяну. Но спасибо. | That’s more than I can manage, I’m afraid. Thank you, though.`), tag: Z(`
So lange kann ich leider nicht warten. | Долго, без машины мне никак. | I’m afraid I can’t wait that long.`) },
    eilig: { pg: 1.25, top: 4.7, gd: 1, gr: Z(`
@Kurz und schnell, ich stehe im Halteverbot. | Только быстро: я под знаком, где стоять нельзя. | @Quick one, I’m on a double yellow.
Haben Sie zwei Minuten? Ich habe nur eine. | У меня минута. Было две, но я искал[/а] вход. | Got two minutes? I’ve got one.`), ja: Z(`
Gut. Rufen Sie an, wenn er fertig ist. | Идёт. Закончите, наберите меня. | Fine. Call me when it’s done.`), nein: Z(`
Nein. Dafür fahre ich zur Kette. | Сколько? В сетевом дешевле, туда и поеду. | No. I’ll go to one of the chains.`), tag: Z(`
Zu spät. Ich brauche ihn früher. | Не годится, нужна раньше. | Too late. I need it sooner.`) },
    geizig: { pg: 0.88, top: 4.3, gd: 6, gr: Z(`
Was kostet bei Ihnen die Frage, was es kostet? | А просто спросить у вас бесплатно? | What do you charge for telling me what you charge?
Ich habe im Internet gesehen, dass es billiger geht. | Мне в интернете вдвое меньше насчитали. | I’ve seen it cheaper online.`), ja: Z(`
Na gut. Aber die alten Teile will ich zurück. | Ладно. Но снятые детали отдайте, я проверю. | All right. But I want the old parts back.`), nein: Z(`
Für das Geld mache ich es selbst. Mit einem Video. | За такие деньги и сам[/а] справлюсь. Там ролик на семь минут. | For that money I’ll do it myself. There’s a video.`), tag: Z(`
Bis dahin ist mein Gutschein abgelaufen. | К этому дню скидка сгорит. | My voucher runs out before that.`) },
    miss: { pg: 0.97, top: 4.4, gd: 4, gr: Z(`
Meine letzte Werkstatt hat mir ein Teil verkauft, das es gar nicht gibt. | В прошлом сервисе мне поменяли деталь, которой в этой машине нет. | My last garage sold me a part that doesn’t exist.
Ich sage gleich dazu: Ich prüfe jede Rechnung. | Предупреждаю: счёт читаю до последней строчки. | Just so you know, I check every bill.`), ja: Z(`
Einverstanden. Schriftlich, bitte. | Хорошо, соглас[ен/на]. Только на бумаге. | Agreed. In writing, please.`), nein: Z(`
Das dachte ich mir. Auf Wiedersehen. | Так я и думал[/а]. Всего доброго. | I thought as much. Goodbye.`), tag: Z(`
So lange? Da stimmt doch etwas nicht. | Почему так долго? Что-то вы темните. | That long? Something’s fishy.`) },
    besser: { pg: 1.0, top: 4.2, gd: 4, gr: Z(`
Ich weiß schon, was es ist. Sie müssen es nur noch machen. | Диагноз у меня уже есть, с вас только руки. | I already know what it is. You just have to do it.
Ich habe das studiert. Also Videos. | Я в этом разбираюсь. Два вечера ролики смотрел[/а]. | I’ve studied this. Well, I’ve watched videos.`), ja: Z(`
Genau so hätte ich es auch gemacht. | Всё правильно говорите. Я бы так же сделал[/а]. | Exactly how I’d have done it.`), nein: Z(`
Im Forum kostet das die Hälfte. | А на форуме писали, красная цена половина от этого. | The forum says half that.`), tag: Z(`
Das dauert doch nur zehn Minuten! | Там работы на десять минут! | But that’s a ten-minute job!`) },
    unsicher: { pg: 1.08, top: 5, gd: 5, gr: Z(`
Entschuldigung, ich kenne mich gar nicht aus. | Вы не смейтесь, я в машинах ничего не понимаю. | Sorry, I know nothing about cars.
Vielleicht ist es auch nichts. Aber es macht mir Angst. | Может, и ерунда. Но ездить боюсь. | Maybe it’s nothing. But it scares me.`), ja: Z(`
Ja, bitte. Ist das gefährlich? Nein? Gut. | Да, делайте. А не взорвётся? Точно? Тогда ладно. | Yes, please. Is it dangerous? No? Good.`), nein: Z(`
Oh. Das muss ich erst zu Hause besprechen. | Ой, это сколько же… Мне бы дома посоветоваться. | Oh. I’ll have to talk about that at home first.`), tag: Z(`
Kann ich so lange überhaupt fahren? Dann lieber woanders. | А до тех пор ездить можно? Нет, поищу, где быстрее. | Can I even drive it until then? I’d better go somewhere else.`) } };
  /* weitere Sätze aus reden.js */ for (const [k, S] of Object.entries(U.KUNDE.typ)) for (const [q, L] of Object.entries(S)) TYP[k][q].push(...L); for (const [k, L] of Object.entries(U.KUNDE.werk)) ART[k].w.push(...L);
  /** Sätze mit @ gelten nur am Tor, mit ~ nur am Telefon */ const ortOk = (c) => (l) => l.de[0] !== (c.art === 'tor' ? '~' : '@'), rein = (l) => (/^[@~]/.test(l.de) ? t(l.de.slice(1), l.ru, l.en.replace(/^[@~]/, '')) : l);
  const TYPEN = Object.keys(TYP), geschl = (x, w) => t(x.de, x.ru.replace(/\[([^\]/]*)\/([^\]]*)\]/g, (_, m, f) => (w ? f : m)), x.en);

  /* ---------- Fragen: Antwort hängt von den Tatsachen f ab ---------- */
  const FRAGE = {
    genau: { n: t('Was genau fällt Ihnen auf?', 'Как это проявляется?', 'What exactly do you notice?') }, alt: { n: t('Wann wurde das zuletzt gemacht?', 'Давно это меняли?', 'When was that last done?') }, dabei: { n: t('Was bringen Sie mit?', 'Что-нибудь привезли с собой?', 'Did you bring anything?') }, eilt: { n: t('Bis wann brauchen Sie ihn?', 'Когда нужна машина?', 'When do you need it back?') }, plausch: { n: t('Und sonst?', 'Как жизнь?', 'Anything else?') } };
  const ANT = {
    rad: { genau: (f) => (f.schloss ? t('Eine Schraube je Rad sieht anders aus, so ein Sternchen.', 'На каждом колесе один болт не такой, как все. С секретом, что ли.', 'One bolt on each wheel looks different. Like a little star.') : t('Nichts. Er fährt ganz normal.', 'Да ничего, едет себе.', 'Nothing. It drives like it always does.')), alt: (f) => t(`Die Räder habe ich seit ${f.dot}.`, `На боку выбито: ${f.dot}. Вот с тех пор и катаюсь.`, `I’ve had those wheels since ${f.dot}.`), dabei: (f) => (f.schloss ? t('Die Räder. Und jetzt, wo Sie fragen: im Handschuhfach liegt eine komische Nuss. Ich lege sie auf den Sitz.', 'Колёса в багажнике. И какая-то хитрая насадка в бардачке лежала. Вам пригодится?', 'The wheels. And now you ask, there’s a funny socket in the glovebox. I’ll put it on the seat.') : t('Alle vier Räder liegen im Kofferraum.', 'Полный багажник колёс.', 'All four wheels are in the boot.')) },
    reifen: { genau: () => t('Bei Regen rutscht er wie auf Seife.', 'Дождь пошёл, и поплыли. Как утюг по мылу.', 'In the rain it slides like a bar of soap.'), alt: () => t('Die waren schon drauf, als ich ihn gekauft habe.', 'Я с этой резиной машину и купил[/а].', 'They were on it when I bought it.'), dabei: () => t('Nur mich und die EC-Karte.', 'Хорошее настроение и карту.', 'Just me and my bank card.') },
    bremsv: { genau: (f) => (f.sch ? t('Das Lenkrad zittert, wenn ich von der Autobahn abfahre.', 'С горки торможу, и руль ходит ходуном.', 'The steering wheel shakes when I come off the motorway.') : t('Es kratzt nur beim Bremsen. Sonst ist Ruhe.', 'Торможу, скребёт. Отпустил педаль, тихо.', 'It only scrapes when I brake. Otherwise it’s quiet.')), alt: (f) => t(`Vor ungefähr ${f.tkm}.000 Kilometern.`, `Тысяч ${f.tkm} назад, не меньше.`, `About ${f.tkm},000 kilometres ago.`), dabei: () => t('Nichts. Teile haben Sie doch, oder?', 'А надо было? Разве запчасти не у вас?', 'No. You do have parts, don’t you?') },
    oel: { genau: (f) => (f.wenig ? t('Eine gelbe Kanne leuchtet manchmal in Kurven.', 'В повороте мигнёт жёлтая маслёнка и погаснет.', 'A little yellow can lights up in corners sometimes.') : t('Nur die Anzeige.', 'Да вот, надпись вылезла.', 'Only that message.')), alt: (f) => t(`Laut Zettel vor ${f.tkm}.000 Kilometern.`, `На бирке под капотом написано: ${f.tkm} тысяч назад.`, `The tag says ${f.tkm},000 kilometres ago.`), dabei: () => t('Das Serviceheft. Kaffeeflecken sind mit dabei.', 'Вот книжка. На ней кофе стоял, но прочесть можно.', 'The service book. Coffee stains included.') },
    batt: { genau: () => t('Es klackt, dann wird das Licht dunkel.', 'Щёлкает, и лампочки на щитке гаснут.', 'It clicks, then the lights go dim.'), alt: () => t('Ich glaube, das ist noch die erste.', 'По-моему, он с завода.', 'I think it’s still the first one.'), dabei: () => t('Den Radio-Code habe ich irgendwo.', 'Бумажку с кодом от магнитолы. Где-то была.', 'I have the radio code. Somewhere.') },
    wisch: { genau: () => t('Auf der Fahrerseite bleibt genau vor meinem Auge ein Streifen.', 'Чистит всё, кроме того места, куда я смотрю.', 'On the driver’s side it leaves a stripe right in front of my eyes.'), alt: () => t('Gemacht? Kann man die wechseln?', 'А они разве не навсегда?', 'Done? You can change those?'), dabei: () => t('Einen Schirm.', 'Зонт. На всякий случай.', 'An umbrella.') },
    lampe: { genau: (f) => (f.links ? t('Links vorn ist es dunkel. Also von mir aus gesehen.', 'Левая не светит. Если сидеть за рулём.', 'Front left is dark. Left from where I sit.') : t('Rechts vorn geht nichts mehr.', 'Правая фара тёмная.', 'Front right is dead.')), alt: () => t('Die andere Seite war im Frühjahr dran.', 'Вторую весной поставили новую.', 'The other side was done in spring.'), dabei: () => t('Eine Lampe von der Tankstelle. Passt die?', 'Вот, лампочка с заправки. Такая?', 'A bulb from the petrol station. Will it fit?') },
    luft: { genau: () => t('Er hustet, wenn ich Gas gebe.', 'Газ нажму, а она как поперхнётся.', 'It coughs when I put my foot down.'), alt: () => t('Laut Heft: nie.', 'Если верить книжке, ни разу.', 'According to the book: never.'), dabei: () => t('Nur Staub.', 'Пыль с просёлка.', 'Only dust.') },
    kerz: { genau: () => t('Kalt schüttelt er sich, warm ist alles gut.', 'Утром трясёт, через пару километров как новая.', 'Cold, it shakes. Warm, it’s lovely.'), alt: (f) => t(`Ungefähr vor ${f.tkm}.000 Kilometern.`, `Тысяч ${f.tkm} назад, не меньше.`, `Roughly ${f.tkm},000 kilometres ago.`), dabei: () => t('Den Ausdruck aus dem Forum.', 'Распечатку с форума. Там одиннадцать страниц.', 'A printout from the forum.') } };
  ANT.bremsh = ANT.bremsv;
  const EILT = [Z(`
Heute. Morgen früh muss ich los. | Сегодня. Утром уже ехать. | Today. I have to leave early tomorrow.
Am liebsten sofort, ich brauche ihn heute noch. | Сегодня бы. Подожду, сколько надо. | Right now would be best, I need it today.
Heute. Ich habe keinen zweiten. | Сегодня, другой машины у меня нет. | Today. I don’t have another one.
Bis heute Abend, sonst laufe ich. | К вечеру, а то домой пешком. | By tonight, or I’m walking.`), Z(`
Ein, zwei Tage kann ich warten. | Пару дней потерплю. | I can wait a day or two.
Morgen, spätestens übermorgen. | Завтра. Ну, послезавтра, но это край. | Tomorrow, or the day after at the latest.
So lange nehme ich das Fahrrad. Aber nicht ewig. | Покатаюсь на велосипеде. Пару дней. Не больше. | I’ll take the bike until then. But not forever.`), Z(`
Es eilt nicht. Diese Woche wäre gut. | Не горит. До выходных успеете? | No rush. This week would be nice.
Machen Sie es, wenn es passt. Nur nicht erst nächsten Monat. | Как освободитесь. Лишь бы не через месяц. | Do it when it suits you. Just not next month.
Ich habe Zeit, ich arbeite zu Hause. | Спешить некуда, я из дома работаю. | I’ve got time, I work from home.`)], ENDE = [Z(`
Schade. | Обидно. | Pity.
Dann eben nicht. | Нет так нет. | Oh well, forget it.
@Und dafür bin ich hergekommen? | И стоило ехать через весь город? | @And I came all this way for that?
Na gut, es gibt ja noch andere. | Ничего, мастерских много. | Fine, there are others.
Hm. Trotzdem einen schönen Tag. | Ладно. Хорошего вам дня. | Hm. Have a nice day anyway.`), Z(`
Danke für die ehrliche Auskunft. | Спасибо, что сказали прямо. | Thanks for being straight with me.
Gut, dass Sie es gleich sagen. | Лучше сразу, чем потом. Спасибо. | Good that you say so up front.
Das weiß ich zu schätzen. Dann frage ich dort. | Вот это по-честному. Поеду туда. | I appreciate that. I’ll ask over there.
Ehrlich. Kommt selten vor. | Надо же, честная мастерская. | Honest. You don’t get that often.`)];

  Object.defineProperty(P, 'an', { get() { return (this.s.an ||= { q: [], n: 0, A: [], id: 1, verp: 0 }); }, configurable: true });
  Object.assign(P, {
    /* ---------- Kontakte ---------- */
    /** Neuer Tag: wie viele melden sich, wann, womit. Hängt an Ruf, Preis und Lage, nicht daran, was der Betrieb kann */
    anTag() {
      const a = this.an, s = this.s; a.q = a.q.filter((c) => c.art === 'tel' && c.st === 'verpasst' && c.tag >= s.day - 2); const m = this.date().m, soll = (2.3 + (this.rolle ? 1.6 : 0) + s.site * 1.1) * this.demand, n = min(9, floor(soll) + (this.rnd() < soll % 1 ? 1 : 0)); for (let i = 0; i < n; i++) this.kontakt({ m });
      a.q.sort((x, y) => x.t - y.t);
      /* vereinbarte Termine: der Wagen kommt, sechs Prozent erscheinen nicht */ for (const o of a.A) if (o.st === 'termin' && o.tag <= s.day) { if (this.rnd() < 0.06) { o.st = 'weg'; this.say(t(`Nicht erschienen: ${this.kname(o)}, ${ART[o.w].n.de}.`, `${this.kname(o)}: в мастерской так и не появились. Договаривались: ${ART[o.w].n.ru}.`, `Never showed up: ${this.kname(o)}, ${ART[o.w].n.en}.`), 1); } else { o.st = 'da'; this.say(t(`${this.kname(o)} hat den Wagen gebracht: ${ART[o.w].n.de}.`, `${this.kname(o)} оставляет машину. Работа: ${ART[o.w].n.ru}.`, `${this.kname(o)} dropped the car off: ${ART[o.w].n.en}.`)); } }
      /* liegen gelassen: nach drei Tagen holt der Kunde den Wagen ab */ for (const o of a.A) if (o.st === 'da' && s.day - o.tag > 3) { o.st = 'weg'; s.ruf = clamp(s.ruf - 0.15, 1, 5); this.say(t(`${this.kname(o)} hat den Wagen unrepariert wieder abgeholt.`, `${this.kname(o)} забирает машину, ремонта не было.`, `${this.kname(o)} took the car back, still not repaired.`), 1); } a.A = a.A.filter((o) => o.st !== 'weg');
    },
    kontakt(o = {}) {
      const a = this.an, s = this.s, m = o.m ?? this.date().m, i = 7000 + a.n++, p = U.person(i), c = { id: a.id++, i, art: this.rnd() < 0.55 ? 'tel' : 'tor', typ: TYPEN[floor(this.rnd() * TYPEN.length)], tag: s.day, t: round(this.cap * 0.82 * this.rnd()), st: 'neu' };
      const dia = o.w === 'diag' || !o.w && this.rnd() < 0.4 ? this.diagnose() : null; if (dia) { c.w = 'diag'; c.o = dia; c.veh = dia.veh; c.km = 60000 + round(this.rnd() * 1500) * 100; } else { const T0 = K.Markt.TYPEN; let V, id, w = o.w; for (let q = 0; q < 30; q++) { id = o.veh || T0[floor(this.rnd() * T0.length)]; V = K.VEHICLES[id]; if (A.VALUE[id] > 25000 && this.rnd() < 0.8) continue; if (!o.w) { const L = Object.values(ART).filter((x) => x.geht(V)); let x = this.rnd() * L.reduce((b, y) => b + y.m(m), 0); w = L.find((y) => (x -= y.m(m)) <= 0)?.id || 'oel'; } if (ART[w].geht(V)) break; } c.w = w; c.veh = id; c.km = round(V.km * (0.5 + 0.9 * this.rnd()) / 100) * 100; }
      const r = (k) => H(c.id * 13 + i, k); c.f = { schloss: r(1) < 0.4 ? 1 : 0, dot: this.date().y - 1 - floor(r(2) * 9), profil: round((2.6 + r(3) * 5.4) * 10) / 10, sch: r(4) < 0.45 ? 1 : 0, tkm: 12 + floor(r(5) * 48), wenig: r(6) < 0.3 ? 1 : 0, links: r(7) < 0.5 ? 1 : 0, eilt: clamp(TYP[c.typ].gd + floor(r(8) * 3) - 1, 0, 7) }; void p; a.q.push(c); return c;
    },
    /** Diagnosefall als Anfrage: aus allen Aufträgen, auch solchen, für die Gerät oder Eintragung fehlt */
    diagnose() { const s = this.s, J = K.JOBS.filter((j) => !j.hv || this.rnd() < 0.3), j = J[floor(this.rnd() * J.length)]; if (j.hv) return { id: s.id++, kind: 'kunde', job: j.id, veh: 'ev', fault: j.faults[floor(this.rnd() * j.faults.length)], until: s.day + 5 }; const Vs = Object.values(K.VEHICLES).filter((v) => K.faultsFor(j, v).length); if (!Vs.length) return null; const v = Vs[floor(this.rnd() * Vs.length)], F = K.faultsFor(j, v), n = F.filter((f) => !s.stat.seen.includes(f)), L = n.length && this.rnd() < 0.6 ? n : F; return { id: s.id++, kind: 'kunde', job: j.id, veh: v.id, fault: L[floor(this.rnd() * L.length)], until: s.day + 5, vip: this.rnd() < 0.12 && s.ruf > 3.5 }; },
    kname(o) { const p = U.person(o.i); return p.n; },
    /** Wer ist jetzt dran? vor: sofort den Nächsten holen (die Zeit vergeht auch ohne Arbeit) */
    anDa(vor) { const a = this.an, s = this.s, da = a.q.filter((c) => c.st === 'da'); for (const c of a.q) if (c.st === 'neu' && c.t <= s.aw) { c.st = 'da'; c.seit = s.aw; da.push(c); } if (vor && !da.length) { const c = a.q.find((q) => q.st === 'neu'); if (c) { c.st = 'da'; c.seit = s.aw; da.push(c); } } return da; },
    /** Wer am Telefon für heute zugesagt hat, ist noch unterwegs. vor: jetzt ankommen lassen */
    anKommt(vor) { const L = this.an.A.filter((o) => o.st === 'faehrt' && (vor || this.s.aw >= o.an || this.s.day > o.tag)); for (const o of vor ? L.slice(0, 1) : L) { o.st = 'da'; this.say(t(`${this.kname(o)} ist mit dem Wagen da: ${ART[o.w].n.de}.`, `${this.kname(o)} оставляет машину. Работа: ${ART[o.w].n.ru}.`, `${this.kname(o)} is here with the car: ${ART[o.w].n.en}.`)); } return L.length; },
    /** Zeit vergeht: am Tor wartet niemand ewig, das Telefon verstummt */
    anWarten() { const a = this.an, s = this.s; for (const c of a.q) { if (c.st !== 'da') continue; if (c.art === 'tel' && s.aw - c.seit >= 1) { c.st = 'verpasst'; a.verp++; } else if (c.art === 'tor' && s.aw - c.seit >= 7) { c.st = 'weg'; s.ruf = clamp(s.ruf - 0.02, 1, 5); this.say(t(`${this.kname(c)} hat vor dem Tor gewartet und ist wieder gefahren.`, `${this.kname(c)}: у ворот ждать надоело, машина уехала.`, `${this.kname(c)} waited at the gate and drove off again.`), 1); } } a.q = a.q.filter((c) => c.st !== 'weg'); },
    /** Zugesagte Diagnosen: fehlt Gerät, bleibt der Auftrag liegen, bis es da ist */
    anLock() { for (const o of this.s.offers) if (o.zus) { const V = K.VEHICLES[o.veh], L = (o.befund ? this.befundGeht(o.fault, V) : this.solvable(o.fault, undefined, V)) ? [] : this.fehltG(o, K.JOBS.find((j) => j.id === o.job), V); if (L.length) o.lock = L; else delete o.lock; } },
    verpasst(c) { c.st = 'verpasst'; this.an.verp++; },

    /* ---------- Gespräch ---------- */
    gespraech(c, rueck) { const p = U.person(c.i), T0 = { c, p, V: K.VEHICLES[c.veh], log: [], gef: [], ende: 0, sag: (x, h) => T0.log.push({ v: 1, x: geschl(x, p.w), h }) }; if (rueck && H(c.id, 77) < 0.35) { T0.sag(t('Ach, Sie. Ich war schon woanders. Danke für den Rückruf.', 'А, это вы? Уже не надо, меня взяли в другом сервисе. Но спасибо, что набрали.', 'Oh, it’s you. I’ve already been somewhere else. Thanks for calling back, though.')); T0.ende = 1; this.an.q = this.an.q.filter((q) => q !== c); return T0; }
      const satz = (w, L) => T0.sag(rein(this.stapel('k.' + w, L, ortOk(c)))); satz(c.typ, TYP[c.typ].gr); if (c.w === 'diag') { const j = K.JOBS.find((q) => q.id === c.o.job); const tx = K.klage(j, T0.V || K.VEHICLES.golf8, c.o.fault); T0.sag(t(tx.de.replace(/[„“]/g, ''), tx.ru.replace(/[«»„“]/g, ''), tx.en.replace(/[„“]/g, ''))); } else { satz(c.w, ART[c.w].w); } return T0; },
    fragen: (T0) => (T0.c.w === 'diag' ? ['eilt', 'plausch'] : ['genau', 'alt', 'dabei', 'eilt', 'plausch']),
    /** Frage stellen. Liefert die Antwort; dabei klärt, ob das Felgenschloss dabei ist */
    frageK(T0, q) { const c = T0.c; T0.log.push({ v: 0, x: FRAGE[q].n }); if (!T0.gef.includes(q)) T0.gef.push(q); if (q === 'eilt') { const e = c.f.eilt < 1 ? 0 : c.f.eilt < 3 ? 1 : 2; T0.sag(this.stapel('k.eilt' + e, EILT[e])); } else if (q === 'plausch') T0.sag(U.marotte(T0.p, T0.log.length)); else T0.sag((ANT[c.w][q] || ANT[c.w].genau)(c.f)); if (q === 'dabei' && c.f.schloss) c.f.nuss = 1; },
    /** Richtpreis netto: Teile plus Arbeit */
    richt(c) { const a = ART[c.w], V = K.VEHICLES[c.veh]; return { teile: a.teile(V), aw: a.aw, eur: round(a.teile(V) + a.aw * this.s.rate / 10) }; },
    /** Was spricht dagegen? rolle: gesetzlich, g: Gerät fehlt, platz: Hof voll */
    /** Für einen Befund ohne Reparatur zählt nur, was die Ursache zeigt: Quertausch und Teiletausch gehören zur Reparatur */ befundGeht(f, v) { return K.evOf(f, v).some((e) => e === 'vis' || e !== 'swap' && this.has(e)); },
    fehltG(o, j, v) { const L = this.lacks({ ...j, faults: [o.fault] }, v); return L.length ? L : K.evOf(o.fault, v).filter((e) => A.GI[e] && !this.has(e)); },
    huerden(c) { const L = []; if (c.w === 'diag') { const j = K.JOBS.find((q) => q.id === c.o.job); if (!this.rolle && !['light', 'start'].includes(j.id)) L.push({ id: 'rolle' }); const v = j.hv ? null : K.VEHICLES[c.o.veh]; if (!this.rolle && !j.hv && !['light', 'start'].includes(j.id) ? !this.befundGeht(c.o.fault, v) : !this.solvable(c.o.fault, undefined, v)) L.push({ id: 'g', g: this.fehltG(c.o, j, v) }); return L; } const a = ART[c.w]; if (a.rolle && !this.rolle) L.push({ id: 'rolle' }); if (a.g && !this.n(a.g)) L.push({ id: 'g', g: [a.g] }); if (c.w === 'bremsh' && K.VEHICLES[c.veh].y > 2011 && !this.n('obd')) L.push({ id: 'g', g: ['obd'] }); return L; },
    /** Angebot: tag Tage bis zum Termin, f Preisfaktor. Liefert true, wenn angenommen */
    angebotK(T0, tag, f = 1, befund = 0) {
      const c = T0.c, s = this.s, ty = TYP[c.typ], x = (L, w) => rein(this.stapel(`k.${c.typ}.${w}`, L, ortOk(c))), aus = () => { T0.ende = 1; this.an.q = this.an.q.filter((q) => q !== c); this.spend(1); }, lim = ty.pg * (0.94 + 0.05 * (s.ruf - 3)) + 0.14 * H(c.id, 5) - (T0.np || 0) * 0.09, /* verglichen wird mit dem, was die Arbeit in einer Werkstatt dieser Größe üblicherweise kostet */ teuer = (e, aw) => (e + aw * s.rate) / (e + aw * max(this.site.ref, 65));
      if (c.w === 'diag') { T0.log.push({ v: 0, x: tag ? t(`Bringen Sie ihn ${tag > 1 ? 'in ' + tag + ' Tagen' : 'morgen'}.`, `Приезжайте ${tag > 1 ? 'через ' + tag + ' дня' : 'завтра'}.`, `Bring it in ${tag > 1 ? 'in ' + tag + ' days' : 'tomorrow'}.`) : t('Ich sehe ihn mir heute an.', 'Гляну сегодня же.', 'I’ll look at it today.') }); if (tag > c.f.eilt) { T0.sag(x(ty.tag, 'tag')); aus(); return false; } { const p = this.plan({ ...c.o, befund }); if (teuer(p.eur * 10, p.aw) > lim + 0.2) { T0.sag(x(ty.nein, 'nein')); aus(); return false; } } T0.sag(x(ty.ja, 'ja')); const o = c.o; o.rate = s.rate; this.satzGalt(); if (c.km) o.km = c.km; if (befund) o.befund = 1; o.until = s.day + tag + 4; o.i = c.i; if (c.art === 'tor') o.geholt = 1; o.zus = 1; if (!befund && this.huerden(c).some((h) => h.id === 'rolle')) o.schwarz = 1; s.offers.push(o); this.anLock(); aus(); return true; }
      const R = this.richt(c), preis = r5(R.eur * f); T0.log.push({ v: 0, x: t(`${tag > 1 ? `In ${tag} Tagen` : tag ? 'Morgen' : 'Heute'}, zusammen ${preis} €.`, `${tag > 1 ? `Через ${tag} дня` : tag ? 'Завтра' : 'Сегодня'}, под ключ ${preis} €.`, `${tag > 1 ? `In ${tag} days` : tag ? 'Tomorrow' : 'Today'}, €${preis} all in.`) }); if (tag > c.f.eilt) { T0.sag(x(ty.tag, 'tag')); if ((T0.nt = (T0.nt || 0) + 1) > 1) aus(); return false; }
      { const g = f; f *= teuer(R.teile * 10, R.aw); void g; } if (f > lim) { T0.sag(x(ty.nein, 'nein')); if ((T0.np = (T0.np || 0) + 1) > 1 || f > lim * 1.25) aus(); return false; }
      T0.sag(x(ty.ja, 'ja')); this.satzGalt(); this.an.A.push({ id: c.id, i: c.i, w: c.w, veh: c.veh, km: c.km, f: c.f, typ: c.typ, preis, tag: s.day + tag, st: tag || c.art === 'tel' && s.aw > this.cap * 0.7 ? 'termin' : c.art === 'tel' ? 'faehrt' : 'da', an: s.aw + 2, ...(ART[c.w].rolle && !this.rolle ? { schwarz: 1 } : {}) }); if (this.an.A.at(-1).st === 'termin' && !tag) this.an.A.at(-1).tag = s.day + 1; aus(); return true;
    },
    /** Ablehnen. art: nein, kollege (an eine andere Werkstatt verweisen), darf (gesetzlicher Grund) */
    absage(T0, art) { const c = T0.c, s = this.s; T0.log.push({ v: 0, x: { nein: t('Das übernehme ich nicht.', 'Нет, за это не возьмусь.', 'I won’t take that on.'), kollege: t('Das kann ich hier nicht. Der Kollege in der Schillerstraße hat das Gerät dafür.', 'У меня на такое нет инструмента. Поезжайте на Schillerstraße, там сделают.', 'I can’t do that here. My colleague in Schillerstraße has the machine for it.'), darf: t('Bremsen und größere Reparaturen darf ich ohne Meisterbetrieb nicht machen. Gehen Sie damit bitte zu einem Betrieb mit Eintragung.', 'Тормоза и серьёзный ремонт мне нельзя, я не мастер. Поезжайте туда, где есть мастер и запись в реестре.', 'Brakes and bigger repairs are off limits for me until I’m a master workshop. Please take it to one on the register.') }[art] }); T0.sag(rein(this.stapel('k.' + (art === 'nein' ? 'aus' : 'rat'), ENDE[art === 'nein' ? 0 : 1], ortOk(c)))); /* Ehrlichkeit spricht sich herum, macht aber keinen Spitzenruf */ s.ruf = clamp(s.ruf + (art === 'nein' ? -0.01 : this.huerden(c).length && s.ruf < 3.6 ? 0.008 : 0), 1, 5); T0.ende = 1; this.an.q = this.an.q.filter((q) => q !== c); this.spend(1); },

    /* ---------- Abrechnung einer einfachen Arbeit ---------- */
    /** Fehlt das Gerät für eine Servicearbeit, wird es beim Kollegen geliehen */ leihSv(o) { const g = ART[o.w].g; return g && !this.n(g) ? clamp(round(A.GI[g].eur * 0.025 / 5) * 5, 15, 60) : 0; },
    svTeile(o, sch) { const a = ART[o.w], V = K.VEHICLES[o.veh]; return round((a.teile(V) + (sch ? a.scheiben?.(V) || 0 : 0)) * this.buyF); },
    /** pl: abgeschlossener Arbeitsplatz. Liefert Aufstellung für den Bericht */
    svFertig(o, pl) {
      const s = this.s, B = pl.bilanz(), ek = this.svTeile(o, pl.sch), Q = [], aw = max(1, round((ART[o.w].aw + (pl.sch ? 4 : 0)) * this.tf + pl.mehr)); const zus = pl.sch ? round((ART[o.w].scheiben?.(K.VEHICLES[o.veh]) || 0) + 0.4 * s.rate) : 0, offen = zus && !pl.z.x.zusage; const eur = o.preis + (offen ? 0 : zus), lg = this.leihSv(o); if (lg) { this.book(t('Leihgebühr: ' + A.GI[ART[o.w].g].n.de, 'Напрокат: ' + A.GI[ART[o.w].g].n.ru, 'Tool hire: ' + A.GI[ART[o.w].g].n.en), -lg, 'teile'); Q.push([t('Leihgebühr', 'Прокат', 'Tool hire'), -lg]); } if (ek) { this.book(t(`Teile: ${ART[o.w].n.de}`, `Запчасти: ${ART[o.w].n.ru}`, `Parts: ${ART[o.w].n.en}`), -ek, 'teile'); Q.push([t('Teileeinkauf', 'Запчасти', 'Parts'), -ek]); }
      if (pl.z.kost) { this.book(t(`Ersatz und Fremdleistung: ${ART[o.w].n.de}`, `Испортили и переделали: ${ART[o.w].n.ru}`, `Replacement and outside help: ${ART[o.w].n.en}`), -pl.z.kost, 'teile'); Q.push([t('Ersatz für Verdorbenes, Fremdleistung', 'Испортили и переделали', 'Replacing ruined parts, outside help'), -pl.z.kost]); }
      const boese = B.F.find((f) => f.st > 2), stern = clamp((TYP[o.typ]?.top ?? 5) - (offen ? 0.3 : 0) - B.F.reduce((a, f) => a + [0, 0.4, 1.2, 3][f.st], 0) - max(0, o.preis / (this.richt(o).eur || 1) - 1.15) * 2 + (pl.tipps || 0) * 0.2, 1, 5); this.book(t(`${ART[o.w].n.de}, ${K.vname(o.veh, 'de')}`, `${ART[o.w].n.ru}, ${K.vname(o.veh, 'ru')}`, `${ART[o.w].n.en}, ${K.vname(o.veh, 'en')}`), eur, 'kunde'); s.yr += eur; Q.push([t('Rechnung', 'Клиент заплатил', 'Bill'), eur]); if (offen) Q.push([t(`Scheiben ohne Zusage verbaut: ${zus} € zahlt die Kundschaft nicht (§ 649 Abs. 2 BGB)`, `Диски поставили, не спросив клиента: ${zus} € он не заплатит (§ 649 Abs. 2 BGB)`, `You fitted discs without asking: the customer won’t pay the €${zus} (§ 649 (2) BGB)`), 0]);
      if (boese) { const sch = 180 + round(H(o.id, 9) * 60) * 10; this.book(t(`Haftung: ${boese.n.de}`, `Платим за свою ошибку: ${boese.n.ru}`, `Your fault: ${boese.n.en}`), -sch, 'kfz'); Q.push([boese.folge, -sch]); s.ruf = clamp(s.ruf - 0.35, 1, 5); }
      if (o.schwarz && H(o.id * 7 + s.seed % 997, 3) < 0.16) { const b = 900 + round(H(o.id, 12) * 26) * 50; this.book(t('Bußgeld: Handwerk ohne Eintragung (§ 117 HwO)', 'Штраф за работу без права (§ 117 HwO)', 'Fine: practising a trade without registration (§ 117 HwO)'), -b, 'priv'); Q.push([t('Die Handwerkskammer hat nachgefragt. Bußgeld ohne Eintragung', 'Пришли из ремесленной палаты и выписали штраф: права на такую работу у вас нет', 'The Chamber of Crafts asked questions. Fine for working without registration'), -b]); }
      const w = 0.16 / (1 + s.rn * 0.02) + 0.05; s.ruf = clamp(s.ruf + (stern - s.ruf) * w, 1, 5); s.rn++; s.stat.sv = (s.stat.sv || 0) + 1; const xp = round((14 + ART[o.w].aw * 3) * (B.score / 100)); this.gain(xp); this.heft(A.HEFTW[o.w], B.score); this.an.A = this.an.A.filter((q) => q !== o); this.spend(aw); this.check(); return { Q, B, xp, aw, stern: round(stern * 2) / 2 };
    },
  });
  const sp = P.spend; P.spend = function (aw) { sp.call(this, aw); if (this.s.an) { this.anWarten(); this.anKommt(); } };
  const nd = P.nextDay; P.nextDay = function () { const s = this.s; for (const o of s.offers) if (o.zus && o.until <= s.day + 1) { s.ruf = clamp(s.ruf - 0.12, 1, 5); this.say(t(`Zugesagt, aber nicht erledigt: ${K.vname(o.veh, 'de')}. Die Kundschaft ist verärgert.`, `Обещали и не сделали: ${K.vname(o.veh, 'ru')}. Клиент зол.`, `Promised and never done: ${K.vname(o.veh, 'en')}. The customer is angry.`), 1); } nd.call(this); if (this.s.an) { this.anKommt(); this.anTag(); } };
  /* Diagnoseaufträge kommen über die Annahme, nicht mehr von selbst auf die Liste */ const fi = P.fill; P.fill = function () { if (!this.s.an) return fi.call(this); };
  /* Schwarzarbeit bei Diagnoseaufträgen */ const se = P.settle; P.settle = function (r) { const o = this.s.cur, e = se.call(this, r); if (e && o?.schwarz && !o.befund && H(o.id * 7 + this.s.seed % 997, 3) < 0.16) { const b = 900 + round(H(o.id, 12) * 26) * 50; this.book(t('Bußgeld: Handwerk ohne Eintragung (§ 117 HwO)', 'Штраф за работу без права (§ 117 HwO)', 'Fine: practising a trade without registration (§ 117 HwO)'), -b, 'priv'); e.B.push([t('Bußgeld ohne Eintragung', 'Штраф за работу без права', 'Fine for working without registration'), -b, 0, 'strafe']); e.sum -= b; } return e; };
  K.Service = { ART, TYP, FRAGE, TYPEN };
})(globalThis);
