/* Mehr Worte für die Menschen aus leute.js: erste Antwort im Chat (da), Einladung (tm), Begrüßung (gr) und was sonst zu Charakteren gehört.
   Zeilen wie dort: deutsch | russisch. {wagen}, {kmst} und {bj} kommen aus dem Inserat. Welche Zeile dran ist, regelt rede() in markt.js: erst wenn alle dran waren, wiederholt sich eine. */
(function (G) {
  const K = G.KFZ, U = K.Leute, A = U.ART, Z = (s) => s.trim().split('\n').map((l) => { const [de, ru] = l.split('|').map((x) => x.trim()); return { de, ru }; });
  const teile = (T) => { const S = {}; let k = null; for (const l of T.trim().split('\n')) { const m = /^\s*#(\w+)\s*$/.exec(l); if (m) S[(k = m[1])] = ''; else S[k] += l + '\n'; } return Object.fromEntries(Object.entries(S).map(([q, v]) => [q, Z(v)])); };
  const mehr = (id, T) => { for (const [q, L] of Object.entries(teile(T))) (A[id][q] ||= []).push(...L); };

  mehr('rentner', `
#da
Sehr geehrte Damen und Herren, der Wagen ist noch verfügbar. Mit freundlichen Grüßen. | Здравствуйте. Автомобиль не продан. С уважением, владелец.
Jawohl. Er steht in der Garage, Stellplatz 4, Fahrtrichtung Ausgang. | Стоит в гараже, место четвёртое, носом на выход.
Ihre Nachricht habe ich um 14:07 Uhr erhalten. Ja, er ist noch da. | Ваше письмо пришло в 14:07. Отвечаю: да.
Er ist noch da. Bitte schreiben Sie in ganzen Sätzen, dann antworte ich auch so. | Да. И впредь, пожалуйста, с заглавной буквы.
Noch da. Mein Enkel hat mir gezeigt, wie man hier antwortet. | Есть. Внук показал, куда тут нажимать.
Verfügbar, ja. Ich habe bisher vier Interessenten abgelehnt, zwei wegen der Rechtschreibung. | Не продан. Четверым я отказал[/а]: двое не поздоровались, двое писали без запятых.
#tm
Donnerstag, 10 Uhr. Um 9:55 Uhr mache ich das Hoftor auf. | Четверг, десять утра. Ворота открою без пяти.
Kommen Sie gern. Bringen Sie Führerschein, Ausweis und Zeit mit. | Жду. С собой права, паспорт и терпение.
Einverstanden. Bitte nicht zwischen zwölf und eins, da wird gegessen. | Можно. Кроме как с двенадцати до часа, я обедаю.
Ich habe den Termin mit Bleistift eingetragen. Bei Ankunft wird er mit Tinte bestätigt. | Записал[/а] карандашом. Придёте, обведу ручкой.
#gr
So, Sie sind das. Ich habe mir Ihre Nachricht ausgedruckt. | Вот вы, значит, какие. Ваше письмо у меня распечатано.
Da ist er, der {wagen}. Erstzulassung {bj}, seitdem steht er immer mit der Schnauze nach Osten. | {wagen}, {bj} год. Всю жизнь стоит носом на восток.
Guten Tag. Reifendruck heute früh gemessen, viermal, steht hier. | Добрый день. Давление в шинах мерил[/а] с утра. Четыре раза.
Bitte stellen Sie sich nicht auf den Rasen. So. Jetzt können wir. | По траве не ходить. Вот сюда можно.
Meine Frau hat Kaffee gemacht. Den gibt es aber erst nach dem Unterboden. | Кофе готов. Но сначала вы заглянете под машину.
{kmst} Kilometer. Ich kenne die meisten davon persönlich. | {kmst} километров. Могу рассказать про каждый.
Den Lappen auf der Haube nehme ich selbst weg, vielen Dank. | Чехол сниму сам[/а], у вас руки с дороги.
#pr
Das steht in Spalte sechs. | У меня это в шестой колонке.
Eine berechtigte Frage. | Правильный вопрос.
Ich setze dafür kurz die Lesebrille auf. | Минуту, очки.
#letzt
Diese Frage überhöre ich. Einmal. | Я сделаю вид, что не слышал[/а].
Was letzte Preis, was letzte Grammatik. | Сначала говорят «здравствуйте».
Der Preis ist mit Schreibmaschine geschrieben. Da ändert man nichts mehr. | Цена напечатана на машинке. Стереть нечем.
#nein
Dafür habe ich allein in Politur mehr ausgegeben. | Одна полироль обошлась дороже.
Ich habe 1968 schon einmal schlecht verkauft. Das passiert nicht wieder. | Я уже раз уступил[/а]. В шестьдесят восьмом. До сих пор жалею.
#ja
Handschlag. Aber einen ordentlichen. | По рукам. Жмите крепче, не стесняйтесь.
In Ordnung. Ich hole den Stempel. | Хорошо. Сейчас принесу печать.
#tschau
Und bitte warmfahren. Zehn Minuten. Ich höre das bis hierher. | Первые десять минут не газуйте. Я услышу.
Auf Wiedersehen. Den Parkplatz lasse ich noch eine Woche frei, falls er zurückwill. | Её место в гараже неделю постоит пустым. Вдруг затоскует.
#fa
An dieser Kreuzung habe ich 1983 den Vorfahrtfehler eines Beamten dokumentiert. | На этом перекрёстке я в восемьдесят третьем записал[/а] номер одного чиновника.
Spiegel, Schulterblick, Blinker. In dieser Reihenfolge. | Зеркало, голову повернуть, поворотник. Именно так.`);
  mehr('familie', `
#da
Ja noch da sorry tippe mit einer Hand | есть есть простите пишу одной рукой во второй ребёнок
Ist noch da! Antworte später genauer, hier brennen gerade die Fischstäbchen. | Есть! Перезвоню, у нас что-то горит. Кажется, ужин.
hhhhhjk. Entschuldigung, das war der Kleine. Ja, noch zu haben. | ппппыыы. Это не я, это младший. Да, продаём.
Ja! Ist er noch! Können Sie heute? Morgen haben wir Laternenumzug. | Есть! Можете сегодня? Завтра к нам придут двенадцать детей.
Noch da. Die Kindersitze sind schon draußen, die Krümel nicht. | Есть. Детские кресла вынули. Печенье ещё нет.
Ja, er steht noch in der Einfahrt, hinter dem Bobbycar. | Стоит у дома, за трёхколёсным великом.
#tm
Zwischen Turnen und Zahnarzt, also 15:40 bis 15:52 Uhr. | Между танцами и зубным. С 15:40 до 15:52.
Kommen Sie einfach, irgendwer ist immer zu Hause. Leider. | Приезжайте когда угодно, мы никуда не ходим. Уже годы.
Ja, bitte. Nicht klingeln, klopfen! Mittagsschlaf. | Приезжайте. Только не звоните в дверь! Скребитесь.
Passt. Wenn ein Kind aufmacht, lassen Sie sich nichts verkaufen. | Договорились. Откроет маленький продавец лимонада, денег ему не давайте.
#gr
Sind Sie der Klavierlehrer? Ach, das Auto! Kommen Sie, kommen Sie. | Вы на пианино? А, на машину! Заходите.
Achtung, Roller! So. Hallo. Da steht der {wagen}. | Самокат под ногами! Поздно. Здравствуйте. Это {wagen}.
Ich habe ihn gesaugt. Fast überall. Unter den Sitz bitte nicht schauen. | Мы всё пропылесосили. Кроме того, куда вы сейчас посмотрите.
Oh gut, ein erwachsener Mensch. Reden Sie einfach, ich höre zu. | Взрослый человек! Поговорите со мной о чём-нибудь.
Moment, ich habe hier noch einen Schuh. Nicht meiner. Guten Tag! | Здрасьте, подержите ботинок. Он не мой, но пусть будет.
Wir haben noch elf Minuten Fernsehen. Also elf Minuten Ruhe. | Мультик на одиннадцать минут. Время пошло.
Schnell, bevor die da drinnen merken, dass ich draußen bin. | Тише, они ещё не знают, что я на улице.
#pr
Nein, es gibt jetzt kein Eis! Nicht Sie. | Нет, мороженое после супа! Извините, это не вам.
Sekunde, ich zähle nur durch. Drei. Alle da. | Секунду. Один, два… три. Все. Так вот:
Ich habe seit 2019 nicht geschlafen, aber: | Я не сплю шестой год, но попробую:
#letzt
Zahlen kann ich gerade nicht, ich zähle Kinder. | Я сейчас считаю детей, не деньги.
Haben Sie auch so kurze Sätze von Ihren Kindern gelernt? | Вы тоже разговариваете, как мой средний: только главное.
Mama, wer ist das? Niemand, Schatz, der will nur handeln. | «Кто там?» Никто, зайка, тут торгуются.
#nein
Wissen Sie, was Winterschuhe kosten? Mal drei? | Трое детей. Умножьте ботинки на три. На зиму.
Nein, und ich habe das Neinsagen heute schon sehr geübt. | Нет. Я сегодня говорю «нет» с шести утра, у меня хорошо выходит.
#ja
Verkauft! Darf ich mich kurz hinsetzen? | Ваша! Можно я просто посижу минутку?
Gut. Unterschreiben Sie da, wo kein Buntstift ist. | Хорошо. Распишитесь вот тут, между жирафом и солнышком.
#tschau
Tschüss! Falls es im Lüfter rasselt: Das ist eine Perle. | В печке иногда гремит. Это бусы. Мы искали.
Winkt mal alle! Ja, ihr auch. Auch du, Leon. | Все помахали! Леон, рукой, а не котлетой.
#fa
Wir haben hier mal wegen einer Socke angehalten. Es war ein sehr langer Tag. | Здесь мы однажды искали носок. До темноты.
Darf ich das Lied anmachen? Nein, das andere. Ich kenne nur noch Kinderlieder. | Поставить музыку? Только учтите, у меня одни песни про ёжиков.`);
  mehr('student', `
#da
jo ist noch da | агась
Yes, noch da. Also gestern Abend war er noch da. | Да, на месте. Вчера была точно.
Ey ja, sorry, hab gepennt. Ist noch zu haben. | ой да, прости, только встал[/а]. продаю
Klar! Bist die erste Person, die schreibt. Also heute. | Есть! Ты сегодня первый. Правда, и время обеда.
Steht noch da, wo der Tank leer war. | Стоит там, где бензин кончился.
Ja, Mann. Meine WG will ihn als Schrank behalten, aber ich verkaufe. | Есть. Соседи по комнате предлагают сделать из неё шкаф, поторопись.
#tm
Komm rum, ich bin eh wach. Ab 14 Uhr. | Приезжай, я не сплю. Ну, часов с двух.
Safe. Klingel geht nicht, einfach rufen. | Давай. Звонок сломан, ори под окном.
Passt, ich hab nur Vorlesung, also passt es. | Подходит. У меня там лекция, значит, точно [свободен/свободна].
Jo, komm vorbei. Wenn du Kaffee mitbringst, zeig ich dir auch den Kofferraum. | Жду. С тебя кофе, с меня открытый багажник.
#gr
Ah, du bist das! Dachte schon, der Vermieter. | А, это ты! А я испугал[ся/ась], что хозяйка за квартплатой.
Yo. Nicht erschrecken, der {wagen} sieht nur aus wie verlassen. | Не пугайся, {wagen} только с виду брошена.
Hi! Warte, ich räum kurz mein Bett aus dem Kofferraum. | О, привет! Щас, только спальник из багажника вытащу.
Servus. Ich hab extra den Pizzakarton rausgenommen. | Здорово. Коробку от пиццы я ради тебя выкинул[/а].
Cool, dass du da bist. Hast du zufällig Starthilfekabel dabei? Nur so. | Супер, что ты здесь! А проводов прикурить у тебя нет? Ну, вдруг.
Na? {kmst} Kilometer, und ich war nur bei der Hälfte dabei. | {kmst} километров. Половину накатали мы, на море и обратно.
Willkommen im Audimax. Setz dich, wo Platz ist. | Садись. Если найдёшь куда.
#pr
Puh. | Ой.
Das kam in der Prüfung nicht dran. | Этого не проходили.
Ich google das kurz. Okay, kein Netz. | Щас гляну. А, интернета нет. Тогда так:
#letzt
Bruder, das ist mein Mietanteil. | Друг, это моя еда за два месяца.
Ich nehm auch Mensakarten. Mit Guthaben. | Беру ещё талонами в столовую.
Letzter Preis steht noch in Klärung mit meiner Bank. | Мне сначала с банком посоветоваться. Мы с ним в ссоре.
#nein
Digger, davon kann ich nicht mal zwei Wochen Nudeln kaufen. | На это даже лапши не хватит.
Nee, lass mal. Ich hab Bafög, aber auch Stolz. | Не, ну у меня же есть гордость. Стипендии нет, а гордость есть.
#ja
Deal. Ich geh heute einkaufen. Mit Käse! | Есть! Сегодня ужин с сыром!
Passt. Hast du einen Stift? Ich hab nur einen Eyeliner. | Идёт. Ручка есть? У меня только маркер.
#tschau
Hau rein. Und falls du meinen Studienausweis findest: her damit. | Найдёшь студенческий, скинь фотку.
Tschau, Dicker. Also er. Nicht du. | Прощай, старушка. Это я ей, не тебе.
#fa
Hier rechts wohnt meine Ex. Bitte zügig. | Тут живёт моя бывшая. Газку, пожалуйста.
Wenn er ausgeht, einfach rollen lassen und so tun, als wäre es Absicht. | Заглохнет, катись с умным видом.`);
  mehr('sachlich', `
#da
Guten Tag, ja, das Fahrzeug ist verfügbar. Besichtigung nach Absprache. | Добрый день. Да, продаётся. Приезжайте, договоримся о времени.
Ja. Zwei Anfragen, keine Reservierung. | Да. Спрашивали двое, задатка никто не внёс.
Noch verfügbar. Preis und Zustand wie in der Anzeige. | Продаётся. Всё как в объявлении.
Hallo. Der {wagen} ist noch da, Unterlagen liegen bereit. | Здравствуйте. {wagen} на месте, документы собраны.
Ja, ist er. Welche Angaben brauchen Sie noch? | Да. Что ещё рассказать?
Verfügbar. Ich antworte werktags innerhalb einer Stunde. | Да. В будни отвечаю за час.
#tm
Gern. Eine Hebebühne kann ich auf Wunsch organisieren. | Приезжайте. Если хотите, договорюсь насчёт подъёмника.
Termin bestätigt. Der Motor bleibt bis dahin kalt, damit Sie den Kaltstart hören. | Жду вас. Мотор заводить не буду, послушаете, как она с холода.
In Ordnung. Rechnen Sie mit 45 Minuten. | Хорошо. На всё уйдёт минут сорок пять.
Passt mir. Die Adresse schicke ich Ihnen jetzt. | Подходит. Сейчас пришлю адрес.
#gr
Guten Tag, gut hergefunden? Der Wagen steht offen, sehen Sie sich in Ruhe um. | Нашли без труда? Машина открыта, смотрите.
Hallo. Zum Einstieg: Baujahr {bj}, {kmst} Kilometer, alles Weitere auf Nachfrage. | Здравствуйте. {bj} год, {kmst} километров. Остальное спрашивайте.
Willkommen. Ich habe eine Taschenlampe für den Unterboden hingelegt. | Добрый день. Фонарик на сиденье, вниз лучше светить им.
Da sind Sie. Erst kalt starten oder erst die Papiere? | Добрались, хорошо. С чего начнём: завести или бумаги?
Guten Tag. Den Wagen habe ich nicht gewaschen, dann sehen Sie, wo es feucht ist. | Добрый день. Мыть нарочно не стал[/а], чтобы видно было, где сыро.
Schön, dass Sie pünktlich sind. Dann beginnen wir vorn links und gehen einmal herum. | Вовремя, спасибо. Пойдём по кругу, от левой фары.
Hallo, ich halte mich zurück. Rufen Sie, wenn Sie etwas brauchen. | Здравствуйте. Стоять над душой не буду, зовите.
#pr
Soweit belegt: | По бумагам:
Stand heute: | На сегодняшний день:
Dazu habe ich eine Rechnung. | На это есть чек.
#letzt
Verhandelt wird am Fahrzeug, nicht im Chat. | О цене поговорим, когда вы её увидите.
Nennen Sie eine Zahl und einen Grund. | Назовите сумму и скажите, почему столько.
Ein Richtwert steht in der Anzeige. Bitte dort beginnen. | Цифра в объявлении. От неё и пойдём.
#nein
Ihre Mängel sind im Preis schon enthalten. | Всё, что вы нашли, в цене уже есть.
Da kommen wir nicht zusammen. Haben Sie ein zweites Argument? | Так не договоримся. Есть ещё доводы?
#ja
Akzeptiert. Den Vertrag habe ich vorbereitet. | Соглас[ен/на]. Договор вот.
Gut, das ist für beide Seiten fair. | Хорошо. Так честно и вам, и мне.
#tschau
Alles Gute. Bei Fragen zur Historie erreichen Sie mich. | Всего доброго. Вспомните вопрос, звоните.
Danke für das sachliche Gespräch. | Спасибо, приятно было иметь дело.
#fa
Schalten Sie einmal vom dritten in den zweiten. Da kratzt es, wenn die Synchronringe verschlissen sind. | С третьей на вторую. Захрустит, значит, коробка устала.
Fahren Sie mit halb offenem Fenster an der Mauer entlang, dann hören Sie die Radlager. | Проедьте вдоль стены с открытым окном. Подшипники сразу слышно.`);
  mehr('muffel', `
#da
Ja. | Да.
Jo. | Ага.
Steht. | Стоит.
Sonst wär die Anzeige weg. | Раз висит, значит, есть.
Noch. | Пока.
Anscheinend. | Вроде.
#tm
Bin da. | Буду.
Klingeln. | Звоните.
Kommen Sie halt. | Ну, езжайте.
Hof hinten. | Во двор.
#gr
Tür ist offen. | Открыто.
Sie also. | А. Вы.
Der da. Nicht der andere. | Эта. Не та.
Tach. | Здрасьте.
Regnet gleich. | Дождь будет.
{wagen}. Wie im Text. | {wagen}. Вот.
Machen Sie mal. | Давайте.
#pr
Joa. | Ну.
Weiß man nicht. Doch: | Как сказать.
Fragen Sie den TÜV. | На техосмотре спросите.
#letzt
Lesen können Sie? | Читали?
Nö. | Не.
Steht da. | Написано же.
#nein
Dann nicht. | Не надо так не надо.
Zu wenig. | Мало.
#ja
Von mir aus. | Можно.
Is gut. | Добро.
#tschau
Tschüss. | Ну.
Tor zumachen. | Ворота.
#m0
Nein. | Нет.
Nix. | Ничего.
Alles gut. | Всё цело.
Wüsste nicht. | Не слыхал[/а].
#ml
Ja: | Есть:
Das da: | Вот:
#ma
Gucken Sie selbst. | Смотрите сами.
Hm. | Хм.
Weiß nicht. | Кто ж знает.
#mg
Nö. | Да нет.
Passt schon. | Сойдёт.
#mlug
Nix. | Ничего.
Alles neu. Fast. | Новое. Почти.
#nach
So. | Вот.
Reicht. | Хватит.
Weiter. | Ещё?
#wieder
Wieder da. | Опять.
Hm. Sie. | А. Вы.
#noch
Ja. Immer noch. | Да. Стоит.
Ja doch. | Да, да.
#fahrt
Und? | Ну?
Fährt. | Едет.
#fa
Schlagloch. | Яма.
Ist halt ein Auto. | Машина.`);
  mehr('nett', `
#da
Ja, er ist noch da! Wie schön, dass Sie schreiben. | Есть, есть! Как славно, что вы написали.
Hallo! Er ist noch da und freut sich auf Besuch. | Здравствуйте! Она ещё с нами и любит гостей.
Noch zu haben, ja. Sind Sie auch so ein Autonarr? | Есть. А вы машины любите? По письму вижу, любите.
Aber ja! Ich habe gerade noch mit ihm gesprochen. | Конечно! Мы с ней как раз завтракали.
Ja, noch da. Ich will ihn nur an jemanden geben, der ihn mag. | Есть. Мне бы отдать её в хорошие руки, а не кому попало.
Er ist noch da. Entschuldigen Sie die späte Antwort, ich war im Garten. | Есть. Простите, что не сразу, я в огороде был[/а].
#tm
Gern! Trinken Sie Kaffee oder Tee? | Приезжайте! Вам чай или кофе?
Kommen Sie, wann Sie mögen. Ich bin da und der Hund auch. | Когда удобно, тогда и приезжайте. Мы с собакой всегда дома.
Schön! Ich stelle Ihnen einen Parkplatz frei. | Чудесно! Я вам и место у ворот расчищу.
Abgemacht. Ziehen Sie sich warm an, es zieht im Hof. | Жду. Оденьтесь теплее, у нас ветер.
#gr
Hallo, hallo! Haben Sie gut hergefunden? Hier steht das gute Stück. | Заходите, заходите! Дорога как? А вот и она.
Ich habe ihm gesagt, dass heute jemand Nettes kommt. | Я ей с утра сказал[/а]: сегодня приедет хороший человек.
Kommen Sie, kommen Sie. Das Tor klemmt, das hat aber Charakter. | Ворота толкните посильнее, они с характером.
Sie erinnern mich an jemanden. Egal, an jemanden Liebes. Guten Tag! | Вы мне кого-то напоминаете. Кого-то хорошего.
Ach, da werde ich doch gleich ein bisschen wehmütig. Der {wagen} und ich, seit Jahren. | Ох. Столько лет вместе, {wagen} и я. Не обращайте внимания, сейчас пройдёт.
Grüß Gott, oder wie man hier sagt. Fühlen Sie sich wie zu Hause. | Милости просим! Руки мыть вон там, пирог вон тут.
Setzen Sie sich erst mal rein. Er mag das. | Вы посидите в ней сначала. Просто посидите.
#pr
Das hat mich noch niemand so freundlich gefragt. | Как вежливо вы спросили!
Also, unter uns: | Только между нами:
Jetzt muss ich überlegen, warten Sie. | Дайте вспомнить.
#letzt
Ach je. Fragen Sie das auch beim Bäcker? | Ой. А в булочной вы тоже так?
Kommen Sie erst einmal vorbei, dann finden wir eine schöne Zahl. | Приезжайте, а цифру мы вместе придумаем.
So reden junge Leute heute, nicht wahr? | Это теперь так молодые говорят?
#nein
Das kann ich ihm nicht antun, er hört ja mit. | Тише вы, она же слышит.
Seien Sie mir nicht böse, aber nein. | Не обижайтесь, но нет.
#ja
Ja. Und Sie nehmen den Kuchen auch mit. | Берите. И пирог берите, я ещё испеку.
Abgemacht! Darf ich Sie drücken? Nein? Auch gut. | По рукам! Обняться можно? Нет? Ну, в другой раз.
#tschau
Gute Fahrt! Er steht nachts gern unter einem Baum. | На ночь ставьте её под дерево, она привыкла.
Passen Sie auf sich auf. Und auf ihn. Aber auf sich zuerst. | Берегите себя. Её тоже, но себя сначала.
#fa
Schauen Sie, der Kirschbaum! Den habe ich als Kind gepflanzt. Oder dieser da. | Вишня, видите? Я её [посадил/посадила]. А может, вон ту.
Nehmen Sie ruhig den längeren Weg. Es ist ja der letzte. | Давайте подлиннее, ладно? Мне с ней больше не ездить.`);
  mehr('blender', `
#da
Mein Freund, noch ist er da. Noch! | Пока моя! Но дышите чаще, время уходит.
Ja, aber der Preis steigt stündlich. Kleiner Scherz. Oder? | Да, и с каждым часом дороже. Шучу. А может, и нет.
Für Sie immer. Sie haben Geschmack, das merke ich am Hallo. | Вам отвечу лично. По одному вашему «здравствуйте» видно вкус.
Er steht hier und glänzt. Ein {wagen}, wie ihn das Werk nie wieder hinbekommen hat. | Стоит и слепит прохожих. {wagen}, второй такой завод не осилил.
Glückwunsch! Sie sind auf der Shortlist. | Поздравляю, вы прошли отбор.
Noch frei, aber zwei Sammler aus München rufen an. Einer davon weint. | Да, но из Мюнхена звонят двое, и один из них плачет.
#tm
Kommen Sie heute. Bringen Sie Bargeld und eine Sonnenbrille mit. | Сегодня. Берите наличные и тёмные очки.
Der rote Teppich ist in der Reinigung, aber kommen Sie trotzdem. | Ковровая дорожка в чистке, но приезжайте.
Für Sie räume ich meinen Kalender frei. Er war leer. | Ради вас сдвину все дела. Дел не было, но я сдвину.
VIP-Termin, nur Sie und die Legende. | Вы и она, больше никого. Закрытый показ.
#gr
Stehen bleiben. Von genau dort sieht er am besten aus. | Стоп! Отсюда смотрите. Отсюда она ранит в самое сердце.
Da ist ja mein Lieblingskunde! Wie war der Name? | А вот и мой любимый покупатель! Как вас зовут?
Riechen Sie das? Das ist nicht Frostschutz. Das ist Erfolg. | Чувствуете, чем пахнет? Нет, не антифриз. Успехом!
Ein {wagen}! Andere haben Tapeten, ich habe das. | {wagen}! Люди вешают картины, а я паркую.
Sie kommen spät. Vor einer Stunde war er noch teurer. | Опоздали. Час назад она была на тысячу скромнее.
Bitte nicht so laut, sonst hören uns die Nachbarn und bieten mit. | Тише. Соседи и так плохо спят от зависти.
{kmst} Kilometer, und jeder einzelne war First Class. | {kmst} километров, и все по ковровой дорожке.
#pr
Ich bin froh, dass Sie das ansprechen: | Я ждал[/а], когда вы спросите:
Ein Kenner, ich sehe schon. | Знаток! Не зря приехали.
Hand aufs Herz: | Клянусь её хромом:
#letzt
Bei Kunst fragt auch niemand nach dem letzten Preis. | В музее вы тоже так спрашиваете?
Mein Freund, setzen Sie sich erst hin. | Дорогой мой, вам бы присесть.
Den nenne ich nur unter Tränen. | Скажу. Но сначала дайте платок.
#nein
Dafür gebe ich Ihnen ein signiertes Foto. | За столько дам свою фотографию. С подписью.
Haha! Sie sind gut. Und jetzt im Ernst. | Ха! Ещё, ещё, вы так хорошо шутите.
#ja
Zugeschlagen! Morgen bereue ich es, heute sind wir Brüder. | Ваша! Завтра буду рыдать, а сегодня мы братья.
Weil Sie es sind. Wer sind Sie noch mal? | Только вам. Как, говорите, вас зовут?
#tschau
Grüßen Sie ihn von mir. Er wird Sie erkennen. | Скажите ей, что от меня. Она поймёт.
Meine Nummer ändert sich übrigens morgen. | Да, и номер у меня завтра меняется. Просто так.
#fa
Fahren Sie langsam, damit die Leute etwas davon haben. | Помедленнее. Пусть народ полюбуется.
Das war kein Knall. Das war Applaus. | Это не хлопнуло. Это вам аплодируют.`);
  mehr('druck', `
#da
Ja, aber schnell. Drei andere schreiben gerade. | Есть, но пишут ещё трое. Решайте.
Noch da. Wann kommen Sie? Heute? In einer Stunde? | Есть. Едете? Через час успеете?
Ist da. Wer zuerst zahlt, fährt. | Есть. Деньги первые, машина ваша.
Ja. Fragen Sie nicht, kommen Sie. | Есть. Меньше пишите, быстрее едьте.
Noch. Ich habe die Finger schon auf Löschen. | Пока есть. Палец на кнопке «удалить».
Ja, bis 18 Uhr. Danach nicht mehr. | До шести есть, после шести нет.
#tm
Halbe Stunde. Ich warte nicht. | У вас полчаса.
Gut, vor dem um drei. Nicht danach. | До трёх. В три приедет другой.
Kommen Sie, und bringen Sie das Geld gleich mit. | Приезжайте. С деньгами, не с вопросами.
Sofort oder gar nicht. Also sofort. | Сейчас или никогда. Лучше сейчас.
#gr
Sie sind zu spät. Oder zu früh. Egal, los. | Опоздали. Или рано. Быстрее, короче.
Fünf Minuten, dann muss ich wissen, was Sache ist. | Пять минут вам хватит. Мне бы хватило.
Der {wagen}, vier Räder, Motor, fertig. Nehmen Sie ihn? | {wagen}. Колёса есть, мотор есть. Берёте?
Haben Sie den da drüben gesehen? Der wartet nur, dass Sie gehen. | Вон того видите, в кепке? Он ждёт, когда вы уйдёте.
Nicht so viel gucken, das sieht man doch alles. | Что вы её разглядываете, это же не картина.
Kommen Sie vom Handel? Nein? Gut. Dann zack, zack. | Вы для себя или продать? Для себя? Тогда живо.
Telefon klingelt schon wieder. Sehen Sie? Alle wollen ihn. | Опять звонят. Слышите? Слышите?!
#pr
Kurz, die Uhr läuft: | Коротко:
Wieder so eine Frage. | Опять вопросы.
Zum letzten Mal: | Говорю один раз:
#letzt
Fragen kostet Zeit. Zeit kostet extra. | Время деньги, а вы тратите и то и другое.
Kommen, zahlen, mitnehmen. Das ist der letzte Preis. | Приехал, заплатил, уехал. Вот вам последняя.
Der Nächste fragt so etwas nicht. | Следующий не спросит, следующий заплатит.
#nein
Schade um Ihre Anfahrt. | И стоило бензин жечь.
Noch so eine Zahl und ich mache das Tor zu. | Ещё раз такое скажете, и я ставлю замок.
#ja
Na endlich. Hier, hier und hier unterschreiben. | Наконец! Здесь, здесь и здесь.
Gut, gut, gut. Geld, Schlüssel, tschüss. | Всё, всё, всё. Деньги, ключ, до свидания.
#tschau
Weg da, die Einfahrt wird gebraucht. | Отъезжайте, сейчас другой встанет.
Ich sage dem um drei ab. Falls es ihn gibt. | Позвоню тому, что в три. Если найду номер. Если он есть.
#fa
Abkürzung! Hier! Zu spät. | Сюда! Срезаем! А, проехали.
Reicht das nicht langsam? Autos fahren halt. | Ну всё, едет же. Хватит?`);
  mehr('ahnungslos', `
#da
Ich glaube schon, ich gucke mal aus dem Fenster. Ja. | Сейчас, гляну в окно. Да, стоит.
Äh, ja? Er hat nichts anderes gesagt. | Э-э… да? Мне больше ничего не сказали.
Welcher Wagen? Ach der. Ja. | Какая? А, эта! Да.
Hallo, hier ist nicht der Besitzer. Aber ja. | Здравствуйте, я не хозяин. Но говорю «да».
Ja, der steht noch da. Ist das gut oder schlecht? | Стоит. А что, это плохо?
Auf dem Zettel steht: „Immer ja sagen.“ Also ja. | Тут написано: «Отвечать: да». Да.
#tm
Darf man das einfach so? Dann ja. | А так можно? Тогда приезжайте.
Kommen Sie, ich finde bis dahin den Schlüssel. Hoffe ich. | Приезжайте. Ключ я к тому времени найду.
Ich frage ihn. Er geht nicht ran. Also ja. | Спросил[/а] хозяина. Молчит. Значит, можно.
Klar, ich bin die Person mit dem ratlosen Gesicht. | Давайте. Узнаете меня по лицу, оно растерянное.
#gr
Sind Sie vom Amt? Nein? Dann ist es dieser hier. | Вы из полиции? Уф. Тогда вот она.
Guten Tag. Das ist vorne. Glaube ich. | Здравствуйте. Это перёд. Мне кажется.
Hallo! Ich habe den Zettel mit den Antworten dabei. | Привет! Бумажка с ответами у меня в руке.
Also das ist ein, Moment, {wagen}. Steht hinten drauf. | Это, секунду… {wagen}. Вон, сзади написано.
Ich passe nur auf, dass Sie nichts abschrauben. Hat er gesagt. | Мне сказали следить, чтобы вы ничего не открутили.
Ich hätte ja lieber das Fahrrad verkauft, damit kenne ich mich aus. | Вот был бы это велосипед, я бы вам рассказал[/а]!
Schön, dass Sie da sind. Wissen Sie, wie die Haube aufgeht? | Как хорошо, что вы пришли. Вы умеете открывать капот?
#pr
Zeile vier, glaube ich: | Кажется, это четвёртая строчка:
Oh, da ist ein Kaffeefleck drauf. Ungefähr: | Тут кофе пролили. Похоже на:
Dafür habe ich einen Telefonjoker, aber der schläft. | Позвонил[/а] бы хозяину, но он спит. Наверное, так:
#letzt
Ich darf Zahlen nur vorlesen, nicht ändern. | Цифры мне можно только читать.
Den letzten? Er hat mir nur den ersten gesagt. | Последнюю? Мне сказали одну.
Da muss ich ihn anrufen. Tut, tut, tut. Nein. | Сейчас наберу. Гудки. Гудки. Занято.
#nein
Ich glaube, da bekomme ich Ärger. | Ой, мне за это попадёт.
Rot unterstrichen steht hier: Nein. | Тут красным подчёркнуто: «нет».
#ja
Er hat gerade eine Daumen-hoch geschickt. Oder eine Faust. Also ja. | Прислал палец вверх. Или это кулак? Пусть будет «да».
Klingt nach viel Geld. Einverstanden! | Ого, сколько денег! Согласны!
#tschau
Tschüss! Vergessen Sie das Auto nicht. | До свидания! Машину не забудьте!
War ich gut? Das war mein erstes Mal. | Нормально я справил[ся/ась]? Первый раз продаю.
#fa
Der Pfeil da ist grün. Grün ist doch immer gut. | Горит зелёная стрелочка. Зелёное ведь к добру?
Wofür ist das dritte Pedal? | А третья педаль от чего?`);
  mehr('schwoerer', `
#an
Diese Anzeige wurde dreimal gelöscht. Fragen Sie sich, warum. | Объявление удаляли трижды. Кому-то оно мешает.
Was hier nicht steht, ist das Wichtigste. | Главного здесь не написано. Поймёт тот, кому надо.
Kein GPS, kein Bluetooth, keine Tauben. | В машине нет GPS. И голубей. Проверено.
#da
Wer fragt? Und wer fragt wirklich? | А кто спрашивает? И кто за вами стоит?
Der Wagen ist da. Offiziell war er nie weg. | Она здесь. По документам она нигде и не была.
Ja. Löschen Sie diese Nachricht, nachdem Sie sie gegessen haben. | Да. Прочтите и съешьте. Можно с маслом.
Er steht noch da, aber der Schatten fällt falsch. | Стоит. Но тень у неё сегодня не с той стороны.
Interessant, dass Sie das genau jetzt fragen. Ja, er ist da. | Вы написали ровно тогда, когда я о вас подумал[/а]. Да.
Noch da. {wer} waren schon zweimal hier. | Здесь. {wer} уже приходили. Дважды.
#tm
Kommen Sie zu Fuß durch den Regen. Regen löscht Spuren. | Идите пешком, желательно под дождём. Он смывает следы.
Einverstanden. Erkennungszeichen: Sie tragen eine Banane. | Хорошо. Держите в руке банан, так я пойму, что вы это вы.
Gut. Falls ich Sie nicht grüße, bin ich es. | Договорились. Если не поздороваюсь, значит, это я.
Biegen Sie vorher zweimal falsch ab. | По дороге два раза сверните не туда. Пусть запутаются.
#gr
Sie sind also der Mensch von der Nachricht. Sagen Sie etwas, das nur Menschen sagen. | Вы из переписки? Скажите что-нибудь, чего робот не скажет.
Bleiben Sie im Schatten vom {wagen}. Von oben sieht man sonst alles. | Встаньте сюда, в тень, {wagen} закроет. Сверху всё видно.
Pssst. Gut. Jetzt normal weiteratmen. | Т-с-с. Теперь дышите. Только не в ритме.
Haben Sie heute schon eine Straßenlaterne tagsüber brennen sehen? Eben. | Фонарь днём горел? Горел. То-то.
{wer} wissen, dass Sie hier sind. Kaffee? | {wer} знают, что вы пришли. Чаю?
Den Kilometerstand haben {wer} freigegeben. Ich sage nur: {kmst}. | Говорят, {kmst}. А кто говорит? {wer}!
Drehen Sie sich langsam um. Gut. Kein Reißverschluss am Rücken. | Повернитесь спиной. Так. Молнии нет, вы настоящий человек.
#pr
Wer hat Ihnen diese Frage gegeben? | Кто вам велел это спросить?
Ich sage es, aber ich bewege dabei die Lippen nicht. | Скажу, но не шевеля губами:
Es gibt eine Akte dazu. Darin steht: | Есть папка. Папки нет. В ней написано:
#letzt
Genau diesen Satz sagen {wer} auch immer. | Так говорят {wer}. Слово в слово.
Aha. Sie sind also einer von denen. | Ага. Вот вы и выдали себя.
Der letzte Preis liegt in einem Schließfach. | Последняя лежит на вокзале, ячейка девять. Ключ у голубя.
#nein
Sie blinzeln im Takt. Nein. | Вы моргаете азбукой Морзе. Я прочёл[/ла]. Нет.
So viel zahlen {wer} allein für Schweigen. | {wer} больше платят, чтобы я просто молчал[/а].
#ja
Gut. Der Vertrag ist mit Zitronensaft geschrieben. | Хорошо. Подпишем лимонным соком.
Einverstanden. Sprechen Sie das nie laut aus. | Соглас[ен/на]. И больше ни слова об этом.
#tschau
Gehen Sie rückwärts, dann sieht es aus, als kämen Sie. | Уходите спиной вперёд. Подумают, что вы пришли.
Wir hören uns. Alle hören uns. | На связи. Мы все на связи, в том-то и беда.
#fa
Der Zebrastreifen ist ein Strichcode. Fahren Sie nicht zu langsam drüber. | Зебра это штрихкод. Не задерживайтесь на нём.
Hinter uns ist seit zwei Minuten niemand. Das ist doch verdächtig. | За нами две минуты никого. Вам это не странно?`);
  mehr('eso', `
#an
Dieser Wagen hat mich gefunden, nicht umgekehrt. Nun zieht er weiter. | Она нашла меня сама. Теперь ищет вас.
Bei Vollmond gewaschen, bei Neumond getankt. | Мыла её полная луна, заправляла молодая.
Abzugeben an eine Seele mit Garage. | Отдам душе, у которой есть гараж.
#da
Er ist da. Sind Sie es auch? | Она здесь. А вы здесь?
Ich habe Ihre Nachricht gespürt, bevor sie kam. Ja. | Я знал[/а], что вы напишете. Правда, думал[/а], вчера.
Alles ist noch da, nichts geht je verloren. Der Wagen auch nicht. | Ничего никуда не исчезает. И она тоже.
Das Pendel sagt ja. Ich habe auch in die Garage geschaut. | Маятник качнулся: да. И в гараж я на всякий случай сходил[/а].
Noch hier. Er wartet auf jemanden mit Sternzeichen Waage. | Есть. Ждёт кого-нибудь под знаком Весов.
Ja, Lichtwesen, er ist noch da. | Да, светлая душа, стоит.
#tm
Kommen Sie, wenn die Sonne über dem Carport steht. | Приходите, когда солнце сядет на крышу гаража.
Gern. Bitte vorher nichts mit Zwiebeln essen. | Буду рад[/а]. Утром не ешьте лука, она чувствует.
Der Kosmos hat Mittwoch frei. Ich auch. | Звёзды в среду свободны, и я тоже.
Ja. Ich räuchere ihn noch schnell aus. | Приходите. Я только окурю её шалфеем.
#gr
Willkommen. Stellen Sie sich dem {wagen} bitte kurz vor. | Познакомьтесь. Сначала с ней: {wagen}.
Ihre Aura ist heute metallic. Das passt. | У вас сегодня аура цвета «серебристый металлик». Ей идёт.
Leise, er meditiert. Seit Dienstag. Er springt dann auch nicht an. | Тише, она медитирует. С прошлого вторника, даже не заводится.
Ich habe die Reifen nach den Himmelsrichtungen benannt. Das ist Nordwest. | Это колесо зовут Северо-Запад. Остальные догадайтесь.
Legen Sie die Hand aufs Dach. Spüren Sie {kmst} Kilometer Erinnerung? | Ладонь на крышу. Чувствуете? {kmst} километров, и все вздыхают.
Kommen Sie herein, das Räucherstäbchen brennt noch. Das andere war der Kabelbaum. | Это пахнет ладаном. А вот это уже проводкой.
Sie sind eine alte Seele. Das merkt man an den Schuhen. | Вы старая душа. Я по обуви вижу.
#pr
Lassen Sie die Antwort zu uns kommen. Da ist sie: | Подождём, ответ сам придёт. Пришёл:
Mein Ohrläppchen kribbelt, das bedeutet: | Ухо зачесалось. Значит, так:
Die Frage ist gelb. Die Antwort ist blau: | Вопрос жёлтый, а ответ на него синий:
#letzt
Preise sind nur Energie mit Komma. | Деньги тоже энергия. Ваша сейчас просела.
Fragen Sie das Ihr inneres Sparschwein. | Спросите у своей внутренней копилки.
Oh, da hat sich gerade etwas verschlossen. | Ой. У меня что-то закрылось. Чакра, кажется.
#nein
Der {stein} ist gerade matt geworden. | Мой {stein} помутнел. Это из-за вас.
Das würde sein Karma verbeulen. | Такая цена сомнёт ей карму.
#ja
Ja. Ich habe gerade eine Gänsehaut. Sie auch? | Да. Мурашки! У вас тоже?
Es fließt. Unterschreiben wir im Uhrzeigersinn. | Пошёл поток. Подписывайте по часовой стрелке.
#tschau
Bedanken Sie sich bei jeder Tankstelle. | Говорите «спасибо» каждой заправке.
Gehen Sie in Licht. Und in Abblendlicht. | Да пребудет с вами свет. И ближний, и дальний.
#fa
Schalten Sie mit dem Herzen, nicht mit der Hand. Doch, mit der Hand. | Переключайте сердцем. Нет, всё-таки рукой.
In dieser Kurve lade ich mich immer auf. | Помолчим. На этом повороте я заряжаюсь.`);
  mehr('tuner', `
#an
Tiefer, breiter, lauter. Ein {wagen} für echte Männer, Frauen und Ohrenärzte. | Ниже, шире, громче! {wagen} для тех, кто не прячется!
Umbau zu 80 % fertig. Seit vier Jahren. | Проект готов на 80 %. Четвёртый год подряд.
Alles legal, bis auf das Meiste. | Всё вписано в документы. Почти. Местами. Ничего не вписано.
#da
Jo, steht noch da, Bro. Konnte noch keiner über die Ausfahrt. | Стоит, бро! Такая низкая, что со двора не выезжает.
Ja man, noch da. Aber kein Tausch gegen Roller! | Есть! На скутер не меняю, даже не пиши!
Klar, Digga. Hört man das nicht bis zu dir? | Есть! Ты что, её оттуда не слышишь?
Noch da. Hab nur kurz die Felgen im Bett. | Есть. Диски у меня в комнате, на тумбочке, но они едут с ней.
Bruder ja. Bist du dezent oder willst du auffallen? | Есть, бро. Тебе потише или чтоб стёкла дрожали?
Er lebt! Also er steht noch zum Verkauf. | Живая! В смысле, не продана.
#tm
Komm zum Hof, hör einfach auf den Bass. | Заезжай во двор. Иди на бас.
Safe, Bro. Aber park nicht so nah, der Lack ist frisch. | Давай. Только близко не паркуйся, краска ещё липнет.
Komm nach acht, dann sieht man die Unterbodenbeleuchtung. | Приезжай, когда стемнеет. Там подсветка снизу!
Passt. Bring Ohrstöpsel mit, ist besser. | Замётано. Беруши захвати.
#gr
Yo! Bleib da stehen, ich mach kurz die Haube auf. Mit Musik. | Стой! Не двигайся! Сейчас открою капот под музыку.
Was geht! {bj}er {wagen}, eine Legende. Das sag nicht nur ich. Doch, nur ich. | {wagen}, {bj} год, легенда района! Ну, двора. Ну, моя.
Nicht aufs Schwellerblech treten, das ist Spachtel. | На порог не дави, он из шпаклёвки.
Guck dir den Spalt an. Da passt kein Finger rein. Hab's probiert. Pflaster? | Палец в арку не лезет, видал? Мой не влез. Пластырь есть?
Digga, du kommst genau richtig, der Endtopf ist gerade abgefallen. Also hör mal! | Успел! Только что глушитель отвалился. Послушай, какой звук!
Willkommen beim Projekt. Kostenpunkt bis heute: frag nicht. | Сколько я в неё вложил[/а]? Не спрашивай. Мама тоже не знает.
Ey, nice, dass du da bist. Hast du 'nen Wagenheber? Meiner ist drunter. | Здорово! Домкрат есть? Мой под ней остался.
#pr
Bruder, hör zu: | Бро, слушай:
Safe, pass auf: | Смотри сюда:
Da hat der TÜV auch gefragt. | Меня на техосмотре о том же спрашивали:
#letzt
Bro, die Folie allein war teurer als dein Fahrrad. | Плёнка на ней дороже твоего велика!
Letzte Preis fragt man nicht, letzte Preis fühlt man. | Такую цену не спрашивают. Её чувствуют. Попой.
Ich geb dir gleich letzte Warnung, haha. | Сейчас тебе будет последнее китайское, ха!
#nein
Nee, Bro. Da lacht ja die Domstrebe. | Не, бро. Слышишь? Спойлер смеётся.
Junge, für den Preis kriegst du den Aufkleber. Den kleinen. | За столько дам наклейку. Маленькую.
#ja
Ehrenmove! Pack die Hand hier drauf. | Уважуха! Держи краба!
Okay, nimm ihn. Aber wehe, du machst ihn höher. | Забирай. Но если поднимешь подвеску, я найду тебя.
#tschau
Bordsteine immer schräg, Bruder. Immer schräg. | Лежачие бери наискосок! Только наискосок!
Schick Video, wenn du ihn anlässt! | Заведёшь, скинь видос!
#fa
Tunnel! Fenster runter! Ach, das ist nur eine Brücke. Egal! | Туннель! Окна вниз! А, это мост. Всё равно вниз!
Vorsicht, Blatt auf der Straße. Da setzen wir auf. | Осторожно, листик на дороге! Зацепим!`);
  mehr('philosoph', `
#an
Verkaufe ich ein Auto, oder verkaufe ich nur die Vorstellung davon? | Продаю машину. Или только мысль о ней, решать вам.
Was bleibt von einem {wagen}, wenn niemand hinsieht? Ungefähr eine Tonne. | {wagen}. Когда на неё никто не смотрит, она всё равно весит тонну.
Alles rollt. | Всё течёт. Кроме масла, масло держит.
#da
Was heißt „noch“? Aber ja. | Что такое «ещё»? Но да.
Er ist. Mehr lässt sich über ein Auto kaum sagen. | Она есть. Точнее о машине не скажешь.
Ich sehe ihn. Also ist er da. | Я смотрю на неё, значит, один из нас точно существует.
Da ist er. Ob noch oder schon wieder, wer weiß. | Здесь. Ещё или уже, это как посмотреть.
Ja. Obwohl das Ja die Frage nicht erschöpft. | Да. Хотя это слово многого не объясняет.
Solange Sie fragen, bleibt er im Raum. In der Garage, genauer gesagt. | Пока вы спрашивали, она присутствовала. В гараже.
#tm
Kommen Sie. Man muss den Dingen begegnen. | Приезжайте. О вещах нельзя судить по фотографии.
Jeder Zeitpunkt ist der richtige, außer Dienstag, da ist Müllabfuhr. | Любой час хорош, кроме вторника: мусор вывозят.
Der Weg ist das Ziel, aber die Hausnummer ist wichtig. | Важен путь. Но дом двенадцать тоже важен.
Einverstanden. Bringen Sie Ihre Zweifel mit. | Приезжайте. Сомнения можно взять с собой.
#gr
Sie sind gekommen. Sie hätten auch nicht kommen können. Beachtlich. | Вы пришли, а могли не прийти. Об этом стоит подумать.
Dies ist der {wagen}. Oder das, was wir so nennen. | Это {wagen}. Так, по крайней мере, договорились люди.
Setzen wir uns kurz auf den Bordstein und fangen beim Rad an. Historisch. | Сядем на бордюр. Начнём с колеса, то есть с самого начала.
Guten Tag. Der Rost und ich, wir haben Frieden geschlossen. | Здравствуйте. Со ржавчиной мы друг друга приняли.
{kmst} Kilometer, und doch steht er wieder hier. | {kmst} километров пути, а стоит там же, откуда выехала.
Man steigt nie zweimal in dasselbe Auto. Der Sitz verstellt sich nämlich. | В одну машину нельзя сесть дважды. Во второй раз сиденье уже продавлено.
Bevor Sie fragen: Ich weiß es auch nicht. | Не спрашивайте. Я и сам[/а] себя об этом спрашиваю.
#pr
Betrachten wir es andersherum. | Зайдём с другой стороны.
Schon das Wort „stimmt“ ist schwierig, jedoch: | Правда неудобная вещь, но:
Der Weise schweigt, der Verkäufer sagt: | Мудрый молчит. Я продаю, поэтому:
#letzt
Der letzte Preis ist der, den wir am Ende bereuen. | Последняя та, о которой жалеют оба.
Sie fragen nach dem Preis, aber nicht nach dem Wert. Schade. | Вы спросили, сколько стоит, а не что стоит. Жаль.
Mit der Grammatik haben Sie auch die Welt vereinfacht. | Три слова, и мир стал таким маленьким.
#nein
Diese Zahl ist möglich, aber nicht notwendig. | Такая сумма возможна. Но не обязательна.
Ich erkenne Ihr Angebot an. Ich nehme es nur nicht an. | Я понимаю ваше предложение. Понимать не значит согласиться.
#ja
Wer loslässt, hat beide Hände frei. Einverstanden. | Отпустил, и руки свободны. Держите ключ.
Ja. Der Zweifel kommt dann heute Abend. | Да. Жалеть начну вечером, по расписанию.
#tschau
Fahren Sie nicht weg. Fahren Sie hin. | Не уезжайте от чего-то. Езжайте куда-то.
Nun haben Sie ein Auto. Oder es Sie. | Теперь у вас есть машина. Или у неё есть вы.
#fa
Der Rückspiegel zeigt uns, was war, und einen Lieferwagen. | В зеркале прошлое. И фургон, он слишком близко.
Wir halten. Doch was hält uns? Ach so, die Bremse. | Мы стоим. Что нас держит? А, ручник.`);
  mehr('zeit', `
#an
Dieses Inserat habe ich {jahr} geschrieben. Bitte rechtzeitig antworten. | Объявление написано в {jahr}. Отвечайте заранее.
Unfallfrei bis nächsten Sommer. | Без аварий. До июля.
Baujahr {bj}, ich war dabei. Zweimal. | {bj} год. Я был[/а] при сборке. Оба раза.
#da
Heute ja. Morgen haben Sie ihn schon. | Сегодня да. Завтра она уже у вас во дворе.
Wann ist „noch“? Aber ja, in diesem Jahr ist er da. | «Ещё»? В этом году да.
Das haben Sie mich {jahr} auch gefragt. Ja. | Вы спрашивали то же самое в {jahr}. Отвечаю так же: да.
Er ist da, war da und wird da gewesen sein. | Была, есть и будет. С перерывами.
Ich antworte Ihnen aus dem Mittwoch. Ja. | Пишу вам из следующей среды: да, есть.
Noch da! Puh, dann bin ich im richtigen Jahrzehnt. | Есть! Фух, я попал[/а] в нужное десятилетие.
#tm
Kommen Sie gestern, da habe ich Zeit. Sonst heute. | Вчера вам удобно? Нет? Тогда сегодня.
Wir sehen uns um drei. Sie werden vier sagen. | В три. Вы опоздаете на час, я подожду.
Abgemacht. Ich fahre kurz vor und warte. | Хорошо. Я перескочу туда и встречу вас.
Einverstanden. Ziehen Sie das blaue Hemd an, wie immer. | Договорились. Наденьте синюю рубашку, как в тот раз.
#gr
Ah, der entscheidende Moment! In den Büchern steht er falsch. | О, тот самый миг! В учебнике он описан скучнее.
Setzen Sie sich noch nicht. Gleich hupt jemand. Nein? Dann war das {jahr}. | Не садитесь пока. Сейчас посигналят… Нет? Значит, это было в {jahr}.
Sie sehen jünger aus als nachher. | Как вы молодо выглядите! Потом это пройдёт.
Der {wagen}! In {jahr} steht er im Museum. Ohne Räder, aber immerhin. | {wagen}! В {jahr} она стоит в музее. Без колёс, зато под стеклом.
Guten Morgen, Tag und Abend. So liege ich immer richtig. | Доброе утро, день и вечер. Одно из трёх сойдётся.
Entschuldigen Sie die Verspätung, ich musste noch ins Jahr {jahr}. | Простите, задержал[ся/ась]. В {jahr} сплошные пробки.
Gut, dass Sie es doch noch geschafft haben. Beim letzten Mal kam eine Ziege. | Хорошо, что это вы. В прошлый раз на этом месте была коза.
#pr
Das klärt sich nächste Woche von selbst, aber: | На той неделе это само выяснится, но:
Nach heutigem Stand der Geschichte: | Если историю опять не переписали, то:
Moment, ich schlage in den Erinnerungen nach. | Минуту, я это помню. Оно ещё не случилось.
#letzt
Letzter Preis kommt nach dem vorletzten. So ist die Zeit. | Последняя идёт после предпоследней. Так устроено время.
Den haben Sie schon bezahlt. Sie erinnern sich nur noch nicht. | Вы её уже заплатили. Просто ещё не знаете.
In {jahr} zahlt man in Muscheln. Wollen Sie warten? | В {jahr} платят ракушками. Подождём?
#nein
In allen Zeitlinien sage ich hier nein. | Я проверил[/а] все варианты будущего. Везде «нет».
Ihr Enkel wird mir recht geben. | Ваши внуки меня поймут.
#ja
Na endlich, ich kenne den Satz schon auswendig: Einverstanden! | Вот оно! Дальше вы жмёте мне руку. Жмите!
Ja. Damit ist {jahr} gerettet. | Да. {jahr} год спасён.
#tschau
Wir treffen uns wieder. Sie haben dann meinen Regenschirm. | Ещё увидимся. Мой зонт будет у вас.
Falls Sie mich morgen sehen: Nicht ansprechen, da kenne ich Sie noch nicht. | Встретите меня завтра, не здоровайтесь: мы ещё не знакомы.
#fa
An dieser Ampel stehen wir noch. In gewisser Weise für immer. | На этом светофоре мы до сих пор стоим. В каком-то смысле.
Hier links war früher Zukunft. | Слева раньше было будущее. Теперь мебельный.`);
  mehr('tierwahl', `
#an
{name} entscheidet, wer ihn bekommt. | {name} ищет, кому доверить машину.
Halter laut Papieren: ich. Halter in Wirklichkeit: {name}. | По бумагам хозяин я. По жизни хозяин {name}.
Haare auf dem Sitz sind serienmäßig. | Шерсть на сиденьях родная, с завода.
#da
{name} sitzt noch drin, also ja. | {name} сидит в машине. Значит, есть.
Ja. {name} hat auf die Tastatur gedrückt, das war die Zusage. | {name} ходит лапами по клавишам. Перевожу: да.
Noch da. {name} prüft gerade Ihr Profil. | Есть. {name} смотрит ваш профиль. Долго смотрит.
Ist noch zu haben. Mögen Sie Tiere? Überlegen Sie gut. | Есть. А животных вы любите? Не торопитесь с ответом.
Ja, aber {name} schläft auf der Motorhaube. Vor vier geht nichts. | Есть, но {name} спит на капоте. До четырёх не трогаем.
{name} sagt ja. Also ich sage ja, {name} schaut. | {name} не возражает. Это почти «да».
#tm
{name} hat nach dem Mittagessen Zeit. | {name} принимает после обеда.
Kommen Sie, aber bitte kein Parfüm. | Приезжайте. И без духов, пожалуйста.
Gern. Leckerli helfen, das ist keine Bestechung. | Жду. Лакомство не взятка, а вежливость.
Passt. Wenn {name} die Tür nicht freigibt, klopfen Sie noch mal. | Договорились. Если {name} не пустит, попробуйте ещё раз с колбасой.
#gr
Bleiben Sie kurz stehen. {name} umrundet Sie einmal. Gut, bestanden. | Стойте спокойно, {name} вас обойдёт. Всё, вы приняты.
Nicht den Wagen zuerst begrüßen! {name} ist sonst drei Tage beleidigt. | Поздоровайтесь сначала с хозяином. Нет, ниже. {name} обижается, как министр.
Guten Tag. Die Pfotenabdrücke auf dem {wagen} sind Unterschriften. | {wagen} в отпечатках лап. Это не грязь, это автографы.
Ah, Sie. {name} hat Sie sich größer vorgestellt. | А, вот и вы. {name} ждёт кого-то повыше.
{name} spricht, ich übersetze. Fangen Sie an. | {name} говорит, я перевожу. Начинаем.
Hallo! Setzen Sie sich, aber nicht dahin. Und nicht dahin. | Садитесь! Только не сюда. И сюда нельзя. Постойте.
{name} hat gegähnt. Das ist ein sehr gutes Zeichen. | {name} зевает. Прошлому покупателю так не повезло.
#pr
{name} hebt die linke Pfote, das heißt: | {name} поднимает левую лапу. Это значит:
Fragen Sie bitte etwas langsamer, {name} denkt mit. | Спрашивайте медленно, {name} думает.
Ohren nach vorn, also ehrlich: | Уши торчком. Придётся правду:
#letzt
{name} hat gerade den Raum verlassen. | {name} уходит из комнаты. Доигрались.
Den letzten Preis kennt nur {name}. Fragen Sie mit einer Bürste in der Hand. | Последнюю знает только {name}. Почешите за ухом и спросите.
{name} knurrt nicht. Das bin ich. | Рычит не {name}. Рычу я.
#nein
Schwanz unten. Das ist ein Nein. | {name} опускает хвост. Это «нет».
{name} hat auf Ihr Angebot gesetzt. Wörtlich. | {name} садится на вашу бумажку с цифрой. Переговоры окончены.
#ja
{name} legt die Pfote drauf. Das ist rechtsgültig. | {name} ставит лапу. По нашим законам это подпись.
Ja! {name} hat Sie adoptiert. Der Wagen gehört dazu. | Да! {name} берёт вас к себе. Машина в придачу.
#tschau
{name} winkt. Nein, da war eine Fliege. | {name} машет вам. А нет, это муха.
Hören Sie es miauen, ist {name} mitgefahren. Bitte melden. | Услышите сзади сопение, звоните: значит, {name} едет с вами.
#fa
Bitte alle 500 Meter kurz loben. Nicht mich. | {name} ждёт похвалы каждые пятьсот метров.
{name} hasst diesen Briefkasten. Schneller vorbei. | Мимо этого почтового ящика быстрее. {name} не выносит этот ящик.`);
  mehr('prepper', `
#an
Vollgetankt für den Ernstfall. Der Ernstfall war dann doch keiner. | Бак полный, на чёрный день. День так и не почернел.
{wagen}, einsatzbereit, Farbe tarnt hervorragend vor Supermärkten. | {wagen}. К концу света готова. Цвет сливается с супермаркетом.
Notfall-Dosenöffner im Lieferumfang. | Консервный нож прилагается. И запасной.
#da
Bestätige: Fahrzeug steht in Stellung. | Машина на месте. Повторяю: на месте.
Ja. Noch steht alles. Das kann sich ändern. | Да. Пока всё тихо. Мне это не нравится.
Fahrzeug vorhanden. Lage ruhig. Zu ruhig. | В наличии. Обстановка спокойная. Подозрительно спокойная.
Noch da. Sie haben Internet? Dann ist es noch nicht so weit. | Есть. У вас ещё есть интернет? Хорошо, значит, не началось.
Ja. Tarnnetz ist nur für die Vögel. | Есть. Сетка на ней от голубей. От голубей, сказал[/а]!
Steht bereit. Antworten Sie, solange es Strom gibt. | Готова. Пишите, пока дают электричество.
#tm
Kommen Sie bei Tageslicht. Nachts sind die Glöckchen gespannt. | Приезжайте засветло. После заката натянуты верёвочки с колокольчиками.
Treffpunkt Garage. Bei Alarm: Ausweichpunkt Bäckerei. | Встречаемся у гаража. Если тревога, то у пекарни.
Genehmigt. Eine Person, kein Rucksack. | Можно. Без сопровождения и без рюкзака.
Ja. Bringen Sie Wasser mit, das zählt als Eintritt. | Приезжайте. Вход: одна бутылка воды.
#gr
Halt. Schuhe zeigen. Damit laufen Sie keine drei Tage. Na gut. | Стойте. Покажите подошву. Н-да, в таких до леса не дойти.
Sie kommen ohne Helm? Mutig. Da steht der {wagen}. | Без каски? Смелый вы человек. Вот {wagen}.
Schön. Sie sind Nummer drei auf meiner Liste der Überlebenden. | У меня список, кого взять в бункер. Вы третий номер.
Zehn Liter Kanister rechts, Beil links, Auto Mitte. Willkommen. | Справа канистра, слева топор, посередине машина. Не перепутайте.
Hören Sie den Wind? Ich auch nicht. Genau das ist es. | Слышите ветер? И я не слышу. Плохо.
Willkommen auf der sicheren Seite vom Gartenzaun. | Проходите за забор. Здесь безопасно. Пока.
Der Wagen kann alles: fahren, schlafen, Dosen wärmen. Auf dem Krümmer. | Едет, греет, в ней спят. На моторе жарится яичница.
#pr
Lagebericht: | Докладываю:
Dafür habe ich eine laminierte Karte. | На это у меня карточка. Ламинированная.
Vor dem Stromausfall noch schnell: | Быстро, пока есть свет:
#letzt
Handeln ist gut, Tauschhandel ist besser. Haben Sie Batterien? | Деньги это бумага. Батарейки есть?
Unter Beschuss verhandle ich nicht. | Под обстрелом не торгуюсь.
Letzter Preis ist mein Codewort. Jetzt muss ich es ändern. | «Последняя цена» это мой пароль. Был.
#nein
Dafür gibt es bei mir eine halbe Kerze. | За столько полсвечки. Без спичек.
Abgelehnt. Vorräte schonen. | Отказ. Запасы не раздаю.
#ja
Einverstanden. Der Klappspaten geht mit. | Идёт. Лопатка ваша, она вам пригодится.
Genehmigt. Quittung in doppelter Ausführung, eine wird vergraben. | Согласовано. Расписка в двух экземплярах, один закопаем.
#tschau
Halb voll ist leer! Immer tanken! | Половина бака это пустой бак! Запомните!
Wenn die Sirene geht: Das ist samstags nur die Probe. | В субботу завоет сирена. Это проверка. Наверное.
#fa
Merken: Diese Brücke hält Panzer. Und Reisebusse. | Этот мост держит танк. Я считал[/а].
Hier könnte man sich eingraben. Nur so ein Gedanke. | Вот тут хорошо бы окопаться. Просто смотрю.`);
  mehr('dichter', `
#an
Vier Räder, Blech und etwas Lack, dazu im Kofferraum ein Sack. | Четыре колеса, металл и лак, сиденье, руль, в багажнике рюкзак.
Er fuhr mich fort, er fuhr mich heim, nun fährt er dich, so will's der Reim. | Возила в зной, возила в лёд, теперь другого повезёт.
Ein {wagen}, treu bei Wind und Schnee, der Abschied tut mir leise weh. | Не роскошь, братцы, не дворец, но заведётся, молодец.
#da
Er ist noch hier, er wartet still, auf einen, der ihn haben will. | Стоит, родная, у окна, ничья пока, стоит одна.
Ja, noch steht er auf dem Hof, ihn nicht zu kaufen, wäre doof. | Покуда здесь, покуда ждёт, кто первым руль её возьмёт.
Verkauft ist nicht, vergeben kaum, er steht noch unterm Apfelbaum. | Не продана, не отдана, под старой яблоней видна.
Du fragst, ob er noch da ist? Ja! Und falls du kommst, bin ich auch da. | Вы спросите: «Ещё жива?» Отвечу в рифму: да, жива.
Noch glänzt er hier im Abendlicht, verkauft hab ich ihn bisher nicht. | Хотели взять её вчера, но, видно, не пришла пора.
Er ist noch frei, er ist noch mein, doch morgen könnt er deiner sein. | Она пока ещё моя, но завтра, может, не моя.
#tm
So komm herbei, so komm geschwind, bevor ein andrer ihn gewinnt. | Спешите, ветер у ворот, и чайник песенку поёт.
Komm, wann du magst, ich bin zu Haus, bei Regen auch, ich geh nicht raus. | Любой мне день и час хорош, хоть будет снег, хоть будет дождь.
Am Tor, da klingle nur nicht lang, sonst fängt der Hund mit Singen an. | Звоните тихо, лишь слегка: собака вспыльчива пока.
Ich freu mich sehr auf dein Gesicht, vergiss nur deinen Ausweis nicht. | Я жду вас, путь ваш будет прям, и паспорт захватите там.
#gr
Da bist du ja, da steht er auch, mit altem Blech und rundem Bauch. | А вот и вы, а вот она, немного, кажется, бледна.
Sei leis, er schläft noch, sei galant und streich ihm sanft den Kotflügelrand. | Потише, спит ещё мотор, не заводите разговор.
Der Himmel grau, der Asphalt nass, doch dieser {wagen} macht dir Spaß. | Асфальт блестит, с утра лило, а нам с машиной повезло.
Hereinspaziert, nur frisch, nur munter, der Preis, mein Freund, geht schwer herunter. | Входите, лужу обогнув, и цену сразу не согнув.
Die Hand zum Gruß, der Wind weht lau, gestatten: Dichter. Himmelblau. | Мне имя скажете потом, стою пред вами я с ключом.
Er lief im Schnee, er lief im Mai, und manchmal lief auch Öl dabei. | {kmst} отмахала, и масла съела, но так мало.
Wie schön, ein Gast, ein Käufer gar, das reimt sich fast auf Januar. | Как славно, гость! А может быть, решитесь вы её купить?
#pr
Die Antwort ist nicht lang, nicht kurz, und dies ist auch kein Wassersturz: | Ответ короткий у меня, и в нём ни капельки вранья:
Hör zu, hör hin, hör gut hinein: | Услышьте, что скажу сейчас:
Ich reime nicht, wenn ich es sag: | Скажу без рифмы, силы нет:
#letzt
Was letzte Preis? O welche Qual, die Frage hör ich hundertmal. | Опять «последняя»! О, боль! Вы так играете мне роль!
Der Preis, er steht, er steht so fest wie Tauben in dem Taubennest. | Цена, как на горе сосна: ей буря даже не страшна.
Drei Worte nur, und keins gebeugt, das hat die Muse nicht erzeugt. | Три слова, и уходит прочь моя поэзия. Прочь, в ночь.
#nein
Mein Herz sagt nein, mein Konto auch, mir knurrt dabei sogar der Bauch. | И разум «нет» мне говорит, и кошелёк ему вторит.
Zu wenig ist es, viel zu wenig, ich bin doch Dichter und kein König. | Так мало, что дрожит строка. Поэту грустно. Нет пока.
#ja
So schlag denn ein, dann ist er dein, und mög der Himmel heiter sein. | Да будет так! Берите руль, и не считайте в баке ноль!
Ein Reim, ein Wort, ein Schlüsselbund, wir schließen ab, die Sach ist rund. | Договорились, спору нет, ключи, и мой вам всем привет!
#tschau
Leb wohl, mein Blech, leb wohl, mein Glück, und bring mir ja das Radio zurück. | Прощай, железная моя, теперь другие вам края!
Die Straße ruft, der Abend sinkt, pass auf, dass dir kein Blitzer winkt. | Дорога дальняя, темно, на камеру не жмите, но…
#fa
Der dritte Gang, der zweite Reim, so schaukeln wir gemütlich heim. | Мы едем кругом, круг кружит, и у меня в глазах рябит.
Ein Kreisverkehr, der dreht sich rund, wir drehen mit, das ist gesund. | Вторая. Рифма. Третий ход. Коробка с рифмою идёт.`);
  mehr('agent', `
#an
Objekt {wagen}. Zustand: vertraulich. | Объект «{wagen}». Гриф: секретно. Пробег: тоже.
Fahrzeug war offiziell nie in {ort}. | В {ort} эта машина никогда не бывала. Запомните это.
Nur ernst gemeinte Tarnidentitäten. | Без легенды не звонить.
#da
Verstanden. Objekt ist vor Ort. Ende. | Принято. Объект на месте. Приём.
Kommt darauf an, wer fragt. Für Sie: ja. | Смотря кто спрашивает. Вам скажу: да.
Diese Leitung ist sicher. Halbwegs. Ja, er ist da. | Линия чистая. Почти. Да, здесь.
Der Fuchs ist noch im Bau. Der Fuchs ist der Wagen. | Лиса в норе. Поясняю: машина в гараже.
Bestätigt. Antworten Sie mit „Rhabarber“, falls Sie Interesse haben. | Есть. Если интересно, напишите в ответ «ревень».
Ich habe Ihr Profil überprüft. Sie mögen Käsekuchen. Er ist noch da. | Мы вас проверили. Вы любите творожный пирог. Машина есть.
#tm
Parkbank gegenüber, Zeitung von gestern, Seite vier. Oder einfach klingeln. | Скамейка у пруда, газета вчерашняя, страница четыре. Или просто позвоните в дверь.
Genehmigt. Kommen Sie allein oder in Begleitung eines Busfahrers. | Разрешаю. Можно с водителем автобуса, он наш.
Koordinaten folgen. Es ist eine ganz normale Adresse. | Координаты вышлю. На вид обычный адрес.
Einverstanden. Wir haben uns dann zufällig getroffen. | Договорились. Встретимся случайно.
#gr
Nicht umdrehen. Doch, umdrehen, da steht der {wagen}. | Не оборачивайтесь. Хотя нет, обернитесь, она сзади. {wagen}.
Sie wurden auf drei Kameras gesehen. Eine davon ist meine Türklingel. | Вас сняли три камеры. Одна из них мой звонок.
Kein Name, bitte. Ich weiß ihn, Sie wissen ihn, das reicht. | Без имён. Вы моё не знаете, я ваше знаю, этого хватит.
Gut getarnt. Fast hätte ich Sie für einen Käufer gehalten. | Отличная маскировка. Ну вылитый покупатель.
Die Übergabe beginnt. Hosentaschen leer? Gut, meine auch. | Начинаем передачу. Карманы покажите. И я покажу.
{kmst} Kilometer, davon achtzig geheim. | {kmst} километров. Восемьдесят из них я отрицаю.
Der Milchmann ist keiner. Aber die Milch ist gut. Guten Tag. | Молочник не молочник. Но сливки у него хорошие. Добрый день.
#pr
Freigabestufe zwei, das dürfen Sie hören: | У вас второй допуск, это вам можно:
Mein Anwalt nickt. | Адвокат кивнул, говорю:
Unter meinem Decknamen sage ich: | Скажу, но не я и не вам:
#letzt
Diese Formulierung nutzt sonst nur die Gegenseite. | Так говорит только противник.
Der letzte Mann, der das fragte, wohnt jetzt in {ort}. | Последний, кто спросил, живёт теперь в {ort}. Под другой фамилией.
Netter Versuch. Wird notiert. | Неплохая попытка. Записал[/а].
#nein
Negativ. Ich wiederhole: negativ. | Отказ. Повторяю по буквам: нет.
Dafür bekommen Sie nur die Sonnenbrille. Leihweise. | За столько дам очки с усами. До среды.
#ja
Zugriff! Also: Einverstanden. | Объект ваш. То есть: соглас[ен/на].
Akte geschlossen. Der Wagen gehört Ihnen. | Дело закрываем. Вы меня не видели.
#tschau
Zählen Sie bis dreißig, dann fahren Sie los. Ich bin dann schon ein Busch. | Сосчитайте до тридцати и трогайтесь. Я буду вон тем кустом.
Falls jemand fragt: Ich bin Zahnarzt. | Спросят, я зубной врач.
#fa
Der Lieferwagen hinter uns liefert nichts. Seit Jahren. | Фургон сзади. Он ничего не везёт. Уже восемь лет.
Fahren Sie unauffällig. Noch unauffälliger. Jetzt sind Sie zu unauffällig. | Едьте незаметно. Ещё незаметнее. Всё, вас уже не видно, вернитесь.`);
  mehr('coach', `
#an
Dieser {wagen} ist kein Auto. Er ist eine Entscheidung. | Это не {wagen}. Это твой следующий уровень!
Hör auf zu suchen, fang an zu besitzen! | Хватит листать! Пора рулить!
Rost ist nur Metall außerhalb der Komfortzone. | Ржавчина это металл, который не побоялся меняться!
#da
JA! Und du bist es auch! | ДА! Она есть! И ты есть!
Er ist da, weil das DEIN Moment ist. | Есть, потому что это ТВОЙ день!
Noch da! Du hast den ersten Schritt gemacht. Respekt! | Есть! Ты пишешь, а миллионы только думают!
Frag nicht, ob er da ist. Frag, ob du da bist. Ja, er ist da. | Вопрос не в том, есть ли она. Есть ли у тебя смелость? Она есть.
Gute Energie in deiner Nachricht! Ja, verfügbar. | Какая мощная энергия в трёх словах! Да!
Verfügbar! Atme ein. Atme aus. Schreib weiter. | Есть! Вдохни. Выдохни. Приезжай.
#tm
Yes! Termine sind Träume mit Uhrzeit. | Мечта с точным временем называется встречей! Записываю!
Komm als Interessent, geh als Legende. | Приедешь покупателем, уедешь легендой!
Ich blocke dir einen Slot. Alle Slots sind frei. | Вношу тебя в план! Он пустой, это знак!
Top! Zieh etwas an, worin du gewinnst. | Супер! Надень то, в чём побеждают!
#gr
Da ist sie, die neue Version von dir! Und da ist dein {wagen}. | Вот он, новый ты! А это твоя {wagen}!
Bevor wir reden: drei Kniebeugen. Ich zähle. Nein? Auch eine Entscheidung. | Сначала три приседания! Не хочешь? Тоже выбор!
Schultern zurück, Kinn hoch. So kauft man ein Auto. | Грудь вперёд! Так входят в автосалон!
Weißt du, was dich von anderen unterscheidet? Du bist hier. Die sitzen auf dem Sofa. | Ты здесь, а остальные на диване! Чувствуешь разницу?
{kmst} Kilometer Lebenserfahrung stehen vor dir! | {kmst} километров, и ни разу не сдалась!
Heute ist Tag eins. Gestern war auch Tag eins. Läuft bei mir. | Сегодня первый день твоей жизни! Вчера я говорил[/а] то же самое!
Umarmung oder Faust? Ich nehme beides. Willkommen! | Обнимемся? Кулачок? Давай всё сразу!
#pr
Deine Frage zeigt Größe. | Ты мыслишь масштабно! Слушай:
Drei Dinge dazu. Erstens: | Три мысли. Первая:
Nicht „kaputt“ denken, „im Prozess“ denken. | Не «сломано», а «растёт»! Итак:
#letzt
Du verhandelst gerade mit dir selbst. Und verlierst. | Ты торгуешься с собой! И проигрываешь!
Champions fragen nach dem ersten Schritt. | Победители спрашивают про первый шаг!
Streich das Wort „letzte“ aus deinem Leben. | Выбрось слово «последняя»! Прямо сейчас, вон урна!
#nein
Das war ein Aufwärmangebot, oder? | Это была разминка, да?
Nein ist nur ein Ja mit Rückenwind. Aber heute: nein. | Моё «нет» это «да», которое ещё спит. Крепко спит.
#ja
Boom! Schreib dir das heute ins Erfolgstagebuch. | БУМ! Запиши это в дневник успеха!
Gekauft! Und jetzt schrei: Ich habe geparkt! | Твоя! А теперь на всю улицу: У МЕНЯ ПОЛУЧИЛОСЬ!
#tschau
Bleib hungrig. Aber iss nicht im Auto. | Оставайся голодным! Но не в машине, крошки!
Du schaffst das! Der Wagen vielleicht auch. | У тебя получится! У неё тоже, наверное!
#fa
Sag dem Schalthebel, was du fühlst. | Скажи рычагу, что ты чувствуешь!
Fünfzig ist keine Grenze. Doch. Fünfzig ist eine Grenze. | Пятьдесят это не предел! А, нет. Предел.`);
  mehr('geizhals', `
#an
Kurz, Buchstaben kosten: {wagen}, fährt. | {wagen}. Ездит. Буквы платные.
Fotos nur drei, das reicht. | Три фото. Четвёртое дорого.
Tankinhalt wird gesondert berechnet. | Бензин в баке отдельной строкой.
#da
Ja. (Kurz, wegen Datenvolumen.) | Да.
Noch da. Rückruf bitte auf Ihre Kosten. | Есть. Позвоните сами, у меня исходящие.
Ja, aber antworten Sie schnell, sonst kostet die Anzeige noch einen Tag. | Есть, но решайте: завтра за объявление опять платить.
Ist da. Ich bewege ihn nicht, das nutzt ihn ab. | Есть. Сам[/а] не езжу, жалко.
Ja. Sie hätten auch vorbeilaufen können, das wäre gratis. | Есть. Зашли бы пешком, сэкономили бы оба.
Noch zu haben. Zum vollen Preis, das ist ja klar. | Есть. По той цене, что написана. По всей.
#tm
Bitte tagsüber, dann brauchen wir kein Licht. | Днём. Вечером свет жечь.
Kommen Sie. Getränke bitte selbst mitbringen. | Приезжайте. Чай свой.
Einverstanden. Nicht klingeln, das zieht Strom. | Можно. В звонок не звоните, стукните.
Gern, solange Sie nicht auf meinem Kies parken. Der wandert sonst mit. | Приезжайте. На гравий не вставайте, вы его увозите в протекторе.
#gr
Treten Sie näher, aber nicht auf die Fugen. Die sind neu. Von 1996. | По плитке идите, а по швам нет. Девяносто шестой год!
Guten Tag. Der {wagen} hat einen halben Liter mehr im Tank als nötig. Das kommt noch auf die Rechnung. | Добрый день. {wagen}, в баке лишние пол-литра. Я запомнил[/а].
Schließen Sie das Tor, die Wärme geht raus. Ja, auch draußen. | Ворота прикройте, тепло уходит. Знаю, что лето.
Da sind Sie. Hoffentlich zu Fuß, alles andere kostet. | Пришли? Пешком? Уважаю.
Händeschütteln ja, aber kurz, sonst nutzt sich der Ärmel ab. | Руку пожму один раз, рукав протирается.
Die Fußmatten liegen umgedreht drin. So halten sie doppelt. | Коврики лежат наизнанку, так им ещё десять лет.
{kmst} Kilometer. Davon die Hälfte im Windschatten. | {kmst} километров, и половина за фурой, накатом.
#pr
Das ist jetzt die zweite Gratisantwort: | Второй бесплатный ответ. Третьего не будет:
Ich sage es einmal, wiederholen kostet: | Говорю один раз, повторять накладно:
Auskunft ohne Gewähr und ohne Kaffee: | Без гарантии и без кофе:
#letzt
Meinen letzten Preis nehme ich mit ins Grab. Ein günstiges. | Последнюю я заберу в могилу. Самую скромную.
Sie wollen handeln? Ich auch. Zwanzig Euro rauf. | Поторгуемся! Начинаю: плюс двадцать.
Fragen nach Rabatt: fünfzig Cent Bearbeitung. | За вопрос о скидке пятьдесят центов.
#nein
Mir wird schwindlig. Nein. | Мне нехорошо. Нет.
Da behalte ich ihn lieber und heize damit. | Да лучше пусть стоит.
#ja
Gut, aber den Kugelschreiber geben Sie mir zurück. | Ладно. Ручку верните.
Abgemacht. Das Wechselgeld habe ich leider nicht klein. | По рукам. Сдачи нет.
#tschau
Den Parkschein im Fenster können Sie noch bis 16 Uhr nutzen. | Талон на стоянку под стеклом, до четырёх действует! Не пропадать же.
Tür leise schließen. Das ist jetzt Ihr Gummi. | Дверь тихонько. Хотя теперь она ваша, хлопайте.
#fa
Nicht bremsen, die Beläge! Früher vom Gas! | Не тормозите! Газ отпускайте! Колодки же!
Hier gibt es kostenlose Papiertüten. Am Automaten. Nur so als Tipp. | В той булочной пакеты даром. Никому не говорите.`);
  mehr('influ', `
#an
Bekannt aus meinem Kanal! Ja, dem mit den elf Leuten. | Её знают все! Все одиннадцать подписчиков!
Unboxing dieses {wagen}: siehe Teil 1 bis 14. | Распаковка этой {wagen}: смотри выпуски с 1 по 14!
Verkauf wird gefilmt. Keine Sorge, ich schneide dich gut. | Продажу снимаем! Не бойся, пузико замажу!
#da
Omg ja, noch da! Darf ich deine Nachricht vorlesen? | Омг, есть! Можно я твоё сообщение в эфире прочту?
Yes! Und du bist live. Spaß. Oder? | Есть! И ты сейчас в эфире. Шучу. Или…
Noch da, Link ist in der Bio. Ach nee, das ist ja der Wagen. | Есть, ссылка в профиле! Ой, это же машина.
Ja! Er hat sogar ein eigenes Profil. Folg ihm mal. | Есть! У неё свой профиль, подпишись!
Hiii! Ja, noch zu haben, Storytime folgt. | Приветики, есть! История в сторис!
Noch da! Antwort Teil 2 kommt morgen. Nein, warte: ja, kannst kommen. | Есть! Остальное в следующем выпуске. Ладно, приезжай.
#tm
Mega! Komm zur goldenen Stunde, dann ist das Licht krass. | Давай на закате, свет будет нереальный!
Passt! Zieh nichts Kariertes an, das flimmert. | Супер! Только не в клеточку, камера рябит!
Ja, komm! Wir machen ein Collab. | Ура, коллаб!
Safe. Ich baue bis dahin das Stativ auf. | Идёт! Пойду ставить штатив!
#gr
Und da ist schon der Besuch, meine Damen und Herren und Bots! | А вот и наш гость! Дамы, господа и боты!
Kurz der Haftungshinweis: Du bist jetzt Content. | Предупреждаю сразу: ты теперь контент.
Drei, zwei, eins: Heeey! Und das ist der {wagen}! | Три, два, один… Всем приве-ет! С нами {wagen}!
Stell dich mal da hin, da ist dein Kinn besser. Perfekt. Hallo! | Подбородок правее. Идеально. Теперь привет!
Ich sag dir gleich, der Wagen hat mehr Follower als ich. | Подписчиков у неё больше, чем у меня. Я не злюсь.
Hi! Nicht wundern, das Mikro ist im Blumentopf. | Привет! Горшок с цветком не трогай, там микрофон.
Okay, Szene eins, Käufer trifft Auto, und bitte! | Сцена первая: первая встреча. Камера!
#pr
Gute Frage für die Community: | О, это для народа! Слушайте:
Das schneide ich raus, aber: | Это потом вырежу, но:
Kurz Ton aus. So. | Стоп, звук. Всё, говорю:
#letzt
Cringe. Aber gut für die Reichweite. | Кринж. Но охваты будут!
Das wird mein neuer Klingelton. | Ставлю это на звонок!
Leute, die Frage ist gefallen! Bingo! | Вы это слышали? Бинго, чат!
#nein
Community sagt nein. Alle elf. | Чат против. Все одиннадцать.
Autsch. Das kriegt einen traurigen Filter. | Ай. Сюда пойдёт грустная скрипка.
#ja
Yesss! Konfetti! Warte, ich hab nur Papiertaschentücher. | А-а-а! Конфетти! У меня только салфетки, но всё равно!
Abgemacht! Und jetzt beide in die Kamera. Danke. | Договорились! Оба в камеру! Моргнул. Ещё раз!
#tschau
Ciao Kakao! Markier uns, wenn er irgendwo stehen bleibt! | Чмоки! Заглохнешь, отметь нас!
Das war's für heute. Glocke nicht vergessen! | На этом всё! Колокольчик не забудь!
#fa
Kannst du mal mit Gefühl blinken? Fürs Intro. | Включи поворотник, но с чувством. Для заставки.
Akku zwei Prozent! Fahr dramatischer! | Два процента зарядки! Рули эффектнее!`);
  mehr('ritter', `
#an
Edles Ross von {bj}, wohlgenährt, scheut nur den Prüfer. | Скакун {bj} года, сыт, подкован, страшится одного лишь техосмотра.
Zu verkaufen: {wagen}, bewährt in mancher Schlacht um Parkplätze. | Сия {wagen} прошла сто битв за место у подъезда.
Bezahlung in Talern, hilfsweise in Euro. | Плата талерами. Ну, или евро, коль нет талеров.
#da
Fürwahr, das Ross steht noch im Stall. | Воистину, скакун в стойле.
Es ist noch mein, edler Fremder. | Ещё мой, о незнакомец.
Der Bote brachte Eure Frage. Die Antwort lautet: ja. | Гонец прочёл мне твой вопрос. Ответ: да.
Noch wiehert er im Hofe. Meist beim Kaltstart. | Ржёт во дворе. С холода особенно.
Ja, bei Schild und Schraubenschlüssel! | Да, клянусь щитом и ключом на тринадцать!
Wohlan, der {wagen} harret Euer. | Ведай же: {wagen} ждёт.
#tm
So reitet herbei, die Zugbrücke ist unten. | Скачи! Мост опущен, шлагбаум тоже.
Kommt zur neunten Stunde. Vorher ist Markt. | После девятого удара часов. До того мне за хлебом.
Es sei. Mein Knappe räumt die Mülltonnen beiseite. | Быть по сему. Оруженосец уберёт мусорные баки.
Euch sei Einlass gewährt. Klingel ist kaputt, blaset ins Horn. | Врата открыты. Звонок сломан, труби в рог.
#gr
Tretet ein in meinen Burghof! Achtung, Gartenschlauch. | Вступи во двор замка! О шланг не споткнись.
Heil Euch, müder Reisender! War die Umgehungsstraße frei von Räubern? | Привет, путник! Разбойники на кольцевой не досаждали?
Seht her: der {wagen}, Schrecken aller Radwege. | Узри: {wagen}, гроза велосипедной дорожки!
Kniet nieder! Dann seht Ihr den Unterboden besser. | Преклони колено! Так и днище видно.
Man sagte mir, ein Käufer nahe. Man sagte nicht, wie mutig er blickt. | Донесли мне, что едет покупатель. Не донесли, что с такой осанкой.
{kmst} Kilometer trug er mich, und nur dreimal den Abschlepper. | {kmst} вёрст нёс он меня. И трижды мы оба ехали на эвакуаторе.
Ein Trunk gefällig? Es gibt Apfelschorle. | Жажда мучит? Есть морс.
#pr
Die Chronik berichtet: | В летописи писано:
Ihr sprecht kühn. | Дерзок ты, но отвечу:
So wahr mir das Warndreieck helfe: | Да поможет мне знак аварийной остановки:
#letzt
Welch Mundart ist dies? Kommt Ihr aus fernen Landen? | На каком наречии ты молвишь?
Um Gold feilscht man nicht in halben Sätzen. | О золоте обрывками не говорят.
Mein Herold hat sich vor Schreck gesetzt. | Глашатай мой, услыхав, присел.
#nein
Für diese Summe bekommt Ihr den Hafer, nicht das Ross. | За столько получишь овса. Коня не получишь.
Mein Schatzmeister schüttelt das Haupt. | Казначей мой покачал главой.
#ja
Topp! So wechselt das Ross den Herrn. | По рукам! У коня новый господин.
Es ist besiegelt. Das Wachs ist von einer Geburtstagskerze. | Скрепляю печатью. Воск от именинного пирога.
#tschau
Zieht in Frieden, und meidet die Umweltzone! | Ступай с миром и обходи стороной зелёную зону!
Gehabt Euch wohl. Der Schlüssel klemmt, das ist der Fluch. | Прощай. Ключ в замке заедает, то проклятие.
#fa
Der Zoll der Parkuhr ward schon mancher Ritter Untergang. | Паркомат сгубил больше рыцарей, чем дракон.
Haltet ein! Ein Fräulein mit Rollator quert den Weg. | Стой! Дама с ходунками. Склони голову.`);
  mehr('haendler', `
#gr
Moin. Suchen Sie was Bestimmtes, oder suchen Sie einfach? | Привет. Ищете что-то или так, от скуки?
Guten Tag, willkommen auf dem Platz. Der {wagen}? Gutes Auge. | Добрый день! {wagen}? Глаз у вас хороший.
Den haben wir gestern erst aufbereitet. Der Duft ist noch frisch. | Вчера намыли. Не прислоняйтесь, ещё мокрая.
Schlüssel hängt am Brett. Warten Sie, ich finde ihn. | Ключ был на гвоздике. Гвоздик вот.
Hallo! Fähnchen, Luftballons, Kaffeeautomat: Sie sind hier richtig. | Заходите! Флажки есть, шарики есть, кофе в автомате тоже есть, но не советую.
Schauen Sie in Ruhe. Ich stehe rein zufällig immer neben Ihnen. | Смотрите спокойно. Я просто постою рядом. Очень рядом.
Baujahr {bj}, {kmst} Kilometer, steht erst kurz hier. Kurz ist ein dehnbares Wort. | {bj} год, {kmst} километров. Привезли только что. Весной.
Guten Tag. Der Chef ist nicht da, also können Sie offen reden. | Добрый день. Начальник уехал, можно говорить прямо.
Da sind Sie ja. Oder waren Sie gestern jemand anderes? | Снова вы! А, нет, вчера был похожий.
Tür klemmt nur am Büro, nicht am Auto. | Дверь заедает только в конторе. У машин всё открывается.
#pr
Moment, ich schaue in den Computer: | Сейчас, компьютер думает:
Das kann ich Ihnen schriftlich geben. | Могу и на бумаге:
Wie es im Aushang steht: | На листочке так:
Da haben Sie genau den Richtigen gefragt. | С этим точно ко мне:
#letzt
Dann verdiene ich ja nur noch das Schild. | Тогда я на ней заработаю листочек с ценой.
Der Preis ist scharf kalkuliert. Schärfer schneidet man sich. | Я уже резал[/а] эту цену. Осталась кость.
Sagen Sie das mal dem Finanzamt. | Скажите это моей налоговой.
#nein
So kann ich keine Fähnchen mehr kaufen. | Мне флажки дороже обошлись.
Geht nicht, da weint die Buchhaltung. | Нельзя, бухгалтер расплачется. Она уже плачет.
Ich lege Ihnen einen Eiskratzer drauf, aber der Preis bleibt. | Дам скребок для стекла. Цена та же.
#ja
Abgemacht. Der Platz ist dann ja auch mal frei. | Идёт. Хоть место освободится.
Gut, machen wir den Papierkram. Der dauert länger als das Auto. | Хорошо. Теперь бумаги, это надолго, садитесь.
Einverstanden, aber erzählen Sie es keinem auf dem Platz. | Договорились. Только никому, а то все захотят.
#tschau
Gute Fahrt! Und wenn was ist: Montag bis Freitag. | Удачи! Если что, мы тут с понедельника по пятницу.
Die Rechnung liegt im Handschuhfach, der Kaffee ist leer. | Счёт в бардачке, автомат с кофе умер.
Schönen Tag noch. Der Nächste steht schon am Zaun. | Всего доброго! О, вон и следующий идёт.
#fa
Hier vorne wenden alle. Der Asphalt ist schon ganz glatt. | Здесь все разворачиваются. Видите, асфальт блестит.
Wenn der so weiterläuft, kaufe ich ihn selbst. Nein. | Будет так ехать, куплю её себе. Шучу. Я их видел[/а] изнутри.`);

  for (const a of ['student', 'tuner', 'coach', 'influ', 'ritter', 'dichter']) A[a].du = 1; /* siezen nicht: Allgemeines mit „Sie“ passt bei ihnen nicht */

  /* ---------- Allgemeines: gilt für alle, je nach Ehrlichkeit ---------- */
  U.ALLG = teile(`
#fda
Hallo, ist der Wagen noch da? | Здравствуйте, машина ещё у вас?
Guten Tag, ist der {wagen} noch zu haben? | Добрый день! {wagen} ещё продаётся?
Hallo, ich schreibe wegen der Anzeige. Ist er noch da? | Здравствуйте, я по объявлению. Не продали?
Guten Tag, steht der Wagen noch zum Verkauf? | Добрый день, машину ещё можно купить?
#fmangel
Gibt es Mängel, die nicht in der Anzeige stehen? | А что с ней не так, если честно?
Gibt es etwas, das ich vorher wissen sollte? | Есть что-нибудь, о чём вы не написали?
Muss ich über den Wagen noch etwas wissen? | О чём мне лучше узнать до поездки?
#ftermin
Kann ich ihn mir ansehen? | Можно приехать посмотреть?
Wann könnte ich vorbeikommen? | Когда вам удобно, если я подъеду?
Ich würde ihn gern Probe fahren. Geht das? | Хочу взглянуть и прокатиться. Когда можно?
#noch
Ja. Immer noch. | Да, стоит.
Seit eben hat sich nichts geändert. | С того раза ничего не поменялось.
Sie haben schon gefragt. Er hat sich nicht bewegt. | Вы уже спрашивали. Она не убежала.
Ja. Soll ich ein Foto mit Tageszeitung schicken? | Да. Сфотографировать её со свежей газетой?
Immer noch ja. | Всё ещё да.
#wieder
Ach, Sie schon wieder. Er steht noch genauso da. | А, вы! Она вас ждёт.
Zurück? Haben Sie es sich überlegt? | Вернулись? Решились?
Da sind Sie ja noch mal. Was haben Sie vergessen? | Опять здравствуйте. Забыли что-нибудь?
Zweite Runde. Fragen Sie. | Второй раунд. Спрашивайте.
Hat er Ihnen gefehlt? | Соскучились?
Ein bekanntes Gesicht. Weiter geht's. | Знакомое лицо! На чём мы остановились?
Zurück? Hatte ich im Gefühl. | Уже здесь? Так и знал[/а].
Noch eine Runde ums Auto? Bitte. | Ещё кружок вокруг неё? Прошу.
Ich habe gewettet, dass Sie wiederkommen. | Я [спорил/спорила], что вы вернётесь.
#m0
Mir ist nichts bekannt. | Не знаю ни одного.
Nein. Was ich weiß, steht in der Anzeige. | Нет. Что знал[/а], то написал[/а].
Keine, von denen ich wüsste. Prüfen Sie ihn gern selbst. | Вроде нет. Проверьте сами, я не обижусь.
Bei der letzten Durchsicht war alles in Ordnung. | На последнем осмотре ничего не нашли.
Nichts. Nur Gebrauchsspuren, wie im Alter üblich. | Нет. Ну, пожила, это видно.
Da kann ich Sie beruhigen, nein. | Нет, можете ехать спокойно.
Nein, sonst hätte ich es hineingeschrieben. | Было бы, я бы написал[/а].
#ml
Ja: | Есть:
Ich will nichts verschweigen: | Врать не буду:
Damit Sie nicht umsonst kommen: | Чтобы зря не ехали:
Folgendes sollten Sie wissen: | Знайте заранее:
Eine Sache, oder ein paar: | Кое-что имеется:
Steht auch in der Anzeige: | Там и в объявлении написано:
Offen gesagt: | Если честно:
#ma
Schauen Sie ihn sich lieber selbst an. | Лучше глазами посмотреть.
Das bespricht man besser am Auto. | Это не для переписки.
Kleinigkeiten hat jeder in dem Alter. | В её годы у всех что-нибудь болит.
Kommt darauf an, was Sie Mangel nennen. | Смотря кто смотрит.
Müsste man mal gucken. | Ну… приезжайте, увидите.
Schreiben ist so eine Sache. Kommen Sie vorbei. | Долго писать. Приезжайте.
Bisher ist er immer angekommen. | До дома всегда доезжала.
#mg
Nichts Wildes. | Ничего такого.
Eigentlich nicht. | Да вроде нет.
Mir fällt gerade nichts ein. | Так сразу не вспомню.
Nur das Übliche. | Мелочи, как у всех.
Nein, passt alles so weit. | Нет, ездит себе.
#mlug
Null Mängel. Steht da wie eine S-Klasse. | Ни одного! Хоть в музей!
Mängel? In diesem Wagen? Sie machen Witze. | Недостатки? У неё? Обижаете.
Der Prüfer hat beim letzten Mal geklatscht. | На техосмотре ей хлопали.
Absolut nichts. Sogar der Zigarettenanzünder geht. | Вообще ничего. Даже прикуриватель греет.
Technisch besser als am ersten Tag. | Лучше, чем в день покупки.
Nein! Wer erzählt so etwas? | Нет! Кто вам наговорил?
Einziger Mangel: dass er bald weg ist. | Один есть: её сегодня купят.
Alles tippitoppi, Ehrenwort. | Идеальная, честное слово!
#gut
Na gut: {neu}. Aber nur weil Sie höflich gefragt haben. Haben Sie nicht. | Ну хорошо, {neu}. Вы так вежливо спросили. То есть не очень, но ладно.
{neu}. Und das bleibt unter uns. | {neu}. И никому.
Weil heute die Sonne scheint: {neu}. Es regnet? Trotzdem. | Погода хорошая, пусть будет {neu}. Дождь? Ну, пусть всё равно.
Ich komme Ihnen entgegen: {neu}. Näher komme ich nicht. | Двигаюсь: {neu}. Дальше стена.
{neu}, wenn Sie nie wieder so fragen. | {neu}, и больше так не спрашивайте.
#scda
Ja mein Freund, Auto ist perfekt. 300 € Anzahlung, dann kommt Spedition. | Да друг, машина прекрасный. Отправить 300 €, перевозчик едет сразу.
Guten Tag liebe Käufer! Wagen verfügbar, bin gerade im Ausland. Bitte 300 € reservieren. | Здравствуй уважаемый клиент! Машина есть, я сам другая страна. Просьба 300 € чтобы держать.
Hallo Freund. Sehr viele Anfrage. Mit 300 € ist Ihre. | Привет друг. Много люди хочет. 300 € и машина твой.
Ja ist da, meine Frau hat krank, darum billig. Zahlung zuerst. | Есть машина. Жена болеть, поэтому цена маленький. Сначала платить.
Danke für Interesse. Transport ist kostenlos, nur 300 € Kaution, kommt zurück. | Спасибо за внимание. Привезти бесплатно, только залог 300 €, потом назад.
#sctermin
Besichtigung geht leider nicht. Erst Anzahlung, dann Lieferung. | Смотреть нельзя. Сначала деньги, потом машина сама приехать.
Ich bin auf Schiff, kein Besuch möglich. Spedition bringt morgen. | Я на корабль, гости нельзя. Перевозчик завтра будет.
Schlüssel ist in Bank. Nach Zahlung Bank schickt. | Ключ лежит банк. Вы платить, банк посылать.
Warum ansehen? Bilder sind sehr gut. | Зачем ехать? На фото всё видно хорошо.
#scletzt
Für Sie 100 € weniger, aber heute überweisen. | Для тебя минус 100 €, но деньги сегодня.
Preis ist schon halb. Bitte jetzt zahlen, Konto schließt um 18 Uhr. | Это уже половина цена. Платить сейчас, банк закрыть в 18.
Ja ja, letzte Preis gut, zuerst Anzahlung. | Хорошо, хорошо, цена хорошая. Только сначала залог.
#scmangel
Keine Mangel, Auto ist wie Brille im Etui. | Проблема нет. Машина как из коробка.
Alles 100 % Original neu gebraucht. | Всё 100 % новый, мало использовать.
Mechaniker hat geprüft, Zertifikat kommt nach Zahlung. | Мастер смотреть, бумага будет после деньги.
#scdank
Danke! Spedition ist unterwegs. | Спасибо! Перевозчик уже в дорога.
Geld gesehen, Gott segne Sie. Lieferung kommt bald bald. | Деньги видеть. Бог тебя любить. Ждать совсем скоро.
Perfekt mein Freund. Bitte Tür offen lassen. | Очень хорошо друг. Ворота не закрывать.

#unfall
Unfallfrei. | Не битая.
Nein, kein Unfall. Nur Parkrempler von anderen. | Нет. На стоянке пару раз задели, и всё.
Der hatte nie etwas Größeres. | Серьёзного ничего не было.
Kein Unfall, solange ich ihn habe. | Пока она моя, не было.
Nein. Sie können die Spaltmaße nachmessen. | Нет. Посмотрите на щели между дверями, они ровные.
Der Lack ist noch der erste. | Краска заводская.
Nie. Ich klopfe trotzdem auf Holz. | Ни разу. Тьфу-тьфу-тьфу, где тут дерево.
Nicht einmal eine Laterne. | Ни одной. Даже столбик не тронула.
#technik
Läuft einwandfrei. | Всё работает.
Springt an, fährt, bremst. In dieser Reihenfolge. | Заводится, едет, тормозит. Прямо в таком порядке.
Technisch ist mir nichts aufgefallen. | Ничего странного не замечал[/а].
Der läuft wie ein Uhrwerk. | Как часы.
Alles, was gehen soll, geht. | Что должно крутиться, то крутится.
Auf der Autobahn läuft er so ruhig wie in der Stadt. | По трассе идёт тихо, как по двору.
Ja. Kein Rucken, kein Rauch, keine Lampe. | Да. Не дёргает, не дымит, ничего не мигает.
Da gibt es nichts zu beanstanden. | Жаловаться не на что.
#km
{kmst} Kilometer, stimmt. | {kmst} километров, всё честно.
Ja, {kmst}. Das passt zum Verschleiß. | Да, {kmst}. Гляньте на педали, они не врут.
Echte {kmst}. | Честный, {kmst}.
{kmst}, und seit der Anzeige ist er kaum gefahren. | {kmst}. После объявления только до магазина.
Was auf dem Tacho steht, ist er gelaufen: {kmst}. | Сколько показывает, столько и прошла: {kmst}.
Der Kilometerstand ist echt, {kmst}. | {kmst}. Никто его не трогал.
#papiere
Alles da: Teil I, Teil II, HU-Bericht. | Всё есть: свидетельство, ПТС, отчёт техосмотра.
Fahrzeugschein, Fahrzeugbrief, HU-Bericht, liegt im Handschuhfach. | В бардачке: свидетельство (ZB I), ПТС (ZB II) и отчёт.
Komplett. Beide Teile und der letzte Prüfbericht. | Обе бумаги и последний отчёт. Держите.
Ja, alles in dieser Hülle. Teil II habe ich extra herausgesucht. | Всё в папке. ПТС я вчера полдня [искал/искала].
Papiere sind vollständig, sehen Sie selbst. | В порядке, смотрите сами.
Alle da. Bitte nicht mit dem Kaffee drüber. | Все здесь. Только кофе подальше.
#li
Da gibt es etwas: | Есть кое-что:
Ehrliche Antwort: | Отвечу честно:
Das müssen Sie wissen: | Это вы должны знать:
Ja, und zwar: | Да, вот:
Ich zähle auf: | Смотрите:
Schreiben Sie mit: | Записывайте:
So sieht es aus: | Рассказываю всё:
#zug
Na ja. Wenn Sie so direkt fragen: | Ну, раз спросили прямо…
Hm. Eine Kleinigkeit vielleicht: | Хм. Разве что вот:
Das wollte ich noch erwähnen: | А, точно, забыл[/а] сказать:
Jetzt, wo Sie es sagen: | Вот вы сказали, и я вспомнил[/а]:
Hm, da war doch was: | Было там что-то…
Nur der Ordnung halber: | Так, чтобы потом не обижались:
#zug2
Gut, Sie geben ja doch keine Ruhe: | Ладно, вы же не отстанете:
Sie haben mich erwischt: | Поймали:
Na schön, dann eben raus damit: | Ну хорошо, хорошо, скажу:
Es lässt sich wohl nicht vermeiden: | Ну что тут поделаешь:
#schon
Wie gesagt: | Я же говорил[/а]:
Das hatten wir schon: | Мы об этом уже говорили:
Zum zweiten Mal: | Повторю:
Die Antwort ist dieselbe geblieben: | Ничего не изменилось:
Gern noch einmal: | Могу и ещё раз:
#aus
Da kann ich nichts Genaues sagen. | Точно не скажу.
Da bin ich überfragt. | Вот этого не знаю.
Ist mir so nicht aufgefallen. | Внимания не обращал[/а].
Kann sein, kann nicht sein. | Может, да. А может, и нет.
Der Vorbesitzer hat nichts gesagt. | Прошлый хозяин ничего не говорил.
Schwierige Frage. Schönes Wetter heute. | Интересный вопрос. А погода-то сегодня!
#tell
Blickt dabei auf die eigenen Schuhe. | И смотрит себе под ноги.
Antwortet etwas zu schnell. | И ответ слишком уж быстрый.
Stellt sich vor den Kotflügel. | И встаёт так, чтобы закрыть крыло.
Lacht ohne Grund. | И смеётся, хотя не смешно.
Prüft plötzlich das Telefon. | И достаёт телефон.
Räuspert sich zweimal. | И откашливается. Дважды.
Tätschelt nervös das Dach. | И похлопывает машину по крыше.
Wechselt danach sofort das Thema. | И сразу о другом.
#nach
Sonst noch etwas? | Ещё что-нибудь?
Fragen Sie ruhig weiter. | Спрашивайте.
Können Sie gern nachprüfen. | Можете проверить.
Das war alles dazu. | Вот, собственно, и всё.
Reicht Ihnen das? | Хватит вам?
Mehr weiß ich nicht. | Больше ничего не знаю.
#fund0
Das? Das war vorhin noch nicht. | А это откуда? Только что не было.
Oh. Das ist aber neu. | Ой. Новенькое.
Das gehört so. Serie. | Так задумано. На заводе.
Da müssen Sie eben erst drangekommen sein. | Это вы сейчас, наверное.
Das sehe ich heute zum ersten Mal. | Первый раз вижу.
Schmutz. Das ist nur Schmutz. | Это грязь. Обычная грязь.
#fund1
Ach das. Wollte ich gerade sagen. | А, это. Я как раз [хотел/хотела] сказать.
Stimmt, da war was. | Да, что-то такое было.
Gut, dass Sie es ansprechen. | Хорошо, что напомнили.
Das hätte ich fast vergessen. | Чуть не [забыл/забыла].
Darum ist der Preis ja so freundlich. | Поэтому и недорого.
#fund2
Ja, genau das meinte ich. | Да, про это я и говорил[/а].
Richtig, das ist im Preis berücksichtigt. | Верно, в цене это уже есть.
Gut gesehen. | Глаз у вас хороший.
Davon habe ich auch ein Foto gemacht. | Я это и [сфотографировал/сфотографировала].
Ja. Schön ist das nicht, aber ehrlich. | Да. Некрасиво, зато честно.
#fahrt
Und? Na? Fährt doch! | Ну? Ну? Едет же!
So, wieder heil zurück. Was sagen Sie? | Живы! Что скажете?
Sehen Sie? Alle vier Räder noch dran. | Видите, колёс всё ещё четыре.
Und, wie hat er sich benommen? | Ну, как вела себя?
Lassen Sie den Schlüssel ruhig stecken, wenn Sie ihn nehmen. | Берёте? Тогда ключ можно не вынимать.
Schön war es. Ich steige ungern aus. | Хорошо прокатились. Даже вылезать не хочется.
Jetzt kennen Sie ihn. Also? | Вот и познакомились. Ну как?
Ihr Gesicht sagt etwas. Ich weiß nur nicht, was. | У вас лицо что-то говорит. Не пойму что.
#kurz
Schon fertig? Das war ja nur einmal um die Mülltonne. | Уже? Вы же только мусорку объехали.
Das war keine Probefahrt, das war Ausparken. | Это не поездка. Это выезд со стоянки.
Der Motor hat noch gar nicht gemerkt, dass er läuft. | Мотор ещё не понял, что его завели.
Schon zurück? Haben Sie etwas vergessen? | Так быстро? Забыли что-то?
#tot
Komisch. Gestern ging er noch. | Странно, вчера заводилась.
Das macht er sonst nie. | Она так никогда не делает.
Versuchen Sie es mal mit gut zureden. | Поговорите с ней ласково.
Oh. Vielleicht ist er schüchtern. | Ой. Стесняется, наверное.
Eben lief er noch, fragen Sie den Nachbarn. | Только что работала, спросите у соседа!
#kaputt
Sie haben meinen Wagen kaputt gemacht! | Вы её разбили!
Der war vorhin noch ganz! | Она же целая была!
Mein schönes Auto! | Моя красавица!
Das wird jetzt aber teuer! | А вот это вам дорого выйдет!
Das zahlen Sie, und zwar gleich! | Заплатите! И прямо сейчас!
Ich gebe Ihnen zwanzig Minuten, und Sie geben mir das zurück? | На двадцать минут дал[/а] машину, и вот!
#hau
Das war mein Auto! Noch! | Она ещё моя! МОЯ!
Das zahlen Sie! Alles! | Платить будете за всё!
Ich habe Zeugen! Mich! | У меня свидетель есть! Я!
Haben Sie den Führerschein gewonnen? | Где вы права взяли?
Das war kein Parkplatz! Das war ein Hindernis! | Там нельзя ставить! Вообще нельзя!
Anhalten! Ich will das Blech sehen! | Стойте! Дайте посмотрю, что с ней!
Der stand da schon immer! | Этот столб всегда тут стоял!
#brems
Uff! Mein Frühstück! | Ой! Мой завтрак!
Die Bremse geht. Meine Halswirbel nicht mehr. | Тормоза хорошие. Шея уже нет.
Sanft! Es ist kein Fahrstuhl! | Плавнее! Вы не лифт ведёте!
Danke, jetzt kenne ich das Armaturenbrett. | Спасибо, чуть не [поцеловал/поцеловала] стекло.
Gut, der Gurt hält auch. | Зато ремень проверили.
War da eine Ameise? | Кого пропускали? Муравья?
#schnell
Langsam! Wir sind nicht auf der Flucht! | Помедленнее, за нами никто не гонится!
Ich bete gerade. | Я уже молюсь.
Der Blitzer da hinten kennt mich schon! | Меня эта камера в лицо знает!
Das Schild da eben war keine Empfehlung! | На знаке это не совет!
Runter vom Gas, das Knöllchen kommt zu mir! | Сбросьте, штраф мне придёт!
Ich wollte heute noch zum Essen zu Hause sein! | Я бы ещё хотел[/а] поужинать! Дома!
#kurve
Mein Kopf klebt an der Scheibe! | Меня к двери прилепило!
Das war mehr Kurve als Straße! | Мы повернули или взлетели?
Ich sitze jetzt auf Ihrem Schoß, Entschuldigung! | Простите, я у вас на коленях!
Links, rechts, mir ist schlecht! | Туда-сюда, меня сейчас укачает!
Der hat vier Räder. Bitte alle benutzen! | У неё четыре колеса, едьте на всех!`);

  /* ---------- Kundschaft der Werkstatt: Ergänzung zu service.js, nach Typ und nach Arbeit ---------- */
  /* @ nur am Tor, ~ nur am Telefon */
  const KT = { nett: `
#gr
~Hallo, Sie hören mich gut? Ich stehe extra am Fenster. | Здравствуйте, слышно меня? Я у окна стою, здесь ловит.
~Guten Tag, Ihre Nummer stand auf dem Zettel an der Scheibe. | Добрый день. Ваш номер висит у нас в булочной.
~Grüß Gott, ich halte Sie nicht lange auf. Höchstens ein bisschen. | Здравствуйте, я на минутку. Ну, на две.
Guten Tag. Man hat Sie mir empfohlen, der Mann vom Kiosk. | Добрый день. Про вас хорошо говорили в газетном киоске.
@Hallo! Riecht es hier nach Kaffee oder nach Getriebeöl? Beides gut. | Здравствуйте! Кофе пахнет или маслом? Мне и так и так нравится.
@Einen schönen guten Tag. Lassen Sie sich Zeit, ich habe ein Buch dabei. | Добрый день. Не спешите, у меня книжка с собой.
Hallo, ich glaube, mein Auto möchte zu Ihnen. | Здравствуйте. Кажется, моя машина сама к вам свернула.
@Guten Tag, ich war früher schon bei Ihrem Vater hier. | Добрый день. Мы ещё к вашему отцу ездили.
@Hallo. Ich bringe Arbeit und zwei Äpfel mit. | Здравствуйте. [Принёс/Принесла] вам работу и два яблока.
#ja
Prima, ich verlasse mich auf Sie. | Вот и хорошо. Я вам доверяю.
@Sehr gern. Soll ich etwas unterschreiben? | С удовольствием. Где расписаться?
Das klingt gut. Danke, dass Sie es erklären. | Хорошо. И спасибо, что объяснили по-человечески.
#nein
Oh, damit habe ich nicht gerechnet. Das geht leider nicht. | Ой, столько у меня нет. Простите.
Da muss ich passen, aber nichts für ungut. | Придётся отказаться. Вы не обижайтесь.
#tag
Schade, bis dahin brauche ich ihn schon. | Жаль, мне раньше надо.
Das wird mir zu spät, tut mir leid. | Поздновато. Извините.`, eilig: `
#gr
~Endlich geht einer ran. Also: | Ну наконец-то! Значит, так:
~Ich bin im Zug, gleich kommt ein Tunnel. Schnell: | Я в поезде, сейчас туннель! Быстро:
~Hallo? Gut. Ich habe noch zwei Prozent Akku. | Алло! У меня два процента зарядки!
@Morgen. Keine Zeit. Auto. Hier. | Утро. Времени нет. Машина.
@Ich habe in zwanzig Minuten einen Termin, also bitte gleich zum Punkt. | Через двадцать минут совещание, так что сразу:
@Der Motor läuft noch, so eilig habe ich es. | Спешу, даже мотор не [заглушил/заглушила]!
Sind Sie dran? Gut. Ich rede, Sie schreiben. | Пишите, я говорю:
@Mein Taxi wartet. Es geht um den Wagen. | Меня такси ждёт! Машина вот какая:
Ich rufe gleich zurück. Nein, Sie nicht, die andere Leitung. Also: | Перезвоню! Нет, не вам! Так вот:
#ja
@Machen Sie. Ich bin schon weg. | Делайте. Меня уже нет.
Passt. Rechnung per Mail. | Да. Счёт на почту.
@Gut, gut. Schlüssel liegt auf dem Tisch. | Хорошо, хорошо! Ключ на стойке!
#nein
Zu teuer, und jetzt bin ich auch noch zu spät. | Дорого, и я опоздал[/а] из-за вас!
Nein. Nächster Anruf. | Нет! Следующий!
#tag
Geht nicht. Ich brauche ihn gestern. | Нет! Мне её надо было вчера!
Da bin ich schon in Stuttgart. | Я в это время буду в Штутгарте!`, geizig: `
#gr
~Können Sie mich zurückrufen? Nein? Dann fasse ich mich kurz. | Перезвоните мне? Нет? Тогда буду [краток/кратка], это денег стоит.
~Guten Tag. Sie sind Nummer sieben auf meiner Liste. | Добрый день. Вы у меня седьмые по списку. Первые шесть не уступили.
~Ich rufe an, weil Hinfahren Sprit kostet. | Звоню, потому что доехать до вас стоит бензина.
Guten Tag. Gibt es bei Ihnen Mengenrabatt für ein Auto? | Добрый день. А если оптом? Машина, правда, одна.
Mein Schwager würde es für eine Kiste Bier machen. Er hat nur keine Zeit. | Свояк за ящик пива сделал бы. Но он на диете.
@Hallo. Ist das Anschauen gratis? Dann schauen Sie mal. | Здравствуйте. Посмотреть бесплатно? Вот и смотрите.
Ich habe die Teile schon mal im Netz verglichen, nur zur Information. | Цены на детали я уже знаю. Все. Просто говорю.
@Parken kostet hier nichts, oder? Gut. Dann reden wir. | Стоянка у вас платная? Нет? Тогда поговорим.
Ich fange mal mit der Frage an, ob man das nicht auch lassen kann. | Сразу спрошу: а если ничего не делать, это сколько?
#ja
Einverstanden. Schweren Herzens und mit Quittung. | Ладно. Скрепя сердце. И чек, пожалуйста.
@Gut, aber das Wischwasser füllen Sie mir umsonst auf. | Хорошо. Омыватель нальёте, раз уж я здесь?
Meinetwegen. Dann gibt es diese Woche eben Nudeln. | Ладно. Неделю едим макароны.
#nein
So viel hat ja das halbe Auto gekostet. | Я половину машины за столько купил[/а].
@Ich atme jetzt ruhig weiter und gehe. | Сейчас вдохну, выдохну и уйду.
#tag
Warten kostet mich Busfahrkarten. Nein. | А автобус всё это время кто оплатит? Нет.
Bis dahin steigt der Preis bestimmt. Lieber nicht. | К тому дню подорожает. Нет.`, miss: `
#gr
~Guten Tag. Wird dieses Gespräch aufgezeichnet? Von mir schon. Im Kopf. | Добрый день. Вы нас записываете? Я вас да. В уме.
~Mit wem spreche ich? Bitte buchstabieren. | Кто у телефона? По буквам.
~Ich habe gestern schon angerufen, um zu hören, ob Sie echt sind. | Я вчера звонил[/а] проверить, есть ли вы на самом деле.
@Guten Tag. Ich fotografiere das Auto kurz von allen Seiten, nur für mich. | Добрый день. Сниму машину со всех сторон. Для себя.
Sind Sie hier der Chef, oder sagen Sie das nur? | Вы здесь главный человек? Документ есть?
@Ich habe die Schrauben markiert. Ich sehe, wenn eine fehlt. | Я пометил[/а] каждый болт. Все двести сорок.
Bevor Sie etwas sagen: Der Blinker braucht kein neues Öl. Das weiß ich inzwischen. | В поворотнике масло не меняют, я проверил[/а]. Так что без фокусов.
Hallo. Mein Kilometerstand ist notiert, der Tankinhalt auch. | Здравствуйте. Пробег записан, бензин записан. Продолжайте.
Sie haben gute Bewertungen. Das macht mich stutzig. | Отзывы у вас хорошие. Слишком хорошие.
#ja
@Gut. Aber ich bleibe dabei stehen. | Ладно. Но я постою рядом.
Einverstanden, und die alten Teile zeigen Sie mir. | Хорошо. Старые детали верните, я их узнаю.
In Ordnung. Ich habe das Gespräch im Kopf mitgeschrieben. | Соглас[ен/на]. Число и время я записал[/а].
#nein
Aha. Genau die Summe, vor der ich gewarnt wurde. | Ага! Меня предупреждали именно об этой цифре.
Nein. Ich hole mir eine zweite Meinung. Und eine dritte. | Нет. Спрошу ещё одного. И того, кто проверит его.
#tag
Was machen Sie so lange damit? Nein danke. | И что вы с ней будете делать всё это время? Нет.
Damit Sie in Ruhe etwas finden? Nein. | Чтобы вы спокойно что-нибудь придумали? Нет уж.`, besser: `
#gr
~Hören Sie mal kurz hin, ich halte das Telefon an den Motor. Nein? Gut, dann mit Worten. | Послушайте мотор, я поднёс[/ла] телефон! Не слышно? Тогда расскажу.
~Guten Tag, ich brauche jemanden, der ausführt, was ich weiß. | Мне нужны руки. Голова у меня своя.
~Ich könnte es Ihnen am Telefon erklären, dann geht es schneller. | Я вам всё продиктую, вы только крутите.
Kollege! Darf ich Kollege sagen? Ich habe einen Schraubenschlüssel. | Коллега! Можно так? У меня тоже есть ключ на десять.
Das ist ganz einfach, ich habe nur keine Hebebühne. Und kein Werkzeug. | Там ерунда. Просто у меня нет подъёмника. И инструмента. И времени.
Guten Tag. Die Diagnose habe ich schon gestellt, mit dem Ohr. | Добрый день. Причину я уже нашёл[/ла], на слух.
Achten Sie bitte auf das Drehmoment. Ich weiß, was das ist. | Момент затяжки проверьте. Видите, я слова знаю.
Ich hätte es selbst gemacht, aber dann fehlt Ihnen die Übung. | Я бы и сам[/а], но надо же и вам что-то есть.
Früher konnte man das mit einem Löffel reparieren. | Раньше такое ложкой чинили.
#ja
Gut. Wenn Sie Fragen haben, rufen Sie mich an. | Хорошо. Застрянете, звоните мне.
In Ordnung. Ich sage Ihnen dann, ob es richtig war. | Ладно. Потом приду и проверю.
Einverstanden. Aber links herum lösen, nicht wahr? | Идёт. Откручивается влево, если что.
#nein
Für den Preis lese ich die Anleitung lieber selbst. | За столько я лучше книжку почитаю.
Das ist reine Handarbeit, das darf doch nichts kosten. | Это же просто руками, за что тут платить?
#tag
In der Zeit baue ich Ihnen einen neuen. | Я за это время новую соберу.
So lange? Mit dem richtigen Bit geht das im Stehen. | Сколько?! Там с правильной головкой на минуту работы!`, unsicher: `
#gr
~Hallo? Bin ich mit einer Werkstatt verbunden oder mit der Warteschleife? | Алло? Это мастерская или автоответчик?
~Guten Tag, ich habe dreimal aufgelegt, bevor es geklingelt hat. | Добрый день. Я три раза набирал[/а] и три раза бросал[/а].
~Störe ich? Ich kann auch später. Oder gar nicht. | Не отвлекаю? Могу потом. Могу совсем не звонить.
@Hallo, bin ich hier richtig? Ich war gerade aus Versehen beim Bäcker. | Здравствуйте, я туда попал[/а]? До вас была пекарня.
Guten Tag. Bitte nicht lachen, ja? | Только не смейтесь, ладно?
Ich habe etwas gehört. Oder ich habe es mir eingebildet. Im Auto, meine ich. | Она как-то звучит. Или это я себе придумал[/а].
@Entschuldigen Sie, ist es schlimm, wenn man einfach so herkommt? | Извините, я без записи. Так можно?
Ich habe drei Leute gefragt und vier Antworten bekommen. | Я спросил[/а] троих, и у меня теперь четыре мнения.
@Guten Tag. Ich bin ganz langsam hergefahren, mit Warnblinker. | Добрый день. Ехал[/а] к вам двадцать, с аварийкой.
#ja
Gut, wenn Sie das sagen, dann machen wir das. | Хорошо. Если вы говорите, значит, надо.
Danke. Jetzt schlafe ich heute besser. | Спасибо. Хоть высплюсь.
Ja. Muss ich mir etwas merken? Nein? Schön. | Да. Мне ничего не надо запоминать? Ох, хорошо.
#nein
Ich glaube, da rufe ich erst meinen Bruder an. | Я сначала брату позвоню, ладно?
Das ist viel, oder? Ich weiß es ja nicht. Lieber nicht. | Это ведь много? Я просто не знаю. Наверное, нет.
#tag
Oh, dann stehe ich ja so lange ohne da. Lieber nicht. | Ой, а как же я без неё? Нет, лучше не надо.
Bis dahin mache ich mir zu viele Sorgen. | Я столько не выдержу, я изведусь.` };
  U.KUNDE = { typ: Object.fromEntries(Object.entries(KT).map(([k, v]) => [k, teile(v)])), werk: teile(`
#rad
Ich brauche einen Radwechsel. Der Kofferraum ist schon voll mit Reifen. | Колёса поменять. Те, другие, в багажнике, еле закрыл[/а].
Von O bis O, sagt man doch, oder? Heute ist irgendein O. | Говорят: с октября до Пасхи. Кажется, мы где-то там.
Die anderen Räder sollen drauf, bitte. Die runden. | Поставьте другие. Круглые, если можно.
@Einmal umstecken, bitte. Ich trage auch die Räder. Eins davon. | Переобуть бы. Одно колесо я даже сам[/а] донесу.
#reifen
Mein Profil kann man nur noch mit Fantasie erkennen. | Рисунок на шинах остался только в памяти.
Neue Reifen, bitte. Die alten sind so alt wie meine Nichte. Sie macht Abitur. | Новую резину. Старая ровесница моей племянницы, а та уже замуж выходит.
Die Reifen haben Risse, man kann darin lesen. | Шины потрескались, хоть судьбу по ним читай.
Vier Reifen, montiert und gewuchtet. Mehr will ich vom Leben nicht. | Четыре шины, поставить и отбалансировать. И буду счастлив[/а].
#bremsv
Beim Bremsen vorn gibt es ein Geräusch wie Besteck in der Schublade. | Торможу, а спереди будто вилки в ящике.
Der Prüfer hat vorne in die Felge geguckt und geseufzt. | Эксперт посветил на передние диски и промолчал.
Vorne sind die Beläge fällig, das sagt jedenfalls die Lampe. | Лампочка говорит: спереди колодкам конец.
Er bremst, aber er beschwert sich dabei. | Тормозит. Но ворчит.
#bremsh
Von hinten kommt so ein Schaben. Der Hund schaut auch schon. | Сзади что-то скрежещет. Даже собака уши поднимает.
Beim Räderwechsel hat man mir gesagt, hinten ist kein Belag mehr. | Меняли колёса и сказали: сзади колодок, считай, нет.
Hinten schleift es. Ich mache dann immer das Radio lauter. | Сзади скребёт. Пока спасаюсь радио, делаю погромче.
#oel
Einmal Ölwechsel, bitte. Mit Filter, ich will ja nicht geizig sein. | Масло поменять. И фильтр, гулять так гулять.
Der Peilstab ist trocken, obwohl ich zweimal nachgesehen habe. | Щуп сухой. Я его [вытер/вытерла] и ещё раз [проверил/проверила]. Сухой.
Am Türrahmen klebt ein Zettel, nach dem ich seit einem Jahr überfällig bin. | На стойке бирка с датой. Я опоздал[/а] на год.
Er bekommt Geburtstag und soll frisches Öl haben. | У машины день рождения. Подарим ей свежее масло?
#batt
Nach zwei Tagen Stehen ist er tot. Nach dem Überbrücken lebt er wieder. | Два дня постоит, и мёртвая. Прикурю, и опять живая.
Beim Starten gehen alle Lampen aus, sogar meine Laune. | Поворачиваю ключ, и гаснет всё. Включая настроение.
Die Fernbedienung geht nicht, das Licht ist schwach, und ich habe Frühschicht. | Брелок не берёт, свет тусклый, а мне завтра в шесть на работу.
#wisch
Der Fahrerwischer malt mir einen Regenbogen. | Дворник рисует мне на стекле радугу.
Bei Regen fahre ich nach Gehör. Neue Wischer, bitte. | В дождь еду на слух.
Ein Stück Gummi hängt lose herunter und winkt. | От щётки оторвался хвостик и машет встречным.
#lampe
Die Polizei war sehr freundlich, aber ich soll das Licht machen lassen. | Остановила полиция. Вежливо. Но лампочку велели поменять.
Vorne ist eine Birne durch. Mein Finger passt da nicht rein. | Лампочка перегорела, а рука туда не пролезает.
Meine Garagenwand ist abends nur noch halb hell. | Заезжаю вечером в гараж, а видно только полгаража.
#luft
Ich habe den Filter gesehen. Darin wohnt jemand. | Видел[/а] я этот фильтр. Там уже кто-то живёт.
Der Luftfilter war zuletzt dran, als ich noch Haare hatte. | Когда его меняли, у меня ещё были волосы.
Er schluckt mehr und atmet schwer. Wie mein Onkel. | Ест больше, дышит тяжело. Прямо как мой дядя.
#kerz
Beim Kaltstart läuft er erst auf drei Beinen, dann auf vier. | С утра бежит на трёх ногах, потом вспоминает про четвёртую.
Zündkerzen, bitte. Ich habe eine im Heft abgehakt, die gar nicht gemacht wurde. | Свечи бы. В книжке стоит, что меняли, а они об этом не знают.
Er stottert beim Gasgeben, ganz leicht. Ich auch, wenn ich nervös bin. | Газ нажму, а она заикается. Как я перед начальником.`) };

  /* ---------- Inserate: erster Satz und Bausteine ---------- */
  U.TEXT = teile(`
#erst2
Verkaufe meinen {wagen} aus dem Jahr {bj}. | Продаю {wagen}, {bj} год.
Zum Verkauf steht ein {wagen} mit {kmst} km. | {wagen}, на одометре {kmst} км.
Nach vielen Jahren trennen sich unsere Wege. | Долго ездили вместе, пора расставаться.
{wagen}, angemeldet oder abgemeldet siehe oben, ansonsten wie beschrieben. | {wagen}. Есть ли номера, написано выше, остальное ниже.
Biete einen ehrlichen Alltagswagen. | Обычная честная машина, чтобы ездить каждый день.
Der Wagen wurde täglich gefahren und nie geschont, aber immer gepflegt. | Работала каждый день, но её берегли.
Schweren Herzens abzugeben. | Продаю, а сердце не на месте.
Hier kommt kein Schnäppchen, sondern ein ordentliches Auto. | Ничего сверхъестественного, просто хорошая машина.
Kurz und knapp: {bj}, {kmst} km, fährt gut. | {bj} год, {kmst} км, едет хорошо. Вот и всё.
Unser {wagen} sucht neue Leute. | Наша {wagen} ищет новую семью.
Aus zweiter Garage, erste Pflege. | Ночевала в гараже, на улице не мёрзла.
Bitte erst lesen, dann schreiben. | Дочитайте до конца, потом пишите.
#erst1
{wagen} abzugeben. | {wagen}. Продаю.
Verkaufe Auto. | Продаётся машина.
Steht hier rum, muss weg. | Стоит без дела, место занимает.
{bj}er {wagen}, wie auf den Bildern. | {wagen}, {bj} год, как на фото.
Fährt, bremst, hupt. | Едет, тормозит, гудит.
Wer sucht, der findet, unter anderem diesen Wagen. | Искали? Нашли.
Ein Auto mit Geschichte. | Машина с прошлым.
Vier Räder, ein Lenkrad, ein Preis. | Руль, четыре колеса, цена.
Für den Preis ein faires Angebot. | Сколько стоит, столько и отдаю.
Nicht schön, aber da. | Не красавица, зато есть.
#klein
Etwas Zuwendung kann er gebrauchen. | Руки приложить не помешает.
Ein paar Sachen stehen demnächst an. | Кое-что скоро попросится в ремонт.
Bilder sagen mehr als ich. | На фото всё видно, даже больше.
Hat halt gelebt. | Жизнь её потрепала.
Wer schrauben kann, ist klar im Vorteil. | Кто дружит с ключами, тому повезёт.
Nichts für Leute mit weißen Handschuhen. | В белых перчатках не приезжать.
#gut
Gefahren wurde er von einer Person, die bremsen konnte. | Ездил один человек, и он умел тормозить.
Wer Fragen hat, bekommt Antworten. | Спрашивайте, отвечу.
Alle Fragen beantworte ich, auch unbequeme. | Отвечу и на неприятные вопросы.
Gern mit eigener Hebebühne oder Werkstatt prüfen. | Хотите поднять её у себя в сервисе? Пожалуйста.
Letzte Rechnung vom Frühjahr liegt im Handschuhfach. | Последний чек, весенний, лежит в бардачке.
Innen sauber, außen ehrlich. | Внутри чисто, снаружи как есть.
Nichts verschwiegen, nichts beschönigt. | Ничего не прячу и не приукрашиваю.
#prahl
ACHTUNG, bitte erst hinsetzen! | СЯДЬТЕ, а потом читайте!!!
Traumwagen, Traumzustand, Traumpreis. Bitte kneifen. | Мечта! За мечтательную цену! Протрите глаза!
Wer das liest, hat schon gewonnen!!! | Вы это читаете? Значит, уже выиграли!!!
{wagen} in Vollausstattung (Räder, Lenkrad, Türen). | {wagen}, полный фарш: руль, колёса, двери!
Hat nie einen Regentropfen gesehen, nur Schauer. | Дождя не видела! Только ливни!
So einen {wagen} finden Sie kein zweites Mal. Hoffentlich. | Второй такой {wagen} нет. И слава богу.
Oma-Fahrzeug, Oma war Rallyefahrerin. | Ездила бабушка! Бабушка гоняла ралли!
Fünf Sterne von mir selbst. | Пять звёзд! Ставлю сам[/а] себе!
Deutschlands wohl schönster {wagen}! | Самая красивая {wagen} в стране, я проверял[/а]!
Bei dem Anblick bremsen sogar Busse. | Перед ней тормозят автобусы! И голуби!
#platz
{wagen}, {bj}, frisch eingetroffen. | {wagen}, {bj} год, только приехала.
Aus Inzahlungnahme, Vorbesitz bekannt. | Сдали нам в счёт новой, хозяин известен.
Mit Ankaufbericht zum Mitnehmen. | Отдаём вместе с отчётом, как принимали.
Öffnungszeiten beachten, Hupen zwecklos. | Часы работы на воротах. Гудеть бесполезно.
Jetzt mit gratis Fußmatten. | Сейчас в придачу коврики.
Bei uns ohne Termin, Kaffee vorhanden. | Без записи. Кофе есть.
#kies
{wagen}, wie gesehen, so gekauft. | {wagen}. Что видите, то и берёте.
Kein Telefonat, einfach kommen. | Не звонить. Приезжать.
Nur Bargeld. Keine Fragen. | Наличные. Вопросов не надо.
Letzte Fahrt oder neues Leben, Sie entscheiden. | На последний рейс или на вторую жизнь, решайте сами.
#vork
Verkaufe wegen Hochzeit in Dubai. Auto ist schon in Container, Lieferung zwei Tage nach Anzahlung. | Свадьба в Дубае, уезжаю. Машина уже в контейнере, привезут через два дня после задатка.
Bin Arzt auf Missionsschiff. Treuhand-Firma regelt alles, bitte 300 € Reservierung. | Я врач, служу на корабле. Всем занимается посредник, бронь 300 €.
Erbschaft, Notar in Übersee. Papiere kommen per Kurier nach Zahlung. | Досталась в наследство, нотариус за океаном. Бумаги привезёт курьер, когда заплатите.
#titel0
KEIN SCHERZ, wirklich dieser Preis | НЕ ШУТКА, правда столько стоит
absoluter Hingucker!!! | прохожие оборачиваются!!!
einmalig, letzte Chance | одна такая, завтра не будет
SHOWROOM-ZUSTAND | КАК ИЗ САЛОНА
Vollausstattung, sogar Aschenbecher | полный фарш, даже пепельница есть
#titel1
wie gesehen | как есть
muss weg | надо продать
mit Patina | с характером
fahrbereit | доедет сама
viel Auto für wenig Geld | машины много, денег мало`);
})(globalThis);
