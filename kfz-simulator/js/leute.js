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
Hausmeister[/in] | комендант дома
Zahntechniker[/in] | зубной техник
Imker[/in] | пасечни[к/ца]
Fliesenleger[/in] | плиточни[к/ца]
Bibliothekar[/in] | библиотекарь
Kranführer[/in] | крановщи[к/ца]
Lehrkraft für Mathe | преподаёт математику
Lehrkraft für Musik | преподаёт музыку
Altenpfleger[/in] | ухаживает за стариками
Dachdecker[/in] | кроет крыши
Schichtleitung im Lager | командует на складе
Kellner[/in] | официант[/ка]
Tierarzthelfer[/in] | помогает ветеринару
Fahrlehrer[/in] | учит водить
Optiker[/in] | подбирает очки
Bestatter[/in] | работает в похоронном бюро
Schornsteinfeger[/in] | трубочист
Yogalehrer[/in] | ведёт йогу
Programmierer[/in] | программист
Metzger[/in] | мясник
Postzusteller[/in] | почтальон
Gärtner[/in] | садовни[к/ца]
Florist[/in] | продаёт цветы
Türsteher[/in] | стоит на входе в клуб
Bademeister[/in] | спасатель в бассейне
Friseur[/in] | парикмахер
Koch in der Kantine | варит супы в столовой
Lokführer[/in] | водит поезда
Museumswächter[/in] | сидит в музее на стуле
Klavierstimmer[/in] | настраивает пианино
Gebäudereiniger[/in] | моет окна в офисах
Eisverkäufer[/in] | продаёт мороженое
Archivar[/in] | работает в архиве
Müllwerker[/in] | вывозит мусор
Buchhalter[/in] | бухгалтер
Schreiner[/in] | столяр
Tätowierer[/in] | бьёт татуировки
Croupier im Casino | крупье
Hebamme | принимает роды
Wetterbeobachter[/in] | следит за погодой
Prüfer[/in] für Rolltreppen | проверяет эскалаторы
Pfandflaschen-Großhandel | сдаёт бутылки мешками
in Rente | на пенсии
in Elternzeit | сидит с ребёнком
arbeitssuchend | ищет работу
studiert im 14. Semester | студент[/ка], четырнадцатый семестр
macht was mit Medien | что-то делает в интернете`);
  const GRUND = Z(`
Ich habe einen Dienstwagen bekommen. | На работе выдали служебную.
Wir erwarten Zwillinge, da passt nichts mehr rein. | У нас будет двойня. Коляска влезет, а близнецы уже нет.
Meine Augen machen nicht mehr mit. | Глаза не те, пора и честь знать.
Ich ziehe in die Innenstadt, dort gibt es keine Parkplätze. | Переезжаю в центр. Там машину негде поставить, зато всё рядом.
Meine Tochter hat den Führerschein nicht geschafft. Zum fünften Mal. | Дочка опять провалила вождение. Пятый раз. Машину жалко.
Ich fahre nur noch Rad. | Теперь только велосипед.
Der Hof braucht den Stellplatz. | Двор тесный, соседи уже ворчат.
Ich wandere nach Portugal aus. | Уезжаю в Португалию. Насовсем.
Mein Nachbar hat sich auch einen neuen gekauft. | Сосед купил новую. Ну а я чем хуже?
Erbstück vom Onkel, ich habe keinen Platz. | Дядя оставил в наследство, а мне её и ставить некуда.
Wir haben zwei Autos und einen Parkplatz. | Машин у нас две, а место во дворе одно.
Die Versicherung ist mir zu teuer. | Страховка съедает больше, чем бензин.
Ich brauche das Geld für eine neue Küche. | Коплю на новую кухню. Половина есть, вторая перед вами.
Ich mache den Lkw-Schein und fahre dann groß. | Учусь водить фуру, после неё эта как игрушка.
Mein Hund wird im Auto seekrank. | Пса в ней укачивает. Каждый раз.
Der Arzt hat gesagt, ich soll mehr laufen. | Доктор сказал: пешком. Вот, выполняю.
Wir trennen uns. Also ich und das Auto. | Мы с ней решили расстаться. С машиной.
Ich habe beim Skat verloren. | [Проиграл/Проиграла] в карты. Больше не играю.
Ich steige auf Elektro um. | Перехожу на электрическую.
Meine Frau sagt: das Auto oder sie. | Дома сказали: или она, или мы.
Zu viele Erinnerungen. | Сяду за руль, и всё вспоминается. Не могу больше.
Der Kindersitz passt nicht mit dem Kontrabass zusammen rein. | Детское кресло входит, контрабас входит. Вместе никак.
Ich habe schon wieder einen gekauft. | Так вышло, что новая уже стоит у дома.
Ich gehe für zwei Jahre auf See. | Ухожу в море, на два года.
Der Schrebergarten braucht ein neues Dach. | На даче крыша течёт, а денег она просит, как две машины.
Mein Sohn hat sich gewünscht, dass ich nicht mehr fahre. | Сын просит больше не садиться за руль. Очень просит.
Ich habe das Tiefgaragentor zweimal übersehen. | Два раза снёс[/ла] ворота в паркинге. На третий раз решил[/а] не испытывать судьбу.
Er steht seit dem Winter nur herum. | С зимы стоит, только пыль собирает.
Ich pendle jetzt mit der Bahn. Ja, freiwillig. | Езжу поездом. Сам[/а] не верю, но мне нравится.
Die Farbe passt nicht mehr zum Haus. | Дом перекрасили, и она к нему больше не идёт.
Ich möchte mir ein Boot kaufen. | Лодку хочу.
Mein Rücken braucht etwas Höheres. | Спина. В эту надо падать, а потом из неё выползать.
Meine Oma hat ihn mir geschenkt und fragt jetzt nicht mehr nach. | Бабушка подарила. Она уже перестала спрашивать, как там машинка.
Ich habe im Lotto gewonnen. Vierhundert Euro. | [Выиграл/Выиграла] в лотерею! Четыреста евро. Начинаю новую жизнь.
Weil ich mich von Dingen lösen will. | Избавляюсь от лишнего. Дошло и до машины.
Ich mache eine Weltreise mit dem Esel. | Еду вокруг света. На осле, а его в багажник не положишь.
Die Kinder sind aus dem Haus, der Kombi darf auch. | Дети выросли и разъехались. Возить некого.
Ich brauche einen mit Anhängerkupplung. | Мне бы с фаркопом, а тут его нет.
Das Finanzamt hat gefragt. | Налоговая спросила, откуда машина.
Ich hatte ihn als Projekt. Ich habe jetzt sieben Projekte. | Хотел[/а] её восстановить. У меня во дворе таких уже семь.`);
  const MAROTTE = Z(`
Der Aschenbecher ist voll mit Schrauben, die übrig geblieben sind. | В пепельнице болтики. Собрали мотор, а они остались.
Der Duftbaum ist von 2009 und gehört zum Auto. | Ёлочку не снимайте, ей с две тысячи девятого. Она тут старше всех.
Im Handschuhfach wohnt eine Spinne. Sie heißt Brigitte. | В бардачке паучиха Бригитта. Она тихая.
Ich rede beim Schalten mit ihm. | Я с ней здороваюсь, когда завожу.
Bitte nicht auf die Fußmatte treten, die ist neu. | Коврик новый, вы уж аккуратно.
Radio geht nur auf einem Sender, und der spielt nur Polka. | Радио ловит одну волну. Там полька. Круглые сутки.
Samstags wird er immer mit Regenwasser gewaschen. | Мою каждую субботу, дождевой водой. Из бочки.
Der Rückspiegel hat mal einem Taxifahrer in Bari gehört. | Зеркало с такси, из Бари. Оно видело многое.
Links hinten bitte nicht so fest schließen, sonst geht rechts vorne auf. | Левую заднюю закрывайте нежно, а то правая передняя откроется.
Ich habe zu jeder Tankung einen Haiku geschrieben. | После каждой заправки я пишу стихи. Короткие, цены-то какие.
Die Hupe ist beleidigt, wenn man sie zweimal drückt. | Сигнальте по одному разу. На второй она обижается.
Er mag keine Kreisverkehre. | Не любит кольцо. Едет, но не любит.
Im Kofferraum riecht es nach Zwiebeln. Es waren nie Zwiebeln drin. | Из багажника тянет луком. Лука там не было. Никогда.
Der Sitz ist auf meinen Hintern eingefahren, das dauert bei Ihnen. | Кресло помнит меня. К вам привыкнет через год.
Ich habe den Wagen nach meinem Mathelehrer benannt. | Её зовут как моего учителя математики. Характер один.
Den Kaugummi unter dem Sitz lasse ich dran. Tradition. | Под сиденьем жвачка. Оставьте, она на удачу.
Bei Vollmond verbraucht er weniger. | В полнолуние бензина ест меньше, я записываю.
Der Tacho lügt nicht, er ist nur optimistisch. | Спидометр не врёт. Он мечтает.
Mein Navi sagt immer noch, ich soll umdrehen. | Навигатор уже третий год просит развернуться.
Der Kratzer hinten ist ein Autogramm. | Царапину сзади оставил один известный человек. Какой, не скажу.
Es gibt drei Schlüssel. Zwei davon passen zu etwas anderem. | Ключей три. Один от неё, а два непонятно от чего.
Bitte nicht rauchen, ich habe gerade erst aufgehört. | Только не курите, я вторую неделю держусь.
Die Fensterkurbel ist abnehmbar, zur Sicherheit. | Ручка от окна снимается. Вот, держите. Не потеряйте.
Ich überweise ihm jedes Jahr zum Geburtstag zehn Euro. | У неё день рождения в мае. Я всегда поздравляю.
Der zweite Gang ist eher eine Meinung. | Вторая передача есть. Но надо попросить.
Darin wurde schon einmal ein Kalb transportiert. | В ней однажды ехал телёнок. Вёл себя прилично.
Die Sitzheizung ging mal aus Versehen an. Seitdem liebe ich sie. | Подогрев сиденья включился сам, в июле. Больше не выключается, но я привык[/ла].
Ich habe alle Quittungen. In einem anderen Bundesland. | Все чеки сохранил[/а]. Помню даже, в каком городе они лежат.
Der Aufkleber hält die Heckklappe zusammen. | Наклейку на багажнике не отклеивайте. Он на ней держится.
Wenn die Lampe blinkt, meint sie jemand anderen. | Лампочка мигает? Это она не вам.
Er wurde nur bergab gefahren. | На ней ездили только с горки. В горку на буксире.
Mein Papagei macht das Motorgeräusch nach, ich kann es vorspielen. | У меня попугай, он этот мотор изображает. Хотите послушать?
Der Wagen hat noch nie Schnee gesehen. Ich auch nicht, ich schlafe im Winter. | Снега она не видела. Зимой мы обе спим. То есть я и машина.
Der Vorbesitzer war Pfarrer. Oder Pfandleiher. | До меня на ней ездил священник. Так сказал тот, у кого я её купил[/а]. А может, он сказал «мошенник».
Das Lenkrad ist etwas schief, aber die Straße ist es ja auch. | Руль стоит криво, зато машина едет прямо. Почти.
Ich habe ihm einmal die Sterne gezeigt. | Однажды мы с ней до утра смотрели на звёзды.
Unter dem Reserverad liegt Glück. Und ein Brötchen. | Под запаской монетка на счастье. И бутерброд, но его лучше не трогать.
Der Scheibenwischer hat Lampenfieber. | Дворники стесняются. При чужих не работают.
Ich kann den Preis singen, wenn Sie möchten. | Могу спеть вам цену. Выйдет красивее.
Die Delle war schon in der Broschüre. | А вот эта вмятина с завода. Точно вам говорю.`);
  const SPRUCH = Z(`
Sag ich mal so. | Как бы это сказать.
Da kann man nicht meckern. | Грех жаловаться.
Ist ja kein Neuwagen. | Так она и не из салона.
Wer billig kauft, kauft zweimal. | Дёшево хорошо не бывает.
Von nix kommt nix. | Само ничего не делается.
Wie gesagt. | Я уже говорил[/а].
Ehrlich währt am längsten. | Я человек прямой.
Alles Chef-Sache. | Всё лично проверено.
Läuft bei mir. | Всё под контролем.
Passt schon. | И так сойдёт.
Ich sag nur eins: Blech. | Одно слово: металл!
Man lebt nur einmal, das Auto auch. | Живём один раз. Она тоже.
Das ist deutsche Wertarbeit. Teilweise. | Немцы делали. Старались.
Da steckt Herzblut drin. | В ней моя душа. И два новых сальника.
Hätte, hätte, Fahrradkette. | Эх, если бы да кабы.
Am Ende des Tages ist es Abend. | День кончится, наступит вечер.
Nicht gelogen. | Вот честное слово.
So wahr ich hier stehe. | Чтоб мне пешком ходить.
Fragen Sie meine Mutter. | Мама не даст соврать.
Das hat mein Opa auch immer gesagt. | Дед мой так говорил, а он знал толк.
Ich bin ja nicht blöd. | Меня вокруг пальца не обведёшь.
Papier ist geduldig. | На бумаге всё красиво.
Das ist eine Philosophie. | Тут подумать надо.
Punkt, aus, Nikolaus. | Точка. С запятой.
Bei uns im Dorf macht man das so. | У нас в деревне все так ездят.
Das können Sie googeln. | Поищите в интернете, там всё есть.
Mir egal, ich hab Zeit. | Мне торопиться некуда.
Einer geht noch. | Одним больше, одним меньше.
Alles hat ein Ende, nur die Wurst hat zwei. | Всему приходит конец. Кроме ремонта.
Schönes Wochenende. Auch dienstags. | Хороших вам выходных. Сегодня вторник, но всё равно.`);

  /* ---------- Charaktere ----------
     f: 1 merkwürdig, h: Neigung zu Ehrlichkeit 0 bis 1, nl: größter Nachlass, ged: Geduld beim Handeln, alt: Altersspanne. gr Begrüßung, pr Einwurf vor Antworten, fa Probefahrt, nein, ja, tschau, letzt: Reaktion auf „Was letzte Preis“ */
  const ART = {};
  const art = (id, n, o, T) => { const S = {}; let k = null; for (const l of T.trim().split('\n')) { const m = /^\s*#(\w+)\s*$/.exec(l); if (m) { k = m[1]; S[k] = ''; } else S[k] += l + '\n'; } const E = {}; for (const [q, v] of Object.entries(S)) E[q] = q[0] === '_' ? Z(v) : Z(v); ART[id] = { id, n: Z(n)[0], ...o, ...E }; };
  art('rentner', 'pedantisch | педант', { h: 0.93, nl: 0.08, ged: 3, alt: [66, 84] }, `
#gr
Sie sind vier Minuten zu früh. Das gefällt mir. | На четыре минуты раньше. Уважаю.
Guten Tag. Bitte Schuhe abklopfen, bevor Sie einsteigen. | Добрый день. Обувь, пожалуйста, вот о тот коврик.
Ich habe Ihnen eine Mappe vorbereitet. Mit Register. | Вот папка на эту машину. Закладки цветные, я объясню.
#pr
Moment, Ordner drei, Seite zwölf. | Сейчас. Папка три, страница двенадцать.
Das kann ich Ihnen auf den Tag genau sagen. | Могу назвать день и час.
Dazu gibt es ein Beiblatt. | К этому вопросу есть приложение.
#fa
Hier bitte 50. Nicht 51. | Здесь пятьдесят. А у вас пятьдесят один.
Ich höre, dass Sie den Blinker zu spät setzen. | Поворотник надо было на секунду раньше.
Früher stand hier eine Bäckerei. Da kostete das Brötchen acht Pfennig. | На этом углу был хлеб по восемь пфеннигов. С тмином.
Schalten Sie ruhig, er beißt nicht. | Включайте третью, она вас не укусит.
Ich führe seit 1974 Buch über jeden Liter. | Я записываю каждый литр. С семьдесят четвёртого года.
Bitte im Schatten anhalten, sonst leidet das Armaturenbrett. | Встаньте в тень. Щиток выгорает.
#nein
Der Preis ist kalkuliert. Ich zeige Ihnen gern die Tabelle. | Эту цену я считал[/а] два вечера. Показать таблицу?
Junger Mensch, das ist kein Basar. | Мы с вами не на рынке.
#ja
Gut. Weil Sie pünktlich waren. | Соглас[ен/на]. Только потому, что вы не опоздали.
#tschau
Alle 10.000 Kilometer Öl. Versprechen Sie es mir. | Масло каждые десять тысяч. Дайте слово.
#letzt
Der letzte Preis steht in der Anzeige. Mit einem ganzen Satz. | Последняя цена напечатана в объявлении. Двенадцатым шрифтом.`);
  art('familie', 'gehetzt | в спешке', { h: 0.82, nl: 0.15, ged: 2, alt: [29, 45] }, `
#gr
Hallo, schnell, der Kleine schläft gerade. | Тс-с! Малой только что уснул. Давайте быстро.
Kommen Sie, ich habe sieben Minuten bis zur Kita. | Пойдёмте, пойдёмте, в саду закрывают через семь минут.
Nicht wundern, das auf dem Rücksitz ist Brei. | На заднем сиденье каша. Не наша, честно. Хотя нет, наша.
#pr
Leon, lass die Katze! Entschuldigung. | Леон, положи кошку! Простите.
Ich glaube, äh, warten Sie. | Э-э… Что вы спросили?
Das weiß mein Partner besser, aber der ist beim Elternabend. | Это у нас папа знает. А папа на собрании.
#fa
Da vorne ist die Kita. Nicht hinsehen, sonst muss ich rein. | Мимо садика едем тихо. Увидят, заставят клеить фонарики.
Haben Sie das gehört? Ach nein, das war mein Magen. | Слышали? А, это у меня в животе. Я с утра не ел[/а].
Unter dem Sitz liegt ein halber Dinosaurier. Den brauchen wir zurück. | Под сиденьем полдинозавра. Найдёте, отдайте, без него не засыпаем.
Bei Tempo 30 schläft jedes Kind ein. Bei 32 nicht. | На тридцати любой ребёнок спит. Проверено. На тридцати двух уже орёт.
Ich war seit drei Jahren nicht mehr allein in einem Auto. Schön hier. | Три года не сидел[/а] в машине в тишине. Какая красота.
Können wir kurz einfach nur schweigen? Danke. | Давайте минутку помолчим. Просто помолчим.
#nein
Dafür bekomme ich nicht mal den Kinderwagen. | За такие деньги нам и коляску не продадут.
Ich habe jetzt wirklich keine Zeit zum Handeln. | Некогда торговаться, честное слово.
#ja
Ja, gut, Hauptsache heute noch. | Да берите, только сегодня.
#tschau
Wenn Sie einen Schnuller finden: behalten. | Найдёте соску, она теперь ваша.
#letzt
Letzter Preis, letzter Nerv, alles ist gerade das Letzte. | Последнее у меня терпение, а цена вон на стекле.`);
  art('student', 'locker | на расслабоне', { h: 0.72, nl: 0.18, ged: 4, alt: [20, 31] }, `
#gr
Hey, na? Ist er nicht süß? | О, привет! Скажи, красотка?
Sorry, hab grad erst geduscht. Also gestern. | Я только из душа. Ну как только. Вчера.
Moin! Kaffee? Ich hab nur kein Wasser. | Здорово! Кофе будешь? Воды, правда, нет. И кофе.
#pr
Boah, gute Frage. | Ну ты спросил.
Ganz ehrlich? | Тебе честно или красиво?
Müsste ich im Gruppenchat nachfragen. | Щас в чате спрошу.
#fa
Damit sind wir bis nach Kroatien. Und fast zurück. | Мы на ней в Хорватию гоняли. Обратно почти доехали.
Der Geruch ist vom Festival. Von welchem, weiß keiner. | Пахнет фестивалем. Каким, никто уже не помнит.
Kannst du mich kurz an der Mensa rauslassen? War ein Scherz. Oder? | Подкинешь до столовки? Да шучу. А может, подкинешь?
Ich schreibe morgen Klausur. Ich hab noch nicht angefangen. | Завтра экзамен. Надо бы хоть узнать, по какому предмету.
Mach mal Musik. Ach nee, das Radio ist ja verkauft. | Музыку врубай! А, я же магнитолу [продал/продала].
Drück ruhig, Papa zahlt die Strafzettel nicht mehr, aber egal. | Жми! Штрафы папа больше не платит, но когда нас это останавливало.
#nein
Uff, dann kann ich die Miete nicht zahlen. | Не, тогда мне за комнату платить нечем.
Bruder, nein. | Не-не-не, друг.
#ja
Okay, aber du nimmst die Pfandflaschen im Kofferraum mit. | Идёт! Но бутылки из багажника едут с тобой.
#tschau
Mach's gut! Schreib mal, wie es ihm geht. | Ну всё, давай! Напиши, как она там.
#letzt
Letzte Preis? Letzte Woche war er höher. | Последняя? На той неделе я больше просил[/а]. Так что да.`);
  art('sachlich', 'sachlich | деловой', { h: 0.9, nl: 0.12, ged: 3, alt: [34, 60] }, `
#gr
Guten Tag. Mängelliste liegt auf dem Fahrersitz, bitte gegenzeichnen. | Добрый день. Список дефектов на сиденье, прочтите и распишитесь.
Hallo. Ich schlage vor: Papiere, Rundgang, Probefahrt, Entscheidung. | Здравствуйте. План такой: бумаги, осмотр, поездка, решение.
Schön, dass es klappt. Fragen Sie einfach. | Рад[/а], что приехали. Спрашивайте всё.
#pr
Kurz und klar: | Если коротко:
Dokumentiert ist Folgendes: | По документам так:
Meines Wissens: | Насколько я знаю,
#fa
Die Strecke hat Kopfsteinpflaster, dann hören Sie das Fahrwerk. | Сейчас будет брусчатка. Хорошее место послушать подвеску.
Bremsen Sie einmal kräftig, wenn hinter uns frei ist. | Сзади никого? Тогда тормозните как следует.
Achten Sie auf die Temperaturanzeige. Sie sollte in der Mitte bleiben. | Поглядывайте на температуру, стрелка должна стоять посередине.
Im vierten Gang bei 50 voll Gas, dann merken Sie eine rutschende Kupplung. | На четвёртой с пятидесяти дайте полный газ. Если сцепление устало, вы услышите.
Lenkrad kurz loslassen, er sollte geradeaus laufen. | Отпустите руль на секунду. Должна ехать прямо.
Ich sage nichts mehr, hören Sie lieber zu. | Больше ничего не скажу, слушайте её.
#nein
Zu wenig. Der Preis liegt schon unter der Bewertung. | Мало. Она и так дешевле рынка.
Das ist rechnerisch nicht begründet. | Не вижу, откуда взялась эта цифра.
#ja
Einverstanden. Das ist nachvollziehbar. | Хорошо. С этим спорить трудно.
#tschau
Bitte zeitnah ummelden. Ich melde den Verkauf heute noch. | Не тяните, поставьте на своё имя. Я сегодня же сообщу, что продал[/а].
#letzt
Bitte formulieren Sie ein Angebot. | Назовите свою, обсудим.`);
  art('muffel', 'wortkarg | немногословный', { h: 0.78, nl: 0.1, ged: 2, alt: [38, 70] }, `
#gr
Da steht er. | Вон она.
Mhm. | Ага.
Schlüssel steckt. | Ключ там.
#pr
Tja. | Ну.
Hm. | Мм.
Steht im Schein. | В бумагах есть.
#fa
... | …
Links. | Сюда.
Geht doch. | Едет.
War früher auch schon so. | Она всегда так.
Rot. | Красный.
Kann man machen. Muss man nicht. | Можно. А можно и не надо.
#nein
Nee. | Не.
Nein. | Нет.
#ja
Meinetwegen. | Бери.
#tschau
Gut. | Бывай.
#letzt
... | …`);
  art('nett', 'herzlich | душевный', { h: 0.86, nl: 0.16, ged: 4, alt: [35, 72] }, `
#gr
Da sind Sie ja! Kuchen steht auf dem Dach, greifen Sie zu. | Ну наконец-то! На крыше пирог, берите, пока тёплый.
Willkommen! Sie sehen aus wie jemand, der gut zu Autos ist. | Проходите, проходите! По лицу видно, хороший человек.
Ach, wie schön. Nehmen Sie sich Zeit, ich habe den ganzen Tag. | Как я рад[/а]! Не спешите, у меня весь день для вас.
#pr
Das ist lieb, dass Sie fragen. | Хорошо, что спросили.
Da muss ich ein bisschen ausholen. | Ой, это целая история.
Wissen Sie, | Знаете что?
#fa
Hier habe ich meine große Liebe kennengelernt. Und dort drüben die zweite. | Вот здесь я [встретил/встретила] свою любовь. А через дорогу следующую.
Sie fahren wunderbar. Mein Neffe fährt wie ein Einkaufswagen. | Как плавно едете! С моим племянником я пристёгиваюсь дважды.
Er brummt ein wenig, wenn er sich freut. | Слышите, урчит? Это она вам рада.
Möchten Sie ein Bonbon? Es ist von einer Beerdigung, aber sehr gut. | Конфетку? С поминок, но вкусная.
Winken Sie der Frau, das ist Gudrun. | Помашите вон той женщине, это Гудрун. Она всегда в окне.
Ich werde gleich weinen, beachten Sie mich nicht. | Не смотрите на меня, я сейчас немножко поплачу.
#nein
Ach, das bricht mir das Herz. Ein bisschen mehr? | Ох, прямо по сердцу. А чуть-чуть побольше?
So wenig hat er nicht verdient. | Обидно за неё, честное слово.
#ja
Ach, bei Ihnen weiß ich ihn in guten Händen. | Берите. Вы её не обидите, я вижу.
#tschau
Schicken Sie mir ein Foto zu Weihnachten! | Пришлите фотографию на Новый год!
#letzt
Letzter Preis klingt so traurig. Sagen wir: vorletzter. | Не люблю слово «последняя». Пусть будет «предпоследняя».`);
  art('blender', 'Schaumschläger | пускает пыль в глаза', { h: 0.08, nl: 0.25, ged: 4, alt: [27, 52] }, `
#gr
Mein Freund! Sie kaufen heute keinen Wagen, Sie kaufen ein Lebensgefühl. | Дорогой мой! Машину продаёт любой. Я продаю судьбу.
Vorsicht, nicht blenden lassen, der Lack ist gerade poliert. | Прикройте глаза, лак сегодня особенно сияет.
Setzen Sie sich. Merken Sie das? S-Klasse. | Садитесь. Чувствуете? Так сидят министры.
#pr
Unter uns Profis: | Как специалист специалисту:
Gute Frage, sehr gute Frage, | Вот это вопрос! Сразу видно человека!
Ich sage Ihnen ganz offen, und das sage ich nicht jedem: | Другому не сказал[/а] бы, а вам скажу:
#fa
Hören Sie das? Nein? Eben. S-Klasse. | Слышите тишину? За неё люди платят миллионы.
Das Klappern ist die Zentralverriegelung. Von der S-Klasse. | Это позвякивает люкс. Дешёвые так не умеют.
Andere zahlen für so ein Fahrgefühl Kurtaxe. | Другие ради таких ощущений летят на море.
Die Lampe? Ambientebeleuchtung. | Лампочка горит? Вечерняя подсветка, для уюта.
In dem Wagen sitzt man nicht, man thront. | В ней не едут. В ней прибывают.
Ich hatte gestern einen Scheich am Telefon. Er hat geweint. | Вчера звонил один шейх. Просил, умолял. Я сказал[/а]: нет.
#nein
Für das Geld bekommen Sie höchstens den Duft. | За эти деньги могу дать подержаться за руль.
Sie wollen mich beleidigen, aber ich mag Sie. Nein. | Вы меня раните. Но я вас люблю. Нет.
#ja
Sie ruinieren mich. Hier, schnell, bevor ich es mir überlege! | Грабёж среди бела дня. Забирайте, пока я не опомнил[ся/ась]!
#tschau
Und nicht wundern, wenn die Leute grüßen! | Будут махать на улице, машите в ответ!
#letzt
Der letzte Preis? Mein Freund, das ist erst der Anfang einer Beziehung. | Последняя? Да мы с вами только познакомились!`);
  art('druck', 'macht Druck | давит', { h: 0.35, nl: 0.14, ged: 2, alt: [25, 58] }, `
#gr
Gut, dass Sie da sind, um drei kommt der Nächste. Mit Bargeld. | Успели. В три приедет другой, с наличными.
Wir müssen schnell machen, drei Leute sind unterwegs. | Быстрее, ещё трое в пути.
Entscheiden Sie sich, dann reden wir. | Сначала берёте, потом спрашиваете.
#pr
Jaja, | Да-да, короче,
Dafür haben wir keine Zeit, aber gut: | Время идёт. Ладно:
Der Herr um drei hat das nicht gefragt. | Тот, что в три, таких вопросов не задаёт.
#fa
Weiter, weiter, er läuft doch. | Едем, едем, что вы всё слушаете.
Mein Telefon klingelt. Das ist der um drei. | Телефон. Это он, который в три. Уже выехал.
Noch eine Ampel, dann drehen wir um. | До светофора и назад.
Was gibt es da zu hören? Machen Sie das Fenster zu. | Окно закройте, меньше услышите.
In zehn Minuten ist er weg, ich sag es nur. | Через десять минут её не будет. Просто говорю.
Haben Sie das Geld dabei? Ganz sicher? | Деньги с собой? Покажите.
#nein
Dann verkaufe ich ihn um drei. | В три часа её купят и без торга.
Nein. Tick, tack. | Нет. Часики тикают.
#ja
Abgemacht, zählen Sie, schnell. | Всё, договорились, считайте вслух.
#tschau
So, der Nächste. | Следующий!
#letzt
Letzter Preis war vor zwei Minuten. | Последняя была, когда вы парковались. Теперь другая.`);
  art('ahnungslos', 'verkauft für andere | продаёт за другого', { h: 0.45, nl: 0.2, ged: 3, alt: [19, 66] }, `
#gr
Hallo, ich verkaufe das nur für einen Kumpel. | Здрасьте. Машина не моя, друг попросил.
Ich habe von Autos keine Ahnung, aber die Farbe ist rot. Oder? | Я в них не разбираюсь. Но колёса на месте, я считал[/а].
Der Besitzer ist gerade, äh, nicht da. | Хозяин, э-э… вышел. Давно.
#pr
Das müsste ich ihn fragen, aber er geht nicht ran. | Это к хозяину, а он трубку не берёт.
Er hat gesagt, ich soll sagen: | Мне велено говорить так:
Keine Ahnung, ich lese mal vor: | Подождите, у меня записано:
#fa
Ist das normal so? Ich frage für mich. | А она всегда так делает? Мне просто интересно.
Er hat gesagt, wenn es qualmt, Fenster auf. | Хозяин сказал: пойдёт дым, откройте окно.
Ich fahre sonst Bus. | Сам[/а] я на автобусе езжу.
Oh, hier war ich noch nie. | О, а где это мы?
Darf man da reinfahren? Ach, wir sind schon drin. | Сюда точно можно? А, уже поздно.
Ich bekomme fünfzig Euro dafür, dass ich hier sitze. | Мне платят полтинник, чтобы я тут сидел[/а]. Хорошая работа.
#nein
Da wird er sauer. | Хозяин меня за это убьёт.
Das darf ich nicht, steht auf dem Zettel. | Нельзя, вот тут написано: «не соглашаться».
#ja
Ich glaube, das ist okay. Er geht ja nicht ran. | Ну давайте. Он же всё равно не берёт трубку.
#tschau
Ich sag ihm, Sie waren nett. | Скажу, что вы были вежливые.
#letzt
Auf dem Zettel steht: bei der Frage lachen. Haha. | Тут написано: «спросят последнюю цену, смейся». Ха. Ха. Ха.`);
  art('schwoerer', 'Verschwörung | теория заговора', { f: 1, h: 0.7, nl: 0.15, ged: 3, alt: [30, 68], hut: 'alu' }, `
#gr
Handy aus. Der Bordstein hört mit. | Телефон в карман. Нет, в чужой карман.
Sind Sie allein? Hat Sie eine Taube verfolgt? | С вами никого? А голубь за вами не летел?
Reden Sie leise, der Wagen hat ein {ding}. | Тише. Внутри {ding}.
#pr
Das wollen {wer} nicht, dass Sie es wissen: | Вам этого знать не положено, так решили {wer}:
Schreiben Sie das nicht auf. | Запомните и забудьте.
Offiziell oder die Wahrheit? | Вам как по телевизору или как на самом деле?
#fa
Sehen Sie die Laterne? Eben hat sie geblinzelt. | Вон тот фонарь. Он на вас посмотрел.
{wer} steuern die Ampeln. Rot heißt: sie haben uns erkannt. | Светофорами управляют {wer}. Красный значит, что нас заметили.
Das Navi habe ich in Brot eingewickelt. | Навигатор завёрнут в фольгу. И в лаваш, чтобы не догадались.
Fahren Sie nie zweimal rechts. Drei Mal ist in Ordnung. | Направо два раза подряд нельзя. Три можно.
Kreisverkehre sind Antennen. Denken Sie nach. | Кольцевой перекрёсток сверху видели? Вот. Это антенна.
Im Reifen ist gar keine Luft. Das glauben alle. | В шинах, говорят, воздух. Кто говорит? То-то.
#nein
Diese Zahl haben Ihnen {wer} eingeredet. | Эту цифру вам подсказали {wer}.
Das Angebot wurde manipuliert. Ich spüre es. | Вы хотели назвать другую сумму. Вам помешали.
#ja
Nur bar. Scheine unter 2004, die sind noch sauber. | Наличными. И чтобы купюры были старые, с хорошими глазами.
#tschau
Wir haben uns nie gesehen. | Меня здесь не было. Вас тоже.
#letzt
Letzter Preis? Es gibt keine Zahlen. Die sind erfunden. | Последняя цифра? Цифры придумали, чтобы нас считать.
#_ding
Mikrofon im Zigarettenanzünder | микрофон в прикуривателе
Auge im Lüftungsgitter | глаз за решёткой обдува
zweites Kennzeichen, das nur nachts da ist | второй номер, он проступает ночью
Sender in der Fußmatte | передатчик под ковриком
#_wer
die Leute von der Radkappen-Lobby | владельцы колпаков
die Tauben | голуби
die von der Wetterstation | синоптики
die Teppichhersteller | продавцы ковров
die Leute mit den Klemmbrettern | люди с планшетками
die Schwäne | лебеди`);
  art('eso', 'esoterisch | эзотерика', { f: 1, h: 0.75, nl: 0.2, ged: 4, alt: [28, 65], hut: 'band' }, `
#gr
Atmen Sie erst einmal aus. Der Wagen spürt Ihre Hektik. | Сначала выдохните. Она не любит резких.
Ich habe Ihre Ankunft gependelt. Sie sind etwas eckig. | Маятник ещё вчера сказал, что вы придёте. И что опоздаете.
Treten Sie nicht in den Salzkreis. | Соль на асфальте не топчите, это защита.
#pr
Die Karten sagen {karte}, und das heißt: | Выпала карта «{karte}». Значит:
Ich frage kurz den {stein}. | Сейчас спросим {stein}.
Im früheren Leben war er ein {tier}, aber: | В прошлой жизни она была {tier}, но:
#fa
Dieses Klopfen ist sein Herzchakra. | Стучит? Это у неё открывается сердце.
Bitte nicht hupen, das zerreißt die Aura. | Не сигнальте, вы поцарапаете ауру.
Hinten links sitzt ein Geist. Er ist angeschnallt. | Сзади слева сидит дух. Пристегнулся, молодец.
Bei Neumond öffnet sich der Kofferraum für Botschaften. | В новолуние багажник открывается сам. Оттуда шепчут.
Der {stein} im Handschuhfach ersetzt den Ölwechsel. | Лежит в бардачке {stein}, и масло вечное.
Spüren Sie, wie er sich an Sie erinnert? | Вздрогнули? Это она вас узнала.
#nein
Die Zahl hat keine gute Schwingung. | У этого числа тяжёлая энергия.
Mein Bauch sagt nein. Mein Knie auch. | Сердце говорит «нет». И левое колено тоже.
#ja
Das Universum nickt. Ich auch. | Вселенная согласна. А я что, против Вселенной?
#tschau
Streicheln Sie ihn dienstags. | Гладьте её по вторникам. По капоту.
#letzt
Nichts ist jemals das Letzte. Alles kehrt wieder. | Последнего не бывает. Всё идёт по кругу, даже цена.
#_karte
der Turm mit Anhängerkupplung | Башня с фаркопом
die Königin der Schrauben | Королева гаечных ключей
drei Kelche und ein Kolben | Три кубка и поршень
der umgedrehte Wagenheber | Перевёрнутый домкрат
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
Digga, hör erst mal. HÖR. Okay, er ist aus, aber stell dir vor. | Слышь, как она рычит? Она заглушена, но ты представь!
Der Aufkleber bringt {ps} PS. Eingetragen ist er nicht, der Aufkleber. | Наклейка плюс {ps} сил. Проверено на глаз.
Nicht anfassen, der Spoiler trocknet noch. | Спойлер не трогай, клей ещё сохнет!
#pr
Alter, | Короче,
Kein Witz: | Без обмана:
Das hat der Kollege in der Garage gemacht, der ist Bäcker, aber: | Делал пацан в гараже, он вообще пекарь, но руки золотые:
#fa
Gib ihm! Also bis dreißig. | Топи! Тут тридцать, но топи до тридцати!
Merkst du, wie tief der ist? Das war ein Bordstein. | Чуешь, какая низкая? Это мы пороги оставили на лежачем.
Ich hab die Luft im Reifen gegen schnellere getauscht. | Воздух в шинах гоночный. Из компрессора друга.
Das Ruckeln ist Launch Control. | Не дёргается она, это старт такой, спортивный.
An der Ampel guckt der im Kombi. Der hat Angst. | Мужик в универсале заметил? Уважает.
Bass kommt noch rein. Dafür musste das Reserverad raus. Und der Airbag. | Сюда встанет сабвуфер. Запаску выкинул[/а], подушку выкинул[/а], место есть.
#nein
Bro, allein die Ventilkappen haben mehr gekostet. | Да одни колпачки на ниппелях дороже!
Für das Geld kannst du dir ein Lenkrad malen. | За такие деньги нарисую тебе руль. Маркером.
#ja
Okay, weil du Ahnung hast. Oder so aussiehst. | Лады, вижу, наш человек!
#tschau
Niemals Waschanlage, sonst fliegt die Front weg! | На мойку не гони, бампер уплывёт!
#letzt
Letzte Preis? Letzte Runde, Bruder! | Последняя? Ты сейчас мой выхлоп рассмешил!
#_ps
zwölf | двенадцать
sieben | семь
gefühlt neunzig | девяносто
exakt 3,5 | ровно 3,5`);
  art('philosoph', 'philosophisch | философ', { f: 1, h: 0.8, nl: 0.18, ged: 5, alt: [40, 75] }, `
#gr
Sie suchen ein Auto. Aber sucht das Auto auch Sie? | Вы ищете машину. Или машина ищет вас?
Was heißt schon Ankommen? Guten Tag. | Вы пришли. Но до конца ли?
Ist er weiß, oder sehen wir ihn nur so? | Белая ли она? Или мы просто договорились?
#pr
Zunächst müssen wir klären, was Wahrheit ist. Dann: | Правда у каждого своя. Моя такая:
Die Frage enthält ihre Antwort bereits. | Кто спросил, тот уже знает.
Schopenhauer hätte geschwiegen. Ich nicht: | Сократ бы промолчал. Я не Сократ:
#fa
Wir fahren nicht. Die Stadt bewegt sich unter uns weg. | Мы стоим. Это город проезжает мимо.
Eine rote Ampel ist eine Einladung zum Denken. | Красный. Есть время подумать, зачем мы едем.
Ist eine Kupplung, die rutscht, nicht einfach frei? | Сцепление пробуксовывает. А кто из нас нет?
Links oder rechts. Und das nennen sie Freiheit. | Налево или направо… И это называют выбором.
Der Auspuff gibt zurück, was wir der Welt genommen haben. | Мы сжигаем то, что росло миллионы лет. Ради булочной.
Jeder Kratzer ist ein Komma im Satz des Lebens. | Царапина это память. Просто снаружи.
#nein
Weniger ist mehr, aber nicht in diesem Fall. | Меньше иногда больше. Сегодня нет.
Ihr Angebot existiert, doch es hat kein Wesen. | Ваше предложение существует. Но как-то неуверенно.
#ja
Besitz ist Ballast. Nehmen Sie ihn. | Вещи владеют нами. Освободите меня.
#tschau
Vergessen Sie nicht: Auch der Tank ist nur halb leer. | Помните: бак наполовину пуст ровно настолько, насколько полон.
#letzt
Gibt es ein Letztes, ohne dass es ein Erstes gab? | Чтобы назвать последнюю, надо знать, что время кончится.`);
  art('zeit', 'Zeitreise | путешественник во времени', { f: 1, h: 0.72, nl: 0.22, ged: 3, alt: [33, 71], hut: 'brille' }, `
#gr
Da sind Sie ja wieder! Ach nein, das kommt erst noch. | Опять вы! Ах да, для вас это впервые.
Welches Jahr haben wir? Gut. Dann ist er noch ganz. | Какой сейчас год? Фух, значит, крыло ещё целое.
Wir kennen uns aus dem Jahr {jahr}. Sie hatten einen Bart. | Мы же виделись, в {jahr}! Борода вам шла.
#pr
In drei Jahren werden Sie über die Frage lachen. | Через три года вы сами будете над этим смеяться.
Damals, also morgen: | Это случилось давно. На следующей неделе.
Ich darf nicht alles verraten, aber: | Всего не скажу, а то вы не родитесь. Но:
#fa
Hier steht {jahr} ein Denkmal für Rührei. | В {jahr} на этом месте поставят памятник глазунье.
Achtung, gleich kommt ein blauer Kombi. Oder das war gestern. | Сейчас выедет синий универсал. Или это было в прошлый раз?
Bei 88 passiert übrigens nichts. Ich hab's versucht. | Восемьдесят восемь миль не помогают. Пробовал[/а].
Der Kilometerstand kann bei mir auch kleiner werden, aber ehrlich, ich bin nur rückwärts gereist. | Пробег убывает, это нормально. Я на ней назад ездил[/а].
In der Zukunft fahren alle Traktor. Es ist sehr schön. | В будущем все на тракторах. Тихо, красиво.
Drehen Sie das Radio nicht auf 104,3. Da bin ich dran. | Не включайте 104,3. Там говорю я, и я в плохом настроении.
#nein
Dieses Angebot lehne ich schon seit {jahr} ab. | Вы мне это уже предлагали, в {jahr}. Я и тогда отказал[ся/ась].
Sie zahlen am Ende mehr. Ich war dabei. | Заплатите больше, я видел[/а].
#ja
Genau, so war es. Steht in meinem Tagebuch von morgen. | Да, точно, так и было! Завтра запишу.
#tschau
Bis vorgestern! | До позавчера!
#letzt
Den letzten Preis gibt es erst {jahr}. | Последнюю назовут в {jahr}. Подождёте?
#_jahr
2041 | 2041
2077 | 2077
1893 | 1893
2112 | 2112`);
  art('tierwahl', 'das Tier entscheidet | решает животное', { f: 1, h: 0.85, nl: 0.16, ged: 3, alt: [26, 78], tier: 1 }, `
#gr
Das ist {name}. {name} entscheidet, ich unterschreibe nur. | Знакомьтесь, {name}. Главный тут не я.
Bitte erst die Hand hinhalten. Zum Schnuppern. Nicht mir. | Протяните ладонь. Нет, не мне.
{name} mag Sie. Das ist selten, letzte Woche gab es Bisse. | Кажется, {name} не против. Прошлого покупателя мы бинтовали.
#pr
{name} hat gerade geblinzelt, das heißt ja. Also: | {name} моргает. Значит, можно говорить:
Schau mich nicht so an, {name}, ich sage es ja. | {name}, не сверкай глазами, я всё скажу.
Dazu möchte {name} sich nicht äußern, ich aber: | {name} воздержится, а я отвечу:
#fa
{name} sitzt sonst am Steuer. Also auf dem Lenkrad. | Обычно за рулём {name}. То есть на руле.
Nicht so scharf bremsen, {name} hat gerade gegessen. | Тормозите мягче, {name} только что из-за стола.
Riechen Sie das? {name} auch nicht mehr. | Запах? Это {name}. Откройте окно.
Hier wohnt der Pudel, mit dem {name} Streit hat. | На этой улице живёт пудель. {name} всё помнит.
Wenn {name} schnurrt, ist die Spur richtig eingestellt. | {name} мурлычет, значит, развал в порядке.
{name} hat den Führerschein Klasse B. Behauptet {name}. | {name} утверждает, что права есть. Я не спорю.
#nein
{name} dreht sich weg. Tut mir leid. | {name} смотрит в стену. Это отказ.
Bei dem Preis stellt {name} die Haare auf. | {name} шипит. Цена не понравилась.
#ja
{name} nickt. Glückwunsch, das passiert nie. | {name} кивает! Запишите дату, такого ещё не было.
#tschau
{name} kommt einmal im Monat zur Kontrolle. | {name} будет приезжать с проверкой. Раз в месяц, без звонка.
#letzt
{name} versteht nur ganze Sätze. | {name} слова «последняя» не знает. Есть слово «корм».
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
Parole? Egal. Schnell rein, bevor das Wetter kippt. | Пароль? Ладно, заходите, пока небо чистое.
Der Wagen hat Vorräte für {tage}. Die Bohnen bleiben meine. | В багажнике еды на {tage}. Фасоль поедет со мной.
Sie sind nicht aus dem Bunker, das sehe ich an der Haut. | Загар у вас. Значит, вы сверху.
#pr
Im Ernstfall zählt nur eins: | Когда всё рухнет, важно будет вот что:
Steht im Notfallplan, Blatt neun: | Инструкция, лист девять:
Wenn alles vorbei ist, fragt das keiner mehr, aber: | Потом уже не спросят, но:
#fa
Merken Sie sich die Fluchtwege. Links Bäcker, rechts Baumarkt. | Запоминайте: слева хлеб, справа доски и гвозди.
Unter Ihrem Sitz sind {tage} Linseneintopf. | Под вами чечевичный суп. На {tage}.
Die Kurve kann man auch ohne Räder nehmen. Geübt. | Этот поворот проходится и без колёс. Мы тренировались.
Tunnel meide ich. Man weiß nie, was herauskommt. | В туннель не поеду. Мало ли кто там.
Zählen Sie die Enten. Fehlt eine, wird es ernst. | Считайте уток. Не хватит одной, глушим мотор.
Nachts parke ich ihn quer, wegen der Druckwelle. | Ночью ставлю её бортом к дороге. От взрывной волны.
#nein
Dafür tausche ich nicht mal eine Dose Pfirsiche. | За столько не отдам и банку персиков.
Nach dem Zusammenbruch ist er das Zehnfache wert. | Подождите до катастрофы, вот тогда поговорим о цене.
#ja
Gut. Aber ich nehme auch Konserven. | Идёт. Тушёнкой тоже принимаю.
#tschau
Wasser, Decke, Kurbelradio. Immer im Kofferraum! | Вода, плед, радио с ручкой. Каждый день!
#letzt
Am letzten Tag zählt kein Preis. | Наступит последний день, и цены отменят.
#_tage
vierzig Tage | сорок дней
neun Wochen | девять недель
zwei Winter | две зимы
genau ein Wochenende | одни выходные`);
  art('dichter', 'reimt | говорит стихами', { f: 1, h: 0.78, nl: 0.2, ged: 4, alt: [24, 70], hut: 'barett' }, `
#gr
Willkommen hier am Straßenrand, der Schlüssel liegt in meiner Hand. | Стою у края мостовой, и ключ от счастья здесь, со мной.
Tritt näher, Freund, und fürcht dich nicht, der Wagen hat noch Rückenlicht. | Не бойтесь, подходите ближе: она светлее, чем в Париже.
Er ist nicht jung, er ist nicht neu, doch blieb er mir im Regen treu. | Пусть не из первых рук она, зато как песня, хоть одна.
#pr
Du fragst mich viel, ich sag es dir, die Wahrheit steht wie Schaum auf Bier: | Вопрос услышан, вот ответ, в нём ни полслова лжи, о нет:
Ob Reim, ob Rost, ob Rückwärtsgang: | Скажу, как есть, скажу, как знаю:
Kein Vers zu lang, kein Weg zu weit: | Не буду долго говорить:
#fa
Der Motor singt, das Blech singt mit, der Auspuff klappert Schritt für Schritt. | Поёт мотор, звенит металл, а я полночи не дремал.
Die Ampel rot, das Herz ist weit, wir haben alle Zeit der Zeit. | Горит, горит нам красный свет, а нас нигде как будто нет.
Ein Schlagloch kam, ein Schlagloch ging, mein Blinker ist ein zartes Ding. | Вот яма раз, вот яма два, моя кружится голова.
Die Bremse quietscht, der Mond, er lacht, ich hab das nachts um drei erdacht. | Скрипят колодки при луне, и это нравится не мне.
Nach links, nach rechts, wohin auch immer, zu Hause wartet nur mein Zimmer. | Налево нам иль всё же прямо? Так говорила ваша мама.
Ein Öltropf fällt, ein Dichter weint, die Sonne trotzdem weiter scheint. | На землю капля упала, и сердце чуть-чуть застучало.
#nein
Das Angebot, es ist zu klein, drum sag ich leise: leider nein. | Цена такая, милый друг, что валится перо из рук.
Für dieses Geld, ich bitte sehr, bekommst du höchstens Wind vom Meer. | За столько я могу продать лишь ветер, да и тот не дать.
#ja
Schlag ein, schlag ein, der Kauf ist dein! | Решили, хлопнем по рукам, и ключ я вам сейчас отдам!
#tschau
Fahr wohl, fahr sacht, und gib gut acht. | Дорога скатертью легла, езжайте, все мои дела.
#letzt
Der letzte Preis, das letzte Wort, die gehen beide wieder fort. | «Последняя»… Какое слово! Сказать такое, как сурово!`);
  art('agent', 'angeblich Geheimdienst | якобы бывший агент', { f: 1, h: 0.55, nl: 0.12, ged: 3, alt: [44, 72], hut: 'sonne' }, `
#gr
Der Adler ist gelandet. Sie sollten jetzt antworten. | Орёл сел. Ваша реплика.
Gehen Sie weiter. Nein, kommen Sie zurück. Unauffällig. | Идите мимо. Стойте. Вернитесь, как будто забыли зонт.
Ich heiße heute {deck}. | Для вас я сегодня {deck}.
#pr
Das ist geschwärzt, aber: | За это сажают, но:
Darüber darf ich seit {ort} nicht sprechen. Also gut: | После операции «{ort}» я подписал[/а] бумагу. Ладно:
Falls Sie gefasst werden, wissen Sie das nicht von mir: | Спросят, от кого узнали, скажите: от мамы.
#fa
Der Hund da vorne arbeitet für uns. Oder für den Bäcker. | Та такса наша. Или булочника, мы не уверены.
In {ort} haben wir so einen im See versenkt. Er lief weiter. | Про операцию «{ort}» молчу. Но такая же машина уехала там по дну озера.
Drücken Sie nie den Heckscheibenheizer dreimal. | Обогрев стекла три раза не нажимайте. Просто не надо.
Wir werden verfolgt. Seit 1987. | За нами хвост. С восемьдесят седьмого.
Ihr Fahrstil steht jetzt in einer Akte. | Как вы переключаете, уже записано.
Blinken Sie zweimal für „Mission erfüllt“. | Моргните два раза. Пусть видят, что всё хорошо.
#nein
Die Zentrale lehnt ab. Die Zentrale bin ich. | Центр против. Я и есть центр.
Für die Summe habe ich nicht mal ein Alibi verkauft. | За столько я не продам и чужую биографию.
#ja
Übergabe genehmigt. Der Kugelschreiber zerstört sich gleich. | Передача состоялась. Ручку выбросьте, она тикает.
#tschau
Diese Anzeige hat es nie gegeben. | Объявления не было. Машины не было. Дождь был.
#letzt
Diese Information kostet extra. | За это знание доплачивают.
#_deck
Herbert | Герберт
Specht | Дятел
Nummer Neun | Номер Девять
Frau Meier | фрау Майер
#_ort
Bad Salzuflen | Бад-Зальцуфлен
Wanne-Eickel | Ванне-Айкель
Buxtehude | Букстехуде
Castrop-Rauxel | Кастроп-Рауксель`);
  art('coach', 'Motivation | мотивационный коуч', { f: 1, h: 0.45, nl: 0.17, ged: 4, alt: [27, 50], hut: 'band' }, `
#gr
Stopp! Sag laut: Ich bin bereit für dieses Auto. | Стоп! Скажи громко: «Эта машина меня заслужила!»
Du kaufst keinen Gebrauchtwagen, du investierst in dein stärkstes Ich. | Ты покупаешь не машину. Ты покупаешь себя завтрашнего.
High five! Noch mal, mit Gefühl. | Дай пять! Вяло. Ещё раз!
#pr
Probleme? Nenn sie Startrampen. | Не говори «проблема», говори «трамплин»!
Spür in die Frage hinein. Und jetzt: | Вдохни этот вопрос. Выдохни. А теперь:
Gewinner fragen das. Darum: | Так спрашивают чемпионы! Слушай:
#fa
Schneller! Im Kopf! Auf der Straße bitte fünfzig. | Быстрее! В голове! На дороге пятьдесят.
Rote Ampel? Das ist dein Moment. | Красный? Отлично, назови три цели на год!
Wer bremst, glaubt nicht an sich. Jetzt bitte bremsen. | Кто тормозит, тот сомневается. Сейчас посомневайся, там автобус.
Das Klackern sind alte Glaubenssätze, die sich lösen. | Щёлкает? Это отваливаются твои страхи.
Ich stehe um vier auf. Danach lege ich mich wieder hin. | Я встаю в четыре утра! И ложусь обратно.
Schrei mal aus dem Fenster, was du willst! Ich fange an: PAPRIKA! | Крикни в окно свою мечту! Я первы[й/ая]: БЛИНЫ!
#nein
Das ist der Preis deiner Angst, nicht deines Traums. | Это цена твоего страха!
Denk größer. Zehnmal größer. Oder nimm meinen Preis. | Умножай на десять! Ну, или заплати, сколько прошу.
#ja
JA! Das ist Wachstum! Für dich, nicht für mich. | ДА! Вот это рост! Мой, в основном.
#tschau
Der Kurs dazu kostet 499 Euro. Denk drüber nach. | Мой курс всего 499 евро. Ты уже почти готов!
#letzt
Wer nach dem Letzten fragt, wird Letzter. | Победители не спрашивают о последнем!`);
  art('geizhals', 'geizig | скряга', { f: 1, h: 0.75, nl: 0.05, ged: 3, alt: [38, 82] }, `
#gr
Die Fußmatten kosten extra. Die Aussicht auch. | Коврики отдельно. И воздух в салоне мой.
Nicht so oft die Tür auf und zu, das nutzt sich ab. | Дверью меньше хлопайте, петли не казённые.
Schauen ist kostenlos. Noch. | Смотрите. Пять минут бесплатно.
#pr
Die Antwort gibt es ausnahmsweise umsonst: | Так и быть, даром:
Reden trocknet die Kehle aus. Kurz: | От болтовни в горле сохнет, а вода денег стоит. Коротко:
Zwanzig Cent für die Auskunft. Na gut: | Справка двадцать центов. Ладно, первая в подарок:
#fa
Rollen lassen! ROLLEN! Das ist Sprit für vier Cent! | Накатом, накатом! Вы только что сожгли четыре цента!
Licht aus, es ist erst dämmrig. | Фары погасите, ещё видно.
Der Regen wäscht umsonst. Fahren Sie langsam. | Дождь! Помедленнее, пусть помоет как следует.
Die Luft in den Reifen ist noch die erste. | Воздух в шинах ещё заводской, не разбазаривайте.
Rechts ist die Tankstelle zwei Cent billiger. Ich kenne alle. | Вон там бензин на два цента дешевле. Я все цены помню.
Hupen kostet Strom. | Не сигнальте, это же ток!
#nein
Dafür bekommen Sie das Lenkrad. Ohne Hupe. | За столько отдам руль. Сигнал выкрутил[/а].
Jeder Cent hat eine Familie. | Каждый цент мне как родной.
#ja
Ich werde heute Nacht nicht schlafen. Einverstanden. | Ночь не посплю. Забирайте.
#tschau
Die halbe Tankfüllung stelle ich Ihnen nicht in Rechnung. Fast. | В баке половина. Это подарок. Запомните этот день.
#letzt
Zwei Cent runter. Das ist mein letztes Hemd. | Скину два цента. Последнее отдаю.`);
  art('influ', 'filmt alles | всё снимает', { f: 1, h: 0.5, nl: 0.15, ged: 3, alt: [18, 33], hut: 'kopfh' }, `
#gr
Hey Leute, da ist der Käufer! Sag was in die Kamera! | Всем привет, это снова мы, а вот и покупатель! Помаши!
Kannst du noch mal ankommen? Der Ton war aus. | Зайди ещё раз, звук не писался!
Kurz lächeln. Nein, echter. | Улыбнись! Не так. Так тоже не надо.
#pr
Leute, er fragt das wirklich! | Вы это слышали?! Он реально спросил!
Das beantworte ich im zweiten Teil. Ach, okay: | Ответ в следующем выпуске. Ладно, сейчас:
Kein Sponsoring, ehrlich: | Это не реклама:
#fa
Schreibt mal in die Kommentare, wie er schaltet. | Как он переключает? Пишите в комменты!
Fahr noch mal durch die Pfütze, das Licht ist top. | Ещё раз через лужу, солнце бомба!
{zahl} schauen zu. Meine Mutter ist zwei davon. | Нас смотрят {zahl}! Мама, привет!
Dieses Klappern wird ein Trend. | Стук оставим, под него бит положу.
Mach mal Drama! Nein, nicht SO viel Drama! | Добавь драмы! Стой, это перебор!
Der Rückspiegel ist nur für Selfies eingestellt. | Зеркало не крути, оно под моё лицо.
#nein
Dislike. | Палец вниз.
Dafür verlinke ich dich nicht mal. | За такое я тебя в кадр не возьму.
#ja
Deal! Und das machen wir noch mal in Zeitlupe. | Есть! Сделка! Теперь медленно и ещё раз!
#tschau
Lass ein Abo da! Also bei mir, nicht beim Auto. | Подпишись, а то машина обидится!
#letzt
Der Kommentar wird angepinnt. Zum Schämen. | Закреплю этот вопрос первым, пусть полюбуются.
#_zahl
elf Leute | одиннадцать человек
vier Leute | четыре человека
siebzehn Leute | семнадцать человек
drei Leute und ein Bot | трое и бот`);
  art('ritter', 'mittelalterlich | средневековый', { f: 1, h: 0.82, nl: 0.15, ged: 4, alt: [29, 61], hut: 'krone' }, `
#gr
Seid gegrüßt, Wanderer! Das Ross steht gesattelt. | Здрав будь, путник! Скакун у ворот, копытом бьёт.
Wer naht meiner Einfahrt? Freund oder TÜV? | Кто идёт? Друг али техосмотр?
Legt die Waffen ab. Der Eiskratzer zählt auch. | Оружие сдай. И скребок тоже.
#pr
Bei meiner Ehre, | Не лгу, клянусь щитом:
Der Schmied zu {burg} sprach: | Кузнец из {burg} сказывал:
Höret und staunet: | Слушай и дивись:
#fa
Sprengt voran! Doch achtet der Dreißigerzone. | Вперёд, галопом! Но тут тридцать, чти закон.
Der Drache dort ist ein Linienbus. Lasst ihm Vortritt. | Змей огромный! А, это автобус. Уступи.
Zu {burg} ritt ich dereinst mit fünfen und einer Kühlbox. | До {burg} впятером скакали, да с сумкой-холодильником.
Das Klappern sind die Hufe. | Стучит? То копыта.
Reicht mir den Met. Ach, das ist Scheibenklar. | Подай мёду! Тьфу, омывайка.
Ein Recke bremst nicht für Pfützen. Aber für Omas. | Рыцарь лужи не страшится. А бабушке уступит.
#nein
Dies Angebot beleidigt mein Wappen. | Сим предложением ты плюнул на мой герб.
Eher verkaufe ich die Burg. Also die Garage. | Прежде продам я замок. С воротами на пульте.
#ja
So sei es! Der Pakt gilt bis zum Jüngsten Tag oder zur nächsten HU. | Быть по сему! До Страшного суда иль до техосмотра.
#tschau
Möge Eure Batterie niemals sinken! | Да не иссякнет твой аккумулятор!
#letzt
Der letzte Preis wird im Turnier entschieden. | О последней цене вопрошай на турнире.
#_burg
Burg Schraubstein | Гаечного замка
Rüsselsheim | Рюссельсхайма
Feste Ölfels | крепости Поддон
Schloss Auspuffhausen | замка Глушитель`);
  art('haendler', 'Gewerbe | торговец', { gew: 1, h: 0.62, nl: 0.1, ged: 3, alt: [30, 60] }, `
#gr
Tach. Umschauen kostet nix, anfassen auch nicht. | Заходите. За погляд денег не берём.
Alles geprüfte Ware. Der ist frisch reingekommen. | Все проверенные! Эту вот только с эвакуатора сняли.
Finanzierung? Inzahlungnahme? Kaffee? | Рассрочка? Обмен? Кофе из автомата?
#pr
Laut unserer Aufnahme: | Мы её смотрели, пишем так:
Steht alles auf dem Preisschild. Also: | На бумажке под стеклом всё есть. Но если надо:
Der Kollege hat ihn angenommen, aber: | Это не я принимал, но:
#fa
Einmal um den Block, bitte, Tank ist auf Reserve. | Вокруг квартала и обратно, там на донышке.
Rote Kennzeichen kosten uns auch Geld. | Красные номера тоже не бесплатные, учтите.
Der geht heute noch raus, da wette ich. | До вечера её не будет, вот увидите.
Gewährleistung gibt es ein Jahr, steht im Gesetz. Leider. | Год отвечаем, так закон велит. Не мы придумали.
Der Vorbesitzer war Arzt. Alle unsere Vorbesitzer waren Ärzte. | Прежний хозяин врач. У нас все хозяева врачи.
Schön ziehen lassen, dann wieder links. | Дайте ей раздышаться и налево.
#nein
Da legen wir ja drauf. | Нам самим дороже досталась.
Da muss ich den Chef fragen. Der Chef sagt nein. | Спрошу у начальника. Начальник говорит нет. Начальник я.
#ja
Weil Montag ist. Machen wir. | Ладно, поймали настроение. По рукам.
#tschau
Empfehlen Sie uns weiter! | Друзей приводите!
#letzt
Letzter Preis steht hinter der Scheibe. Vorletzter auch. | Последняя на стекле. Перечёркнутая тоже.`);

  /* Gewerbliche Plätze: die einzigen, die mehrfach auftauchen */
  const PLATZ = [
    { id: 'markt', ort: 'handel', n: { de: 'Automarkt Mainbrück', ru: 'Automarkt Mainbrück' }, h: 0.85, auf: 1.2, kl: 'gut' },
    { id: 'ost', ort: 'platz2', n: { de: 'Gebrauchtwagen am Ostring', ru: 'Gebrauchtwagen am Ostring' }, h: 0.5, auf: 1.06, kl: 'mittel' },
    { id: 'hafen', ort: 'platz3', n: { de: 'Export-Kfz Osthafen', ru: 'Export-Kfz Osthafen' }, h: 0.2, auf: 0.92, kl: 'kies' }];

  const FREAK = Object.keys(ART).filter((a) => ART[a].f), NORMAL = Object.keys(ART).filter((a) => !ART[a].f && !ART[a].gew), GEW = { rentner: 1.2, familie: 1.2, student: 1.2, sachlich: 1.4, muffel: 1, nett: 1.2, blender: 1.5, druck: 1, ahnungslos: 0.9 };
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
  const ohneSie = (L) => L.filter((q) => !/\b(Sie|Ihnen|Ihre?[nrms]?)\b/.test(q.de) && !/(^|[^а-яё])(вы|вас|вам|вами|ваш[а-я]*|[а-яё]+[йиь]те(сь)?)(?![а-яё])/i.test(q.ru));
  const feld = (L) => (p, i) => { const l = L[i]; return { de: geschl(l.de, p.w), ru: geschl(l.ru, p.w) }; };
  K.Leute = { person, haendler, sag, zeile, ohneSie, ART, PLATZ, FREAK, NORMAL, hash, beruf: (p) => (p.gew ? { de: 'Verkauf', ru: 'торговец' } : feld(BERUF)(p, p.beruf)), grund: (p) => (p.gew ? { de: 'Das ist unser Geschäft.', ru: 'Мы этим живём.' } : feld(GRUND)(p, p.grund)), marotte: (p, n = 0) => feld(MAROTTE)(p, n % 2 ? p.mar2 : p.mar), spruch: (p) => feld(SPRUCH)(p, p.spr), ALLE: { BERUF, GRUND, MAROTTE, SPRUCH } };
})(globalThis);
