/* Mehr Worte für die Menschen aus leute.js: erste Antwort im Chat (da), Einladung (tm), Begrüßung (gr) und was sonst zu Charakteren gehört.
   Zeilen wie dort: deutsch | russisch. {wagen}, {kmst} und {bj} kommen aus dem Inserat. Welche Zeile dran ist, regelt rede() in markt.js: erst wenn alle dran waren, wiederholt sich eine. */
(function (G) {
  const K = G.KFZ, U = K.Leute, A = U.ART, Z = (s) => s.trim().split('\n').map((l) => { const [de, ru] = l.split('|').map((x) => x.trim()); return { de, ru }; });
  const teile = (T) => { const S = {}; let k = null; for (const l of T.trim().split('\n')) { const m = /^\s*#(\w+)\s*$/.exec(l); if (m) S[(k = m[1])] = ''; else S[k] += l + '\n'; } return Object.fromEntries(Object.entries(S).map(([q, v]) => [q, Z(v)])); };
  const mehr = (id, T) => { for (const [q, L] of Object.entries(teile(T))) (A[id][q] ||= []).push(...L); };

  mehr('rentner', `
#da
Sehr geehrte Damen und Herren, der Wagen ist noch verfügbar. Mit freundlichen Grüßen. | Уважаемые дамы и господа, автомобиль ещё в продаже. С уважением.
Jawohl. Er steht in der Garage, Stellplatz 4, Fahrtrichtung Ausgang. | Так точно. Стоит в гараже, место 4, носом к выезду.
Ihre Nachricht habe ich um 14:07 Uhr erhalten. Ja, er ist noch da. | Ваше сообщение получено в 14:07. Да, машина ещё здесь.
Er ist noch da. Bitte schreiben Sie in ganzen Sätzen, dann antworte ich auch so. | Ещё здесь. Пишите полными предложениями, и я отвечу так же.
Noch da. Mein Enkel hat mir gezeigt, wie man hier antwortet. | Ещё здесь. Внук показал мне, как тут отвечать.
Verfügbar, ja. Ich habe bisher vier Interessenten abgelehnt, zwei wegen der Rechtschreibung. | В продаже, да. Четверым я уже отказал[/а], двоим из-за орфографии.
#tm
Donnerstag, 10 Uhr. Um 9:55 Uhr mache ich das Hoftor auf. | Четверг, 10 часов. В 9:55 я открою ворота.
Kommen Sie gern. Bringen Sie Führerschein, Ausweis und Zeit mit. | Приезжайте. Возьмите права, паспорт и запас времени.
Einverstanden. Bitte nicht zwischen zwölf und eins, da wird gegessen. | Хорошо. Только не с двенадцати до часу, это обед.
Ich habe den Termin mit Bleistift eingetragen. Bei Ankunft wird er mit Tinte bestätigt. | Встреча записана карандашом. По прибытии обведу чернилами.
#gr
So, Sie sind das. Ich habe mir Ihre Nachricht ausgedruckt. | Так вот вы кто. Я распечатал[/а] ваше сообщение.
Da ist er, der {wagen}. Erstzulassung {bj}, seitdem steht er immer mit der Schnauze nach Osten. | Вот она, {wagen}. Регистрация {bj} года, с тех пор всегда стоит носом на восток.
Guten Tag. Reifendruck heute früh gemessen, viermal, steht hier. | Добрый день. Давление в шинах измерено утром, четырежды, вот запись.
Bitte stellen Sie sich nicht auf den Rasen. So. Jetzt können wir. | Пожалуйста, не вставайте на газон. Так. Теперь можно.
Meine Frau hat Kaffee gemacht. Den gibt es aber erst nach dem Unterboden. | Дома сварили кофе. Но он будет после осмотра днища.
{kmst} Kilometer. Ich kenne die meisten davon persönlich. | {kmst} километров. Почти каждый я помню лично.
Den Lappen auf der Haube nehme ich selbst weg, vielen Dank. | Тряпку с капота я уберу сам[/а], благодарю.
#pr
Das steht in Spalte sechs. | Это у меня в шестой графе.
Eine berechtigte Frage. | Вопрос по существу.
Ich setze dafür kurz die Lesebrille auf. | Для этого надену очки.
#letzt
Diese Frage überhöre ich. Einmal. | Будем считать, что этого вопроса не было. На первый раз.
Was letzte Preis, was letzte Grammatik. | Какая последняя цена, вы ещё даже не поздоровались.
Der Preis ist mit Schreibmaschine geschrieben. Da ändert man nichts mehr. | Цена напечатана на машинке. Там уже не исправишь.
#nein
Dafür habe ich allein in Politur mehr ausgegeben. | Я только на полироль потратил[/а] больше.
Ich habe 1968 schon einmal schlecht verkauft. Das passiert nicht wieder. | Однажды, в 1968 году, я уже продешевил[/а]. Больше не повторится.
#ja
Handschlag. Aber einen ordentlichen. | По рукам. Только жмите как следует.
In Ordnung. Ich hole den Stempel. | Хорошо. Несу печать.
#tschau
Und bitte warmfahren. Zehn Minuten. Ich höre das bis hierher. | И мотор прогревайте на ходу, без лишних оборотов. Десять минут. Я отсюда услышу.
Auf Wiedersehen. Den Parkplatz lasse ich noch eine Woche frei, falls er zurückwill. | До свидания. Место ещё неделю не занимаю, вдруг она захочет назад.
#fa
An dieser Kreuzung habe ich 1983 den Vorfahrtfehler eines Beamten dokumentiert. | На этом перекрёстке в 1983 году я задокументировал[/а] нарушение одного чиновника.
Spiegel, Schulterblick, Blinker. In dieser Reihenfolge. | Зеркало, взгляд через плечо, поворотник. В таком порядке.`);
  mehr('familie', `
#da
Ja noch da sorry tippe mit einer Hand | Да ещё есть извините пишу одной рукой
Ist noch da! Antworte später genauer, hier brennen gerade die Fischstäbchen. | Ещё есть! Подробнее отвечу позже, у нас горят рыбные палочки.
hhhhhjk. Entschuldigung, das war der Kleine. Ja, noch zu haben. | ыыыылдж. Извините, это малыш. Да, продаётся.
Ja! Ist er noch! Können Sie heute? Morgen haben wir Laternenumzug. | Да! Ещё есть! Сегодня можете? Завтра у нас детский праздник.
Noch da. Die Kindersitze sind schon draußen, die Krümel nicht. | Ещё здесь. Детские кресла уже вынули, а крошки ещё нет.
Ja, er steht noch in der Einfahrt, hinter dem Bobbycar. | Да, стоит на въезде, за детской машинкой.
#tm
Zwischen Turnen und Zahnarzt, also 15:40 bis 15:52 Uhr. | Между гимнастикой и зубным, то есть с 15:40 до 15:52.
Kommen Sie einfach, irgendwer ist immer zu Hause. Leider. | Просто приезжайте, дома всегда кто-то есть. К сожалению.
Ja, bitte. Nicht klingeln, klopfen! Mittagsschlaf. | Да, пожалуйста. Не звоните, стучите! Тихий час.
Passt. Wenn ein Kind aufmacht, lassen Sie sich nichts verkaufen. | Договорились. Если откроет ребёнок, ничего у него не покупайте.
#gr
Sind Sie der Klavierlehrer? Ach, das Auto! Kommen Sie, kommen Sie. | Вы учитель музыки? А, машина! Проходите, проходите.
Achtung, Roller! So. Hallo. Da steht der {wagen}. | Осторожно, самокат! Так. Здравствуйте. Вот {wagen}.
Ich habe ihn gesaugt. Fast überall. Unter den Sitz bitte nicht schauen. | Я пропылесосил[/а]. Почти везде. Под сиденье не заглядывайте.
Oh gut, ein erwachsener Mensch. Reden Sie einfach, ich höre zu. | О, взрослый человек. Говорите что угодно, я слушаю.
Moment, ich habe hier noch einen Schuh. Nicht meiner. Guten Tag! | Минуту, у меня тут ботинок. Не мой. Добрый день!
Wir haben noch elf Minuten Fernsehen. Also elf Minuten Ruhe. | Мультик идёт ещё одиннадцать минут. То есть у нас одиннадцать минут тишины.
Schnell, bevor die da drinnen merken, dass ich draußen bin. | Быстрее, пока внутри не заметили, что я снаружи.
#pr
Nein, es gibt jetzt kein Eis! Nicht Sie. | Нет, мороженого сейчас не будет! Это не вам.
Sekunde, ich zähle nur durch. Drei. Alle da. | Секунду, пересчитаю. Трое. Все на месте.
Ich habe seit 2019 nicht geschlafen, aber: | Я не сплю с 2019 года, но:
#letzt
Zahlen kann ich gerade nicht, ich zähle Kinder. | Мне не до цен, я детей пересчитываю.
Haben Sie auch so kurze Sätze von Ihren Kindern gelernt? | Такими короткими фразами вы у своих детей научились говорить?
Mama, wer ist das? Niemand, Schatz, der will nur handeln. | «Кто там?» Никто, солнышко, просто торгуются.
#nein
Wissen Sie, was Winterschuhe kosten? Mal drei? | Знаете, сколько стоят зимние ботинки? На троих?
Nein, und ich habe das Neinsagen heute schon sehr geübt. | Нет, и говорить «нет» я сегодня уже натренировал[ся/ась].
#ja
Verkauft! Darf ich mich kurz hinsetzen? | Продано! Можно я на минуту присяду?
Gut. Unterschreiben Sie da, wo kein Buntstift ist. | Хорошо. Подпишите там, где дети ещё не разрисовали.
#tschau
Tschüss! Falls es im Lüfter rasselt: Das ist eine Perle. | Пока! Если в печке гремит, это бусинка.
Winkt mal alle! Ja, ihr auch. Auch du, Leon. | Помашите все! Да, вы тоже. И ты, Леон.
#fa
Wir haben hier mal wegen einer Socke angehalten. Es war ein sehr langer Tag. | Однажды мы целый час искали тут потерянный носок. День был очень долгий.
Darf ich das Lied anmachen? Nein, das andere. Ich kenne nur noch Kinderlieder. | Можно включу песню? Нет, другую. Я помню только детские.`);
  mehr('student', `
#da
jo ist noch da | ага, ещё тут
Yes, noch da. Also gestern Abend war er noch da. | Да, тут. То есть вчера вечером была.
Ey ja, sorry, hab gepennt. Ist noch zu haben. | О, да, прости, проспал[/а]. Ещё продаю.
Klar! Bist die erste Person, die schreibt. Also heute. | Конечно! Ты первый, кто написал. Ну, сегодня.
Steht noch da, wo der Tank leer war. | Стоит там, где кончился бензин.
Ja, Mann. Meine WG will ihn als Schrank behalten, aber ich verkaufe. | Ага. Соседи по квартире хотят оставить её вместо шкафа, но я продаю.
#tm
Komm rum, ich bin eh wach. Ab 14 Uhr. | Заезжай, я всё равно не сплю. После двух дня.
Safe. Klingel geht nicht, einfach rufen. | Без проблем. Звонок не работает, просто крикни.
Passt, ich hab nur Vorlesung, also passt es. | Давай. У меня в это время только лекция, так что я [свободен/свободна].
Jo, komm vorbei. Wenn du Kaffee mitbringst, zeig ich dir auch den Kofferraum. | Заезжай. Принесёшь кофе — покажу и багажник.
#gr
Ah, du bist das! Dachte schon, der Vermieter. | А, это ты! А то мне показалось, хозяин квартиры.
Yo. Nicht erschrecken, der {wagen} sieht nur aus wie verlassen. | Йо. Не пугайся, {wagen} только выглядит брошенной.
Hi! Warte, ich räum kurz mein Bett aus dem Kofferraum. | Привет! Погоди, уберу из багажника свою кровать.
Servus. Ich hab extra den Pizzakarton rausgenommen. | Салют. Ради тебя я даже коробку от пиццы убрал[/а].
Cool, dass du da bist. Hast du zufällig Starthilfekabel dabei? Nur so. | Круто, что ты тут. У тебя случайно нет проводов прикурить? Просто так.
Na? {kmst} Kilometer, und ich war nur bei der Hälfte dabei. | Ну что? {kmst} километров, из них при мне половина.
Willkommen im Audimax. Setz dich, wo Platz ist. | Добро пожаловать. Садись, если найдёшь свободное место.
#pr
Puh. | Уф.
Das kam in der Prüfung nicht dran. | Этого на экзамене не было.
Ich google das kurz. Okay, kein Netz. | Сейчас загуглю. Ладно, сети нет.
#letzt
Bruder, das ist mein Mietanteil. | Братан, мне этим за квартиру платить.
Ich nehm auch Mensakarten. Mit Guthaben. | Могу взять талонами в столовую.
Letzter Preis steht noch in Klärung mit meiner Bank. | Последняя цена на согласовании с моим банком.
#nein
Digger, davon kann ich nicht mal zwei Wochen Nudeln kaufen. | Чувак, на это даже макарон на две недели не купишь.
Nee, lass mal. Ich hab Bafög, aber auch Stolz. | Не, давай без этого. Стипендия у меня есть, но и гордость тоже.
#ja
Deal. Ich geh heute einkaufen. Mit Käse! | Договорились. Сегодня куплю нормальной еды. Даже сыр!
Passt. Hast du einen Stift? Ich hab nur einen Eyeliner. | Идёт. Ручка есть? У меня только карандаш для глаз.
#tschau
Hau rein. Und falls du meinen Studienausweis findest: her damit. | Давай. Если найдёшь мой студенческий — верни.
Tschau, Dicker. Also er. Nicht du. | Пока, толстая. Это я машине. Не тебе.
#fa
Hier rechts wohnt meine Ex. Bitte zügig. | Тут справа живёт моя бывшая любовь. Побыстрее, пожалуйста.
Wenn er ausgeht, einfach rollen lassen und so tun, als wäre es Absicht. | Если заглохнет, кати дальше и делай вид, что так задумано.`);
  mehr('sachlich', `
#da
Guten Tag, ja, das Fahrzeug ist verfügbar. Besichtigung nach Absprache. | Добрый день, да, машина в продаже. Осмотр по договорённости.
Ja. Zwei Anfragen, keine Reservierung. | Да. Два запроса, брони нет.
Noch verfügbar. Preis und Zustand wie in der Anzeige. | Ещё в продаже. Цена и состояние как в объявлении.
Hallo. Der {wagen} ist noch da, Unterlagen liegen bereit. | Здравствуйте. {wagen} ещё здесь, документы готовы.
Ja, ist er. Welche Angaben brauchen Sie noch? | Да. Какие ещё данные вам нужны?
Verfügbar. Ich antworte werktags innerhalb einer Stunde. | В продаже. По будням отвечаю в течение часа.
#tm
Gern. Eine Hebebühne kann ich auf Wunsch organisieren. | С удовольствием. Могу договориться о подъёмнике.
Termin bestätigt. Der Motor bleibt bis dahin kalt, damit Sie den Kaltstart hören. | Встреча подтверждена. Мотор до вашего приезда не завожу, послушаете холодный пуск.
In Ordnung. Rechnen Sie mit 45 Minuten. | Хорошо. Рассчитывайте на 45 минут.
Passt mir. Die Adresse schicke ich Ihnen jetzt. | Мне удобно. Адрес сейчас отправлю.
#gr
Guten Tag, gut hergefunden? Der Wagen steht offen, sehen Sie sich in Ruhe um. | Добрый день, легко нашли? Машина открыта, осматривайте спокойно.
Hallo. Zum Einstieg: Baujahr {bj}, {kmst} Kilometer, alles Weitere auf Nachfrage. | Здравствуйте. Для начала: {bj} год, {kmst} километров, остальное по вопросам.
Willkommen. Ich habe eine Taschenlampe für den Unterboden hingelegt. | Добро пожаловать. Для осмотра снизу я положил[/а] фонарик.
Da sind Sie. Erst kalt starten oder erst die Papiere? | Вот и вы. Сначала холодный пуск или документы?
Guten Tag. Den Wagen habe ich nicht gewaschen, dann sehen Sie, wo es feucht ist. | Добрый день. Машину я не мыл[/а], так видно, где подтекает.
Schön, dass Sie pünktlich sind. Dann beginnen wir vorn links und gehen einmal herum. | Хорошо, что вы вовремя. Начнём спереди слева и обойдём по кругу.
Hallo, ich halte mich zurück. Rufen Sie, wenn Sie etwas brauchen. | Здравствуйте, мешать не буду. Позовите, если что-то нужно.
#pr
Soweit belegt: | По документам:
Stand heute: | На сегодня:
Dazu habe ich eine Rechnung. | На это есть счёт.
#letzt
Verhandelt wird am Fahrzeug, nicht im Chat. | Торг у машины, не в чате.
Nennen Sie eine Zahl und einen Grund. | Назовите сумму и обоснуйте её.
Ein Richtwert steht in der Anzeige. Bitte dort beginnen. | Ориентир в объявлении. Начните с него.
#nein
Ihre Mängel sind im Preis schon enthalten. | Эти недостатки уже учтены в цене.
Da kommen wir nicht zusammen. Haben Sie ein zweites Argument? | Так не сойдёмся. Есть ещё аргументы?
#ja
Akzeptiert. Den Vertrag habe ich vorbereitet. | Принято. Договор готов.
Gut, das ist für beide Seiten fair. | Хорошо, это честно для обеих сторон.
#tschau
Alles Gute. Bei Fragen zur Historie erreichen Sie mich. | Всего доброго. Будут вопросы по истории машины, звоните.
Danke für das sachliche Gespräch. | Спасибо за деловой разговор.
#fa
Schalten Sie einmal vom dritten in den zweiten. Da kratzt es, wenn die Synchronringe verschlissen sind. | Включите с третьей вторую. Если изношены синхронизаторы, будет скрежет.
Fahren Sie mit halb offenem Fenster an der Mauer entlang, dann hören Sie die Radlager. | Проедьте вдоль стены с приоткрытым окном, услышите подшипники.`);
  mehr('muffel', `
#da
Ja. | Да.
Jo. | Ну да.
Steht. | Стоит.
Sonst wär die Anzeige weg. | Иначе объявления бы не было.
Noch. | Пока.
Anscheinend. | Видимо.
#tm
Bin da. | Буду на месте.
Klingeln. | Позвоните в дверь.
Kommen Sie halt. | Ну приезжайте.
Hof hinten. | Заезжайте во двор.
#gr
Tür ist offen. | Дверь открыта.
Sie also. | Вы, значит.
Der da. Nicht der andere. | Вот эта. Не та.
Tach. | Здрасьте.
Regnet gleich. | Сейчас дождь пойдёт.
{wagen}. Wie im Text. | {wagen}. Как в объявлении.
Machen Sie mal. | Ну давайте.
#pr
Joa. | Ну.
Weiß man nicht. Doch: | Сложно сказать. Хотя:
Fragen Sie den TÜV. | Спросите на техосмотре.
#letzt
Lesen können Sie? | Читать умеете?
Nö. | Не-а.
Steht da. | Там написано.
#nein
Dann nicht. | Ну и не надо.
Zu wenig. | Мало.
#ja
Von mir aus. | Ну, можно.
Is gut. | Добро.
#tschau
Tschüss. | Пока.
Tor zumachen. | Ворота закройте.
#m0
Nein. | Нет.
Nix. | Ничего.
Alles gut. | Всё нормально.
Wüsste nicht. | Не слышал[/а].
#ml
Ja: | Да:
Das da: | Вот:
#ma
Gucken Sie selbst. | Сами смотрите.
Hm. | Хм.
Weiß nicht. | Не знаю.
#mg
Nö. | Не-а.
Passt schon. | Нормально.
#mlug
Nix. | Ничего.
Alles neu. Fast. | Всё новое. Почти.
#nach
So. | Вот.
Reicht. | Хватит.
Weiter. | Дальше.
#wieder
Wieder da. | Опять.
Hm. Sie. | Хм. Вы.
#noch
Ja. Immer noch. | Да. Всё ещё.
Ja doch. | Да, да.
#fahrt
Und? | Ну?
Fährt. | Едет.
#fa
Schlagloch. | Яма.
Ist halt ein Auto. | Машина как машина.`);
  mehr('nett', `
#da
Ja, er ist noch da! Wie schön, dass Sie schreiben. | Да, ещё здесь! Как хорошо, что вы написали.
Hallo! Er ist noch da und freut sich auf Besuch. | Здравствуйте! Она ещё тут и ждёт гостей.
Noch zu haben, ja. Sind Sie auch so ein Autonarr? | Ещё продаётся, да. Вы тоже любите машины?
Aber ja! Ich habe gerade noch mit ihm gesprochen. | Конечно! Мы с ней как раз разговаривали.
Ja, noch da. Ich will ihn nur an jemanden geben, der ihn mag. | Да, здесь. Хочу отдать тому, кому она понравится.
Er ist noch da. Entschuldigen Sie die späte Antwort, ich war im Garten. | Ещё здесь. Простите за поздний ответ, я был[/а] в саду.
#tm
Gern! Trinken Sie Kaffee oder Tee? | С радостью! Вам кофе или чай?
Kommen Sie, wann Sie mögen. Ich bin da und der Hund auch. | Приезжайте когда удобно. Я дома, и собака тоже.
Schön! Ich stelle Ihnen einen Parkplatz frei. | Прекрасно! Освобожу вам место для парковки.
Abgemacht. Ziehen Sie sich warm an, es zieht im Hof. | Договорились. Оденьтесь потеплее, во дворе сквозняк.
#gr
Hallo, hallo! Haben Sie gut hergefunden? Hier steht das gute Stück. | Здравствуйте, здравствуйте! Легко добрались? Вот она, красавица.
Ich habe ihm gesagt, dass heute jemand Nettes kommt. | Я ей сказал[/а], что сегодня придёт хороший человек.
Kommen Sie, kommen Sie. Das Tor klemmt, das hat aber Charakter. | Проходите, проходите. Ворота заедают, но это у них характер.
Sie erinnern mich an jemanden. Egal, an jemanden Liebes. Guten Tag! | Вы мне кого-то напоминаете. Неважно, кого-то хорошего. Добрый день!
Ach, da werde ich doch gleich ein bisschen wehmütig. Der {wagen} und ich, seit Jahren. | Ох, что-то взгрустнулось. Столько лет мы вместе: {wagen} и я.
Grüß Gott, oder wie man hier sagt. Fühlen Sie sich wie zu Hause. | Здравствуйте, гость дорогой. Чувствуйте себя как дома.
Setzen Sie sich erst mal rein. Er mag das. | Сначала посидите в ней. Ей это нравится.
#pr
Das hat mich noch niemand so freundlich gefragt. | Так вежливо меня ещё не спрашивали.
Also, unter uns: | Ну, между нами:
Jetzt muss ich überlegen, warten Sie. | Дайте подумать, погодите.
#letzt
Ach je. Fragen Sie das auch beim Bäcker? | Ой-ой. Вы и в булочной так спрашиваете?
Kommen Sie erst einmal vorbei, dann finden wir eine schöne Zahl. | Вы сначала приезжайте, а там найдём красивую цифру.
So reden junge Leute heute, nicht wahr? | Сейчас молодёжь так говорит, да?
#nein
Das kann ich ihm nicht antun, er hört ja mit. | Не могу я так с ней, она же слышит.
Seien Sie mir nicht böse, aber nein. | Не сердитесь, но нет.
#ja
Ja. Und Sie nehmen den Kuchen auch mit. | Да. И пирог тоже забирайте.
Abgemacht! Darf ich Sie drücken? Nein? Auch gut. | По рукам! Можно вас обнять? Нет? Ну и ладно.
#tschau
Gute Fahrt! Er steht nachts gern unter einem Baum. | Доброго пути! По ночам она любит стоять под деревом.
Passen Sie auf sich auf. Und auf ihn. Aber auf sich zuerst. | Берегите себя. И её. Но сначала себя.
#fa
Schauen Sie, der Kirschbaum! Den habe ich als Kind gepflanzt. Oder dieser da. | Смотрите, вишня! Я её в детстве посадил[/а]. Или вон ту.
Nehmen Sie ruhig den längeren Weg. Es ist ja der letzte. | Поезжайте длинной дорогой. Это ведь моя последняя поездка на ней.`);
  mehr('blender', `
#da
Mein Freund, noch ist er da. Noch! | Друг мой, пока ещё здесь. Пока!
Ja, aber der Preis steigt stündlich. Kleiner Scherz. Oder? | Да, но цена растёт каждый час. Шутка. Или нет?
Für Sie immer. Sie haben Geschmack, das merke ich am Hallo. | Для вас всегда. У вас есть вкус, это видно по «здравствуйте».
Er steht hier und glänzt. Ein {wagen}, wie ihn das Werk nie wieder hinbekommen hat. | Стоит и сияет. {wagen}, какую завод повторить уже не смог.
Glückwunsch! Sie sind auf der Shortlist. | Поздравляю! Вы среди избранных покупателей.
Noch frei, aber zwei Sammler aus München rufen an. Einer davon weint. | Ещё продаётся, но звонят два коллекционера из Мюнхена. Один плачет.
#tm
Kommen Sie heute. Bringen Sie Bargeld und eine Sonnenbrille mit. | Приезжайте сегодня. Возьмите наличные и тёмные очки.
Der rote Teppich ist in der Reinigung, aber kommen Sie trotzdem. | Красная дорожка в химчистке, но всё равно приезжайте.
Für Sie räume ich meinen Kalender frei. Er war leer. | Ради вас освобожу календарь. Он был пуст.
VIP-Termin, nur Sie und die Legende. | VIP-встреча: только вы и легенда.
#gr
Stehen bleiben. Von genau dort sieht er am besten aus. | Стойте. Именно оттуда она смотрится лучше всего.
Da ist ja mein Lieblingskunde! Wie war der Name? | А вот и мой любимый клиент! Как вас зовут?
Riechen Sie das? Das ist nicht Frostschutz. Das ist Erfolg. | Чувствуете запах? Это не антифриз. Это успех.
Ein {wagen}! Andere haben Tapeten, ich habe das. | {wagen}! У других картины, у меня вот это.
Sie kommen spät. Vor einer Stunde war er noch teurer. | Вы поздно. Час назад она стоила дороже.
Bitte nicht so laut, sonst hören uns die Nachbarn und bieten mit. | Не так громко, а то соседи услышат и начнут торговаться.
{kmst} Kilometer, und jeder einzelne war First Class. | {kmst} километров, и каждый первым классом.
#pr
Ich bin froh, dass Sie das ansprechen: | Рад[/а], что вы об этом заговорили:
Ein Kenner, ich sehe schon. | Знаток, сразу видно.
Hand aufs Herz: | Руку на сердце:
#letzt
Bei Kunst fragt auch niemand nach dem letzten Preis. | В галерее тоже никто не спрашивает последнюю цену.
Mein Freund, setzen Sie sich erst hin. | Друг мой, вы сначала присядьте.
Den nenne ich nur unter Tränen. | Её я назову только сквозь слёзы.
#nein
Dafür gebe ich Ihnen ein signiertes Foto. | За это дам фотографию с автографом.
Haha! Sie sind gut. Und jetzt im Ernst. | Ха-ха! Хорошая шутка. А теперь серьёзно.
#ja
Zugeschlagen! Morgen bereue ich es, heute sind wir Brüder. | Продано! Завтра пожалею, сегодня мы родня.
Weil Sie es sind. Wer sind Sie noch mal? | Только ради вас. Напомните, кто вы?
#tschau
Grüßen Sie ihn von mir. Er wird Sie erkennen. | Передавайте ей привет. Она вас узнает.
Meine Nummer ändert sich übrigens morgen. | Номер у меня, кстати, завтра сменится.
#fa
Fahren Sie langsam, damit die Leute etwas davon haben. | Помедленнее, пусть люди полюбуются.
Das war kein Knall. Das war Applaus. | Это не хлопок. Это аплодисменты.`);
  mehr('druck', `
#da
Ja, aber schnell. Drei andere schreiben gerade. | Да, но быстрее. Сейчас ещё трое пишут.
Noch da. Wann kommen Sie? Heute? In einer Stunde? | Ещё здесь. Когда приедете? Сегодня? Через час?
Ist da. Wer zuerst zahlt, fährt. | Есть. Кто первый платит, тот едет.
Ja. Fragen Sie nicht, kommen Sie. | Да. Не спрашивайте, приезжайте.
Noch. Ich habe die Finger schon auf Löschen. | Пока да. Палец уже на кнопке «удалить».
Ja, bis 18 Uhr. Danach nicht mehr. | Да, до шести. Потом уже нет.
#tm
Halbe Stunde. Ich warte nicht. | Полчаса. Ждать не буду.
Gut, vor dem um drei. Nicht danach. | Хорошо, но до трёх. В три придёт другой покупатель.
Kommen Sie, und bringen Sie das Geld gleich mit. | Приезжайте и сразу с деньгами.
Sofort oder gar nicht. Also sofort. | Сейчас или никогда. То есть сейчас.
#gr
Sie sind zu spät. Oder zu früh. Egal, los. | Вы опоздали. Или рано пришли. Неважно, давайте быстрее.
Fünf Minuten, dann muss ich wissen, was Sache ist. | Пять минут, потом мне нужен ответ.
Der {wagen}, vier Räder, Motor, fertig. Nehmen Sie ihn? | {wagen}, четыре колеса, мотор, всё. Берёте?
Haben Sie den da drüben gesehen? Der wartet nur, dass Sie gehen. | Видите вон того? Он ждёт, когда вы уйдёте.
Nicht so viel gucken, das sieht man doch alles. | Не разглядывайте так, и так всё видно.
Kommen Sie vom Handel? Nein? Gut. Dann zack, zack. | Вы перекупщик? Нет? Хорошо. Тогда живее.
Telefon klingelt schon wieder. Sehen Sie? Alle wollen ihn. | Опять телефон. Видите? Все хотят.
#pr
Kurz, die Uhr läuft: | Коротко, время идёт:
Wieder so eine Frage. | Опять эти вопросы.
Zum letzten Mal: | Повторять не буду:
#letzt
Fragen kostet Zeit. Zeit kostet extra. | Вопросы — это время. Время за отдельную плату.
Kommen, zahlen, mitnehmen. Das ist der letzte Preis. | Приехали, заплатили, забрали. Вот и вся последняя цена.
Der Nächste fragt so etwas nicht. | Следующий такого не спросит.
#nein
Schade um Ihre Anfahrt. | Зря только приехали.
Noch so eine Zahl und ich mache das Tor zu. | Ещё одна такая цифра, и я закрываю ворота.
#ja
Na endlich. Hier, hier und hier unterschreiben. | Наконец-то. Подпись тут, тут и тут.
Gut, gut, gut. Geld, Schlüssel, tschüss. | Хорошо, хорошо, хорошо. Деньги, ключ, пока.
#tschau
Weg da, die Einfahrt wird gebraucht. | Освободите въезд, он нужен.
Ich sage dem um drei ab. Falls es ihn gibt. | Отменю покупателя, который придёт в три. Если он вообще существует.
#fa
Abkürzung! Hier! Zu spät. | Срежем тут! Сюда! А, поздно.
Reicht das nicht langsam? Autos fahren halt. | Может, хватит кататься? Едет же, что вам ещё надо.`);
  mehr('ahnungslos', `
#da
Ich glaube schon, ich gucke mal aus dem Fenster. Ja. | Вроде да, посмотрю в окно. Да.
Äh, ja? Er hat nichts anderes gesagt. | Э-э, да? Он ничего другого не говорил.
Welcher Wagen? Ach der. Ja. | Какая машина? А, эта. Да.
Hallo, hier ist nicht der Besitzer. Aber ja. | Здравствуйте, я не владелец. Но да, продаётся.
Ja, der steht noch da. Ist das gut oder schlecht? | Да, ещё стоит. Это хорошо или плохо?
Auf dem Zettel steht: „Immer ja sagen.“ Also ja. | На бумажке написано: «Всегда говорить да». Значит, да.
#tm
Darf man das einfach so? Dann ja. | А так можно? Тогда да.
Kommen Sie, ich finde bis dahin den Schlüssel. Hoffe ich. | Приезжайте, к тому времени найду ключ. Надеюсь.
Ich frage ihn. Er geht nicht ran. Also ja. | Спрошу его. Не берёт трубку. Значит, да.
Klar, ich bin die Person mit dem ratlosen Gesicht. | Конечно. Узнаете меня по растерянному лицу.
#gr
Sind Sie vom Amt? Nein? Dann ist es dieser hier. | Вы из полиции? Нет? Тогда вот эта.
Guten Tag. Das ist vorne. Glaube ich. | Добрый день. Это перёд. Кажется.
Hallo! Ich habe den Zettel mit den Antworten dabei. | Здравствуйте! Бумажка с ответами у меня.
Also das ist ein, Moment, {wagen}. Steht hinten drauf. | Так, это, секунду, {wagen}. Сзади написано.
Ich passe nur auf, dass Sie nichts abschrauben. Hat er gesagt. | Я только слежу, чтобы вы ничего не открутили. Он так сказал.
Ich hätte ja lieber das Fahrrad verkauft, damit kenne ich mich aus. | Мне бы лучше велосипед продавать, в нём я разбираюсь.
Schön, dass Sie da sind. Wissen Sie, wie die Haube aufgeht? | Хорошо, что вы пришли. Вы знаете, как открыть капот?
#pr
Zeile vier, glaube ich: | Кажется, строка четыре:
Oh, da ist ein Kaffeefleck drauf. Ungefähr: | Ой, тут пятно от кофе. Примерно:
Dafür habe ich einen Telefonjoker, aber der schläft. | Тут бы позвонить другу, но он спит.
#letzt
Ich darf Zahlen nur vorlesen, nicht ändern. | Мне можно только читать цифры, не менять.
Den letzten? Er hat mir nur den ersten gesagt. | Последнюю? Он назвал мне только первую.
Da muss ich ihn anrufen. Tut, tut, tut. Nein. | Надо позвонить хозяину. Гудки, гудки. Не берёт.
#nein
Ich glaube, da bekomme ich Ärger. | Кажется, мне за это влетит.
Rot unterstrichen steht hier: Nein. | Тут красным подчёркнуто: «Нет».
#ja
Er hat gerade eine Daumen-hoch geschickt. Oder eine Faust. Also ja. | Хозяин прислал большой палец вверх. Или кулак. Значит, да.
Klingt nach viel Geld. Einverstanden! | Ого, это много денег. Договорились!
#tschau
Tschüss! Vergessen Sie das Auto nicht. | До свидания! Машину не забудьте.
War ich gut? Das war mein erstes Mal. | Нормально получилось? Это у меня впервые.
#fa
Der Pfeil da ist grün. Grün ist doch immer gut. | Та стрелка зелёная. Зелёный — это ведь всегда хорошо?
Wofür ist das dritte Pedal? | А третья педаль зачем?`);
  mehr('schwoerer', `
#an
Diese Anzeige wurde dreimal gelöscht. Fragen Sie sich, warum. | Это объявление удаляли трижды. Спросите себя, почему.
Was hier nicht steht, ist das Wichtigste. | Самое важное здесь не написано.
Kein GPS, kein Bluetooth, keine Tauben. | Ни GPS, ни блютуса, ни голубей.
#da
Wer fragt? Und wer fragt wirklich? | Кто спрашивает? А кто на самом деле?
Der Wagen ist da. Offiziell war er nie weg. | Машина здесь. Официально она никуда не пропадала.
Ja. Löschen Sie diese Nachricht, nachdem Sie sie gegessen haben. | Да. Удалите это сообщение, после того как съедите.
Er steht noch da, aber der Schatten fällt falsch. | Стоит, но тень падает не туда.
Interessant, dass Sie das genau jetzt fragen. Ja, er ist da. | Интересно, что вы спросили именно сейчас. Да, она здесь.
Noch da. {wer} waren schon zweimal hier. | Ещё здесь. {wer} уже дважды приходили.
#tm
Kommen Sie zu Fuß durch den Regen. Regen löscht Spuren. | Идите пешком под дождём. Дождь смывает следы.
Einverstanden. Erkennungszeichen: Sie tragen eine Banane. | Соглас[ен/на]. Опознавательный знак: у вас в руке банан.
Gut. Falls ich Sie nicht grüße, bin ich es. | Хорошо. Если я не поздороваюсь, значит, это я.
Biegen Sie vorher zweimal falsch ab. | По дороге дважды сверните не туда.
#gr
Sie sind also der Mensch von der Nachricht. Sagen Sie etwas, das nur Menschen sagen. | Значит, вы человек из сообщения. Скажите что-нибудь, что говорят только люди.
Bleiben Sie im Schatten vom {wagen}. Von oben sieht man sonst alles. | Держитесь в тени {wagen}. Сверху всё видно.
Pssst. Gut. Jetzt normal weiteratmen. | Тс-с-с. Хорошо. Теперь дышите как обычно.
Haben Sie heute schon eine Straßenlaterne tagsüber brennen sehen? Eben. | Видели сегодня фонарь, который горит днём? Вот именно.
{wer} wissen, dass Sie hier sind. Kaffee? | {wer} знают, что вы здесь. Кофе?
Den Kilometerstand haben {wer} freigegeben. Ich sage nur: {kmst}. | Пробег одобрили {wer}. Скажу только: {kmst}.
Drehen Sie sich langsam um. Gut. Kein Reißverschluss am Rücken. | Медленно повернитесь. Хорошо. Молнии на спине нет.
#pr
Wer hat Ihnen diese Frage gegeben? | Кто велел вам это спросить?
Ich sage es, aber ich bewege dabei die Lippen nicht. | Скажу, но не шевеля губами.
Es gibt eine Akte dazu. Darin steht: | На этот счёт есть секретная папка. Там сказано:
#letzt
Genau diesen Satz sagen {wer} auch immer. | Именно так всегда говорят {wer}.
Aha. Sie sind also einer von denen. | Ага. Значит, вы из этих.
Der letzte Preis liegt in einem Schließfach. | Последняя цена лежит в ячейке на вокзале.
#nein
Sie blinzeln im Takt. Nein. | Вы моргаете азбукой Морзе. Нет.
So viel zahlen {wer} allein für Schweigen. | Столько {wer} платят за одно только молчание.
#ja
Gut. Der Vertrag ist mit Zitronensaft geschrieben. | Хорошо. Договор написан лимонным соком.
Einverstanden. Sprechen Sie das nie laut aus. | Соглас[ен/на]. Никогда не произносите это вслух.
#tschau
Gehen Sie rückwärts, dann sieht es aus, als kämen Sie. | Уходите спиной вперёд, будет похоже, что вы пришли.
Wir hören uns. Alle hören uns. | До связи. Нас всё равно все слушают.
#fa
Der Zebrastreifen ist ein Strichcode. Fahren Sie nicht zu langsam drüber. | Зебра — это штрихкод. Не проезжайте её слишком медленно.
Hinter uns ist seit zwei Minuten niemand. Das ist doch verdächtig. | За нами две минуты никого. Подозрительно же.`);
  mehr('eso', `
#an
Dieser Wagen hat mich gefunden, nicht umgekehrt. Nun zieht er weiter. | Это машина нашла меня, а не наоборот. Теперь она идёт дальше.
Bei Vollmond gewaschen, bei Neumond getankt. | Мыта в полнолуние, заправлена в новолуние.
Abzugeben an eine Seele mit Garage. | Отдам душе с гаражом.
#da
Er ist da. Sind Sie es auch? | Она здесь. А вы?
Ich habe Ihre Nachricht gespürt, bevor sie kam. Ja. | Я почувствовал[/а] ваше сообщение ещё до того, как оно пришло. Да.
Alles ist noch da, nichts geht je verloren. Der Wagen auch nicht. | Всё ещё здесь, ничто не исчезает. Машина тоже.
Das Pendel sagt ja. Ich habe auch in die Garage geschaut. | Маятник говорит да. В гараж я тоже заглянул[/а].
Noch hier. Er wartet auf jemanden mit Sternzeichen Waage. | Ещё здесь. Ждёт кого-то, кто по гороскопу Весы.
Ja, Lichtwesen, er ist noch da. | Да, светлое существо, она ещё здесь.
#tm
Kommen Sie, wenn die Sonne über dem Carport steht. | Приезжайте, когда солнце встанет над навесом.
Gern. Bitte vorher nichts mit Zwiebeln essen. | С радостью. Только не ешьте перед этим лук.
Der Kosmos hat Mittwoch frei. Ich auch. | У космоса среда свободна. У меня тоже.
Ja. Ich räuchere ihn noch schnell aus. | Да. Я только успею окурить её шалфеем.
#gr
Willkommen. Stellen Sie sich dem {wagen} bitte kurz vor. | Добро пожаловать. Представьтесь, пожалуйста, {wagen}.
Ihre Aura ist heute metallic. Das passt. | Ваша аура сегодня цвета «металлик». К машине подходит.
Leise, er meditiert. Seit Dienstag. Er springt dann auch nicht an. | Тише, она медитирует. Со вторника. И тогда не заводится.
Ich habe die Reifen nach den Himmelsrichtungen benannt. Das ist Nordwest. | Я назвал[/а] колёса по сторонам света. Это Северо-Запад.
Legen Sie die Hand aufs Dach. Spüren Sie {kmst} Kilometer Erinnerung? | Положите руку на крышу. Чувствуете {kmst} километров воспоминаний?
Kommen Sie herein, das Räucherstäbchen brennt noch. Das andere war der Kabelbaum. | Проходите, это благовония горят. Хотя нет, кажется, проводка.
Sie sind eine alte Seele. Das merkt man an den Schuhen. | Вы старая душа. По ботинкам видно.
#pr
Lassen Sie die Antwort zu uns kommen. Da ist sie: | Пусть ответ придёт сам. Вот он:
Mein Ohrläppchen kribbelt, das bedeutet: | Чешется мочка уха, это значит:
Die Frage ist gelb. Die Antwort ist blau: | Вопрос жёлтый. Ответ синий:
#letzt
Preise sind nur Energie mit Komma. | Цены — это лишь энергия с запятой.
Fragen Sie das Ihr inneres Sparschwein. | Спросите об этом свою внутреннюю копилку.
Oh, da hat sich gerade etwas verschlossen. | Ой, у меня только что закрылась чакра.
#nein
Der {stein} ist gerade matt geworden. | {stein} только что потускнел.
Das würde sein Karma verbeulen. | От такой цены у неё помнётся карма.
#ja
Ja. Ich habe gerade eine Gänsehaut. Sie auch? | Да. У меня мурашки. У вас тоже?
Es fließt. Unterschreiben wir im Uhrzeigersinn. | Поток пошёл. Подписываем по часовой стрелке.
#tschau
Bedanken Sie sich bei jeder Tankstelle. | Благодарите каждую заправку.
Gehen Sie in Licht. Und in Abblendlicht. | Да пребудет с вами свет. Ближний, дальний и аварийный.
#fa
Schalten Sie mit dem Herzen, nicht mit der Hand. Doch, mit der Hand. | Переключайте сердцем, а не рукой. А нет, рукой.
In dieser Kurve lade ich mich immer auf. | В этом повороте я всегда заряжаюсь.`);
  mehr('tuner', `
#an
Tiefer, breiter, lauter. Ein {wagen} für echte Männer, Frauen und Ohrenärzte. | Ниже, шире, громче. {wagen} для настоящих мужчин, женщин и лоров.
Umbau zu 80 % fertig. Seit vier Jahren. | Тюнинг готов на 80 %. Уже четыре года.
Alles legal, bis auf das Meiste. | Всё законно. Кроме почти всего.
#da
Jo, steht noch da, Bro. Konnte noch keiner über die Ausfahrt. | Йо, стоит, бро. Она такая низкая, что со двора не выехать.
Ja man, noch da. Aber kein Tausch gegen Roller! | Да, тут. Но на скутер не меняю!
Klar, Digga. Hört man das nicht bis zu dir? | Конечно, братан. До тебя разве не слышно?
Noch da. Hab nur kurz die Felgen im Bett. | Тут. Просто диски пока у меня в кровати.
Bruder ja. Bist du dezent oder willst du auffallen? | Братан, да. Тебе чтоб незаметно или чтоб все оборачивались?
Er lebt! Also er steht noch zum Verkauf. | Она жива! То есть ещё продаётся.
#tm
Komm zum Hof, hör einfach auf den Bass. | Приезжай во двор, иди на бас.
Safe, Bro. Aber park nicht so nah, der Lack ist frisch. | Идёт, бро. Только не паркуйся близко, краска свежая.
Komm nach acht, dann sieht man die Unterbodenbeleuchtung. | Приезжай после восьми, видно будет подсветку днища.
Passt. Bring Ohrstöpsel mit, ist besser. | Договорились. Беруши возьми, пригодятся.
#gr
Yo! Bleib da stehen, ich mach kurz die Haube auf. Mit Musik. | Йо! Стой там, сейчас открою капот. Под музыку.
Was geht! {bj}er {wagen}, eine Legende. Das sag nicht nur ich. Doch, nur ich. | Здаров! {wagen}, {bj} год, легенда. Не только я так говорю. Нет, только я.
Nicht aufs Schwellerblech treten, das ist Spachtel. | На порог не наступай, это шпаклёвка.
Guck dir den Spalt an. Da passt kein Finger rein. Hab's probiert. Pflaster? | Глянь, какой зазор. Палец не влезет. Проверено. Пластырь есть?
Digga, du kommst genau richtig, der Endtopf ist gerade abgefallen. Also hör mal! | Братан, ты вовремя, глушитель только что отвалился. Послушай!
Willkommen beim Projekt. Kostenpunkt bis heute: frag nicht. | Добро пожаловать в проект. Сколько вложено: не спрашивай.
Ey, nice, dass du da bist. Hast du 'nen Wagenheber? Meiner ist drunter. | О, круто, что пришёл. Домкрат есть? Мой под ней.
#pr
Bruder, hör zu: | Братан, слушай:
Safe, pass auf: | Короче, смотри:
Da hat der TÜV auch gefragt. | На техосмотре тоже спрашивали.
#letzt
Bro, die Folie allein war teurer als dein Fahrrad. | Бро, одна плёнка дороже твоего велика.
Letzte Preis fragt man nicht, letzte Preis fühlt man. | Последнюю цену не спрашивают, её чувствуют.
Ich geb dir gleich letzte Warnung, haha. | Сейчас будет не цена, а последнее предупреждение, хаха.
#nein
Nee, Bro. Da lacht ja die Domstrebe. | Не, бро. Даже спойлер ржёт.
Junge, für den Preis kriegst du den Aufkleber. Den kleinen. | Слушай, за эту цену получишь наклейку. Маленькую.
#ja
Ehrenmove! Pack die Hand hier drauf. | Уважаю! Давай пять.
Okay, nimm ihn. Aber wehe, du machst ihn höher. | Ладно, бери. Но только попробуй поднять ей подвеску.
#tschau
Bordsteine immer schräg, Bruder. Immer schräg. | Бордюры только наискосок, братан. Только наискосок.
Schick Video, wenn du ihn anlässt! | Скинь видео, когда заведёшь!
#fa
Tunnel! Fenster runter! Ach, das ist nur eine Brücke. Egal! | Туннель! Окна вниз! А, это просто мост. Неважно!
Vorsicht, Blatt auf der Straße. Da setzen wir auf. | Осторожно, лист на дороге. Зацепим.`);
  mehr('philosoph', `
#an
Verkaufe ich ein Auto, oder verkaufe ich nur die Vorstellung davon? | Я продаю машину или лишь представление о ней?
Was bleibt von einem {wagen}, wenn niemand hinsieht? Ungefähr eine Tonne. | Что остаётся от {wagen}, когда никто не смотрит? Около тонны.
Alles rollt. | Всё катится.
#da
Was heißt „noch“? Aber ja. | Что значит «ещё»? Но да.
Er ist. Mehr lässt sich über ein Auto kaum sagen. | Она есть. Большего о машине и не скажешь.
Ich sehe ihn. Also ist er da. | Я её вижу. Следовательно, она здесь.
Da ist er. Ob noch oder schon wieder, wer weiß. | Она тут. Ещё или уже снова, кто знает.
Ja. Obwohl das Ja die Frage nicht erschöpft. | Да. Хотя «да» не исчерпывает вопроса.
Solange Sie fragen, bleibt er im Raum. In der Garage, genauer gesagt. | Пока вы спрашиваете, она присутствует. Точнее, в гараже.
#tm
Kommen Sie. Man muss den Dingen begegnen. | Приезжайте. С вещами нужно встречаться лично.
Jeder Zeitpunkt ist der richtige, außer Dienstag, da ist Müllabfuhr. | Любой момент верный, кроме вторника, вывозят мусор.
Der Weg ist das Ziel, aber die Hausnummer ist wichtig. | Путь и есть цель, но номер дома важен.
Einverstanden. Bringen Sie Ihre Zweifel mit. | Соглас[ен/на]. Захватите свои сомнения.
#gr
Sie sind gekommen. Sie hätten auch nicht kommen können. Beachtlich. | Вы пришли. А могли бы и не прийти. Примечательно.
Dies ist der {wagen}. Oder das, was wir so nennen. | Это {wagen}. Или то, что мы так называем.
Setzen wir uns kurz auf den Bordstein und fangen beim Rad an. Historisch. | Присядем на бордюр и начнём с колеса. С его изобретения.
Guten Tag. Der Rost und ich, wir haben Frieden geschlossen. | Добрый день. Мы с ржавчиной заключили мир.
{kmst} Kilometer, und doch steht er wieder hier. | {kmst} километров, и всё же она снова здесь.
Man steigt nie zweimal in dasselbe Auto. Der Sitz verstellt sich nämlich. | Нельзя дважды сесть в одну машину. Сиденье сдвигается.
Bevor Sie fragen: Ich weiß es auch nicht. | Прежде чем вы спросите: я тоже не знаю.
#pr
Betrachten wir es andersherum. | Посмотрим на это с другой стороны.
Schon das Wort „stimmt“ ist schwierig, jedoch: | Само слово «правда» — вещь сложная, однако:
Der Weise schweigt, der Verkäufer sagt: | Мудрец молчит, а продавец говорит:
#letzt
Der letzte Preis ist der, den wir am Ende bereuen. | Последняя цена та, о которой мы в конце пожалеем.
Sie fragen nach dem Preis, aber nicht nach dem Wert. Schade. | Вы спрашиваете о цене, но не о ценности. Жаль.
Mit der Grammatik haben Sie auch die Welt vereinfacht. | Вы упростили фразу, а вместе с ней и весь мир.
#nein
Diese Zahl ist möglich, aber nicht notwendig. | Эта цифра возможна, но не необходима.
Ich erkenne Ihr Angebot an. Ich nehme es nur nicht an. | Я признаю ваше предложение. Просто не принимаю.
#ja
Wer loslässt, hat beide Hände frei. Einverstanden. | Кто отпускает, у того свободны обе руки. По рукам.
Ja. Der Zweifel kommt dann heute Abend. | Да. Сомнения придут вечером.
#tschau
Fahren Sie nicht weg. Fahren Sie hin. | Не уезжайте откуда-то. Езжайте куда-то.
Nun haben Sie ein Auto. Oder es Sie. | Теперь у вас есть машина. Или вы у неё.
#fa
Der Rückspiegel zeigt uns, was war, und einen Lieferwagen. | Зеркало показывает нам прошлое и фургон.
Wir halten. Doch was hält uns? Ach so, die Bremse. | Мы стоим. Но что нас держит? А, тормоз.`);
  mehr('zeit', `
#an
Dieses Inserat habe ich {jahr} geschrieben. Bitte rechtzeitig antworten. | Это объявление я написал[/а] в {jahr} году. Просьба ответить вовремя.
Unfallfrei bis nächsten Sommer. | Без аварий до следующего лета.
Baujahr {bj}, ich war dabei. Zweimal. | Год выпуска {bj}, я присутствовал[/а]. Дважды.
#da
Heute ja. Morgen haben Sie ihn schon. | Сегодня да. Завтра она уже у вас.
Wann ist „noch“? Aber ja, in diesem Jahr ist er da. | Когда это «ещё»? Но да, в этом году она здесь.
Das haben Sie mich {jahr} auch gefragt. Ja. | В {jahr} году вы меня тоже об этом спрашивали. Да.
Er ist da, war da und wird da gewesen sein. | Она была здесь, есть здесь и будет здесь.
Ich antworte Ihnen aus dem Mittwoch. Ja. | Отвечаю вам из следующей среды. Да.
Noch da! Puh, dann bin ich im richtigen Jahrzehnt. | Ещё здесь! Уф, значит, десятилетие правильное.
#tm
Kommen Sie gestern, da habe ich Zeit. Sonst heute. | Приезжайте вчера, у меня есть время. Или сегодня.
Wir sehen uns um drei. Sie werden vier sagen. | Увидимся в три. Хотя вы опоздаете на час.
Abgemacht. Ich fahre kurz vor und warte. | Договорились. Я перенесусь вперёд и подожду вас там.
Einverstanden. Ziehen Sie das blaue Hemd an, wie immer. | Хорошо. Наденьте синюю рубашку, как всегда.
#gr
Ah, der entscheidende Moment! In den Büchern steht er falsch. | А, решающий момент! В учебниках он описан неверно.
Setzen Sie sich noch nicht. Gleich hupt jemand. Nein? Dann war das {jahr}. | Пока не садитесь. Сейчас кто-то посигналит. Нет? Значит, это было в {jahr}.
Sie sehen jünger aus als nachher. | Вы выглядите моложе, чем потом.
Der {wagen}! In {jahr} steht er im Museum. Ohne Räder, aber immerhin. | {wagen}! В {jahr} году она стоит в музее. Без колёс, но всё же.
Guten Morgen, Tag und Abend. So liege ich immer richtig. | Доброе утро, день и вечер. Так я никогда не ошибаюсь.
Entschuldigen Sie die Verspätung, ich musste noch ins Jahr {jahr}. | Извините за опоздание, пришлось заскочить в {jahr} год.
Gut, dass Sie es doch noch geschafft haben. Beim letzten Mal kam eine Ziege. | Хорошо, что вы всё-таки успели. В прошлый раз пришла коза.
#pr
Das klärt sich nächste Woche von selbst, aber: | На следующей неделе это выяснится само, но:
Nach heutigem Stand der Geschichte: | По нынешней версии истории:
Moment, ich schlage in den Erinnerungen nach. | Минуту, загляну в воспоминания.
#letzt
Letzter Preis kommt nach dem vorletzten. So ist die Zeit. | Последняя цена идёт после предпоследней. Так устроено время.
Den haben Sie schon bezahlt. Sie erinnern sich nur noch nicht. | Вы её уже заплатили. Просто пока не помните.
In {jahr} zahlt man in Muscheln. Wollen Sie warten? | В {jahr} году платят ракушками. Подождёте?
#nein
In allen Zeitlinien sage ich hier nein. | Во всех временных линиях я здесь говорю нет.
Ihr Enkel wird mir recht geben. | Ваши внуки со мной согласятся.
#ja
Na endlich, ich kenne den Satz schon auswendig: Einverstanden! | Наконец-то, эту фразу я знаю наизусть: по рукам!
Ja. Damit ist {jahr} gerettet. | Да. Теперь {jahr} год спасён.
#tschau
Wir treffen uns wieder. Sie haben dann meinen Regenschirm. | Мы ещё встретимся. У вас будет мой зонт.
Falls Sie mich morgen sehen: Nicht ansprechen, da kenne ich Sie noch nicht. | Увидите меня завтра — не заговаривайте, я вас ещё не знаю.
#fa
An dieser Ampel stehen wir noch. In gewisser Weise für immer. | На этом светофоре мы ещё стоим. В каком-то смысле навсегда.
Hier links war früher Zukunft. | Тут слева раньше было будущее.`);
  mehr('tierwahl', `
#an
{name} entscheidet, wer ihn bekommt. | Кому достанется, решает {name}.
Halter laut Papieren: ich. Halter in Wirklichkeit: {name}. | Владелец по документам: я. На самом деле: {name}.
Haare auf dem Sitz sind serienmäßig. | Шерсть на сиденье — заводская комплектация.
#da
{name} sitzt noch drin, also ja. | {name} сидит внутри, значит, да.
Ja. {name} hat auf die Tastatur gedrückt, das war die Zusage. | Да. {name} нажимает лапой на клавиатуру, это согласие.
Noch da. {name} prüft gerade Ihr Profil. | Ещё здесь. {name} изучает ваш профиль.
Ist noch zu haben. Mögen Sie Tiere? Überlegen Sie gut. | Ещё продаётся. Вы любите животных? Подумайте хорошо.
Ja, aber {name} schläft auf der Motorhaube. Vor vier geht nichts. | Да, но {name} спит на капоте. До четырёх никак.
{name} sagt ja. Also ich sage ja, {name} schaut. | {name} говорит да. То есть я говорю да, а {name} смотрит.
#tm
{name} hat nach dem Mittagessen Zeit. | {name} принимает после обеда.
Kommen Sie, aber bitte kein Parfüm. | Приезжайте, но без духов, пожалуйста.
Gern. Leckerli helfen, das ist keine Bestechung. | С радостью. Лакомство поможет, это не взятка.
Passt. Wenn {name} die Tür nicht freigibt, klopfen Sie noch mal. | Договорились. Если {name} не пускает, постучите ещё раз.
#gr
Bleiben Sie kurz stehen. {name} umrundet Sie einmal. Gut, bestanden. | Постойте минуту. {name} обойдёт вас вокруг. Хорошо, проверка пройдена.
Nicht den Wagen zuerst begrüßen! {name} ist sonst drei Tage beleidigt. | Сначала поздоровайтесь со мной и зверем, потом с машиной! А то {name} обидится на три дня.
Guten Tag. Die Pfotenabdrücke auf dem {wagen} sind Unterschriften. | Добрый день. Следы лап на {wagen} — это подписи.
Ah, Sie. {name} hat Sie sich größer vorgestellt. | А, это вы. {name} ожидает кого-то повыше.
{name} spricht, ich übersetze. Fangen Sie an. | Говорит {name}, я перевожу. Начинайте.
Hallo! Setzen Sie sich, aber nicht dahin. Und nicht dahin. | Здравствуйте! Садитесь, только не сюда. И не сюда.
{name} hat gegähnt. Das ist ein sehr gutes Zeichen. | {name} зевает. Это очень хороший знак.
#pr
{name} hebt die linke Pfote, das heißt: | {name} поднимает левую лапу, это значит:
Fragen Sie bitte etwas langsamer, {name} denkt mit. | Спрашивайте помедленнее, {name} думает.
Ohren nach vorn, also ehrlich: | Уши торчком, значит, говорю честно:
#letzt
{name} hat gerade den Raum verlassen. | {name} слышит это и выходит из комнаты.
Den letzten Preis kennt nur {name}. Fragen Sie mit einer Bürste in der Hand. | Последнюю цену знает только {name}. Возьмите щётку, почешите и спросите.
{name} knurrt nicht. Das bin ich. | Это не {name} рычит. Это я.
#nein
Schwanz unten. Das ist ein Nein. | {name} опускает хвост. Это значит «нет».
{name} hat auf Ihr Angebot gesetzt. Wörtlich. | {name} сидит на листке с вашей ценой. Это отказ.
#ja
{name} legt die Pfote drauf. Das ist rechtsgültig. | {name} ставит отпечаток лапы. Это как подпись.
Ja! {name} hat Sie adoptiert. Der Wagen gehört dazu. | Да! {name} вас усыновляет. Машина прилагается.
#tschau
{name} winkt. Nein, da war eine Fliege. | {name} машет вам лапой. А нет, просто отгоняет муху.
Hören Sie es miauen, ist {name} mitgefahren. Bitte melden. | Если услышите сзади голос, значит, {name} едет с вами. Позвоните мне.
#fa
Bitte alle 500 Meter kurz loben. Nicht mich. | {name} любит, когда хвалят. Каждые 500 метров, пожалуйста.
{name} hasst diesen Briefkasten. Schneller vorbei. | {name} ненавидит этот почтовый ящик. Проезжайте быстрее.`);
  mehr('prepper', `
#an
Vollgetankt für den Ernstfall. Der Ernstfall war dann doch keiner. | Полный бак на случай ЧП. ЧП не случилось.
{wagen}, einsatzbereit, Farbe tarnt hervorragend vor Supermärkten. | {wagen}, боеготова, цвет отлично маскирует у супермаркетов.
Notfall-Dosenöffner im Lieferumfang. | Аварийный открыватель консервов в комплекте.
#da
Bestätige: Fahrzeug steht in Stellung. | Подтверждаю: машина на позиции.
Ja. Noch steht alles. Das kann sich ändern. | Да. Пока всё стоит. Это может измениться.
Fahrzeug vorhanden. Lage ruhig. Zu ruhig. | Машина в наличии. Обстановка спокойная. Слишком спокойная.
Noch da. Sie haben Internet? Dann ist es noch nicht so weit. | Ещё здесь. У вас есть интернет? Значит, ещё не началось.
Ja. Tarnnetz ist nur für die Vögel. | Да. Маскировочная сеть только от птиц.
Steht bereit. Antworten Sie, solange es Strom gibt. | Готова. Отвечайте, пока есть электричество.
#tm
Kommen Sie bei Tageslicht. Nachts sind die Glöckchen gespannt. | Приезжайте засветло. Ночью натянуты колокольчики.
Treffpunkt Garage. Bei Alarm: Ausweichpunkt Bäckerei. | Место встречи — гараж. При тревоге — пекарня.
Genehmigt. Eine Person, kein Rucksack. | Разрешаю. Один человек, без рюкзака.
Ja. Bringen Sie Wasser mit, das zählt als Eintritt. | Да. Возьмите воду, это плата за вход.
#gr
Halt. Schuhe zeigen. Damit laufen Sie keine drei Tage. Na gut. | Стоять. Покажите обувь. В такой и трёх дней не пройти. Ну ладно.
Sie kommen ohne Helm? Mutig. Da steht der {wagen}. | Без каски? Смело. Вот {wagen}.
Schön. Sie sind Nummer drei auf meiner Liste der Überlebenden. | Хорошо. Вы номер три в моём списке выживших.
Zehn Liter Kanister rechts, Beil links, Auto Mitte. Willkommen. | Канистра справа, топор слева, машина посередине. Добро пожаловать.
Hören Sie den Wind? Ich auch nicht. Genau das ist es. | Слышите ветер? Я тоже нет. Вот именно.
Willkommen auf der sicheren Seite vom Gartenzaun. | Добро пожаловать на безопасную сторону забора.
Der Wagen kann alles: fahren, schlafen, Dosen wärmen. Auf dem Krümmer. | Машина умеет всё: ехать, служить спальней, греть консервы. На горячем моторе.
#pr
Lagebericht: | Доклад по обстановке:
Dafür habe ich eine laminierte Karte. | На это у меня заламинированная карточка.
Vor dem Stromausfall noch schnell: | Быстро, пока не отключили свет:
#letzt
Handeln ist gut, Tauschhandel ist besser. Haben Sie Batterien? | Торг — хорошо, обмен — лучше. Батарейки есть?
Unter Beschuss verhandle ich nicht. | Под обстрелом переговоров не веду.
Letzter Preis ist mein Codewort. Jetzt muss ich es ändern. | «Последняя цена» — мой пароль. Теперь придётся менять.
#nein
Dafür gibt es bei mir eine halbe Kerze. | За такие деньги могу дать полсвечи.
Abgelehnt. Vorräte schonen. | Отклонено. Бережём запасы.
#ja
Einverstanden. Der Klappspaten geht mit. | Соглас[ен/на]. Сапёрная лопатка в комплекте.
Genehmigt. Quittung in doppelter Ausführung, eine wird vergraben. | Разрешаю. Квитанция в двух экземплярах, один закапываем.
#tschau
Halb voll ist leer! Immer tanken! | Полбака — это пусто! Всегда заправляйтесь!
Wenn die Sirene geht: Das ist samstags nur die Probe. | Если в субботу завоет сирена, не бойтесь: это проверка.
#fa
Merken: Diese Brücke hält Panzer. Und Reisebusse. | Запомните: этот мост держит танк. И туристический автобус.
Hier könnte man sich eingraben. Nur so ein Gedanke. | Тут можно окопаться. Просто мысль.`);
  mehr('dichter', `
#an
Vier Räder, Blech und etwas Lack, dazu im Kofferraum ein Sack. | Четыре колеса, металл и лак, а сзади в багажнике рюкзак.
Er fuhr mich fort, er fuhr mich heim, nun fährt er dich, so will's der Reim. | Возила в дождь, возила в зной, теперь поедет и с тобой.
Ein {wagen}, treu bei Wind und Schnee, der Abschied tut mir leise weh. | В метель и в дождь верна была, прощаюсь с нею, вот дела.
#da
Er ist noch hier, er wartet still, auf einen, der ihn haben will. | Она всё здесь, стоит и ждёт, когда хозяин подойдёт.
Ja, noch steht er auf dem Hof, ihn nicht zu kaufen, wäre doof. | Стоит, стоит, не продана, под старой липой, у окна.
Verkauft ist nicht, vergeben kaum, er steht noch unterm Apfelbaum. | Не продана, не отдана, под старой яблоней одна.
Du fragst, ob er noch da ist? Ja! Und falls du kommst, bin ich auch da. | Ты спросишь, здесь ли? Здесь, мой друг, и ждёт касанья новых рук.
Noch glänzt er hier im Abendlicht, verkauft hab ich ihn bisher nicht. | Ещё блестит в лучах зари, продать не вышло, приходи.
Er ist noch frei, er ist noch mein, doch morgen könnt er deiner sein. | Она пока ещё моя, но завтра, может быть, твоя.
#tm
So komm herbei, so komm geschwind, bevor ein andrer ihn gewinnt. | Спеши сюда, спеши скорей, пока открыта эта дверь.
Komm, wann du magst, ich bin zu Haus, bei Regen auch, ich geh nicht raus. | В любое время жду тебя, хоть в свете дня, хоть в шум дождя.
Am Tor, da klingle nur nicht lang, sonst fängt der Hund mit Singen an. | Ты долго в двери не звони, собака любит петь, пойми.
Ich freu mich sehr auf dein Gesicht, vergiss nur deinen Ausweis nicht. | Я встрече рад[/а], счастливый путь, и паспорт взять не позабудь.
#gr
Da bist du ja, da steht er auch, mit altem Blech und rundem Bauch. | Вот ты пришёл, вот и она, стоит, немного смущена.
Sei leis, er schläft noch, sei galant und streich ihm sanft den Kotflügelrand. | Потише, спит ещё она, погладь крыло, не нарушай сна.
Der Himmel grau, der Asphalt nass, doch dieser {wagen} macht dir Spaß. | Асфальт сырой, и дождь с утра, но ехать с ней — восторг, ура!
Hereinspaziert, nur frisch, nur munter, der Preis, mein Freund, geht schwer herunter. | Входи смелей, гляди вокруг, но цену не сбивай, мой друг.
Die Hand zum Gruß, der Wind weht lau, gestatten: Dichter. Himmelblau. | Дай руку, друг, и будь знаком: перед тобой поэт с ключом.
Er lief im Schnee, er lief im Mai, und manchmal lief auch Öl dabei. | Возила в снег, возила в май, и масло ела, так и знай.
Wie schön, ein Gast, ein Käufer gar, das reimt sich fast auf Januar. | Как славно, гость, а может быть, ты даже хочешь и купить.
#pr
Die Antwort ist nicht lang, nicht kurz, und dies ist auch kein Wassersturz: | Ответ не длинен и не мал, его никто не рифмовал:
Hör zu, hör hin, hör gut hinein: | Послушай, вслушайся, пойми:
Ich reime nicht, wenn ich es sag: | Скажу без рифмы, как смогу:
#letzt
Was letzte Preis? O welche Qual, die Frage hör ich hundertmal. | Последняя цена? О боль, опять играешь эту роль.
Der Preis, er steht, er steht so fest wie Tauben in dem Taubennest. | Цена стоит, стоит она, как на холме стоит сосна.
Drei Worte nur, und keins gebeugt, das hat die Muse nicht erzeugt. | Всего три слова, и смотри: сбежала муза до зари.
#nein
Mein Herz sagt nein, mein Konto auch, mir knurrt dabei sogar der Bauch. | Твердит мне «нет» и кошелёк, и сердце, и душа, дружок.
Zu wenig ist es, viel zu wenig, ich bin doch Dichter und kein König. | Так мало, что слеза видна: я ведь поэт, а не казна.
#ja
So schlag denn ein, dann ist er dein, und mög der Himmel heiter sein. | Да будет так, бери, владей, и пусть дорога без дождей.
Ein Reim, ein Wort, ein Schlüsselbund, wir schließen ab, die Sach ist rund. | Сошлись, дружище, по рукам, ключи тебе сейчас отдам.
#tschau
Leb wohl, mein Blech, leb wohl, mein Glück, und bring mir ja das Radio zurück. | Прощай, железо, в добрый час, и вспоминай порой о нас.
Die Straße ruft, der Abend sinkt, pass auf, dass dir kein Blitzer winkt. | Дорога ждёт, темнеет высь, на камеру не попадись.
#fa
Der dritte Gang, der zweite Reim, so schaukeln wir gemütlich heim. | Вторая рифма, третий ход, нас потихоньку в дом везёт.
Ein Kreisverkehr, der dreht sich rund, wir drehen mit, das ist gesund. | По кругу едем, круг кружит, и у меня в глазах рябит.`);
  mehr('agent', `
#an
Objekt {wagen}. Zustand: vertraulich. | Объект {wagen}. Состояние: секретно.
Fahrzeug war offiziell nie in {ort}. | Машина официально никогда не была в {ort}.
Nur ernst gemeinte Tarnidentitäten. | Шпионам без легенды не звонить.
#da
Verstanden. Objekt ist vor Ort. Ende. | Принято. Объект на месте. Конец связи.
Kommt darauf an, wer fragt. Für Sie: ja. | Смотря кто спрашивает. Для вас: да.
Diese Leitung ist sicher. Halbwegs. Ja, er ist da. | Линия защищена. Почти. Да, она здесь.
Der Fuchs ist noch im Bau. Der Fuchs ist der Wagen. | Лиса ещё в норе. Лиса — это машина.
Bestätigt. Antworten Sie mit „Rhabarber“, falls Sie Interesse haben. | Подтверждаю. Ответьте «ревень», если интересно.
Ich habe Ihr Profil überprüft. Sie mögen Käsekuchen. Er ist noch da. | Ваш профиль проверен. Вы любите чизкейк. Машина ещё здесь.
#tm
Parkbank gegenüber, Zeitung von gestern, Seite vier. Oder einfach klingeln. | Скамейка напротив, вчерашняя газета, страница четыре. Или просто позвоните.
Genehmigt. Kommen Sie allein oder in Begleitung eines Busfahrers. | Разрешаю. Приходите один или в сопровождении водителя автобуса.
Koordinaten folgen. Es ist eine ganz normale Adresse. | Координаты вышлю. Это совершенно обычный адрес.
Einverstanden. Wir haben uns dann zufällig getroffen. | Договорились. Сделаем вид, что встретились случайно.
#gr
Nicht umdrehen. Doch, umdrehen, da steht der {wagen}. | Не оборачивайтесь. А, нет, обернитесь, там {wagen}.
Sie wurden auf drei Kameras gesehen. Eine davon ist meine Türklingel. | Вас засекли три камеры. Одна из них мой дверной звонок.
Kein Name, bitte. Ich weiß ihn, Sie wissen ihn, das reicht. | Без имён, пожалуйста. Я знаю ваше, вы тоже, этого достаточно.
Gut getarnt. Fast hätte ich Sie für einen Käufer gehalten. | Хорошая маскировка. Вас почти можно принять за покупателя.
Die Übergabe beginnt. Hosentaschen leer? Gut, meine auch. | Передача начинается. Карманы пусты? Хорошо, мои тоже.
{kmst} Kilometer, davon achtzig geheim. | {kmst} километров, из них восемьдесят секретных.
Der Milchmann ist keiner. Aber die Milch ist gut. Guten Tag. | Наш молочник на самом деле агент. Но молоко у него хорошее. Добрый день.
#pr
Freigabestufe zwei, das dürfen Sie hören: | Второй уровень допуска, это вам можно:
Mein Anwalt nickt. | Мой адвокат разрешил ответить.
Unter meinem Decknamen sage ich: | Отвечу под псевдонимом:
#letzt
Diese Formulierung nutzt sonst nur die Gegenseite. | Так обычно выражается только противник.
Der letzte Mann, der das fragte, wohnt jetzt in {ort}. | Последний, кто это спросил, теперь живёт в {ort}.
Netter Versuch. Wird notiert. | Хорошая попытка. Записано.
#nein
Negativ. Ich wiederhole: negativ. | Отрицательно. Повторяю: отрицательно.
Dafür bekommen Sie nur die Sonnenbrille. Leihweise. | За это могу дать очки. Напрокат.
#ja
Zugriff! Also: Einverstanden. | Захват! То есть: соглас[ен/на].
Akte geschlossen. Der Wagen gehört Ihnen. | Дело закрыто. Машина ваша.
#tschau
Zählen Sie bis dreißig, dann fahren Sie los. Ich bin dann schon ein Busch. | Досчитайте до тридцати и поезжайте. Я уже буду кустом.
Falls jemand fragt: Ich bin Zahnarzt. | Если кто спросит: я стоматолог.
#fa
Der Lieferwagen hinter uns liefert nichts. Seit Jahren. | Фургон за нами ничего не развозит. Уже много лет.
Fahren Sie unauffällig. Noch unauffälliger. Jetzt sind Sie zu unauffällig. | Ведите незаметно. Ещё незаметнее. Теперь слишком незаметно.`);
  mehr('coach', `
#an
Dieser {wagen} ist kein Auto. Er ist eine Entscheidung. | {wagen} — это не машина. Это решение.
Hör auf zu suchen, fang an zu besitzen! | Хватит искать, начни владеть!
Rost ist nur Metall außerhalb der Komfortzone. | Ржавчина — это металл вне зоны комфорта.
#da
JA! Und du bist es auch! | ДА! И ты тоже здесь!
Er ist da, weil das DEIN Moment ist. | Она здесь, потому что это ТВОЙ момент.
Noch da! Du hast den ersten Schritt gemacht. Respekt! | Ещё здесь! Первый шаг сделан. Уважаю!
Frag nicht, ob er da ist. Frag, ob du da bist. Ja, er ist da. | Не спрашивай, здесь ли она. Спроси, здесь ли ты. Да, она здесь.
Gute Energie in deiner Nachricht! Ja, verfügbar. | Отличная энергия в сообщении! Да, продаётся.
Verfügbar! Atme ein. Atme aus. Schreib weiter. | Продаётся! Вдох. Выдох. Пиши дальше.
#tm
Yes! Termine sind Träume mit Uhrzeit. | Да! Встреча — это мечта с точным временем.
Komm als Interessent, geh als Legende. | Приходи покупателем, уходи легендой.
Ich blocke dir einen Slot. Alle Slots sind frei. | Записываю тебя на встречу. Свободно любое время.
Top! Zieh etwas an, worin du gewinnst. | Супер! Надень то, в чём побеждаешь.
#gr
Da ist sie, die neue Version von dir! Und da ist dein {wagen}. | Вот он, новый ты! А вот твоя {wagen}.
Bevor wir reden: drei Kniebeugen. Ich zähle. Nein? Auch eine Entscheidung. | Перед разговором три приседания. Я считаю. Нет? Тоже решение.
Schultern zurück, Kinn hoch. So kauft man ein Auto. | Плечи назад, подбородок выше. Вот так покупают машину.
Weißt du, was dich von anderen unterscheidet? Du bist hier. Die sitzen auf dem Sofa. | Знаешь, чем ты отличаешься от других? Ты здесь. А они на диване.
{kmst} Kilometer Lebenserfahrung stehen vor dir! | Перед тобой {kmst} километров жизненного опыта!
Heute ist Tag eins. Gestern war auch Tag eins. Läuft bei mir. | Сегодня первый день новой жизни. Вчера тоже был первый. Процесс идёт.
Umarmung oder Faust? Ich nehme beides. Willkommen! | Обнимемся или кулачок? Беру оба. Добро пожаловать!
#pr
Deine Frage zeigt Größe. | По вопросу видно: ты мыслишь масштабно.
Drei Dinge dazu. Erstens: | Три момента. Первый:
Nicht „kaputt“ denken, „im Prozess“ denken. | Думай не «сломано», а «в процессе».
#letzt
Du verhandelst gerade mit dir selbst. Und verlierst. | Ты сейчас торгуешься с собой. И проигрываешь.
Champions fragen nach dem ersten Schritt. | Чемпионы спрашивают о первом шаге.
Streich das Wort „letzte“ aus deinem Leben. | Вычеркни из жизни слово «последняя».
#nein
Das war ein Aufwärmangebot, oder? | Это была разминка, да?
Nein ist nur ein Ja mit Rückenwind. Aber heute: nein. | «Нет» — это просто «да», которое ещё не созрело. Но сегодня нет.
#ja
Boom! Schreib dir das heute ins Erfolgstagebuch. | Бум! Запиши это в дневник успеха.
Gekauft! Und jetzt schrei: Ich habe geparkt! | Куплено! А теперь крикни: у меня получилось!
#tschau
Bleib hungrig. Aber iss nicht im Auto. | Оставайся голодным. Но в машине не ешь.
Du schaffst das! Der Wagen vielleicht auch. | У тебя получится! У машины, может, тоже.
#fa
Sag dem Schalthebel, was du fühlst. | Скажи рычагу, что ты чувствуешь.
Fünfzig ist keine Grenze. Doch. Fünfzig ist eine Grenze. | Пятьдесят — это не предел. А нет, предел.`);
  mehr('geizhals', `
#an
Kurz, Buchstaben kosten: {wagen}, fährt. | Кратко, буквы денег стоят: {wagen}, ездит.
Fotos nur drei, das reicht. | Фото всего три, хватит.
Tankinhalt wird gesondert berechnet. | Бензин в баке считается отдельно.
#da
Ja. (Kurz, wegen Datenvolumen.) | Да. (Кратко, экономлю трафик.)
Noch da. Rückruf bitte auf Ihre Kosten. | Ещё здесь. Перезванивайте за свой счёт.
Ja, aber antworten Sie schnell, sonst kostet die Anzeige noch einen Tag. | Да, но отвечайте быстрее, а то за объявление платить ещё за один день.
Ist da. Ich bewege ihn nicht, das nutzt ihn ab. | Здесь. Я на ней не езжу, изнашивается.
Ja. Sie hätten auch vorbeilaufen können, das wäre gratis. | Да. Могли бы и мимо пройти, это бесплатно.
Noch zu haben. Zum vollen Preis, das ist ja klar. | Ещё продаётся. За полную цену, само собой.
#tm
Bitte tagsüber, dann brauchen wir kein Licht. | Лучше днём, тогда не надо включать свет.
Kommen Sie. Getränke bitte selbst mitbringen. | Приезжайте. Напитки берите с собой.
Einverstanden. Nicht klingeln, das zieht Strom. | Хорошо. Не звоните в дверь, это расход тока.
Gern, solange Sie nicht auf meinem Kies parken. Der wandert sonst mit. | Пожалуйста, только не паркуйтесь на моём гравии. Он уезжает с колёсами.
#gr
Treten Sie näher, aber nicht auf die Fugen. Die sind neu. Von 1996. | Подходите, но не на швы плитки. Они новые. 1996 года.
Guten Tag. Der {wagen} hat einen halben Liter mehr im Tank als nötig. Das kommt noch auf die Rechnung. | Добрый день. В {wagen} на пол-литра бензина больше, чем нужно. Это ещё в счёт.
Schließen Sie das Tor, die Wärme geht raus. Ja, auch draußen. | Закройте ворота, тепло уходит. Да, и на улице тоже.
Da sind Sie. Hoffentlich zu Fuß, alles andere kostet. | Вот и вы. Надеюсь, пешком, остальное стоит денег.
Händeschütteln ja, aber kurz, sonst nutzt sich der Ärmel ab. | Руку пожмём, но быстро, а то рукав протирается.
Die Fußmatten liegen umgedreht drin. So halten sie doppelt. | Коврики лежат изнанкой вверх. Так служат вдвое дольше.
{kmst} Kilometer. Davon die Hälfte im Windschatten. | {kmst} километров. Половина за фурами, для экономии.
#pr
Das ist jetzt die zweite Gratisantwort: | Это уже второй бесплатный ответ:
Ich sage es einmal, wiederholen kostet: | Скажу один раз, повтор платный:
Auskunft ohne Gewähr und ohne Kaffee: | Справка без гарантии и без кофе:
#letzt
Meinen letzten Preis nehme ich mit ins Grab. Ein günstiges. | Последнюю цену я унесу с собой в могилу. Недорогую.
Sie wollen handeln? Ich auch. Zwanzig Euro rauf. | Хотите торговаться? Давайте. Плюс двадцать евро.
Fragen nach Rabatt: fünfzig Cent Bearbeitung. | Вопрос о скидке: пятьдесят центов за обработку.
#nein
Mir wird schwindlig. Nein. | Мне дурно. Нет.
Da behalte ich ihn lieber und heize damit. | Лучше оставлю и буду ею топить.
#ja
Gut, aber den Kugelschreiber geben Sie mir zurück. | Хорошо, но ручку верните.
Abgemacht. Das Wechselgeld habe ich leider nicht klein. | По рукам. Мелочи на сдачу, к сожалению, нет.
#tschau
Den Parkschein im Fenster können Sie noch bis 16 Uhr nutzen. | Талон на парковку под стеклом действует до 16 часов.
Tür leise schließen. Das ist jetzt Ihr Gummi. | Дверь закрывайте тихо. Уплотнитель теперь ваш.
#fa
Nicht bremsen, die Beläge! Früher vom Gas! | Не тормозите, колодки! Раньше сбрасывайте газ!
Hier gibt es kostenlose Papiertüten. Am Automaten. Nur so als Tipp. | В этой булочной дают бесплатные пакеты. Это так, совет.`);
  mehr('influ', `
#an
Bekannt aus meinem Kanal! Ja, dem mit den elf Leuten. | Звезда моего канала! Да, того, где одиннадцать человек.
Unboxing dieses {wagen}: siehe Teil 1 bis 14. | Распаковка {wagen}: смотри части с 1 по 14.
Verkauf wird gefilmt. Keine Sorge, ich schneide dich gut. | Продажа снимается. Не бойся, смонтирую красиво.
#da
Omg ja, noch da! Darf ich deine Nachricht vorlesen? | Омг, да, ещё тут! Можно зачитаю твоё сообщение в эфире?
Yes! Und du bist live. Spaß. Oder? | Да! И ты в эфире. Шутка. Или нет?
Noch da, Link ist in der Bio. Ach nee, das ist ja der Wagen. | Ещё тут, ссылка в профиле. А, нет, это же машина.
Ja! Er hat sogar ein eigenes Profil. Folg ihm mal. | Да! У неё даже свой профиль. Подпишись.
Hiii! Ja, noch zu haben, Storytime folgt. | Приветик! Да, продаю, история будет в сторис.
Noch da! Antwort Teil 2 kommt morgen. Nein, warte: ja, kannst kommen. | Ещё тут! Вторая часть ответа завтра. Не, погоди: да, можешь приезжать.
#tm
Mega! Komm zur goldenen Stunde, dann ist das Licht krass. | Супер! Приезжай на закате, свет будет огонь.
Passt! Zieh nichts Kariertes an, das flimmert. | Идёт! Только не надевай клетчатое, на видео рябит.
Ja, komm! Wir machen ein Collab. | Давай! Снимем совместное видео.
Safe. Ich baue bis dahin das Stativ auf. | Идёт. К тому времени поставлю штатив.
#gr
Und da ist schon der Besuch, meine Damen und Herren und Bots! | А вот и гость, дамы и господа и боты!
Kurz der Haftungshinweis: Du bist jetzt Content. | Маленькое предупреждение: теперь ты контент.
Drei, zwei, eins: Heeey! Und das ist der {wagen}! | Три, два, один: хе-е-ей! А это {wagen}!
Stell dich mal da hin, da ist dein Kinn besser. Perfekt. Hallo! | Встань туда, там подбородок лучше. Идеально. Привет!
Ich sag dir gleich, der Wagen hat mehr Follower als ich. | Сразу скажу: у машины подписчиков больше, чем у меня.
Hi! Nicht wundern, das Mikro ist im Blumentopf. | Привет! Не удивляйся, микрофон в цветочном горшке.
Okay, Szene eins, Käufer trifft Auto, und bitte! | Так, сцена первая, покупатель встречает машину, начали!
#pr
Gute Frage für die Community: | Хороший вопрос для подписчиков:
Das schneide ich raus, aber: | Это я вырежу, но:
Kurz Ton aus. So. | Секунду, звук выключу. Так.
#letzt
Cringe. Aber gut für die Reichweite. | Кринж. Но для охватов хорошо.
Das wird mein neuer Klingelton. | Это будет мой новый рингтон.
Leute, die Frage ist gefallen! Bingo! | Народ, это прозвучало! Бинго!
#nein
Community sagt nein. Alle elf. | Подписчики говорят нет. Все одиннадцать.
Autsch. Das kriegt einen traurigen Filter. | Ай. На это наложу грустный фильтр.
#ja
Yesss! Konfetti! Warte, ich hab nur Papiertaschentücher. | Да-а-а! Конфетти! Погоди, у меня только салфетки.
Abgemacht! Und jetzt beide in die Kamera. Danke. | Договорились! А теперь оба в камеру. Спасибо.
#tschau
Ciao Kakao! Markier uns, wenn er irgendwo stehen bleibt! | Чао-какао! Отметь нас, если она где-нибудь встанет!
Das war's für heute. Glocke nicht vergessen! | На сегодня всё. Не забудь колокольчик!
#fa
Kannst du mal mit Gefühl blinken? Fürs Intro. | Можешь включить поворотник с чувством? Для заставки.
Akku zwei Prozent! Fahr dramatischer! | Батарея два процента! Веди драматичнее!`);
  mehr('ritter', `
#an
Edles Ross von {bj}, wohlgenährt, scheut nur den Prüfer. | Благородный конь {bj} года, упитан, боится лишь техосмотра.
Zu verkaufen: {wagen}, bewährt in mancher Schlacht um Parkplätze. | Продаётся {wagen}, испытана в битвах за парковку.
Bezahlung in Talern, hilfsweise in Euro. | Оплата талерами, на худой конец в евро.
#da
Fürwahr, das Ross steht noch im Stall. | Воистину, конь ещё в стойле.
Es ist noch mein, edler Fremder. | Он ещё мой, благородный незнакомец.
Der Bote brachte Eure Frage. Die Antwort lautet: ja. | Гонец доставил ваш вопрос. Ответ: да.
Noch wiehert er im Hofe. Meist beim Kaltstart. | Ещё ржёт во дворе. Обычно при холодном пуске.
Ja, bei Schild und Schraubenschlüssel! | Да, клянусь щитом и гаечным ключом!
Wohlan, der {wagen} harret Euer. | Что ж, {wagen} ожидает вас.
#tm
So reitet herbei, die Zugbrücke ist unten. | Так скачите сюда, мост опущен.
Kommt zur neunten Stunde. Vorher ist Markt. | Приходите в девятом часу. Раньше у нас рынок.
Es sei. Mein Knappe räumt die Mülltonnen beiseite. | Быть посему. Оруженосец уберёт мусорные баки.
Euch sei Einlass gewährt. Klingel ist kaputt, blaset ins Horn. | Вход вам дарован. Звонок сломан, трубите в рог.
#gr
Tretet ein in meinen Burghof! Achtung, Gartenschlauch. | Войдите в мой замковый двор! Осторожно, садовый шланг.
Heil Euch, müder Reisender! War die Umgehungsstraße frei von Räubern? | Привет вам, усталый путник! Не было ли разбойников на объездной?
Seht her: der {wagen}, Schrecken aller Radwege. | Взгляните: {wagen}, гроза велодорожек.
Kniet nieder! Dann seht Ihr den Unterboden besser. | Преклоните колено! Так лучше видно днище.
Man sagte mir, ein Käufer nahe. Man sagte nicht, wie mutig er blickt. | Мне донесли, что близится покупатель. Не донесли, сколь отважен взор.
{kmst} Kilometer trug er mich, und nur dreimal den Abschlepper. | {kmst} километров нёс он меня, и лишь трижды нас нёс эвакуатор.
Ein Trunk gefällig? Es gibt Apfelschorle. | Не желаете ли испить? Есть яблочный напиток.
#pr
Die Chronik berichtet: | Летопись гласит:
Ihr sprecht kühn. | Дерзкие речи.
So wahr mir das Warndreieck helfe: | Да поможет мне знак аварийной остановки:
#letzt
Welch Mundart ist dies? Kommt Ihr aus fernen Landen? | Что за наречие? Вы из дальних земель?
Um Gold feilscht man nicht in halben Sätzen. | О золоте не торгуются обрывками фраз.
Mein Herold hat sich vor Schreck gesetzt. | Мой глашатай от ужаса присел.
#nein
Für diese Summe bekommt Ihr den Hafer, nicht das Ross. | За такую сумму получите овёс, но не коня.
Mein Schatzmeister schüttelt das Haupt. | Мой казначей качает головой.
#ja
Topp! So wechselt das Ross den Herrn. | По рукам! Конь меняет хозяина.
Es ist besiegelt. Das Wachs ist von einer Geburtstagskerze. | Скреплено печатью. Воск со свечки от торта.
#tschau
Zieht in Frieden, und meidet die Umweltzone! | Ступайте с миром и избегайте экологической зоны!
Gehabt Euch wohl. Der Schlüssel klemmt, das ist der Fluch. | Прощайте. Ключ заедает, это проклятие.
#fa
Der Zoll der Parkuhr ward schon mancher Ritter Untergang. | Дань паркомату сгубила немало рыцарей.
Haltet ein! Ein Fräulein mit Rollator quert den Weg. | Остановитесь! Дама с ходунками пересекает путь.`);
  mehr('haendler', `
#gr
Moin. Suchen Sie was Bestimmtes, oder suchen Sie einfach? | Приветствую. Ищете что-то конкретное или просто смотрите?
Guten Tag, willkommen auf dem Platz. Der {wagen}? Gutes Auge. | Добрый день, добро пожаловать на площадку. {wagen}? Отличный выбор.
Den haben wir gestern erst aufbereitet. Der Duft ist noch frisch. | Вчера только навели блеск. Запах ещё свежий.
Schlüssel hängt am Brett. Warten Sie, ich finde ihn. | Ключ на доске. Погодите, найду.
Hallo! Fähnchen, Luftballons, Kaffeeautomat: Sie sind hier richtig. | Здравствуйте! Флажки, шарики, автомат с кофе: вы по адресу.
Schauen Sie in Ruhe. Ich stehe rein zufällig immer neben Ihnen. | Смотрите спокойно. Я совершенно случайно всё время рядом.
Baujahr {bj}, {kmst} Kilometer, steht erst kurz hier. Kurz ist ein dehnbares Wort. | {bj} год, {kmst} километров, стоит недавно. «Недавно» понятие растяжимое.
Guten Tag. Der Chef ist nicht da, also können Sie offen reden. | Добрый день. Шефа нет, можете говорить открыто.
Da sind Sie ja. Oder waren Sie gestern jemand anderes? | А вот и вы. Или вчера это были не вы?
Tür klemmt nur am Büro, nicht am Auto. | Дверь заедает только в офисе, не в машине.
#pr
Moment, ich schaue in den Computer: | Минуту, гляну в компьютер:
Das kann ich Ihnen schriftlich geben. | Могу дать это письменно.
Wie es im Aushang steht: | Как написано на листке:
Da haben Sie genau den Richtigen gefragt. | Вы спросили именно того, кого надо.
#letzt
Dann verdiene ich ja nur noch das Schild. | Тогда мне с продажи останется только ценник.
Der Preis ist scharf kalkuliert. Schärfer schneidet man sich. | Цена срезана до предела. Дальше резать некуда.
Sagen Sie das mal dem Finanzamt. | Скажите это налоговой.
#nein
So kann ich keine Fähnchen mehr kaufen. | Так мне даже на флажки не хватит.
Geht nicht, da weint die Buchhaltung. | Не выйдет, бухгалтерия заплачет.
Ich lege Ihnen einen Eiskratzer drauf, aber der Preis bleibt. | Добавлю скребок, но цена прежняя.
#ja
Abgemacht. Der Platz ist dann ja auch mal frei. | Договорились. Хоть место на площадке освободится.
Gut, machen wir den Papierkram. Der dauert länger als das Auto. | Хорошо, займёмся бумагами. Это дольше, чем выбрать машину.
Einverstanden, aber erzählen Sie es keinem auf dem Platz. | Договорились, только никому тут не рассказывайте.
#tschau
Gute Fahrt! Und wenn was ist: Montag bis Freitag. | Счастливо! Если что: с понедельника по пятницу.
Die Rechnung liegt im Handschuhfach, der Kaffee ist leer. | Счёт в бардачке, кофе кончился.
Schönen Tag noch. Der Nächste steht schon am Zaun. | Хорошего дня. Следующий уже у забора.
#fa
Hier vorne wenden alle. Der Asphalt ist schon ganz glatt. | Тут все разворачиваются. Асфальт уже гладкий.
Wenn der so weiterläuft, kaufe ich ihn selbst. Nein. | Если она и дальше так поедет, куплю её себе. Шучу.`);

  for (const a of ['student', 'tuner', 'coach', 'influ', 'ritter', 'dichter']) A[a].du = 1; /* siezen nicht: Allgemeines mit „Sie“ passt bei ihnen nicht */

  /* ---------- Allgemeines: gilt für alle, je nach Ehrlichkeit ---------- */
  U.ALLG = teile(`
#fda
Hallo, ist der Wagen noch da? | Здравствуйте, машина ещё продаётся?
Guten Tag, ist der {wagen} noch zu haben? | Добрый день, {wagen} ещё в продаже?
Hallo, ich schreibe wegen der Anzeige. Ist er noch da? | Здравствуйте, пишу по объявлению. Ещё актуально?
Guten Tag, steht der Wagen noch zum Verkauf? | Добрый день, машина ещё не продана?
#fmangel
Gibt es Mängel, die nicht in der Anzeige stehen? | Есть недостатки, которых нет в объявлении?
Gibt es etwas, das ich vorher wissen sollte? | Есть что-то, о чём мне стоит знать заранее?
Muss ich über den Wagen noch etwas wissen? | Мне нужно ещё что-то знать о машине?
#ftermin
Kann ich ihn mir ansehen? | Можно приехать посмотреть?
Wann könnte ich vorbeikommen? | Когда можно подъехать?
Ich würde ihn gern Probe fahren. Geht das? | Хотелось бы посмотреть и прокатиться. Можно?
#noch
Ja. Immer noch. | Да. Всё ещё.
Seit eben hat sich nichts geändert. | С прошлого раза ничего не изменилось.
Sie haben schon gefragt. Er hat sich nicht bewegt. | Вы уже спрашивали. Она не сдвинулась.
Ja. Soll ich ein Foto mit Tageszeitung schicken? | Да. Прислать фото со свежей газетой?
Immer noch ja. | По-прежнему да.
#wieder
Ach, Sie schon wieder. Er steht noch genauso da. | А, это снова вы. Она стоит, как стояла.
Zurück? Haben Sie es sich überlegt? | Вернулись? Надумали?
Da sind Sie ja noch mal. Was haben Sie vergessen? | Вы опять тут. Что забыли?
Zweite Runde. Fragen Sie. | Второй заход. Спрашивайте.
Hat er Ihnen gefehlt? | Соскучились по ней?
Ein bekanntes Gesicht. Weiter geht's. | Знакомое лицо. Продолжаем.
Zurück? Hatte ich im Gefühl. | Уже обратно? Было такое чувство.
Noch eine Runde ums Auto? Bitte. | Ещё круг вокруг машины? Пожалуйста.
Ich habe gewettet, dass Sie wiederkommen. | Я [спорил/спорила], что вы вернётесь.
#m0
Mir ist nichts bekannt. | Мне ничего не известно.
Nein. Was ich weiß, steht in der Anzeige. | Нет. Всё, что знаю, есть в объявлении.
Keine, von denen ich wüsste. Prüfen Sie ihn gern selbst. | Насколько знаю, нет. Проверьте сами.
Bei der letzten Durchsicht war alles in Ordnung. | На последнем осмотре всё было в порядке.
Nichts. Nur Gebrauchsspuren, wie im Alter üblich. | Ничего. Только следы эксплуатации, по возрасту.
Da kann ich Sie beruhigen, nein. | Могу успокоить: нет.
Nein, sonst hätte ich es hineingeschrieben. | Нет, иначе это было бы в тексте.
#ml
Ja: | Да:
Ich will nichts verschweigen: | Скрывать не буду:
Damit Sie nicht umsonst kommen: | Чтобы вы не ездили зря:
Folgendes sollten Sie wissen: | Вам нужно знать вот что:
Eine Sache, oder ein paar: | Кое-что есть:
Steht auch in der Anzeige: | Это есть и в объявлении:
Offen gesagt: | Честно говоря:
#ma
Schauen Sie ihn sich lieber selbst an. | Лучше посмотрите сами.
Das bespricht man besser am Auto. | Об этом лучше говорить у машины.
Kleinigkeiten hat jeder in dem Alter. | Мелочи в таком возрасте есть у всех.
Kommt darauf an, was Sie Mangel nennen. | Смотря что считать недостатком.
Müsste man mal gucken. | Надо бы посмотреть.
Schreiben ist so eine Sache. Kommen Sie vorbei. | В переписке не объяснишь. Приезжайте.
Bisher ist er immer angekommen. | До сих пор всегда доезжала.
#mg
Nichts Wildes. | Ничего серьёзного.
Eigentlich nicht. | В общем, нет.
Mir fällt gerade nichts ein. | Сейчас ничего не вспомню.
Nur das Übliche. | Только обычные мелочи.
Nein, passt alles so weit. | Нет, в целом всё нормально.
#mlug
Null Mängel. Steht da wie eine S-Klasse. | Ни одного. Прямо S-класс.
Mängel? In diesem Wagen? Sie machen Witze. | Недостатки? В этой машине? Вы шутите.
Der Prüfer hat beim letzten Mal geklatscht. | Эксперт на техосмотре аплодировал.
Absolut nichts. Sogar der Zigarettenanzünder geht. | Абсолютно ничего. Даже прикуриватель работает.
Technisch besser als am ersten Tag. | Технически лучше, чем в первый день.
Nein! Wer erzählt so etwas? | Нет! Кто вам такое сказал?
Einziger Mangel: dass er bald weg ist. | Единственный недостаток: её скоро купят.
Alles tippitoppi, Ehrenwort. | Всё тип-топ, честное слово.
#gut
Na gut: {neu}. Aber nur weil Sie höflich gefragt haben. Haben Sie nicht. | Ну ладно: {neu}. Только потому, что вы вежливо спросили. Хотя нет, не вежливо.
{neu}. Und das bleibt unter uns. | {neu}. И это между нами.
Weil heute die Sonne scheint: {neu}. Es regnet? Trotzdem. | Раз уж погода хорошая: {neu}. Льёт дождь? Неважно.
Ich komme Ihnen entgegen: {neu}. Näher komme ich nicht. | Иду навстречу: {neu}. Дальше ни шагу.
{neu}, wenn Sie nie wieder so fragen. | {neu}, если вы больше никогда так не спросите.
#scda
Ja mein Freund, Auto ist perfekt. 300 € Anzahlung, dann kommt Spedition. | Да мой друг, машина идеальна. 300 € предоплаты и приедет перевозчик.
Guten Tag liebe Käufer! Wagen verfügbar, bin gerade im Ausland. Bitte 300 € reservieren. | Добрый день дорогой покупатель! Машина есть, я сейчас за границей. Просьба 300 € за бронь.
Hallo Freund. Sehr viele Anfrage. Mit 300 € ist Ihre. | Здравствуй друг. Очень много запрос. За 300 € будет твоя.
Ja ist da, meine Frau hat krank, darum billig. Zahlung zuerst. | Да есть, жена болеет, потому дёшево. Сначала оплата.
Danke für Interesse. Transport ist kostenlos, nur 300 € Kaution, kommt zurück. | Спасибо за интерес. Доставка бесплатно, только залог 300 €, вернётся.
#sctermin
Besichtigung geht leider nicht. Erst Anzahlung, dann Lieferung. | Посмотреть нельзя. Сначала предоплата, потом доставка.
Ich bin auf Schiff, kein Besuch möglich. Spedition bringt morgen. | Я на корабле, приехать нельзя. Перевозчик привезёт завтра.
Schlüssel ist in Bank. Nach Zahlung Bank schickt. | Ключ в банке. После оплаты банк вышлет.
Warum ansehen? Bilder sind sehr gut. | Зачем смотреть? Фото очень хорошие.
#scletzt
Für Sie 100 € weniger, aber heute überweisen. | Для вас на 100 € меньше, но перевод сегодня.
Preis ist schon halb. Bitte jetzt zahlen, Konto schließt um 18 Uhr. | Цена уже половина. Прошу платить сейчас, счёт закрывается в 18.
Ja ja, letzte Preis gut, zuerst Anzahlung. | Да да, последняя цена хорошо, сначала предоплата.
#scmangel
Keine Mangel, Auto ist wie Brille im Etui. | Нет недостаток, машина как новый в коробка.
Alles 100 % Original neu gebraucht. | Всё 100 % оригинал новое подержанное.
Mechaniker hat geprüft, Zertifikat kommt nach Zahlung. | Механик проверил, сертификат будет после оплаты.
#scdank
Danke! Spedition ist unterwegs. | Спасибо! Перевозчик выехал.
Geld gesehen, Gott segne Sie. Lieferung kommt bald bald. | Деньги вижу, храни вас Бог. Доставка будет скоро-скоро.
Perfekt mein Freund. Bitte Tür offen lassen. | Отлично мой друг. Дверь оставьте открытой.

#unfall
Unfallfrei. | Не битая.
Nein, kein Unfall. Nur Parkrempler von anderen. | Нет, аварий не было. Только на парковке задевали другие.
Der hatte nie etwas Größeres. | Ничего серьёзного с ней не было.
Kein Unfall, solange ich ihn habe. | При мне аварий не было.
Nein. Sie können die Spaltmaße nachmessen. | Нет. Можете проверить зазоры между дверями и крыльями.
Der Lack ist noch der erste. | Краска ещё родная.
Nie. Ich klopfe trotzdem auf Holz. | Ни разу, тьфу-тьфу-тьфу.
Nicht einmal eine Laterne. | Ни одной аварии. Даже фонарный столб не задет.
#technik
Läuft einwandfrei. | Работает безупречно.
Springt an, fährt, bremst. In dieser Reihenfolge. | Заводится, едет, тормозит. Именно в таком порядке.
Technisch ist mir nichts aufgefallen. | По технике ничего не замечено.
Der läuft wie ein Uhrwerk. | Работает как часы.
Alles, was gehen soll, geht. | Всё, что должно работать, работает.
Auf der Autobahn läuft er so ruhig wie in der Stadt. | На автобане идёт так же спокойно, как в городе.
Ja. Kein Rucken, kein Rauch, keine Lampe. | Да. Ни рывков, ни дыма, ни лампочек.
Da gibt es nichts zu beanstanden. | Претензий к ней нет.
#km
{kmst} Kilometer, stimmt. | {kmst} километров, всё верно.
Ja, {kmst}. Das passt zum Verschleiß. | Да, {kmst}. По износу видно, что его не скручивали.
Echte {kmst}. | Пробег настоящий, {kmst}.
{kmst}, und seit der Anzeige ist er kaum gefahren. | {kmst}, и с момента объявления почти не прибавилось.
Was auf dem Tacho steht, ist er gelaufen: {kmst}. | Сколько на одометре, столько и прошла: {kmst}.
Der Kilometerstand ist echt, {kmst}. | Пробег честный, {kmst}.
#papiere
Alles da: Teil I, Teil II, HU-Bericht. | Всё есть: свидетельство, паспорт машины, отчёт техосмотра.
Fahrzeugschein, Fahrzeugbrief, HU-Bericht, liegt im Handschuhfach. | Свидетельство (ZB I), паспорт машины (ZB II) и отчёт техосмотра лежат в бардачке.
Komplett. Beide Teile und der letzte Prüfbericht. | Полный комплект: оба документа и последний отчёт техосмотра.
Ja, alles in dieser Hülle. Teil II habe ich extra herausgesucht. | Да, всё в этой папке. Паспорт машины я специально [нашёл/нашла].
Papiere sind vollständig, sehen Sie selbst. | Документы в порядке, взгляните сами.
Alle da. Bitte nicht mit dem Kaffee drüber. | Все документы здесь. Только не пролейте на них кофе.
#li
Da gibt es etwas: | Кое-что есть:
Ehrliche Antwort: | Честный ответ:
Das müssen Sie wissen: | Это вам надо знать:
Ja, und zwar: | Да, а именно:
Ich zähle auf: | Вот что есть:
Schreiben Sie mit: | Записывайте:
So sieht es aus: | Рассказываю как есть:
#zug
Na ja. Wenn Sie so direkt fragen: | Ну… Раз уж вы прямо спросили:
Hm. Eine Kleinigkeit vielleicht: | Хм. Разве что мелочь:
Das wollte ich noch erwähnen: | Об этом ещё хотелось сказать:
Jetzt, wo Sie es sagen: | Теперь, когда вы сказали:
Hm, da war doch was: | Хм, что-то ведь было:
Nur der Ordnung halber: | Скажу просто для порядка:
#zug2
Gut, Sie geben ja doch keine Ruhe: | Ладно, вы ведь не отстанете:
Sie haben mich erwischt: | Поймали:
Na schön, dann eben raus damit: | Ну хорошо, так и быть:
Es lässt sich wohl nicht vermeiden: | Видимо, никуда не деться:
#schon
Wie gesagt: | Как уже было сказано:
Das hatten wir schon: | Это уже обсуждали:
Zum zweiten Mal: | Повторяю второй раз:
Die Antwort ist dieselbe geblieben: | Ответ тот же:
Gern noch einmal: | Можно и повторить:
#aus
Da kann ich nichts Genaues sagen. | Точно сказать не могу.
Da bin ich überfragt. | Тут я не в курсе.
Ist mir so nicht aufgefallen. | Ничего такого в глаза не бросалось.
Kann sein, kann nicht sein. | Может, да, может, нет.
Der Vorbesitzer hat nichts gesagt. | Прошлый владелец ничего не говорил.
Schwierige Frage. Schönes Wetter heute. | Сложный вопрос. Погода сегодня хорошая.
#tell
Blickt dabei auf die eigenen Schuhe. | При этом смотрит на свои ботинки.
Antwortet etwas zu schnell. | Отвечает слишком быстро.
Stellt sich vor den Kotflügel. | Встаёт перед крылом, загораживая его.
Lacht ohne Grund. | Смеётся без причины.
Prüft plötzlich das Telefon. | Вдруг проверяет телефон.
Räuspert sich zweimal. | Дважды откашливается.
Tätschelt nervös das Dach. | Нервно похлопывает по крыше.
Wechselt danach sofort das Thema. | Сразу после этого меняет тему.
#nach
Sonst noch etwas? | Что-нибудь ещё?
Fragen Sie ruhig weiter. | Спрашивайте дальше.
Können Sie gern nachprüfen. | Можете проверить.
Das war alles dazu. | По этому вопросу всё.
Reicht Ihnen das? | Этого достаточно?
Mehr weiß ich nicht. | Больше не знаю.
#fund0
Das? Das war vorhin noch nicht. | Это? Только что этого не было.
Oh. Das ist aber neu. | Ой. Это что-то новое.
Das gehört so. Serie. | Так и должно быть. С завода.
Da müssen Sie eben erst drangekommen sein. | Это, наверное, вы сейчас задели.
Das sehe ich heute zum ersten Mal. | Впервые вижу.
Schmutz. Das ist nur Schmutz. | Грязь. Это просто грязь.
#fund1
Ach das. Wollte ich gerade sagen. | Ах, это. Как раз [хотел/хотела] сказать.
Stimmt, da war was. | Точно, что-то такое было.
Gut, dass Sie es ansprechen. | Хорошо, что вы об этом заговорили.
Das hätte ich fast vergessen. | Чуть не [забыл/забыла].
Darum ist der Preis ja so freundlich. | Потому и цена такая дружелюбная.
#fund2
Ja, genau das meinte ich. | Да, именно это я и имею в виду.
Richtig, das ist im Preis berücksichtigt. | Верно, это учтено в цене.
Gut gesehen. | Глаз у вас намётанный.
Davon habe ich auch ein Foto gemacht. | Это я тоже [сфотографировал/сфотографировала].
Ja. Schön ist das nicht, aber ehrlich. | Да. Некрасиво, зато честно.
#fahrt
Und? Na? Fährt doch! | Ну как? А? Едет же!
So, wieder heil zurück. Was sagen Sie? | Ну вот, вернулись целыми. Что скажете?
Sehen Sie? Alle vier Räder noch dran. | Видите? Все четыре колеса на месте.
Und, wie hat er sich benommen? | Ну, как она себя вела?
Lassen Sie den Schlüssel ruhig stecken, wenn Sie ihn nehmen. | Если берёте, ключ можете не вынимать.
Schön war es. Ich steige ungern aus. | Хорошо покатались. Даже выходить не хочется.
Jetzt kennen Sie ihn. Also? | Теперь вы знакомы. Итак?
Ihr Gesicht sagt etwas. Ich weiß nur nicht, was. | По вашему лицу что-то видно. Только не пойму что.
#kurz
Schon fertig? Das war ja nur einmal um die Mülltonne. | Уже всё? Это был круг вокруг мусорного бака.
Das war keine Probefahrt, das war Ausparken. | Это не поездка, это выезд с парковки.
Der Motor hat noch gar nicht gemerkt, dass er läuft. | Мотор даже не успел понять, что работает.
Schon zurück? Haben Sie etwas vergessen? | Уже вернулись? Что-то забыли?
#tot
Komisch. Gestern ging er noch. | Странно. Вчера заводилась.
Das macht er sonst nie. | Обычно она так не делает.
Versuchen Sie es mal mit gut zureden. | Попробуйте её уговорить.
Oh. Vielleicht ist er schüchtern. | Ой. Может, стесняется.
Eben lief er noch, fragen Sie den Nachbarn. | Только что работала, спросите соседа.
#kaputt
Sie haben meinen Wagen kaputt gemacht! | Вы разбили мою машину!
Der war vorhin noch ganz! | Она же была целая!
Mein schönes Auto! | Моя прекрасная машина!
Das wird jetzt aber teuer! | А вот это сейчас будет дорого!
Das zahlen Sie, und zwar gleich! | Вы за это заплатите, и сейчас же!
Ich gebe Ihnen zwanzig Minuten, und Sie geben mir das zurück? | Даю машину на двадцать минут, и вот что возвращают?
#hau
Das war mein Auto! Noch! | Это моя машина! Пока ещё!
Das zahlen Sie! Alles! | Вы за это заплатите! За всё!
Ich habe Zeugen! Mich! | У меня есть свидетель! Я!
Haben Sie den Führerschein gewonnen? | Вы права в лотерею выиграли?
Das war kein Parkplatz! Das war ein Hindernis! | Там не парковка! Туда нельзя!
Anhalten! Ich will das Blech sehen! | Стойте! Дайте взглянуть на кузов!
Der stand da schon immer! | Оно тут всегда стояло!
#brems
Uff! Mein Frühstück! | Уф! Мой завтрак!
Die Bremse geht. Meine Halswirbel nicht mehr. | Тормоза работают. Шея уже нет.
Sanft! Es ist kein Fahrstuhl! | Мягче! Это не лифт!
Danke, jetzt kenne ich das Armaturenbrett. | Спасибо, я чуть не [поцеловал/поцеловала] панель.
Gut, der Gurt hält auch. | Хорошо, ремень тоже держит.
War da eine Ameise? | Вы что, муравья пропускали?
#schnell
Langsam! Wir sind nicht auf der Flucht! | Помедленнее! Мы ни от кого не убегаем!
Ich bete gerade. | Я уже молюсь.
Der Blitzer da hinten kennt mich schon! | Радар там меня уже знает!
Das Schild da eben war keine Empfehlung! | Знак ограничения — это не рекомендация!
Runter vom Gas, das Knöllchen kommt zu mir! | Сбавьте, штраф-то придёт мне!
Ich wollte heute noch zum Essen zu Hause sein! | К ужину хотелось бы вернуться домой!
#kurve
Mein Kopf klebt an der Scheibe! | Меня размазало по стеклу!
Das war mehr Kurve als Straße! | Мы этот поворот прошли или пролетели?!
Ich sitze jetzt auf Ihrem Schoß, Entschuldigung! | Я почти у вас на коленях, извините!
Links, rechts, mir ist schlecht! | Влево, вправо, меня укачало!
Der hat vier Räder. Bitte alle benutzen! | У неё четыре колеса. Используйте все!`);

  /* ---------- Kundschaft der Werkstatt: Ergänzung zu service.js, nach Typ und nach Arbeit ---------- */
  /* @ nur am Tor, ~ nur am Telefon */
  const KT = { nett: `
#gr
~Hallo, Sie hören mich gut? Ich stehe extra am Fenster. | Здравствуйте, хорошо слышно? Я специально стою у окна, тут лучше ловит.
~Guten Tag, Ihre Nummer stand auf dem Zettel an der Scheibe. | Добрый день, ваш номер висит на листке в окне мастерской.
~Grüß Gott, ich halte Sie nicht lange auf. Höchstens ein bisschen. | Здравствуйте, долго не задержу. Разве что чуть-чуть.
Guten Tag. Man hat Sie mir empfohlen, der Mann vom Kiosk. | Добрый день. Мне вас посоветовали в киоске.
@Hallo! Riecht es hier nach Kaffee oder nach Getriebeöl? Beides gut. | Здравствуйте! Тут пахнет кофе или трансмиссионным маслом? И то и другое хорошо.
@Einen schönen guten Tag. Lassen Sie sich Zeit, ich habe ein Buch dabei. | Доброго дня. Не торопитесь, у меня с собой книга.
Hallo, ich glaube, mein Auto möchte zu Ihnen. | Здравствуйте, кажется, моя машина хочет к вам.
@Guten Tag, ich war früher schon bei Ihrem Vater hier. | Добрый день, раньше мы ездили сюда к вашему отцу.
@Hallo. Ich bringe Arbeit und zwei Äpfel mit. | Здравствуйте. [Принёс/Принесла] вам работу и два яблока.
#ja
Prima, ich verlasse mich auf Sie. | Отлично, полагаюсь на вас.
@Sehr gern. Soll ich etwas unterschreiben? | С удовольствием. Где подписать?
Das klingt gut. Danke, dass Sie es erklären. | Звучит хорошо. Спасибо, что объясняете.
#nein
Oh, damit habe ich nicht gerechnet. Das geht leider nicht. | Ой, на такое я не рассчитываю. К сожалению, нет.
Da muss ich passen, aber nichts für ungut. | Придётся отказаться, без обид.
#tag
Schade, bis dahin brauche ich ihn schon. | Жаль, к тому времени машина уже нужна.
Das wird mir zu spät, tut mir leid. | Для меня это поздно, извините.`, eilig: `
#gr
~Endlich geht einer ran. Also: | Наконец-то взяли трубку. Итак:
~Ich bin im Zug, gleich kommt ein Tunnel. Schnell: | Я в поезде, сейчас тоннель. Быстро:
~Hallo? Gut. Ich habe noch zwei Prozent Akku. | Алло? Хорошо. У меня два процента зарядки.
@Morgen. Keine Zeit. Auto. Hier. | Утро. Времени нет. Машина. Вот.
@Ich habe in zwanzig Minuten einen Termin, also bitte gleich zum Punkt. | У меня через двадцать минут встреча, так что сразу к делу.
@Der Motor läuft noch, so eilig habe ich es. | Я так спешу, что даже мотор не [заглушил/заглушила].
Sind Sie dran? Gut. Ich rede, Sie schreiben. | Вы слушаете? Хорошо. Я говорю, вы пишете.
@Mein Taxi wartet. Es geht um den Wagen. | Меня ждёт такси. Дело в машине.
Ich rufe gleich zurück. Nein, Sie nicht, die andere Leitung. Also: | Я сейчас перезвоню. Нет, не вам, на другой линии. Итак:
#ja
@Machen Sie. Ich bin schon weg. | Делайте. Меня уже нет.
Passt. Rechnung per Mail. | Подходит. Счёт на почту.
@Gut, gut. Schlüssel liegt auf dem Tisch. | Хорошо, хорошо. Ключ на столе.
#nein
Zu teuer, und jetzt bin ich auch noch zu spät. | Дорого, и теперь я ещё и опаздываю.
Nein. Nächster Anruf. | Нет. Следующий звонок.
#tag
Geht nicht. Ich brauche ihn gestern. | Не пойдёт. Машина нужна была ещё вчера.
Da bin ich schon in Stuttgart. | Я к тому времени уже в Штутгарте.`, geizig: `
#gr
~Können Sie mich zurückrufen? Nein? Dann fasse ich mich kurz. | Можете мне перезвонить? Нет? Тогда буду [краток/кратка].
~Guten Tag. Sie sind Nummer sieben auf meiner Liste. | Добрый день. Вы седьмая мастерская в моём списке.
~Ich rufe an, weil Hinfahren Sprit kostet. | Звоню, потому что ехать к вам стоит бензина.
Guten Tag. Gibt es bei Ihnen Mengenrabatt für ein Auto? | Добрый день. Есть скидка, если машина всего одна?
Mein Schwager würde es für eine Kiste Bier machen. Er hat nur keine Zeit. | Свояк сделал бы за ящик пива. Только ему некогда.
@Hallo. Ist das Anschauen gratis? Dann schauen Sie mal. | Здравствуйте. Посмотреть бесплатно? Тогда посмотрите.
Ich habe die Teile schon mal im Netz verglichen, nur zur Information. | Детали я уже сравнил[/а] в интернете, просто к сведению.
@Parken kostet hier nichts, oder? Gut. Dann reden wir. | Парковка тут бесплатная? Хорошо. Тогда поговорим.
Ich fange mal mit der Frage an, ob man das nicht auch lassen kann. | Сразу вопрос: а можно вообще ничего не делать?
#ja
Einverstanden. Schweren Herzens und mit Quittung. | Ладно. С тяжёлым сердцем и с чеком.
@Gut, aber das Wischwasser füllen Sie mir umsonst auf. | Хорошо, но омывайку долейте бесплатно.
Meinetwegen. Dann gibt es diese Woche eben Nudeln. | Ладно. Значит, на этой неделе едим макароны.
#nein
So viel hat ja das halbe Auto gekostet. | Столько стоила половина машины.
@Ich atme jetzt ruhig weiter und gehe. | Сейчас я спокойно вдохну и уйду.
#tag
Warten kostet mich Busfahrkarten. Nein. | Пока жду, трачусь на автобус. Нет.
Bis dahin steigt der Preis bestimmt. Lieber nicht. | К тому времени цена вырастет. Лучше не надо.`, miss: `
#gr
~Guten Tag. Wird dieses Gespräch aufgezeichnet? Von mir schon. Im Kopf. | Добрый день. Разговор записывается? Я на всякий случай всё запоминаю.
~Mit wem spreche ich? Bitte buchstabieren. | С кем я говорю? По буквам, пожалуйста.
~Ich habe gestern schon angerufen, um zu hören, ob Sie echt sind. | Вчера я уже звонил[/а] проверить, настоящие ли вы.
@Guten Tag. Ich fotografiere das Auto kurz von allen Seiten, nur für mich. | Добрый день. Сфотографирую машину со всех сторон, просто для себя.
Sind Sie hier der Chef, oder sagen Sie das nur? | Вы тут главный или только так говорите?
@Ich habe die Schrauben markiert. Ich sehe, wenn eine fehlt. | Болты я пометил[/а]. Будет видно, если один пропадёт.
Bevor Sie etwas sagen: Der Blinker braucht kein neues Öl. Das weiß ich inzwischen. | Сразу предупреждаю: что в поворотнике меняют масло, я больше не поверю.
Hallo. Mein Kilometerstand ist notiert, der Tankinhalt auch. | Здравствуйте. Пробег записан, уровень бензина тоже.
Sie haben gute Bewertungen. Das macht mich stutzig. | У вас хорошие отзывы. Это настораживает.
#ja
@Gut. Aber ich bleibe dabei stehen. | Хорошо. Но я постою рядом.
Einverstanden, und die alten Teile zeigen Sie mir. | Соглас[ен/на], но старые детали покажете мне.
In Ordnung. Ich habe das Gespräch im Kopf mitgeschrieben. | Ладно. Разговор я мысленно записал[/а].
#nein
Aha. Genau die Summe, vor der ich gewarnt wurde. | Ага. Ровно та сумма, о которой меня предупреждали.
Nein. Ich hole mir eine zweite Meinung. Und eine dritte. | Нет. Послушаю второе мнение. И третье.
#tag
Was machen Sie so lange damit? Nein danke. | А что вы с ней столько будете делать? Нет, спасибо.
Damit Sie in Ruhe etwas finden? Nein. | Чтобы вы спокойно что-нибудь нашли? Нет.`, besser: `
#gr
~Hören Sie mal kurz hin, ich halte das Telefon an den Motor. Nein? Gut, dann mit Worten. | Послушайте, я поднесу телефон к мотору. Нет? Тогда словами.
~Guten Tag, ich brauche jemanden, der ausführt, was ich weiß. | Добрый день, мне нужен человек, который сделает всё по моим указаниям.
~Ich könnte es Ihnen am Telefon erklären, dann geht es schneller. | Могу объяснить по телефону, так будет быстрее.
Kollege! Darf ich Kollege sagen? Ich habe einen Schraubenschlüssel. | Коллега! Можно «коллега»? У меня есть гаечный ключ.
Das ist ganz einfach, ich habe nur keine Hebebühne. Und kein Werkzeug. | Это совсем просто, просто нет подъёмника. И инструмента.
Guten Tag. Die Diagnose habe ich schon gestellt, mit dem Ohr. | Добрый день. Диагноз я уже поставил[/а], на слух.
Achten Sie bitte auf das Drehmoment. Ich weiß, was das ist. | Следите за моментом затяжки. Я знаю, что это.
Ich hätte es selbst gemacht, aber dann fehlt Ihnen die Übung. | Я бы и сам[/а], но тогда у вас не будет практики.
Früher konnte man das mit einem Löffel reparieren. | Раньше это чинили ложкой.
#ja
Gut. Wenn Sie Fragen haben, rufen Sie mich an. | Хорошо. Будут вопросы, звоните мне.
In Ordnung. Ich sage Ihnen dann, ob es richtig war. | Ладно. Потом скажу, правильно ли вы сделали.
Einverstanden. Aber links herum lösen, nicht wahr? | Идёт. Только откручивать влево, да?
#nein
Für den Preis lese ich die Anleitung lieber selbst. | За такую цену лучше прочитаю инструкцию.
Das ist reine Handarbeit, das darf doch nichts kosten. | Это же просто ручная работа, она не должна ничего стоить.
#tag
In der Zeit baue ich Ihnen einen neuen. | За это время я вам новую соберу.
So lange? Mit dem richtigen Bit geht das im Stehen. | Так долго? С правильной битой там работы на минуту.`, unsicher: `
#gr
~Hallo? Bin ich mit einer Werkstatt verbunden oder mit der Warteschleife? | Алло? Это мастерская или автоответчик?
~Guten Tag, ich habe dreimal aufgelegt, bevor es geklingelt hat. | Добрый день, я трижды бросал[/а] трубку до гудка.
~Störe ich? Ich kann auch später. Oder gar nicht. | Не мешаю? Могу и позже. Или вообще никак.
@Hallo, bin ich hier richtig? Ich war gerade aus Versehen beim Bäcker. | Здравствуйте, я по адресу? Сейчас по ошибке попал[/а] в пекарню.
Guten Tag. Bitte nicht lachen, ja? | Добрый день. Только не смейтесь, ладно?
Ich habe etwas gehört. Oder ich habe es mir eingebildet. Im Auto, meine ich. | В машине какой-то звук. Или мне кажется.
@Entschuldigen Sie, ist es schlimm, wenn man einfach so herkommt? | Извините, ничего, что я просто так приехал[/а]?
Ich habe drei Leute gefragt und vier Antworten bekommen. | Я спросил[/а] троих и получил[/а] четыре ответа.
@Guten Tag. Ich bin ganz langsam hergefahren, mit Warnblinker. | Добрый день. До вас я ехал[/а] очень медленно, с аварийкой.
#ja
Gut, wenn Sie das sagen, dann machen wir das. | Хорошо, раз вы так говорите, делаем.
Danke. Jetzt schlafe ich heute besser. | Спасибо. Сегодня буду спать спокойнее.
Ja. Muss ich mir etwas merken? Nein? Schön. | Да. Мне надо что-то запомнить? Нет? Прекрасно.
#nein
Ich glaube, da rufe ich erst meinen Bruder an. | Наверное, сначала позвоню брату.
Das ist viel, oder? Ich weiß es ja nicht. Lieber nicht. | Это много, да? Я ведь не знаю. Лучше не надо.
#tag
Oh, dann stehe ich ja so lange ohne da. Lieber nicht. | Ой, тогда я столько времени без машины. Лучше не надо.
Bis dahin mache ich mir zu viele Sorgen. | Столько ждать, я изведусь.` };
  U.KUNDE = { typ: Object.fromEntries(Object.entries(KT).map(([k, v]) => [k, teile(v)])), werk: teile(`
#rad
Ich brauche einen Radwechsel. Der Kofferraum ist schon voll mit Reifen. | Нужно сменить колёса. Второй комплект уже в багажнике.
Von O bis O, sagt man doch, oder? Heute ist irgendein O. | Зимние ставят в октябре, снимают к Пасхе. Кажется, пора менять.
Die anderen Räder sollen drauf, bitte. Die runden. | Поставьте, пожалуйста, другие колёса. Круглые.
@Einmal umstecken, bitte. Ich trage auch die Räder. Eins davon. | Переобуйте, пожалуйста. Колёса помогу нести. Одно.
#reifen
Mein Profil kann man nur noch mit Fantasie erkennen. | Протектор видно, только если есть фантазия.
Neue Reifen, bitte. Die alten sind so alt wie meine Nichte. Sie macht Abitur. | Новые шины, пожалуйста. Старым столько же лет, сколько моей племяннице. А она уже школу заканчивает.
Die Reifen haben Risse, man kann darin lesen. | Шины в трещинах, хоть гадай по ним.
Vier Reifen, montiert und gewuchtet. Mehr will ich vom Leben nicht. | Четыре шины, монтаж и балансировка. Больше мне от жизни ничего не надо.
#bremsv
Beim Bremsen vorn gibt es ein Geräusch wie Besteck in der Schublade. | При торможении спереди звук, как будто вилки в ящике.
Der Prüfer hat vorne in die Felge geguckt und geseufzt. | Эксперт заглянул спереди в диск и вздохнул.
Vorne sind die Beläge fällig, das sagt jedenfalls die Lampe. | Спереди пора менять колодки, так говорит лампочка.
Er bremst, aber er beschwert sich dabei. | Тормозит, но жалуется.
#bremsh
Von hinten kommt so ein Schaben. Der Hund schaut auch schon. | Сзади какой-то скрежет. Собака тоже прислушивается.
Beim Räderwechsel hat man mir gesagt, hinten ist kein Belag mehr. | При смене колёс сказали, что сзади колодок уже нет.
Hinten schleift es. Ich mache dann immer das Radio lauter. | Сзади скребёт. Я тогда делаю радио громче.
#oel
Einmal Ölwechsel, bitte. Mit Filter, ich will ja nicht geizig sein. | Замену масла, пожалуйста. С фильтром, экономить не буду.
Der Peilstab ist trocken, obwohl ich zweimal nachgesehen habe. | Щуп сухой, я дважды [проверил/проверила].
Am Türrahmen klebt ein Zettel, nach dem ich seit einem Jahr überfällig bin. | На стойке двери бирка с датой. По ней я опаздываю уже на год.
Er bekommt Geburtstag und soll frisches Öl haben. | У машины день рождения, пусть будет свежее масло.
#batt
Nach zwei Tagen Stehen ist er tot. Nach dem Überbrücken lebt er wieder. | Постоит два дня, и аккумулятор пустой. Прикурю, и снова живая.
Beim Starten gehen alle Lampen aus, sogar meine Laune. | При запуске гаснут все лампы, и настроение тоже.
Die Fernbedienung geht nicht, das Licht ist schwach, und ich habe Frühschicht. | Пульт не работает, свет слабый, а у меня утренняя смена.
#wisch
Der Fahrerwischer malt mir einen Regenbogen. | Водительский дворник рисует мне радугу.
Bei Regen fahre ich nach Gehör. Neue Wischer, bitte. | В дождь езжу на слух. Новые дворники, пожалуйста.
Ein Stück Gummi hängt lose herunter und winkt. | Кусок резинки отстал и машет.
#lampe
Die Polizei war sehr freundlich, aber ich soll das Licht machen lassen. | Полиция была очень вежлива, но велела починить свет.
Vorne ist eine Birne durch. Mein Finger passt da nicht rein. | Спереди перегорела лампочка. Рука туда не пролезает.
Meine Garagenwand ist abends nur noch halb hell. | Заезжаю вечером в гараж, а фары освещают только половину стены.
#luft
Ich habe den Filter gesehen. Darin wohnt jemand. | Я видел[/а] этот фильтр. В нём кто-то живёт.
Der Luftfilter war zuletzt dran, als ich noch Haare hatte. | Последний раз фильтр меняли, когда у меня были волосы.
Er schluckt mehr und atmet schwer. Wie mein Onkel. | Бензина ест больше, дышит тяжело. Как мой дядя.
#kerz
Beim Kaltstart läuft er erst auf drei Beinen, dann auf vier. | На холодную сначала работает на трёх ногах, потом на четырёх.
Zündkerzen, bitte. Ich habe eine im Heft abgehakt, die gar nicht gemacht wurde. | Свечи, пожалуйста. В сервисной книжке отмечено, что их меняли, но на деле нет.
Er stottert beim Gasgeben, ganz leicht. Ich auch, wenn ich nervös bin. | При разгоне чуть заикается. Я тоже, когда волнуюсь.`) };

  /* ---------- Inserate: erster Satz und Bausteine ---------- */
  U.TEXT = teile(`
#erst2
Verkaufe meinen {wagen} aus dem Jahr {bj}. | Продаю свою {wagen} {bj} года.
Zum Verkauf steht ein {wagen} mit {kmst} km. | Продаётся {wagen}, пробег {kmst} км.
Nach vielen Jahren trennen sich unsere Wege. | После многих лет наши пути расходятся.
{wagen}, angemeldet oder abgemeldet siehe oben, ansonsten wie beschrieben. | {wagen}. На учёте или нет, указано выше. Остальное по описанию.
Biete einen ehrlichen Alltagswagen. | Предлагаю честную машину на каждый день.
Der Wagen wurde täglich gefahren und nie geschont, aber immer gepflegt. | На машине ездили каждый день, но всегда ухаживали.
Schweren Herzens abzugeben. | Продаю с тяжёлым сердцем.
Hier kommt kein Schnäppchen, sondern ein ordentliches Auto. | Это не «выгодное предложение», а нормальная машина.
Kurz und knapp: {bj}, {kmst} km, fährt gut. | Коротко: {bj} год, {kmst} км, едет хорошо.
Unser {wagen} sucht neue Leute. | Наша {wagen} ищет новых хозяев.
Aus zweiter Garage, erste Pflege. | Гаражное хранение, хороший уход.
Bitte erst lesen, dann schreiben. | Сначала прочитайте, потом пишите.
#erst1
{wagen} abzugeben. | Продаётся {wagen}.
Verkaufe Auto. | Продаю машину.
Steht hier rum, muss weg. | Стоит без дела, надо продать.
{bj}er {wagen}, wie auf den Bildern. | {wagen}, {bj} год, как на фото.
Fährt, bremst, hupt. | Едет, тормозит, сигналит.
Wer sucht, der findet, unter anderem diesen Wagen. | Кто ищет, тот найдёт, например эту машину.
Ein Auto mit Geschichte. | Машина с историей.
Vier Räder, ein Lenkrad, ein Preis. | Четыре колеса, руль и цена.
Für den Preis ein faires Angebot. | Честное предложение за свою цену.
Nicht schön, aber da. | Не красавица, но есть.
#klein
Etwas Zuwendung kann er gebrauchen. | Немного заботы не помешает.
Ein paar Sachen stehen demnächst an. | Кое-что скоро потребуется сделать.
Bilder sagen mehr als ich. | Фото скажут больше меня.
Hat halt gelebt. | Машина пожила.
Wer schrauben kann, ist klar im Vorteil. | Кто умеет крутить гайки, тот в плюсе.
Nichts für Leute mit weißen Handschuhen. | Не для тех, кто в белых перчатках.
#gut
Gefahren wurde er von einer Person, die bremsen konnte. | На ней ездил один человек, и он умел тормозить.
Wer Fragen hat, bekommt Antworten. | Есть вопросы, будут и ответы.
Alle Fragen beantworte ich, auch unbequeme. | Отвечу на все вопросы, даже неудобные.
Gern mit eigener Hebebühne oder Werkstatt prüfen. | Можно проверить на вашем подъёмнике или в сервисе.
Letzte Rechnung vom Frühjahr liegt im Handschuhfach. | Последний счёт, весенний, в бардачке.
Innen sauber, außen ehrlich. | Внутри чисто, снаружи честно.
Nichts verschwiegen, nichts beschönigt. | Ничего не скрыто и не приукрашено.
#prahl
ACHTUNG, bitte erst hinsetzen! | ВНИМАНИЕ, сначала присядьте!
Traumwagen, Traumzustand, Traumpreis. Bitte kneifen. | Машина мечты, состояние мечты, цена мечты. Ущипните себя.
Wer das liest, hat schon gewonnen!!! | Кто это читает, уже выиграл!!!
{wagen} in Vollausstattung (Räder, Lenkrad, Türen). | {wagen} в полной комплектации (колёса, руль, двери).
Hat nie einen Regentropfen gesehen, nur Schauer. | Не видела ни капли дождя, только ливни.
So einen {wagen} finden Sie kein zweites Mal. Hoffentlich. | Второй такой {wagen} не найти. Надеюсь.
Oma-Fahrzeug, Oma war Rallyefahrerin. | Бабушкина машина, бабушка гоняла ралли.
Fünf Sterne von mir selbst. | Пять звёзд от меня лично.
Deutschlands wohl schönster {wagen}! | Пожалуй, самая красивая {wagen} в Германии!
Bei dem Anblick bremsen sogar Busse. | При виде её тормозят даже автобусы.
#platz
{wagen}, {bj}, frisch eingetroffen. | {wagen}, {bj} год, только что поступила.
Aus Inzahlungnahme, Vorbesitz bekannt. | Сдана нам в обмен на новую, прошлый владелец известен.
Mit Ankaufbericht zum Mitnehmen. | С отчётом о приёмке на руки.
Öffnungszeiten beachten, Hupen zwecklos. | Смотрите часы работы, сигналить бесполезно.
Jetzt mit gratis Fußmatten. | Сейчас с ковриками в подарок.
Bei uns ohne Termin, Kaffee vorhanden. | У нас без записи, кофе есть.
#kies
{wagen}, wie gesehen, so gekauft. | {wagen}, что видите, то и покупаете.
Kein Telefonat, einfach kommen. | Не звонить, просто приезжать.
Nur Bargeld. Keine Fragen. | Только наличные. Без вопросов.
Letzte Fahrt oder neues Leben, Sie entscheiden. | Последний рейс или новая жизнь, решать вам.
#vork
Verkaufe wegen Hochzeit in Dubai. Auto ist schon in Container, Lieferung zwei Tage nach Anzahlung. | Продаю из-за свадьбы в Дубае. Машина уже в контейнере, доставка через два дня после предоплаты.
Bin Arzt auf Missionsschiff. Treuhand-Firma regelt alles, bitte 300 € Reservierung. | Я врач на корабле миссии. Всё оформит фирма-посредник, нужна бронь 300 €.
Erbschaft, Notar in Übersee. Papiere kommen per Kurier nach Zahlung. | Наследство, нотариус за океаном. Документы курьером после оплаты.
#titel0
KEIN SCHERZ, wirklich dieser Preis | НЕ ШУТКА, реально такая цена
absoluter Hingucker!!! | все оборачиваются!!!
einmalig, letzte Chance | единственная, последний шанс
SHOWROOM-ZUSTAND | КАК ИЗ САЛОНА
Vollausstattung, sogar Aschenbecher | полная комплектация, даже пепельница
#titel1
wie gesehen | как есть
muss weg | надо продать
mit Patina | с патиной
fahrbereit | ездит своим ходом
viel Auto für wenig Geld | большая машина за маленькие деньги`);
})(globalThis);
