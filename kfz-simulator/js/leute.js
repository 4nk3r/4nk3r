/* Verkäuferinnen und Verkäufer im Kleinmarkt. Alle Personen sind erfunden und entstehen aus Wortlisten: Nummer hinein, immer dieselbe Person heraus.
   Zeilen: deutsch | russisch. [m/w] wählt nach Geschlecht, {a} zieht ein Wort aus der Liste a des Charakters. Ohne Oberfläche, in node prüfbar. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), hash = (a, b = 0) => { let x = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x6d2b79f5, 0xc2b2ae35); x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; x = Math.imul(x, 0x297a2d39); x ^= x >>> 15; return (x >>> 0) / 4294967296; };
  const Z = (s) => s.trim().split('\n').map((l) => { const [de, ru] = l.split('|').map((x) => x.trim()); return { de, ru }; }), W = (s) => s.trim().split(/\s*,\s*/);
  const VM = W('Jürgen,Klaus,Dieter,Horst,Bernd,Rainer,Uwe,Holger,Thorsten,Kai,Sven,Marco,Dennis,Kevin,Lukas,Jonas,Finn,Emre,Murat,Can,Piotr,Tomasz,Marek,Sergej,Viktor,Igor,Luigi,Fabio,Ivan,Goran,Milan,Ali,Karim,Samir,Dimitri,Nikos,Ahmet,Björn,Malte,Hannes,Gerd,Heinz,Manfred,Egon,Detlef,Ansgar,Norbert,Wolfgang,Volker,Stefan,Andreas,Matthias,Tobias,Florian,Patrick,Daniel,Philipp,Rico,Mario,Ronny');
  const VW = W('Renate,Gisela,Ingrid,Monika,Sabine,Petra,Heike,Birgit,Silke,Tanja,Nicole,Melanie,Jessica,Laura,Lena,Mia,Hannah,Elif,Aylin,Agnieszka,Katarzyna,Olga,Natalia,Irina,Giulia,Chiara,Ana,Jelena,Fatima,Leyla,Eleni,Zeynep,Frauke,Wiebke,Hannelore,Ursula,Edeltraud,Roswitha,Gudrun,Christa,Anja,Kerstin,Yvonne,Mandy,Cindy,Franziska,Theresa,Johanna,Charlotte,Emma');
  const NN = W('Albrecht,Ahrens,Bachmann,Baumgart,Becker,Bergmann,Bielefeld,Blume,Bock,Brandl,Brinkmann,Buchholz,Czerny,Dietz,Döring,Drews,Ebert,Eckstein,Engel,Fahrenholz,Falk,Fiedler,Frings,Gebhardt,Geiger,Glaser,Gruber,Haas,Hartwig,Hecht,Heinemann,Hellwig,Hoppe,Huber,Iwanow,Jansen,Jung,Kaczmarek,Kaiser,Kessler,Kirchner,Klein,Knopf,Kovač,Kranz,Krüger,Kühn,Lange,Lehmann,Lindner,Lorenz,Ludwig,Maier,Martens,Mertens,Möller,Nagel,Neumann,Nowak,Öztürk,Ott,Pohl,Popović,Quast,Radtke,Reuter,Rossi,Rothe,Sander,Schäfer,Scholz,Schröder,Schubert,Seidel,Simon,Sommer,Stark,Steiner,Stolz,Tiedemann,Thiel,Ullrich,Vogt,Wagner,Walter,Weber,Wendt,Wilke,Winter,Wolff,Yılmaz,Zander,Ziegler,Zimmer');
  const BERUF = Z(`
Busfahrer[/in] | водитель автобуса
Bäcker[/in] | пекарь
Steuerberater[/in] | налоговый консультант
Hausmeister[/in] | завхоз
Zahntechniker[/in] | зубной техник
Imker[/in] | пчеловод
Fliesenleger[/in] | плиточник
Bibliothekar[/in] | библиотекарь
Kranführer[/in] | крановщи[к/ца]
Lehrkraft für Mathe | учитель математики
Lehrkraft für Musik | учитель музыки
Altenpfleger[/in] | сиделка в доме престарелых
Dachdecker[/in] | кровельщи[к/ца]
Schichtleitung im Lager | начальник смены на складе
Kellner[/in] | официант[/ка]
Tierarzthelfer[/in] | помощник ветеринара
Fahrlehrer[/in] | автоинструктор
Optiker[/in] | оптик
Bestatter[/in] | работник похоронного бюро
Schornsteinfeger[/in] | трубочист
Yogalehrer[/in] | инструктор по йоге
Programmierer[/in] | программист
Metzger[/in] | мясник
Postzusteller[/in] | почтальон
Gärtner[/in] | садовни[к/ца]
Florist[/in] | флорист
Türsteher[/in] | охранник на входе в клуб
Bademeister[/in] | спасатель в бассейне
Friseur[/in] | парикмахер
Koch in der Kantine | повар в столовой
Lokführer[/in] | машинист поезда
Museumswächter[/in] | смотритель музея
Klavierstimmer[/in] | настройщик пианино
Gebäudereiniger[/in] | уборщи[к/ца]
Eisverkäufer[/in] | продавец мороженого
Archivar[/in] | архивариус
Müllwerker[/in] | мусорщик
Buchhalter[/in] | бухгалтер
Schreiner[/in] | столяр
Tätowierer[/in] | татуировщи[к/ца]
Croupier im Casino | крупье в казино
Hebamme | акушер[/ка]
Wetterbeobachter[/in] | метеонаблюдатель
Prüfer[/in] für Rolltreppen | инспектор эскалаторов
Pfandflaschen-Großhandel | сдаёт бутылки оптом
in Rente | на пенсии
in Elternzeit | в декрете
arbeitssuchend | ищет работу
studiert im 14. Semester | учится уже 14-й семестр
macht was mit Medien | работает где-то в медиа`);
  const GRUND = Z(`
Ich habe einen Dienstwagen bekommen. | Мне дали служебную машину.
Wir erwarten Zwillinge, da passt nichts mehr rein. | Мы ждём двойню, в эту машину все уже не поместятся.
Meine Augen machen nicht mehr mit. | Зрение уже не то.
Ich ziehe in die Innenstadt, dort gibt es keine Parkplätze. | Переезжаю в центр, там негде парковаться.
Meine Tochter hat den Führerschein nicht geschafft. Zum fünften Mal. | Дочь опять не сдала на права. Пятый раз подряд.
Ich fahre nur noch Rad. | Пересаживаюсь на велосипед.
Der Hof braucht den Stellplatz. | Нужно освободить место во дворе.
Ich wandere nach Portugal aus. | Уезжаю жить в Португалию.
Mein Nachbar hat sich auch einen neuen gekauft. | Сосед купил себе новую машину, и я тоже хочу.
Erbstück vom Onkel, ich habe keinen Platz. | Досталась от дяди, ставить некуда.
Wir haben zwei Autos und einen Parkplatz. | У нас две машины и одно парковочное место.
Die Versicherung ist mir zu teuer. | Страховка дорогая.
Ich brauche das Geld für eine neue Küche. | Нужны деньги на новую кухню.
Ich mache den Lkw-Schein und fahre dann groß. | Учусь на права категории C, буду водить фуру.
Mein Hund wird im Auto seekrank. | Собаку в ней укачивает.
Der Arzt hat gesagt, ich soll mehr laufen. | Врач велел больше ходить пешком.
Wir trennen uns. Also ich und das Auto. | Мы расстаёмся. Я и машина, а не то, что вы подумали.
Ich habe beim Skat verloren. | [Проиграл/Проиграла] в карты.
Ich steige auf Elektro um. | Пересаживаюсь на электромобиль.
Meine Frau sagt: das Auto oder sie. | Дома поставили условие: или машина, или семья.
Zu viele Erinnerungen. | Слишком много воспоминаний.
Der Kindersitz passt nicht mit dem Kontrabass zusammen rein. | Детское кресло и контрабас вместе не помещаются.
Ich habe schon wieder einen gekauft. | Я уже [купил/купила] следующую.
Ich gehe für zwei Jahre auf See. | Ухожу на два года в море.
Der Schrebergarten braucht ein neues Dach. | Даче нужна новая крыша.
Mein Sohn hat sich gewünscht, dass ich nicht mehr fahre. | Сын просит, чтобы я больше не [водил/водила].
Ich habe das Tiefgaragentor zweimal übersehen. | Я уже дважды [въехал/въехала] в ворота паркинга.
Er steht seit dem Winter nur herum. | С зимы стоит без дела.
Ich pendle jetzt mit der Bahn. Ja, freiwillig. | Езжу теперь на поезде. Да, добровольно.
Die Farbe passt nicht mehr zum Haus. | Дом перекрасили, машина больше не подходит к нему по цвету.
Ich möchte mir ein Boot kaufen. | Хочу купить лодку.
Mein Rücken braucht etwas Höheres. | Спина болит, нужна машина с посадкой повыше.
Meine Oma hat ihn mir geschenkt und fragt jetzt nicht mehr nach. | Машину подарила бабушка. Теперь она про неё уже не спрашивает, можно продавать.
Ich habe im Lotto gewonnen. Vierhundert Euro. | Я [выиграл/выиграла] в лотерею. Четыреста евро.
Weil ich mich von Dingen lösen will. | Хочу избавиться от лишних вещей.
Ich mache eine Weltreise mit dem Esel. | Отправляюсь в кругосветное путешествие. На осле.
Die Kinder sind aus dem Haus, der Kombi darf auch. | Дети разъехались, большая машина больше не нужна.
Ich brauche einen mit Anhängerkupplung. | Нужна машина с фаркопом.
Das Finanzamt hat gefragt. | Машиной заинтересовалась налоговая.
Ich hatte ihn als Projekt. Ich habe jetzt sieben Projekte. | Хотелось восстановить эту машину. Но таких недоделанных у меня уже семь.`);
  const MAROTTE = Z(`
Der Aschenbecher ist voll mit Schrauben, die übrig geblieben sind. | В пепельнице лежат болты, которые остались лишними после ремонта.
Der Duftbaum ist von 2009 und gehört zum Auto. | Ёлочка-ароматизатор с 2009 года, она часть машины.
Im Handschuhfach wohnt eine Spinne. Sie heißt Brigitte. | В бардачке живёт паук. Зовут Бригитта.
Ich rede beim Schalten mit ihm. | Я разговариваю с машиной, когда переключаю передачи.
Bitte nicht auf die Fußmatte treten, die ist neu. | На коврик не наступайте, он новый.
Radio geht nur auf einem Sender, und der spielt nur Polka. | Радио ловит одну станцию, и там крутят только польку.
Samstags wird er immer mit Regenwasser gewaschen. | Каждую субботу я мою машину дождевой водой.
Der Rückspiegel hat mal einem Taxifahrer in Bari gehört. | Зеркало заднего вида раньше принадлежало таксисту из Бари.
Links hinten bitte nicht so fest schließen, sonst geht rechts vorne auf. | Заднюю левую не хлопайте, иначе открывается передняя правая.
Ich habe zu jeder Tankung einen Haiku geschrieben. | На каждую заправку я писал[/а] хайку.
Die Hupe ist beleidigt, wenn man sie zweimal drückt. | Если посигналить два раза подряд, гудок обижается и молчит.
Er mag keine Kreisverkehre. | Машина не любит круговое движение.
Im Kofferraum riecht es nach Zwiebeln. Es waren nie Zwiebeln drin. | В багажнике пахнет луком. Лука там никогда не было.
Der Sitz ist auf meinen Hintern eingefahren, das dauert bei Ihnen. | Сиденье продавлено под меня, вам придётся привыкать.
Ich habe den Wagen nach meinem Mathelehrer benannt. | Машина названа в честь учителя математики.
Den Kaugummi unter dem Sitz lasse ich dran. Tradition. | Жвачку под сиденьем не трогайте. Это традиция.
Bei Vollmond verbraucht er weniger. | В полнолуние расход меньше.
Der Tacho lügt nicht, er ist nur optimistisch. | Спидометр не врёт, он просто оптимист.
Mein Navi sagt immer noch, ich soll umdrehen. | Навигатор до сих пор просит развернуться.
Der Kratzer hinten ist ein Autogramm. | Царапина сзади — это чей-то автограф.
Es gibt drei Schlüssel. Zwei davon passen zu etwas anderem. | Ключей три. Правда, два из них от чего-то другого.
Bitte nicht rauchen, ich habe gerade erst aufgehört. | Не курите при мне, я только что [бросил/бросила].
Die Fensterkurbel ist abnehmbar, zur Sicherheit. | Ручка стеклоподъёмника снимается, для безопасности.
Ich überweise ihm jedes Jahr zum Geburtstag zehn Euro. | Каждый год в день рождения я перевожу машине десять евро.
Der zweite Gang ist eher eine Meinung. | Вторая передача включается, когда сама захочет.
Darin wurde schon einmal ein Kalb transportiert. | В этой машине однажды возили телёнка.
Die Sitzheizung ging mal aus Versehen an. Seitdem liebe ich sie. | Подогрев сиденья однажды включился сам. С тех пор я его люблю.
Ich habe alle Quittungen. In einem anderen Bundesland. | Все чеки есть. Правда, лежат в другом городе.
Der Aufkleber hält die Heckklappe zusammen. | Крышка багажника держится на этой наклейке.
Wenn die Lampe blinkt, meint sie jemand anderen. | Если мигает лампочка, не обращайте внимания.
Er wurde nur bergab gefahren. | На этой машине ездили только с горки.
Mein Papagei macht das Motorgeräusch nach, ich kann es vorspielen. | Мой попугай умеет изображать звук этого мотора, могу включить запись.
Der Wagen hat noch nie Schnee gesehen. Ich auch nicht, ich schlafe im Winter. | Машина ни разу не видела снега. Я тоже, зимой я сплю.
Der Vorbesitzer war Pfarrer. Oder Pfandleiher. | Прошлый владелец был священником. Или мошенником, уже не помню.
Das Lenkrad ist etwas schief, aber die Straße ist es ja auch. | Руль стоит криво, но и дорога ведь кривая.
Ich habe ihm einmal die Sterne gezeigt. | Однажды ночью я показывал[/а] этой машине звёзды.
Unter dem Reserverad liegt Glück. Und ein Brötchen. | Под запаской лежит счастливая монета. И булочка.
Der Scheibenwischer hat Lampenfieber. | Дворник стеснительный: при людях не работает.
Ich kann den Preis singen, wenn Sie möchten. | Могу пропеть вам цену, если хотите.
Die Delle war schon in der Broschüre. | Эта вмятина была ещё на рекламном фото.`);
  const SPRUCH = Z(`
Sag ich mal so. | Скажем так.
Da kann man nicht meckern. | Не придраться.
Ist ja kein Neuwagen. | Не новая же.
Wer billig kauft, kauft zweimal. | Скупой платит дважды.
Von nix kommt nix. | Из ничего ничего не бывает.
Wie gesagt. | Я уже всё сказал[/а].
Ehrlich währt am längsten. | Честность — лучшая политика.
Alles Chef-Sache. | Всё под личным контролем.
Läuft bei mir. | У меня всё на мази.
Passt schon. | Нормально.
Ich sag nur eins: Blech. | Скажу одно слово: железо.
Man lebt nur einmal, das Auto auch. | Живём один раз, машина тоже.
Das ist deutsche Wertarbeit. Teilweise. | Немецкое качество. Местами.
Da steckt Herzblut drin. | Вложено много души.
Hätte, hätte, Fahrradkette. | Если бы да кабы.
Am Ende des Tages ist es Abend. | Каждый день кончается вечером.
Nicht gelogen. | Не вру.
So wahr ich hier stehe. | Чтоб мне провалиться.
Fragen Sie meine Mutter. | Спросите мою маму.
Das hat mein Opa auch immer gesagt. | Дед тоже так говорил.
Ich bin ja nicht blöd. | Меня не проведёшь.
Papier ist geduldig. | Бумага всё стерпит.
Das ist eine Philosophie. | Это философия.
Punkt, aus, Nikolaus. | Всё, точка, и никаких гвоздей.
Bei uns im Dorf macht man das so. | У нас в деревне так принято.
Das können Sie googeln. | Можете погуглить.
Mir egal, ich hab Zeit. | Мне всё равно, я не спешу.
Einer geht noch. | Где один, там и второй.
Alles hat ein Ende, nur die Wurst hat zwei. | У всего один конец, и только у колбасы два.
Schönes Wochenende. Auch dienstags. | Хороших выходных. Даже во вторник.`);

  /* ---------- Charaktere ----------
     f: 1 merkwürdig, h: Neigung zu Ehrlichkeit 0 bis 1, nl: größter Nachlass, ged: Geduld beim Handeln, alt: Altersspanne. gr Begrüßung, pr Einwurf vor Antworten, fa Probefahrt, nein, ja, tschau, letzt: Reaktion auf „Was letzte Preis“ */
  const ART = {};
  const art = (id, n, o, T) => { const S = {}; let k = null; for (const l of T.trim().split('\n')) { const m = /^\s*#(\w+)\s*$/.exec(l); if (m) { k = m[1]; S[k] = ''; } else S[k] += l + '\n'; } const E = {}; for (const [q, v] of Object.entries(S)) E[q] = q[0] === '_' ? Z(v) : Z(v); ART[id] = { id, n: Z(n)[0], ...o, ...E }; };
  art('rentner', 'pedantisch | педант', { h: 0.93, nl: 0.08, ged: 3, alt: [66, 84] }, `
#gr
Sie sind vier Minuten zu früh. Das gefällt mir. | Вы пришли на четыре минуты раньше. Мне это нравится.
Guten Tag. Bitte Schuhe abklopfen, bevor Sie einsteigen. | Добрый день. Отряхните обувь, прежде чем садиться в машину.
Ich habe Ihnen eine Mappe vorbereitet. Mit Register. | Я подготовил[/а] вам папку. С закладками.
#pr
Moment, Ordner drei, Seite zwölf. | Секунду, папка три, страница двенадцать.
Das kann ich Ihnen auf den Tag genau sagen. | Это я знаю с точностью до дня.
Dazu gibt es ein Beiblatt. | На этот счёт есть отдельный лист.
#fa
Hier bitte 50. Nicht 51. | Здесь едем 50. Не 51.
Ich höre, dass Sie den Blinker zu spät setzen. | Я слышу, что вы поздно включаете поворотник.
Früher stand hier eine Bäckerei. Da kostete das Brötchen acht Pfennig. | Раньше здесь была пекарня. Булочка стоила восемь пфеннигов.
Schalten Sie ruhig, er beißt nicht. | Переключайте смело, не укусит.
Ich führe seit 1974 Buch über jeden Liter. | С 1974 года я записываю каждый литр.
Bitte im Schatten anhalten, sonst leidet das Armaturenbrett. | Останавливайтесь в тени, панель выгорает.
#nein
Der Preis ist kalkuliert. Ich zeige Ihnen gern die Tabelle. | Цена взята не с потолка. Могу показать расчёт.
Junger Mensch, das ist kein Basar. | Тут вам не базар.
#ja
Gut. Weil Sie pünktlich waren. | Хорошо. Потому что вы пришли вовремя.
#tschau
Alle 10.000 Kilometer Öl. Versprechen Sie es mir. | Масло каждые 10 000 км. Обещайте.
#letzt
Der letzte Preis steht in der Anzeige. Mit einem ganzen Satz. | Последняя цена указана в объявлении. Там всё написано ясно.`);
  art('familie', 'gehetzt | в спешке', { h: 0.82, nl: 0.15, ged: 2, alt: [29, 45] }, `
#gr
Hallo, schnell, der Kleine schläft gerade. | Здравствуйте, быстрее, малыш как раз уснул.
Kommen Sie, ich habe sieben Minuten bis zur Kita. | Пойдёмте, через семь минут мне забирать ребёнка из садика.
Nicht wundern, das auf dem Rücksitz ist Brei. | Не удивляйтесь, на заднем сиденье каша.
#pr
Leon, lass die Katze! Entschuldigung. | Леон, оставь кошку! Извините.
Ich glaube, äh, warten Sie. | Кажется, э-э, подождите.
Das weiß mein Partner besser, aber der ist beim Elternabend. | Это лучше знает моя половина, но она на родительском собрании.
#fa
Da vorne ist die Kita. Nicht hinsehen, sonst muss ich rein. | Вон наш садик. Проезжаем быстро, а то меня заставят помогать.
Haben Sie das gehört? Ach nein, das war mein Magen. | Слышали? А нет, это мой живот.
Unter dem Sitz liegt ein halber Dinosaurier. Den brauchen wir zurück. | Под сиденьем лежит половина игрушечного динозавра. Её надо вернуть, ребёнок плачет.
Bei Tempo 30 schläft jedes Kind ein. Bei 32 nicht. | На 30 км/ч засыпает любой ребёнок. На 32 нет.
Ich war seit drei Jahren nicht mehr allein in einem Auto. Schön hier. | Три года не ездил[/а] в машине без детей. Хорошо тут.
Können wir kurz einfach nur schweigen? Danke. | Можно мы просто помолчим? Спасибо.
#nein
Dafür bekomme ich nicht mal den Kinderwagen. | За такие деньги даже коляску не купить.
Ich habe jetzt wirklich keine Zeit zum Handeln. | У меня правда нет времени торговаться.
#ja
Ja, gut, Hauptsache heute noch. | Да, ладно, лишь бы сегодня.
#tschau
Wenn Sie einen Schnuller finden: behalten. | Найдёте соску — оставьте себе.
#letzt
Letzter Preis, letzter Nerv, alles ist gerade das Letzte. | И цена последняя, и нервы последние.`);
  art('student', 'locker | на расслабоне', { h: 0.72, nl: 0.18, ged: 4, alt: [20, 31] }, `
#gr
Hey, na? Ist er nicht süß? | Привет, ну что? Милая, правда?
Sorry, hab grad erst geduscht. Also gestern. | Прости за вид, я только из душа. Ну, со вчерашнего дня.
Moin! Kaffee? Ich hab nur kein Wasser. | Здаров! Кофе? Только воды нет.
#pr
Boah, gute Frage. | Ого, хороший вопрос.
Ganz ehrlich? | Если честно?
Müsste ich im Gruppenchat nachfragen. | Надо спросить в общем чате.
#fa
Damit sind wir bis nach Kroatien. Und fast zurück. | Мы доехали на ней до Хорватии. И почти обратно.
Der Geruch ist vom Festival. Von welchem, weiß keiner. | Запах с фестиваля. С какого — никто не помнит.
Kannst du mich kurz an der Mensa rauslassen? War ein Scherz. Oder? | Высадишь меня у столовки? Шутка. Или нет?
Ich schreibe morgen Klausur. Ich hab noch nicht angefangen. | Завтра экзамен, а я ещё даже не [открывал/открывала] учебник.
Mach mal Musik. Ach nee, das Radio ist ja verkauft. | Включи музыку. А, магнитолу я же [продал/продала].
Drück ruhig, Papa zahlt die Strafzettel nicht mehr, aber egal. | Жми, не бойся. Правда, штрафы папа больше не оплачивает.
#nein
Uff, dann kann ich die Miete nicht zahlen. | Уф, тогда мне нечем платить за квартиру.
Bruder, nein. | Братан, нет.
#ja
Okay, aber du nimmst die Pfandflaschen im Kofferraum mit. | Окей, но бутылки из багажника забираешь.
#tschau
Mach's gut! Schreib mal, wie es ihm geht. | Бывай! Пиши, как она там.
#letzt
Letzte Preis? Letzte Woche war er höher. | Последняя цена? На прошлой неделе была выше.`);
  art('sachlich', 'sachlich | деловой', { h: 0.9, nl: 0.12, ged: 3, alt: [34, 60] }, `
#gr
Guten Tag. Mängelliste liegt auf dem Fahrersitz, bitte gegenzeichnen. | Добрый день. Список недостатков на сиденье, распишитесь.
Hallo. Ich schlage vor: Papiere, Rundgang, Probefahrt, Entscheidung. | Здравствуйте. Предлагаю: документы, осмотр, поездка, решение.
Schön, dass es klappt. Fragen Sie einfach. | Хорошо, что вы приехали. Спрашивайте.
#pr
Kurz und klar: | Коротко и ясно:
Dokumentiert ist Folgendes: | В документах следующее:
Meines Wissens: | Насколько мне известно:
#fa
Die Strecke hat Kopfsteinpflaster, dann hören Sie das Fahrwerk. | Дальше будет брусчатка, послушаете подвеску.
Bremsen Sie einmal kräftig, wenn hinter uns frei ist. | Притормозите сильнее, когда сзади никого.
Achten Sie auf die Temperaturanzeige. Sie sollte in der Mitte bleiben. | Следите за температурой мотора. Стрелка должна стоять посередине.
Im vierten Gang bei 50 voll Gas, dann merken Sie eine rutschende Kupplung. | На четвёртой передаче с 50 км/ч дайте полный газ: если сцепление буксует, сразу заметите.
Lenkrad kurz loslassen, er sollte geradeaus laufen. | Отпустите на миг руль, машина должна идти прямо.
Ich sage nichts mehr, hören Sie lieber zu. | Я помолчу, лучше слушайте машину.
#nein
Zu wenig. Der Preis liegt schon unter der Bewertung. | Мало. Цена и так ниже рыночной.
Das ist rechnerisch nicht begründet. | Эта сумма ничем не обоснована.
#ja
Einverstanden. Das ist nachvollziehbar. | Соглас[ен/на]. Это обоснованно.
#tschau
Bitte zeitnah ummelden. Ich melde den Verkauf heute noch. | Перерегистрируйте поскорее. О продаже я сообщу сегодня.
#letzt
Bitte formulieren Sie ein Angebot. | Пожалуйста, сформулируйте предложение.`);
  art('muffel', 'wortkarg | немногословный', { h: 0.78, nl: 0.1, ged: 2, alt: [38, 70] }, `
#gr
Da steht er. | Вон стоит.
Mhm. | Угу.
Schlüssel steckt. | Ключ в замке.
#pr
Tja. | М-да.
Hm. | Хм.
Steht im Schein. | В документах написано.
#fa
... | ...
Links. | Налево.
Geht doch. | Едет же.
War früher auch schon so. | Раньше тоже так было.
Rot. | Красный.
Kann man machen. Muss man nicht. | Можно и так. Можно и не так.
#nein
Nee. | Не.
Nein. | Нет.
#ja
Meinetwegen. | Ладно.
#tschau
Gut. | Ну всё.
#letzt
... | ...`);
  art('nett', 'herzlich | душевный', { h: 0.86, nl: 0.16, ged: 4, alt: [35, 72] }, `
#gr
Da sind Sie ja! Kuchen steht auf dem Dach, greifen Sie zu. | А вот и вы! Пирог на крыше, угощайтесь.
Willkommen! Sie sehen aus wie jemand, der gut zu Autos ist. | Добро пожаловать! По вам видно, что машины вы любите.
Ach, wie schön. Nehmen Sie sich Zeit, ich habe den ganzen Tag. | Ох, как хорошо. Не торопитесь, я весь день [свободен/свободна].
#pr
Das ist lieb, dass Sie fragen. | Как мило, что вы спросили.
Da muss ich ein bisschen ausholen. | Тут надо начать издалека.
Wissen Sie, | Знаете,
#fa
Hier habe ich meine große Liebe kennengelernt. Und dort drüben die zweite. | Здесь я [встретил/встретила] любовь всей жизни. А вон там вторую.
Sie fahren wunderbar. Mein Neffe fährt wie ein Einkaufswagen. | Вы чудесно водите. А мой племянник водит, будто толкает тележку в супермаркете.
Er brummt ein wenig, wenn er sich freut. | Она немного урчит, когда радуется.
Möchten Sie ein Bonbon? Es ist von einer Beerdigung, aber sehr gut. | Хотите конфету? Она с похорон, но очень вкусная.
Winken Sie der Frau, das ist Gudrun. | Помашите женщине, это Гудрун.
Ich werde gleich weinen, beachten Sie mich nicht. | Я сейчас расплачусь, не обращайте внимания.
#nein
Ach, das bricht mir das Herz. Ein bisschen mehr? | Ох, сердце разрывается. Может, чуть-чуть побольше?
So wenig hat er nicht verdient. | Она не заслужила так мало.
#ja
Ach, bei Ihnen weiß ich ihn in guten Händen. | С вами я споко[ен/йна], она в хороших руках.
#tschau
Schicken Sie mir ein Foto zu Weihnachten! | Пришлите фото на Рождество!
#letzt
Letzter Preis klingt so traurig. Sagen wir: vorletzter. | «Последняя» звучит так грустно. Давайте «предпоследняя».`);
  art('blender', 'Schaumschläger | пускает пыль в глаза', { h: 0.08, nl: 0.25, ged: 4, alt: [27, 52] }, `
#gr
Mein Freund! Sie kaufen heute keinen Wagen, Sie kaufen ein Lebensgefühl. | Друг мой! Сегодня вы покупаете не машину, а образ жизни.
Vorsicht, nicht blenden lassen, der Lack ist gerade poliert. | Осторожно, не ослепните, лак только что отполирован.
Setzen Sie sich. Merken Sie das? S-Klasse. | Садитесь. Чувствуете? S-класс.
#pr
Unter uns Profis: | Между нами, профессионалами:
Gute Frage, sehr gute Frage, | Хороший вопрос, отличный вопрос,
Ich sage Ihnen ganz offen, und das sage ich nicht jedem: | Скажу вам откровенно, и это я говорю не всем:
#fa
Hören Sie das? Nein? Eben. S-Klasse. | Слышите? Нет? Вот именно. S-класс.
Das Klappern ist die Zentralverriegelung. Von der S-Klasse. | Это стучит центральный замок. От S-класса.
Andere zahlen für so ein Fahrgefühl Kurtaxe. | За такими ощущениями другие на курорт ездят.
Die Lampe? Ambientebeleuchtung. | Лампочка? Это атмосферная подсветка.
In dem Wagen sitzt man nicht, man thront. | В этой машине не сидят, а восседают.
Ich hatte gestern einen Scheich am Telefon. Er hat geweint. | Вчера звонил шейх. Плакал.
#nein
Für das Geld bekommen Sie höchstens den Duft. | За такие деньги могу продать только запах салона.
Sie wollen mich beleidigen, aber ich mag Sie. Nein. | Вы хотите меня обидеть, но вы мне нравитесь. Нет.
#ja
Sie ruinieren mich. Hier, schnell, bevor ich es mir überlege! | Вы меня разоряете. Быстро, пока не передумал[/а]!
#tschau
Und nicht wundern, wenn die Leute grüßen! | И не удивляйтесь, если люди начнут здороваться!
#letzt
Der letzte Preis? Mein Freund, das ist erst der Anfang einer Beziehung. | Последняя цена? Друг мой, это только начало отношений.`);
  art('druck', 'macht Druck | давит', { h: 0.35, nl: 0.14, ged: 2, alt: [25, 58] }, `
#gr
Gut, dass Sie da sind, um drei kommt der Nächste. Mit Bargeld. | Хорошо, что вы пришли, в три придёт следующий покупатель. С наличными.
Wir müssen schnell machen, drei Leute sind unterwegs. | Надо быстро, трое уже едут.
Entscheiden Sie sich, dann reden wir. | Сначала решайте, потом поговорим.
#pr
Jaja, | Да-да,
Dafür haben wir keine Zeit, aber gut: | На это нет времени, ну ладно:
Der Herr um drei hat das nicht gefragt. | Покупатель, который придёт в три, такого не спрашивал.
#fa
Weiter, weiter, er läuft doch. | Дальше, дальше, едет же.
Mein Telefon klingelt. Das ist der um drei. | Телефон звонит. Это тот покупатель, который придёт в три.
Noch eine Ampel, dann drehen wir um. | Ещё один светофор и разворачиваемся.
Was gibt es da zu hören? Machen Sie das Fenster zu. | Чего там слушать? Закройте окно.
In zehn Minuten ist er weg, ich sag es nur. | Через десять минут её заберут, я просто говорю.
Haben Sie das Geld dabei? Ganz sicher? | Деньги с собой? Точно?
#nein
Dann verkaufe ich ihn um drei. | Тогда продам тому, кто придёт в три.
Nein. Tick, tack. | Нет. Время идёт.
#ja
Abgemacht, zählen Sie, schnell. | Договорились, считайте, быстрее.
#tschau
So, der Nächste. | Так, следующий.
#letzt
Letzter Preis war vor zwei Minuten. | Последняя цена была две минуты назад.`);
  art('ahnungslos', 'verkauft für andere | продаёт за другого', { h: 0.45, nl: 0.2, ged: 3, alt: [19, 66] }, `
#gr
Hallo, ich verkaufe das nur für einen Kumpel. | Здрасьте, я просто продаю за приятеля.
Ich habe von Autos keine Ahnung, aber die Farbe ist rot. Oder? | В машинах не разбираюсь. Но колёс четыре, я [проверил/проверила].
Der Besitzer ist gerade, äh, nicht da. | Хозяина сейчас, э-э, нет.
#pr
Das müsste ich ihn fragen, aber er geht nicht ran. | Надо спросить хозяина, но он не берёт трубку.
Er hat gesagt, ich soll sagen: | Мне велели отвечать так:
Keine Ahnung, ich lese mal vor: | Без понятия, прочитаю с бумажки:
#fa
Ist das normal so? Ich frage für mich. | Так и должно быть? Это я для себя спрашиваю.
Er hat gesagt, wenn es qualmt, Fenster auf. | Хозяин сказал: если задымит, открыть окно.
Ich fahre sonst Bus. | Я вообще на автобусе езжу.
Oh, hier war ich noch nie. | Ой, я тут ни разу не был[/а].
Darf man da reinfahren? Ach, wir sind schon drin. | Сюда можно? А, мы уже заехали.
Ich bekomme fünfzig Euro dafür, dass ich hier sitze. | Мне платят пятьдесят евро просто за то, что я тут сижу.
#nein
Da wird er sauer. | Хозяин рассердится.
Das darf ich nicht, steht auf dem Zettel. | Мне нельзя соглашаться, так на бумажке написано.
#ja
Ich glaube, das ist okay. Er geht ja nicht ran. | Думаю, можно. Хозяин всё равно не берёт трубку.
#tschau
Ich sag ihm, Sie waren nett. | Скажу хозяину, что вы были вежливы.
#letzt
Auf dem Zettel steht: bei der Frage lachen. Haha. | На бумажке написано: если спросят про последнюю цену, засмеяться. Ха-ха.`);
  art('schwoerer', 'Verschwörung | теория заговора', { f: 1, h: 0.7, nl: 0.15, ged: 3, alt: [30, 68], hut: 'alu' }, `
#gr
Handy aus. Der Bordstein hört mit. | Телефон выключите. Нас подслушивает бордюр.
Sind Sie allein? Hat Sie eine Taube verfolgt? | С вами никого? За вами не летел голубь?
Reden Sie leise, der Wagen hat ein {ding}. | Говорите тише, в машине {ding}.
#pr
Das wollen {wer} nicht, dass Sie es wissen: | {wer} не хотят, чтобы вы это знали:
Schreiben Sie das nicht auf. | Не записывайте.
Offiziell oder die Wahrheit? | Вам официальную версию или правду?
#fa
Sehen Sie die Laterne? Eben hat sie geblinzelt. | Видите фонарь? Он только что моргнул.
{wer} steuern die Ampeln. Rot heißt: sie haben uns erkannt. | {wer} управляют светофорами. Красный свет значит, что нас узнали.
Das Navi habe ich in Brot eingewickelt. | Навигатор я завернул[/а] в фольгу. И в хлеб, для надёжности.
Fahren Sie nie zweimal rechts. Drei Mal ist in Ordnung. | Никогда не сворачивайте направо дважды. Трижды можно.
Kreisverkehre sind Antennen. Denken Sie nach. | Круговые перекрёстки — это антенны. Подумайте.
Im Reifen ist gar keine Luft. Das glauben alle. | В шинах на самом деле не воздух. Просто все в это верят.
#nein
Diese Zahl haben Ihnen {wer} eingeredet. | Эту цифру вам внушили {wer}.
Das Angebot wurde manipuliert. Ich spüre es. | Вашу цену кто-то подменил. Я это чувствую.
#ja
Nur bar. Scheine unter 2004, die sind noch sauber. | Только наличными. Купюры до 2004 года, в них ещё нет чипов.
#tschau
Wir haben uns nie gesehen. | Мы не встречались.
#letzt
Letzter Preis? Es gibt keine Zahlen. Die sind erfunden. | Последняя цена? Чисел не существует. Их придумали.
#_ding
Mikrofon im Zigarettenanzünder | микрофон в прикуривателе
Auge im Lüftungsgitter | глаз в решётке обдува
zweites Kennzeichen, das nur nachts da ist | второй номер, видный только ночью
Sender in der Fußmatte | передатчик в коврике
#_wer
die Leute von der Radkappen-Lobby | владельцы завода колпаков
die Tauben | голуби
die von der Wetterstation | люди с метеостанции
die Teppichhersteller | производители ковров
die Leute mit den Klemmbrettern | люди с планшетками
die Schwäne | лебеди`);
  art('eso', 'esoterisch | эзотерика', { f: 1, h: 0.75, nl: 0.2, ged: 4, alt: [28, 65], hut: 'band' }, `
#gr
Atmen Sie erst einmal aus. Der Wagen spürt Ihre Hektik. | Сначала выдохните. Машина чувствует вашу суету.
Ich habe Ihre Ankunft gependelt. Sie sind etwas eckig. | Маятник предсказал ваш приход. Аура у вас немного угловатая.
Treten Sie nicht in den Salzkreis. | Не наступайте в круг из соли.
#pr
Die Karten sagen {karte}, und das heißt: | Карты показали: {karte}. Это значит:
Ich frage kurz den {stein}. | Сейчас спрошу {stein}.
Im früheren Leben war er ein {tier}, aber: | В прошлой жизни она была {tier}, но:
#fa
Dieses Klopfen ist sein Herzchakra. | Этот стук — её сердечная чакра.
Bitte nicht hupen, das zerreißt die Aura. | Не сигнальте, это рвёт ауру.
Hinten links sitzt ein Geist. Er ist angeschnallt. | Сзади слева сидит дух. Он пристёгнут.
Bei Neumond öffnet sich der Kofferraum für Botschaften. | В новолуние через багажник приходят послания.
Der {stein} im Handschuhfach ersetzt den Ölwechsel. | Пока в бардачке лежит {stein}, масло можно не менять.
Spüren Sie, wie er sich an Sie erinnert? | Чувствуете? Она вас узнала.
#nein
Die Zahl hat keine gute Schwingung. | У этой цифры плохая вибрация.
Mein Bauch sagt nein. Mein Knie auch. | Внутренний голос говорит нет. Колено тоже.
#ja
Das Universum nickt. Ich auch. | Вселенная кивает. Я тоже.
#tschau
Streicheln Sie ihn dienstags. | Гладьте её по вторникам.
#letzt
Nichts ist jemals das Letzte. Alles kehrt wieder. | Ничто не бывает последним. Всё возвращается.
#_karte
der Turm mit Anhängerkupplung | башня с фаркопом
die Königin der Schrauben | королева болтов
drei Kelche und ein Kolben | три кубка и поршень
der umgedrehte Wagenheber | перевёрнутый домкрат
#_stein
Rosenquarz | розовый кварц
Bernstein | янтарь
Mondstein | лунный камень
Bergkristall | горный хрусталь
#_tier
Dachs | барсуком
Delfin | дельфином
Hirsch | оленем
Maulwurf | кротом`);
  art('tuner', 'Tuning | тюнер', { f: 1, h: 0.4, nl: 0.12, ged: 3, alt: [19, 36], hut: 'cap' }, `
#gr
Digga, hör erst mal. HÖR. Okay, er ist aus, aber stell dir vor. | Братан, сначала послушай. СЛУШАЙ. Ладно, мотор заглушен, но ты представь.
Der Aufkleber bringt {ps} PS. Eingetragen ist er nicht, der Aufkleber. | Эта наклейка добавляет {ps} л. с. В документы, правда, не вписана.
Nicht anfassen, der Spoiler trocknet noch. | Не трогай, спойлер ещё сохнет.
#pr
Alter, | Чувак,
Kein Witz: | Без шуток:
Das hat der Kollege in der Garage gemacht, der ist Bäcker, aber: | Это делал кореш в гараже, он пекарь, но:
#fa
Gib ihm! Also bis dreißig. | Топи! То есть до тридцати.
Merkst du, wie tief der ist? Das war ein Bordstein. | Чувствуешь, какая низкая посадка? Это мы бордюр зацепили.
Ich hab die Luft im Reifen gegen schnellere getauscht. | Я поменял[/а] воздух в шинах на более быстрый.
Das Ruckeln ist Launch Control. | Это не дёргается, это лаунч-контроль.
An der Ampel guckt der im Kombi. Der hat Angst. | Видишь, мужик в универсале смотрит? Боится.
Bass kommt noch rein. Dafür musste das Reserverad raus. Und der Airbag. | Сюда ещё встанет сабвуфер. Ради него пришлось выкинуть запаску. И подушку безопасности.
#nein
Bro, allein die Ventilkappen haben mehr gekostet. | Бро, одни колпачки на ниппели стоили дороже.
Für das Geld kannst du dir ein Lenkrad malen. | За такие деньги могу тебе руль нарисовать.
#ja
Okay, weil du Ahnung hast. Oder so aussiehst. | Окей, ты в теме. Или так выглядишь.
#tschau
Niemals Waschanlage, sonst fliegt die Front weg! | Только не на автомойку, а то морда отлетит!
#letzt
Letzte Preis? Letzte Runde, Bruder! | Последняя цена? Не смеши мой выхлоп, братан!
#_ps
zwölf | двенадцать
sieben | семь
gefühlt neunzig | по ощущениям девяносто
exakt 3,5 | ровно 3,5`);
  art('philosoph', 'philosophisch | философ', { f: 1, h: 0.8, nl: 0.18, ged: 5, alt: [40, 75] }, `
#gr
Sie suchen ein Auto. Aber sucht das Auto auch Sie? | Вы ищете машину. А ищет ли машина вас?
Was heißt schon Ankommen? Guten Tag. | Что вообще значит «прийти»? Добрый день.
Ist er weiß, oder sehen wir ihn nur so? | Она белая или мы её такой видим?
#pr
Zunächst müssen wir klären, was Wahrheit ist. Dann: | Сначала определимся, что такое истина. Итак:
Die Frage enthält ihre Antwort bereits. | В вопросе уже есть ответ.
Schopenhauer hätte geschwiegen. Ich nicht: | Шопенгауэр промолчал бы. Я нет:
#fa
Wir fahren nicht. Die Stadt bewegt sich unter uns weg. | Мы не едем. Это город движется под нами.
Eine rote Ampel ist eine Einladung zum Denken. | Красный свет — приглашение подумать.
Ist eine Kupplung, die rutscht, nicht einfach frei? | Разве сцепление, которое буксует, не просто свободно?
Links oder rechts. Und das nennen sie Freiheit. | Налево или направо. И это они называют свободой.
Der Auspuff gibt zurück, was wir der Welt genommen haben. | Выхлоп возвращает миру то, что мы у него взяли.
Jeder Kratzer ist ein Komma im Satz des Lebens. | Каждая царапина — запятая в предложении жизни.
#nein
Weniger ist mehr, aber nicht in diesem Fall. | Иногда меньше — это больше. Но не в этом случае.
Ihr Angebot existiert, doch es hat kein Wesen. | Ваше предложение существует, но лишено сущности.
#ja
Besitz ist Ballast. Nehmen Sie ihn. | Собственность — балласт. Забирайте.
#tschau
Vergessen Sie nicht: Auch der Tank ist nur halb leer. | И помните: бак лишь наполовину пуст.
#letzt
Gibt es ein Letztes, ohne dass es ein Erstes gab? | Бывает ли последнее, если не было первого?`);
  art('zeit', 'Zeitreise | путешественник во времени', { f: 1, h: 0.72, nl: 0.22, ged: 3, alt: [33, 71], hut: 'brille' }, `
#gr
Da sind Sie ja wieder! Ach nein, das kommt erst noch. | О, вы снова здесь! А, нет, это ещё впереди.
Welches Jahr haben wir? Gut. Dann ist er noch ganz. | Какой сейчас год? Хорошо. Значит, она ещё целая.
Wir kennen uns aus dem Jahr {jahr}. Sie hatten einen Bart. | Мы знакомы с {jahr} года. У вас была борода.
#pr
In drei Jahren werden Sie über die Frage lachen. | Через три года вы посмеётесь над этим вопросом.
Damals, also morgen: | Это было давно, то есть завтра:
Ich darf nicht alles verraten, aber: | Всего говорить нельзя, но:
#fa
Hier steht {jahr} ein Denkmal für Rührei. | В {jahr} году здесь будет памятник яичнице.
Achtung, gleich kommt ein blauer Kombi. Oder das war gestern. | Внимание, сейчас будет синий универсал. Или это было вчера.
Bei 88 passiert übrigens nichts. Ich hab's versucht. | На скорости 88 в прошлое не попадёшь. Я проверял[/а].
Der Kilometerstand kann bei mir auch kleiner werden, aber ehrlich, ich bin nur rückwärts gereist. | Пробег тут мог и уменьшиться. Никто его не скручивал, просто я ехал[/а] назад во времени.
In der Zukunft fahren alle Traktor. Es ist sehr schön. | В будущем все ездят на тракторах. Очень красиво.
Drehen Sie das Radio nicht auf 104,3. Da bin ich dran. | Не включайте 104,3. Там говорю я.
#nein
Dieses Angebot lehne ich schon seit {jahr} ab. | Это предложение я отклоняю с {jahr} года.
Sie zahlen am Ende mehr. Ich war dabei. | В итоге вы заплатите больше. Я там был[/а].
#ja
Genau, so war es. Steht in meinem Tagebuch von morgen. | Точно, так и было. Записано в моём завтрашнем дневнике.
#tschau
Bis vorgestern! | До позавчера!
#letzt
Den letzten Preis gibt es erst {jahr}. | Последняя цена будет только в {jahr} году.
#_jahr
2041 | 2041
2077 | 2077
1893 | 1893
2112 | 2112`);
  art('tierwahl', 'das Tier entscheidet | решает животное', { f: 1, h: 0.85, nl: 0.16, ged: 3, alt: [26, 78], tier: 1 }, `
#gr
Das ist {name}. {name} entscheidet, ich unterschreibe nur. | Это {name}. Решает {name}, я только подписываю.
Bitte erst die Hand hinhalten. Zum Schnuppern. Nicht mir. | Сначала дайте обнюхать руку. Не мне.
{name} mag Sie. Das ist selten, letzte Woche gab es Bisse. | {name} вас одобряет. Это редкость, на прошлой неделе покупателя укусили.
#pr
{name} hat gerade geblinzelt, das heißt ja. Also: | {name} моргает, значит да. Итак:
Schau mich nicht so an, {name}, ich sage es ja. | Не смотри так, {name}, я скажу.
Dazu möchte {name} sich nicht äußern, ich aber: | {name} без комментариев, а я скажу:
#fa
{name} sitzt sonst am Steuer. Also auf dem Lenkrad. | Обычно за рулём сидит {name}. То есть на руле.
Nicht so scharf bremsen, {name} hat gerade gegessen. | Не тормозите резко, {name} после обеда.
Riechen Sie das? {name} auch nicht mehr. | Чувствуете запах? Это {name}. Сейчас проветрим.
Hier wohnt der Pudel, mit dem {name} Streit hat. | Тут живёт пудель, с которым {name} в ссоре.
Wenn {name} schnurrt, ist die Spur richtig eingestellt. | Если {name} мурлычет, сход-развал в порядке.
{name} hat den Führerschein Klasse B. Behauptet {name}. | {name} имеет права категории B. По крайней мере, так утверждает.
#nein
{name} dreht sich weg. Tut mir leid. | {name} отворачивается. Сожалею.
Bei dem Preis stellt {name} die Haare auf. | {name} слышит вашу цену, и шерсть встаёт дыбом.
#ja
{name} nickt. Glückwunsch, das passiert nie. | {name} кивает. Поздравляю, такого не бывает.
#tschau
{name} kommt einmal im Monat zur Kontrolle. | {name} будет раз в месяц приезжать с проверкой.
#letzt
{name} versteht nur ganze Sätze. | {name} таких вопросов не понимает. Спросите по-человечески.
#_name
Herr Schröder | господин Шрёдер
Mayonnaise | Майонез
Frau Doktor | фрау Доктор
Kardinal | Кардинал
Zündkerze | Свеча
Gulasch | Гуляш
Admiral | Адмирал
Brezel | Брецель`);
  art('prepper', 'Prepper | готовится к концу света', { f: 1, h: 0.8, nl: 0.14, ged: 3, alt: [32, 66], hut: 'helm' }, `
#gr
Parole? Egal. Schnell rein, bevor das Wetter kippt. | Пароль? Неважно. Быстро, пока погода не испортилась.
Der Wagen hat Vorräte für {tage}. Die Bohnen bleiben meine. | В машине запасов на {tage}. Фасоль я забираю.
Sie sind nicht aus dem Bunker, das sehe ich an der Haut. | Вы не из бункера, по коже видно.
#pr
Im Ernstfall zählt nur eins: | В критической ситуации важно одно:
Steht im Notfallplan, Blatt neun: | По плану на случай ЧП, лист девять:
Wenn alles vorbei ist, fragt das keiner mehr, aber: | Когда всё кончится, никто не спросит, но:
#fa
Merken Sie sich die Fluchtwege. Links Bäcker, rechts Baumarkt. | Запоминайте пути отхода. Слева пекарня, справа стройрынок.
Unter Ihrem Sitz sind {tage} Linseneintopf. | Под вашим сиденьем чечевичный суп на {tage}.
Die Kurve kann man auch ohne Räder nehmen. Geübt. | Этот поворот можно пройти и без колёс. Проверено на учениях.
Tunnel meide ich. Man weiß nie, was herauskommt. | Туннелей я избегаю. Неизвестно, что вылезет.
Zählen Sie die Enten. Fehlt eine, wird es ernst. | Считайте уток. Если одной нет, дело серьёзное.
Nachts parke ich ihn quer, wegen der Druckwelle. | Ночью ставлю её боком к дороге, на случай ударной волны.
#nein
Dafür tausche ich nicht mal eine Dose Pfirsiche. | За это я даже банку персиков не отдам.
Nach dem Zusammenbruch ist er das Zehnfache wert. | После катастрофы она будет стоить в десять раз дороже.
#ja
Gut. Aber ich nehme auch Konserven. | Хорошо. Но можно и консервами.
#tschau
Wasser, Decke, Kurbelradio. Immer im Kofferraum! | Вода, плед, радио с ручкой. Всегда в багажнике!
#letzt
Am letzten Tag zählt kein Preis. | Когда наступит последний день, цены будут не важны.
#_tage
vierzig Tage | сорок дней
neun Wochen | девять недель
zwei Winter | две зимы
genau ein Wochenende | ровно одни выходные`);
  art('dichter', 'reimt | говорит стихами', { f: 1, h: 0.78, nl: 0.2, ged: 4, alt: [24, 70], hut: 'barett' }, `
#gr
Willkommen hier am Straßenrand, der Schlüssel liegt in meiner Hand. | Приветствую у края мостовой, ключи от счастья здесь, со мной.
Tritt näher, Freund, und fürcht dich nicht, der Wagen hat noch Rückenlicht. | Смелее, друг, иди сюда: горит фонарь, пусть не всегда.
Er ist nicht jung, er ist nicht neu, doch blieb er mir im Regen treu. | Она не новая, увы, зато верней любой молвы.
#pr
Du fragst mich viel, ich sag es dir, die Wahrheit steht wie Schaum auf Bier: | Вопрос твой слышу, не секрет, держи же искренний ответ:
Ob Reim, ob Rost, ob Rückwärtsgang: | И рифма есть, и есть ответ:
Kein Vers zu lang, kein Weg zu weit: | Не длинен стих, недолог путь:
#fa
Der Motor singt, das Blech singt mit, der Auspuff klappert Schritt für Schritt. | Мотор поёт, стучит металл, глушитель тоже подпевал.
Die Ampel rot, das Herz ist weit, wir haben alle Zeit der Zeit. | Горит нам красный огонёк, а нам спешить и невдомёк.
Ein Schlagloch kam, ein Schlagloch ging, mein Blinker ist ein zartes Ding. | Одну мы проехали яму, вторую, я в каждой о бедной подвеске тоскую.
Die Bremse quietscht, der Mond, er lacht, ich hab das nachts um drei erdacht. | Скрипят колодки, спит луна, придумал[/а] ночью, не до сна.
Nach links, nach rechts, wohin auch immer, zu Hause wartet nur mein Zimmer. | Налево, вправо, всё равно, меня там ждёт одно окно.
Ein Öltropf fällt, ein Dichter weint, die Sonne trotzdem weiter scheint. | Упала капля масла вдруг, поэт вздохнул: прощай, мой друг.
#nein
Das Angebot, es ist zu klein, drum sag ich leise: leider nein. | Цена, увы, совсем мала, душа моя её не приняла.
Für dieses Geld, ich bitte sehr, bekommst du höchstens Wind vom Meer. | За эту сумму, милый мой, получишь ветер ты морской.
#ja
Schlag ein, schlag ein, der Kauf ist dein! | По рукам, закончен торг, покупатель мой — восторг!
#tschau
Fahr wohl, fahr sacht, und gib gut acht. | Счастливый путь и гладкий ход, пусть вам в дороге повезёт.
#letzt
Der letzte Preis, das letzte Wort, die gehen beide wieder fort. | Последняя цена? Какой подвох! Поэт от этих слов чуть не оглох.`);
  art('agent', 'angeblich Geheimdienst | якобы бывший агент', { f: 1, h: 0.55, nl: 0.12, ged: 3, alt: [44, 72], hut: 'sonne' }, `
#gr
Der Adler ist gelandet. Sie sollten jetzt antworten. | Орёл приземлился. Теперь вы должны назвать отзыв.
Gehen Sie weiter. Nein, kommen Sie zurück. Unauffällig. | Проходите мимо. Нет, вернитесь. Незаметно.
Ich heiße heute {deck}. | Сегодня меня зовут {deck}.
#pr
Das ist geschwärzt, aber: | Это засекречено, но:
Darüber darf ich seit {ort} nicht sprechen. Also gut: | После операции в {ort} мне нельзя об этом говорить. Ну ладно:
Falls Sie gefasst werden, wissen Sie das nicht von mir: | Если вас поймают, вы это не от меня узнали:
#fa
Der Hund da vorne arbeitet für uns. Oder für den Bäcker. | Вон та собака работает на нас. Или на пекаря.
In {ort} haben wir so einen im See versenkt. Er lief weiter. | В {ort} мы такую утопили в озере. Она продолжала ехать.
Drücken Sie nie den Heckscheibenheizer dreimal. | Никогда не нажимайте обогрев стекла трижды.
Wir werden verfolgt. Seit 1987. | За нами следят. С 1987 года.
Ihr Fahrstil steht jetzt in einer Akte. | Ваш стиль вождения теперь в досье.
Blinken Sie zweimal für „Mission erfüllt“. | Мигните фарами дважды: это значит «миссия выполнена».
#nein
Die Zentrale lehnt ab. Die Zentrale bin ich. | Центр не одобряет. Центр — это я.
Für die Summe habe ich nicht mal ein Alibi verkauft. | За такую сумму я даже алиби не [продавал/продавала].
#ja
Übergabe genehmigt. Der Kugelschreiber zerstört sich gleich. | Передача одобрена. Ручка сейчас самоуничтожится.
#tschau
Diese Anzeige hat es nie gegeben. | Этого объявления никогда не было.
#letzt
Diese Information kostet extra. | Эта информация за отдельную плату.
#_deck
Herbert | Герберт
Specht | Дятел
Nummer Neun | Номер Девять
Frau Meier | фрау Майер
#_ort
Bad Salzuflen | Бад-Зальцуфлене
Wanne-Eickel | Ванне-Айкеле
Buxtehude | Букстехуде
Castrop-Rauxel | Кастроп-Раукселе`);
  art('coach', 'Motivation | мотивационный коуч', { f: 1, h: 0.45, nl: 0.17, ged: 4, alt: [27, 50], hut: 'band' }, `
#gr
Stopp! Sag laut: Ich bin bereit für dieses Auto. | Стоп! Скажи вслух: я готов к этой машине.
Du kaufst keinen Gebrauchtwagen, du investierst in dein stärkstes Ich. | Ты покупаешь не подержанную машину, ты вкладываешь в лучшего себя.
High five! Noch mal, mit Gefühl. | Дай пять! Ещё раз, с чувством.
#pr
Probleme? Nenn sie Startrampen. | Проблемы? Называй их трамплинами.
Spür in die Frage hinein. Und jetzt: | Прочувствуй вопрос. А теперь:
Gewinner fragen das. Darum: | Так спрашивают победители. Поэтому:
#fa
Schneller! Im Kopf! Auf der Straße bitte fünfzig. | Быстрее! Мысленно! А на дороге держи пятьдесят.
Rote Ampel? Das ist dein Moment. | Красный свет? Самое время подумать о целях.
Wer bremst, glaubt nicht an sich. Jetzt bitte bremsen. | Кто тормозит, не верит в себя. Сейчас, пожалуйста, тормози.
Das Klackern sind alte Glaubenssätze, die sich lösen. | Это щёлкают и отваливаются твои старые страхи.
Ich stehe um vier auf. Danach lege ich mich wieder hin. | Я встаю в четыре. Потом снова ложусь.
Schrei mal aus dem Fenster, was du willst! Ich fange an: PAPRIKA! | Крикни в окно, чего хочешь! Я начну: ПЕЛЬМЕНИ!
#nein
Das ist der Preis deiner Angst, nicht deines Traums. | Это цена твоего страха, а не мечты.
Denk größer. Zehnmal größer. Oder nimm meinen Preis. | Думай шире. В десять раз. Или бери по моей цене.
#ja
JA! Das ist Wachstum! Für dich, nicht für mich. | ДА! Это рост! Для тебя, не для меня.
#tschau
Der Kurs dazu kostet 499 Euro. Denk drüber nach. | Мой курс стоит 499 евро. Подумай.
#letzt
Wer nach dem Letzten fragt, wird Letzter. | Кто спрашивает о последнем, тот и последний.`);
  art('geizhals', 'geizig | скряга', { f: 1, h: 0.75, nl: 0.05, ged: 3, alt: [38, 82] }, `
#gr
Die Fußmatten kosten extra. Die Aussicht auch. | Коврики за отдельную плату. Вид из окна тоже.
Nicht so oft die Tür auf und zu, das nutzt sich ab. | Не хлопайте дверью часто, изнашивается.
Schauen ist kostenlos. Noch. | Смотреть бесплатно. Пока.
#pr
Die Antwort gibt es ausnahmsweise umsonst: | Отвечу в виде исключения бесплатно:
Reden trocknet die Kehle aus. Kurz: | От разговоров сохнет горло. Кратко:
Zwanzig Cent für die Auskunft. Na gut: | Двадцать центов за справку. Ну ладно:
#fa
Rollen lassen! ROLLEN! Das ist Sprit für vier Cent! | Накатом! НАКАТОМ! Это бензина на четыре цента!
Licht aus, es ist erst dämmrig. | Свет выключите, ещё не стемнело.
Der Regen wäscht umsonst. Fahren Sie langsam. | Дождь, бесплатная мойка! Езжайте помедленнее.
Die Luft in den Reifen ist noch die erste. | Воздух в шинах ещё заводской.
Rechts ist die Tankstelle zwei Cent billiger. Ich kenne alle. | Справа заправка на два цента дешевле. Я помню все цены в городе.
Hupen kostet Strom. | Гудок тратит ток.
#nein
Dafür bekommen Sie das Lenkrad. Ohne Hupe. | За это дам руль. Без гудка.
Jeder Cent hat eine Familie. | У каждого цента есть семья.
#ja
Ich werde heute Nacht nicht schlafen. Einverstanden. | Я сегодня не усну. [Согласен/Согласна].
#tschau
Die halbe Tankfüllung stelle ich Ihnen nicht in Rechnung. Fast. | За полбака я счёт не выставлю. Почти.
#letzt
Zwei Cent runter. Das ist mein letztes Hemd. | Минус два цента. Последнюю рубашку отдаю.`);
  art('influ', 'filmt alles | всё снимает', { f: 1, h: 0.5, nl: 0.15, ged: 3, alt: [18, 33], hut: 'kopfh' }, `
#gr
Hey Leute, da ist der Käufer! Sag was in die Kamera! | Всем привет, а вот и покупатель! Скажи что-нибудь в камеру!
Kannst du noch mal ankommen? Der Ton war aus. | Можешь подойти ещё раз? Звука не было.
Kurz lächeln. Nein, echter. | Улыбнись. Нет, по-настоящему.
#pr
Leute, er fragt das wirklich! | Народ, он реально это спросил!
Das beantworte ich im zweiten Teil. Ach, okay: | Отвечу во второй части. А, ладно:
Kein Sponsoring, ehrlich: | Без рекламы, честно:
#fa
Schreibt mal in die Kommentare, wie er schaltet. | Пишите в комментариях, как он переключает.
Fahr noch mal durch die Pfütze, das Licht ist top. | Проедь ещё раз через лужу, свет супер.
{zahl} schauen zu. Meine Mutter ist zwei davon. | Смотрят {zahl}. Двое из них — моя мама.
Dieses Klappern wird ein Trend. | Этот стук станет трендом.
Mach mal Drama! Nein, nicht SO viel Drama! | Давай драму! Нет, не НАСТОЛЬКО драму!
Der Rückspiegel ist nur für Selfies eingestellt. | Зеркало настроено только под селфи.
#nein
Dislike. | Дизлайк.
Dafür verlinke ich dich nicht mal. | За такое я тебя даже не отмечу.
#ja
Deal! Und das machen wir noch mal in Zeitlupe. | Сделка! И ещё раз в замедленной съёмке.
#tschau
Lass ein Abo da! Also bei mir, nicht beim Auto. | Подпишись! На меня, не на машину.
#letzt
Der Kommentar wird angepinnt. Zum Schämen. | Этот вопрос закреплю в комментариях. Пусть все видят.
#_zahl
elf Leute | одиннадцать человек
vier Leute | четыре человека
siebzehn Leute | семнадцать человек
drei Leute und ein Bot | трое и бот`);
  art('ritter', 'mittelalterlich | средневековый', { f: 1, h: 0.82, nl: 0.15, ged: 4, alt: [29, 61], hut: 'krone' }, `
#gr
Seid gegrüßt, Wanderer! Das Ross steht gesattelt. | Приветствую, странник! Конь осёдлан.
Wer naht meiner Einfahrt? Freund oder TÜV? | Кто приближается к моему въезду? Друг или техосмотр?
Legt die Waffen ab. Der Eiskratzer zählt auch. | Сложите оружие. Скребок для льда тоже считается.
#pr
Bei meiner Ehre, | Клянусь честью,
Der Schmied zu {burg} sprach: | Кузнец из {burg} молвил:
Höret und staunet: | Внемлите и дивитесь:
#fa
Sprengt voran! Doch achtet der Dreißigerzone. | Скачите вперёд! Но чтите зону «30».
Der Drache dort ist ein Linienbus. Lasst ihm Vortritt. | Тот дракон — рейсовый автобус. Пропустите его.
Zu {burg} ritt ich dereinst mit fünfen und einer Kühlbox. | До {burg} мы однажды доскакали впятером, с сумкой-холодильником.
Das Klappern sind die Hufe. | Это стучат копыта.
Reicht mir den Met. Ach, das ist Scheibenklar. | Подайте флягу с мёдом. А, это омывайка.
Ein Recke bremst nicht für Pfützen. Aber für Omas. | Витязь не тормозит перед лужами. Но тормозит перед бабушками.
#nein
Dies Angebot beleidigt mein Wappen. | Сие предложение оскорбляет мой герб.
Eher verkaufe ich die Burg. Also die Garage. | Скорее я продам замок. То есть гараж.
#ja
So sei es! Der Pakt gilt bis zum Jüngsten Tag oder zur nächsten HU. | Да будет так! Договор до Судного дня или до следующего техосмотра.
#tschau
Möge Eure Batterie niemals sinken! | Да не сядет ваш аккумулятор!
#letzt
Der letzte Preis wird im Turnier entschieden. | Последнюю цену определит рыцарский турнир.
#_burg
Burg Schraubstein | замка Шраубштайн
Rüsselsheim | Рюссельсхайма
Feste Ölfels | крепости Эльфельс
Schloss Auspuffhausen | замка Ауспуффхаузен`);
  art('haendler', 'Gewerbe | торговец', { gew: 1, h: 0.62, nl: 0.1, ged: 3, alt: [30, 60] }, `
#gr
Tach. Umschauen kostet nix, anfassen auch nicht. | День добрый. Смотреть бесплатно, трогать тоже.
Alles geprüfte Ware. Der ist frisch reingekommen. | У нас всё проверено. Эту только что привезли.
Finanzierung? Inzahlungnahme? Kaffee? | Кредит? Трейд-ин? Кофе?
#pr
Laut unserer Aufnahme: | По нашему осмотру:
Steht alles auf dem Preisschild. Also: | Всё на ценнике. Итак:
Der Kollege hat ihn angenommen, aber: | Принимал коллега, но:
#fa
Einmal um den Block, bitte, Tank ist auf Reserve. | Один круг вокруг квартала, пожалуйста: бензина почти нет.
Rote Kennzeichen kosten uns auch Geld. | Красные номера нам тоже денег стоят.
Der geht heute noch raus, da wette ich. | Её сегодня же купят, могу поспорить.
Gewährleistung gibt es ein Jahr, steht im Gesetz. Leider. | Гарантия по закону год. К сожалению.
Der Vorbesitzer war Arzt. Alle unsere Vorbesitzer waren Ärzte. | Прошлый хозяин был врач. У нас все прошлые хозяева врачи.
Schön ziehen lassen, dann wieder links. | Дайте ей разогнаться, а потом снова налево.
#nein
Da legen wir ja drauf. | Так мы в минус уйдём.
Da muss ich den Chef fragen. Der Chef sagt nein. | Надо спросить шефа. Шеф говорит нет.
#ja
Weil Montag ist. Machen wir. | Ладно, сегодня я добрый человек. По рукам.
#tschau
Empfehlen Sie uns weiter! | Советуйте нас друзьям!
#letzt
Letzter Preis steht hinter der Scheibe. Vorletzter auch. | Последняя цена на стекле. Предпоследняя тоже.`);

  /* Gewerbliche Plätze: die einzigen, die mehrfach auftauchen */
  const PLATZ = [
    { id: 'markt', ort: 'handel', n: { de: 'Automarkt Mainbrück', ru: 'Automarkt Mainbrück' }, h: 0.85, auf: 1.2, kl: 'gut' },
    { id: 'ost', ort: 'platz2', n: { de: 'Gebrauchtwagen am Ostring', ru: 'Gebrauchtwagen am Ostring' }, h: 0.5, auf: 1.06, kl: 'mittel' },
    { id: 'hafen', ort: 'platz3', n: { de: 'Export-Kfz Osthafen', ru: 'Export-Kfz Osthafen' }, h: 0.2, auf: 0.92, kl: 'kies' }];

  const FREAK = Object.keys(ART).filter((a) => ART[a].f), NORMAL = Object.keys(ART).filter((a) => !ART[a].f && !ART[a].gew), GEW = { rentner: 1.2, familie: 1.2, student: 1.2, sachlich: 1.4, muffel: 1, nett: 1.2, blender: 1.5, druck: 1, ahnungslos: 0.9 };
  const zieh = (L, x) => L[Math.min(L.length - 1, Math.floor(x * L.length))];
  /** Person Nummer i. 1597 ist zu jeder Zahl der Namenspaare teilerfremd: kein Name kommt zweimal vor, bis alle Paare verbraucht sind */
  function person(i) {
    const r = (k) => hash(i + 1, k), w = i * 5 % 9 < 4 ? 1 : 0, V = w ? VW : VM, j = Math.floor(i / 9) * (w ? 4 : 5) + [...Array(i % 9).keys()].filter((q) => (q * 5 % 9 < 4 ? 1 : 0) === w).length, q = j * 1597 % (V.length * NN.length), vn = q % V.length, nn = Math.floor(q / V.length); let a; if (r(2) < 0.42) a = FREAK[Math.floor(r(3) * FREAK.length)]; else { let x = r(3) * NORMAL.reduce((q, k) => q + GEW[k], 0); a = NORMAL.find((k) => (x -= GEW[k]) <= 0) || NORMAL[0]; }
    const A = ART[a], alter = Math.round(A.alt[0] + r(4) * (A.alt[1] - A.alt[0])), rente = alter > 66; return { i, vn: V[vn], nn: NN[nn], n: `${V[vn]} ${NN[nn]}`, w, art: a, alter, beruf: rente ? BERUF.findIndex((b) => b.de === 'in Rente') : Math.floor(r(5) * BERUF.length), grund: Math.floor(r(6) * GRUND.length), mar: Math.floor(r(7) * MAROTTE.length), mar2: Math.floor(r(12) * MAROTTE.length), spr: Math.floor(r(8) * SPRUCH.length), /* ehrlich 2, verschweigt 1, lügt 0 */ ehr: r(9) < A.h ? 2 : r(10) < 0.45 ? 1 : 0, tier: r(11) < 0.55 ? 'katze' : 'hund', seit: 2009 + Math.floor(r(13) * 17), s: Math.floor(r(14) * 1e9) };
  }
  /** Mitarbeitende eines Platzes */
  function haendler(p, l, s = l) { const P0 = PLATZ[p], q = person(5000 + p * 40 + (l % 3)), r = hash(s % 1e6 + 7, p + 90); return { ...q, art: 'haendler', gew: P0.id, platz: p, firma: P0.n, alter: 30 + Math.round(hash(q.i, 4) * 28), ehr: r < P0.h ? 2 : r < P0.h + (1 - P0.h) * 0.5 ? 1 : 0, beruf: 0 }; }
  const geschl = (s, w) => s.replace(/\[([^\]/]*)\/([^\]]*)\]/g, (_, m, f) => (w ? f : m));
  /** Platzhalter füllen: erst Angaben zum Wagen (x), dann Wörter des Charakters; Geschlecht einsetzen, Satzanfang groß */
  function zeile(p, l, x) { const A = ART[p.art], f = (s, q) => geschl(s.replace(/\{(\w+)\}/g, (_, k) => { const M = A['_' + k]; return M ? M[Math.floor(hash(p.s, k.charCodeAt(0) + k.length * 7) * M.length)][q] : x?.[k]?.[q] ?? x?.[k] ?? ''; }), p.w).replace(/(^|[.!?] )([a-zа-яäöü])/g, (m, a, b) => a + b.toUpperCase()); return { de: f(l.de, 'de'), ru: f(l.ru, 'ru') }; }
  /** Zeile aus dem Vorrat des Charakters, n zählt weiter, damit sich nichts sofort wiederholt */
  function sag(p, was, n = 0) { const L = ART[p.art][was]; return L ? zeile(p, L[(Math.floor(hash(p.s, was.length * 31 + was.charCodeAt(0)) * L.length) + n) % L.length]) : null; }
  /** Wer duzt oder ihrzt, sagt kein „Sie“ */
  const ohneSie = (L) => L.filter((q) => !/\b(Sie|Ihnen|Ihre?[nrms]?)\b/.test(q.de) && !/(^|[^а-яё])(вы|вас|вам|вами|ваш[а-я]*)(?![а-яё])/i.test(q.ru));
  const feld = (L) => (p, i) => { const l = L[i]; return { de: geschl(l.de, p.w), ru: geschl(l.ru, p.w) }; };
  K.Leute = { person, haendler, sag, zeile, ohneSie, ART, PLATZ, FREAK, NORMAL, hash, beruf: (p) => (p.gew ? { de: 'Verkauf', ru: 'продавец' } : feld(BERUF)(p, p.beruf)), grund: (p) => (p.gew ? { de: 'Das ist unser Geschäft.', ru: 'Это наш бизнес.' } : feld(GRUND)(p, p.grund)), marotte: (p, n = 0) => feld(MAROTTE)(p, n % 2 ? p.mar2 : p.mar), spruch: (p) => feld(SPRUCH)(p, p.spr), ALLE: { BERUF, GRUND, MAROTTE, SPRUCH } };
})(globalThis);
