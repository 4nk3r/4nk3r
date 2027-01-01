/* Verkäuferinnen und Verkäufer im Kleinmarkt. Alle Personen sind erfunden und entstehen aus Wortlisten: Nummer hinein, immer dieselbe Person heraus.
   Zeilen: deutsch | russisch | englisch. [m/w] wählt nach Geschlecht, {a} zieht ein Wort aus der Liste a des Charakters. Ohne Oberfläche, in node prüfbar. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), hash = (a, b = 0) => { let x = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x6d2b79f5, 0xc2b2ae35); x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; x = Math.imul(x, 0x297a2d39); x ^= x >>> 15; return (x >>> 0) / 4294967296; };
  const Z = (s) => s.trim().split('\n').map((l) => { const [de, ru, en] = l.split('|').map((x) => x.trim()); return { de, ru, en }; }), W = (s) => s.trim().split(/\s*,\s*/);
  const VM = W('Jürgen,Klaus,Dieter,Horst,Bernd,Rainer,Uwe,Holger,Thorsten,Kai,Sven,Marco,Dennis,Kevin,Lukas,Jonas,Finn,Emre,Murat,Can,Piotr,Tomasz,Marek,Sergej,Viktor,Igor,Luigi,Fabio,Ivan,Goran,Milan,Ali,Karim,Samir,Dimitri,Nikos,Ahmet,Björn,Malte,Hannes,Gerd,Heinz,Manfred,Egon,Detlef,Ansgar,Norbert,Wolfgang,Volker,Stefan,Andreas,Matthias,Tobias,Florian,Patrick,Daniel,Philipp,Rico,Mario,Ronny');
  const VW = W('Renate,Gisela,Ingrid,Monika,Sabine,Petra,Heike,Birgit,Silke,Tanja,Nicole,Melanie,Jessica,Laura,Lena,Mia,Hannah,Elif,Aylin,Agnieszka,Katarzyna,Olga,Natalia,Irina,Giulia,Chiara,Ana,Jelena,Fatima,Leyla,Eleni,Zeynep,Frauke,Wiebke,Hannelore,Ursula,Edeltraud,Roswitha,Gudrun,Christa,Anja,Kerstin,Yvonne,Mandy,Cindy,Franziska,Theresa,Johanna,Charlotte,Emma');
  const NN = W('Albrecht,Ahrens,Bachmann,Baumgart,Becker,Bergmann,Bielefeld,Blume,Bock,Brandl,Brinkmann,Buchholz,Czerny,Dietz,Döring,Drews,Ebert,Eckstein,Engel,Fahrenholz,Falk,Fiedler,Frings,Gebhardt,Geiger,Glaser,Gruber,Haas,Hartwig,Hecht,Heinemann,Hellwig,Hoppe,Huber,Iwanow,Jansen,Jung,Kaczmarek,Kaiser,Kessler,Kirchner,Klein,Knopf,Kovač,Kranz,Krüger,Kühn,Lange,Lehmann,Lindner,Lorenz,Ludwig,Maier,Martens,Mertens,Möller,Nagel,Neumann,Nowak,Öztürk,Ott,Pohl,Popović,Quast,Radtke,Reuter,Rossi,Rothe,Sander,Schäfer,Scholz,Schröder,Schubert,Seidel,Simon,Sommer,Stark,Steiner,Stolz,Tiedemann,Thiel,Ullrich,Vogt,Wagner,Walter,Weber,Wendt,Wilke,Winter,Wolff,Yılmaz,Zander,Ziegler,Zimmer');
  const BERUF = Z(`
Busfahrer[/in] | водитель автобуса | bus driver
Bäcker[/in] | пекарь | baker
Steuerberater[/in] | налоговый консультант | tax adviser
Hausmeister[/in] | комендант дома | caretaker
Zahntechniker[/in] | зубной техник | dental technician
Imker[/in] | пасечни[к/ца] | beekeeper
Fliesenleger[/in] | плиточни[к/ца] | tiler
Bibliothekar[/in] | библиотекарь | librarian
Kranführer[/in] | крановщи[к/ца] | crane operator
Lehrkraft für Mathe | преподаёт математику | teaches maths
Lehrkraft für Musik | преподаёт музыку | teaches music
Altenpfleger[/in] | ухаживает за стариками | looks after old people
Dachdecker[/in] | кроет крыши | roofer
Schichtleitung im Lager | командует на складе | runs the night shift in a warehouse
Kellner[/in] | официант[/ка] | waits tables
Tierarzthelfer[/in] | помогает ветеринару | assists a vet
Fahrlehrer[/in] | учит водить | driving instructor
Optiker[/in] | подбирает очки | sells glasses
Bestatter[/in] | работает в похоронном бюро | undertaker
Schornsteinfeger[/in] | трубочист | chimney sweep
Yogalehrer[/in] | ведёт йогу | teaches yoga
Programmierer[/in] | программист | programmer
Metzger[/in] | мясник | butcher
Postzusteller[/in] | почтальон | delivers the post
Gärtner[/in] | садовни[к/ца] | gardener
Florist[/in] | продаёт цветы | florist
Türsteher[/in] | стоит на входе в клуб | bouncer
Bademeister[/in] | спасатель в бассейне | lifeguard at the pool
Friseur[/in] | парикмахер | hairdresser
Koch in der Kantine | варит супы в столовой | cooks in a canteen
Lokführer[/in] | водит поезда | drives trains
Museumswächter[/in] | сидит в музее на стуле | sits on a chair in a museum
Klavierstimmer[/in] | настраивает пианино | tunes pianos
Gebäudereiniger[/in] | моет окна в офисах | cleans office windows
Eisverkäufer[/in] | продаёт мороженое | sells ice cream
Archivar[/in] | работает в архиве | works in an archive
Müllwerker[/in] | вывозит мусор | empties the bins
Buchhalter[/in] | бухгалтер | bookkeeper
Schreiner[/in] | столяр | joiner
Tätowierer[/in] | бьёт татуировки | tattoo artist
Croupier im Casino | крупье | croupier
Hebamme | принимает роды | midwife
Wetterbeobachter[/in] | следит за погодой | watches the weather
Prüfer[/in] für Rolltreppen | проверяет эскалаторы | inspects escalators
Pfandflaschen-Großhandel | сдаёт бутылки мешками | deals in empty bottles
in Rente | на пенсии | retired
in Elternzeit | сидит с ребёнком | at home with the baby
arbeitssuchend | ищет работу | between jobs
studiert im 14. Semester | студент[/ка], четырнадцатый семестр | student, year seven
macht was mit Medien | что-то делает в интернете | something with media`);
  const GRUND = Z(`
Ich habe einen Dienstwagen bekommen. | На работе выдали служебную. | I got a company car.
Wir erwarten Zwillinge, da passt nichts mehr rein. | У нас будет двойня. Коляска влезет, а близнецы уже нет. | We’re having twins. Nothing fits any more.
Meine Augen machen nicht mehr mit. | Глаза не те, пора и честь знать. | My eyes aren’t up to it these days.
Ich ziehe in die Innenstadt, dort gibt es keine Parkplätze. | Переезжаю в центр. Там машину негде поставить, зато всё рядом. | I’m moving into the centre. You can live there, but you can’t park.
Meine Tochter hat den Führerschein nicht geschafft. Zum fünften Mal. | Дочка опять провалила вождение. Пятый раз. Машину жалко. | My daughter failed her driving test. For the fifth time.
Ich fahre nur noch Rad. | Теперь только велосипед. | I only cycle now.
Der Hof braucht den Stellplatz. | Двор тесный, соседи уже ворчат. | The farm needs the space.
Ich wandere nach Portugal aus. | Уезжаю в Португалию. Насовсем. | I’m emigrating to Portugal.
Mein Nachbar hat sich auch einen neuen gekauft. | Сосед купил новую. Ну а я чем хуже? | My neighbour got a new one, so now I need a new one.
Erbstück vom Onkel, ich habe keinen Platz. | Дядя оставил в наследство, а мне её и ставить некуда. | It was my uncle’s. I’ve got no room for it, or for my uncle.
Wir haben zwei Autos und einen Parkplatz. | Машин у нас две, а место во дворе одно. | Two cars, one parking space. You do the maths.
Die Versicherung ist mir zu teuer. | Страховка съедает больше, чем бензин. | The insurance is eating me alive.
Ich brauche das Geld für eine neue Küche. | Коплю на новую кухню. Половина есть, вторая перед вами. | I need the money for a kitchen.
Ich mache den Lkw-Schein und fahre dann groß. | Учусь водить фуру, после неё эта как игрушка. | I’m getting my lorry licence. From now on I drive big.
Mein Hund wird im Auto seekrank. | Пса в ней укачивает. Каждый раз. | My dog gets carsick.
Der Arzt hat gesagt, ich soll mehr laufen. | Доктор сказал: пешком. Вот, выполняю. | The doctor says I should walk more.
Wir trennen uns. Also ich und das Auto. | Мы с ней решили расстаться. С машиной. | We’re splitting up. The car and I.
Ich habe beim Skat verloren. | [Проиграл/Проиграла] в карты. Больше не играю. | I lost at cards.
Ich steige auf Elektro um. | Перехожу на электрическую. | I’m going electric.
Meine Frau sagt: das Auto oder sie. | Дома сказали: или она, или мы. | My wife said it’s her or the car.
Zu viele Erinnerungen. | Сяду за руль, и всё вспоминается. Не могу больше. | Too many memories.
Der Kindersitz passt nicht mit dem Kontrabass zusammen rein. | Детское кресло входит, контрабас входит. Вместе никак. | The child seat and the double bass won’t both fit.
Ich habe schon wieder einen gekauft. | Так вышло, что новая уже стоит у дома. | I bought another one. Again.
Ich gehe für zwei Jahre auf See. | Ухожу в море, на два года. | I’m off to sea for two years.
Der Schrebergarten braucht ein neues Dach. | На даче крыша течёт, а денег она просит, как две машины. | The allotment shed needs a roof.
Mein Sohn hat sich gewünscht, dass ich nicht mehr fahre. | Сын просит больше не садиться за руль. Очень просит. | My son asked me to stop driving. Politely, the third time.
Ich habe das Tiefgaragentor zweimal übersehen. | Два раза снёс[/ла] ворота в паркинге. На третий раз решил[/а] не испытывать судьбу. | I overlooked the garage door. Twice.
Er steht seit dem Winter nur herum. | С зимы стоит, только пыль собирает. | It’s been standing around since winter.
Ich pendle jetzt mit der Bahn. Ja, freiwillig. | Езжу поездом. Сам[/а] не верю, но мне нравится. | I take the train now. Yes, on purpose.
Die Farbe passt nicht mehr zum Haus. | Дом перекрасили, и она к нему больше не идёт. | The colour no longer goes with the house.
Ich möchte mir ein Boot kaufen. | Лодку хочу. | I want to buy a boat.
Mein Rücken braucht etwas Höheres. | Спина. В эту надо падать, а потом из неё выползать. | My back needs something higher.
Meine Oma hat ihn mir geschenkt und fragt jetzt nicht mehr nach. | Бабушка подарила. Она уже перестала спрашивать, как там машинка. | A present from my gran, and she’s stopped asking about it.
Ich habe im Lotto gewonnen. Vierhundert Euro. | [Выиграл/Выиграла] в лотерею! Четыреста евро. Начинаю новую жизнь. | I won the lottery. Four hundred euros.
Weil ich mich von Dingen lösen will. | Избавляюсь от лишнего. Дошло и до машины. | I’m letting go of things.
Ich mache eine Weltreise mit dem Esel. | Еду вокруг света. На осле, а его в багажник не положишь. | I’m travelling round the world with a donkey.
Die Kinder sind aus dem Haus, der Kombi darf auch. | Дети выросли и разъехались. Возить некого. | The kids have moved out. The estate may go too.
Ich brauche einen mit Anhängerkupplung. | Мне бы с фаркопом, а тут его нет. | I need one with a tow bar.
Das Finanzamt hat gefragt. | Налоговая спросила, откуда машина. | The tax office had questions.
Ich hatte ihn als Projekt. Ich habe jetzt sieben Projekte. | Хотел[/а] её восстановить. У меня во дворе таких уже семь. | It was a project. I now have seven projects.`);
  const MAROTTE = Z(`
Der Aschenbecher ist voll mit Schrauben, die übrig geblieben sind. | В пепельнице болтики. Собрали мотор, а они остались. | The ashtray is full of screws that were left over.
Der Duftbaum ist von 2009 und gehört zum Auto. | Ёлочку не снимайте, ей с две тысячи девятого. Она тут старше всех. | That air freshener is from 2009. It belongs to the car.
Im Handschuhfach wohnt eine Spinne. Sie heißt Brigitte. | В бардачке паучиха Бригитта. Она тихая. | A spider lives in the glovebox. Her name’s Brigitte.
Ich rede beim Schalten mit ihm. | Я с ней здороваюсь, когда завожу. | I talk to it when I change gear.
Bitte nicht auf die Fußmatte treten, die ist neu. | Коврик новый, вы уж аккуратно. | Please don’t step on the floor mat, it’s new.
Radio geht nur auf einem Sender, und der spielt nur Polka. | Радио ловит одну волну. Там полька. Круглые сутки. | The radio gets one station, and that station plays polka.
Samstags wird er immer mit Regenwasser gewaschen. | Мою каждую субботу, дождевой водой. Из бочки. | On Saturdays it gets washed. In rainwater.
Der Rückspiegel hat mal einem Taxifahrer in Bari gehört. | Зеркало с такси, из Бари. Оно видело многое. | The mirror used to belong to a taxi driver in Bari.
Links hinten bitte nicht so fest schließen, sonst geht rechts vorne auf. | Левую заднюю закрывайте нежно, а то правая передняя откроется. | Don’t slam the rear left door. The front right one opens.
Ich habe zu jeder Tankung einen Haiku geschrieben. | После каждой заправки я пишу стихи. Короткие, цены-то какие. | I’ve written a haiku for every tank of fuel.
Die Hupe ist beleidigt, wenn man sie zweimal drückt. | Сигнальте по одному разу. На второй она обижается. | Honk twice and the horn takes it personally.
Er mag keine Kreisverkehre. | Не любит кольцо. Едет, но не любит. | It doesn’t like roundabouts.
Im Kofferraum riecht es nach Zwiebeln. Es waren nie Zwiebeln drin. | Из багажника тянет луком. Лука там не было. Никогда. | The boot smells of onions. There were never any onions.
Der Sitz ist auf meinen Hintern eingefahren, das dauert bei Ihnen. | Кресло помнит меня. К вам привыкнет через год. | That seat is shaped to my behind. Yours will take a while.
Ich habe den Wagen nach meinem Mathelehrer benannt. | Её зовут как моего учителя математики. Характер один. | I named it after my maths teacher.
Den Kaugummi unter dem Sitz lasse ich dran. Tradition. | Под сиденьем жвачка. Оставьте, она на удачу. | The chewing gum under the seat stays. It’s tradition.
Bei Vollmond verbraucht er weniger. | В полнолуние бензина ест меньше, я записываю. | It uses less at full moon.
Der Tacho lügt nicht, er ist nur optimistisch. | Спидометр не врёт. Он мечтает. | The speedo doesn’t lie. It’s an optimist.
Mein Navi sagt immer noch, ich soll umdrehen. | Навигатор уже третий год просит развернуться. | My satnav is still telling me to turn round.
Der Kratzer hinten ist ein Autogramm. | Царапину сзади оставил один известный человек. Какой, не скажу. | The scratch at the back is an autograph.
Es gibt drei Schlüssel. Zwei davon passen zu etwas anderem. | Ключей три. Один от неё, а два непонятно от чего. | There are three keys. Two of them open something else.
Bitte nicht rauchen, ich habe gerade erst aufgehört. | Только не курите, я вторую неделю держусь. | Please don’t smoke, I’ve only just quit.
Die Fensterkurbel ist abnehmbar, zur Sicherheit. | Ручка от окна снимается. Вот, держите. Не потеряйте. | The window handle comes off. Safety feature.
Ich überweise ihm jedes Jahr zum Geburtstag zehn Euro. | У неё день рождения в мае. Я всегда поздравляю. | I send it ten euros every birthday.
Der zweite Gang ist eher eine Meinung. | Вторая передача есть. Но надо попросить. | Second gear is more of an opinion.
Darin wurde schon einmal ein Kalb transportiert. | В ней однажды ехал телёнок. Вёл себя прилично. | There’s been a calf in the back. Just the once.
Die Sitzheizung ging mal aus Versehen an. Seitdem liebe ich sie. | Подогрев сиденья включился сам, в июле. Больше не выключается, но я привык[/ла]. | The heated seat came on by accident once. I’ve loved it ever since.
Ich habe alle Quittungen. In einem anderen Bundesland. | Все чеки сохранил[/а]. Помню даже, в каком городе они лежат. | I kept every receipt. In another town.
Der Aufkleber hält die Heckklappe zusammen. | Наклейку на багажнике не отклеивайте. Он на ней держится. | That sticker is holding the tailgate together.
Wenn die Lampe blinkt, meint sie jemand anderen. | Лампочка мигает? Это она не вам. | When that light flashes, it means somebody else.
Er wurde nur bergab gefahren. | На ней ездили только с горки. В горку на буксире. | It’s only ever been driven downhill.
Mein Papagei macht das Motorgeräusch nach, ich kann es vorspielen. | У меня попугай, он этот мотор изображает. Хотите послушать? | My parrot does the engine noise. I can play it to you.
Der Wagen hat noch nie Schnee gesehen. Ich auch nicht, ich schlafe im Winter. | Снега она не видела. Зимой мы обе спим. То есть я и машина. | This car has never seen snow. Nor have I, I sleep all winter.
Der Vorbesitzer war Pfarrer. Oder Pfandleiher. | До меня на ней ездил священник. Так сказал тот, у кого я её купил[/а]. А может, он сказал «мошенник». | The last owner was a priest. Or a pawnbroker.
Das Lenkrad ist etwas schief, aber die Straße ist es ja auch. | Руль стоит криво, зато машина едет прямо. Почти. | The wheel is a bit crooked. So is the road.
Ich habe ihm einmal die Sterne gezeigt. | Однажды мы с ней до утра смотрели на звёзды. | I showed it the stars once.
Unter dem Reserverad liegt Glück. Und ein Brötchen. | Под запаской монетка на счастье. И бутерброд, но его лучше не трогать. | There’s good luck under the spare wheel. And a sandwich.
Der Scheibenwischer hat Lampenfieber. | Дворники стесняются. При чужих не работают. | The wipers get stage fright.
Ich kann den Preis singen, wenn Sie möchten. | Могу спеть вам цену. Выйдет красивее. | I can sing you the price, if you like.
Die Delle war schon in der Broschüre. | А вот эта вмятина с завода. Точно вам говорю. | That dent was already in the brochure.`);
  const SPRUCH = Z(`
Sag ich mal so. | Как бы это сказать. | Let’s put it that way.
Da kann man nicht meckern. | Грех жаловаться. | Can’t complain.
Ist ja kein Neuwagen. | Так она и не из салона. | Well, it’s not new, is it?
Wer billig kauft, kauft zweimal. | Дёшево хорошо не бывает. | Buy cheap, buy twice.
Von nix kommt nix. | Само ничего не делается. | You get out what you put in.
Wie gesagt. | Я уже говорил[/а]. | Like I said.
Ehrlich währt am längsten. | Я человек прямой. | Honesty is the best policy. Usually.
Alles Chef-Sache. | Всё лично проверено. | I see to everything myself.
Läuft bei mir. | Всё под контролем. | Life’s good.
Passt schon. | И так сойдёт. | It’ll do.
Ich sag nur eins: Blech. | Одно слово: металл! | I’ll say just one word: metal.
Man lebt nur einmal, das Auto auch. | Живём один раз. Она тоже. | You only live once. So does the car.
Das ist deutsche Wertarbeit. Teilweise. | Немцы делали. Старались. | That’s German engineering. Parts of it.
Da steckt Herzblut drin. | В ней моя душа. И два новых сальника. | There’s a lot of love in this car.
Hätte, hätte, Fahrradkette. | Эх, если бы да кабы. | Shoulda, woulda, coulda.
Am Ende des Tages ist es Abend. | День кончится, наступит вечер. | At the end of the day, it’s evening.
Nicht gelogen. | Вот честное слово. | No word of a lie.
So wahr ich hier stehe. | Чтоб мне пешком ходить. | As true as I’m standing here.
Fragen Sie meine Mutter. | Мама не даст соврать. | Ask my mother.
Das hat mein Opa auch immer gesagt. | Дед мой так говорил, а он знал толк. | My grandad always said that.
Ich bin ja nicht blöd. | Меня вокруг пальца не обведёшь. | I wasn’t born yesterday.
Papier ist geduldig. | На бумаге всё красиво. | Paper never blushes.
Das ist eine Philosophie. | Тут подумать надо. | It’s a philosophy, really.
Punkt, aus, Nikolaus. | Точка. С запятой. | End of story. Full stop.
Bei uns im Dorf macht man das so. | У нас в деревне все так ездят. | That’s how we do it in our village.
Das können Sie googeln. | Поищите в интернете, там всё есть. | You can google it.
Mir egal, ich hab Zeit. | Мне торопиться некуда. | I’m in no hurry.
Einer geht noch. | Одним больше, одним меньше. | There’s always room for one more.
Alles hat ein Ende, nur die Wurst hat zwei. | Всему приходит конец. Кроме ремонта. | Everything has an end. A sausage has two.
Schönes Wochenende. Auch dienstags. | Хороших вам выходных. Сегодня вторник, но всё равно. | Have a nice weekend. Even on a Tuesday.`);

  /* ---------- Charaktere ----------
     f: 1 merkwürdig, h: Neigung zu Ehrlichkeit 0 bis 1, nl: größter Nachlass, ged: Geduld beim Handeln, alt: Altersspanne. gr Begrüßung, pr Einwurf vor Antworten, fa Probefahrt, nein, ja, tschau, letzt: Reaktion auf „Was letzte Preis“ */
  const ART = {};
  const art = (id, n, o, T) => { const S = {}; let k = null; for (const l of T.trim().split('\n')) { const m = /^\s*#(\w+)\s*$/.exec(l); if (m) { k = m[1]; S[k] = ''; } else S[k] += l + '\n'; } const E = {}; for (const [q, v] of Object.entries(S)) E[q] = q[0] === '_' ? Z(v) : Z(v); ART[id] = { id, n: Z(n)[0], ...o, ...E }; };
  art('rentner', `pedantisch | педант | pedantic`, { h: 0.93, nl: 0.08, ged: 3, alt: [66, 84] }, `
#gr
Sie sind vier Minuten zu früh. Das gefällt mir. | На четыре минуты раньше. Уважаю. | You’re four minutes early. I approve.
Guten Tag. Bitte Schuhe abklopfen, bevor Sie einsteigen. | Добрый день. Обувь, пожалуйста, вот о тот коврик. | Good afternoon. Kindly knock the dirt off your shoes before you get in.
Ich habe Ihnen eine Mappe vorbereitet. Mit Register. | Вот папка на эту машину. Закладки цветные, я объясню. | I’ve prepared a folder for you. With dividers.
#pr
Moment, Ordner drei, Seite zwölf. | Сейчас. Папка три, страница двенадцать. | One moment. Binder three, page twelve.
Das kann ich Ihnen auf den Tag genau sagen. | Могу назвать день и час. | I can tell you that to the day.
Dazu gibt es ein Beiblatt. | К этому вопросу есть приложение. | There is an appendix on that.
#fa
Hier bitte 50. Nicht 51. | Здесь пятьдесят. А у вас пятьдесят один. | It’s 50 here. Not 51.
Ich höre, dass Sie den Blinker zu spät setzen. | Поворотник надо было на секунду раньше. | You are indicating too late. I can hear it.
Früher stand hier eine Bäckerei. Da kostete das Brötchen acht Pfennig. | На этом углу был хлеб по восемь пфеннигов. С тмином. | There used to be a bakery here. A roll cost eight pfennigs.
Schalten Sie ruhig, er beißt nicht. | Включайте третью, она вас не укусит. | Go on, change gear. It doesn’t bite.
Ich führe seit 1974 Buch über jeden Liter. | Я записываю каждый литр. С семьдесят четвёртого года. | I’ve written down every litre since 1974.
Bitte im Schatten anhalten, sonst leidet das Armaturenbrett. | Встаньте в тень. Щиток выгорает. | Please park in the shade. It’s better for the dashboard.
#nein
Der Preis ist kalkuliert. Ich zeige Ihnen gern die Tabelle. | Эту цену я считал[/а] два вечера. Показать таблицу? | That price has been calculated. I’d be glad to show you the table.
Junger Mensch, das ist kein Basar. | Мы с вами не на рынке. | Young friend, this is not a bazaar.
#ja
Gut. Weil Sie pünktlich waren. | Соглас[ен/на]. Только потому, что вы не опоздали. | Very well. Because you were on time.
#tschau
Alle 10.000 Kilometer Öl. Versprechen Sie es mir. | Масло каждые десять тысяч. Дайте слово. | Oil every 10,000 kilometres. Promise me.
#letzt
Der letzte Preis steht in der Anzeige. Mit einem ganzen Satz. | Последняя цена напечатана в объявлении. Двенадцатым шрифтом. | The lowest price is in the ad. In a complete sentence.`);
  art('familie', `gehetzt | в спешке | in a rush`, { h: 0.82, nl: 0.15, ged: 2, alt: [29, 45] }, `
#gr
Hallo, schnell, der Kleine schläft gerade. | Тс-с! Малой только что уснул. Давайте быстро. | Hi, quick, the little one’s asleep.
Kommen Sie, ich habe sieben Minuten bis zur Kita. | Пойдёмте, пойдёмте, в саду закрывают через семь минут. | Come on, I’ve got seven minutes until nursery closes.
Nicht wundern, das auf dem Rücksitz ist Brei. | На заднем сиденье каша. Не наша, честно. Хотя нет, наша. | Don’t mind the back seat. That’s porridge.
#pr
Leon, lass die Katze! Entschuldigung. | Леон, положи кошку! Простите. | Leon, leave the cat alone! Sorry.
Ich glaube, äh, warten Sie. | Э-э… Что вы спросили? | I think, um, hang on.
Das weiß mein Partner besser, aber der ist beim Elternabend. | Это у нас папа знает. А папа на собрании. | My partner knows that, but my partner’s at parents’ evening.
#fa
Da vorne ist die Kita. Nicht hinsehen, sonst muss ich rein. | Мимо садика едем тихо. Увидят, заставят клеить фонарики. | There’s the nursery. Don’t look, or I’ll have to go in.
Haben Sie das gehört? Ach nein, das war mein Magen. | Слышали? А, это у меня в животе. Я с утра не ел[/а]. | Did you hear that? Oh no, that was my stomach.
Unter dem Sitz liegt ein halber Dinosaurier. Den brauchen wir zurück. | Под сиденьем полдинозавра. Найдёте, отдайте, без него не засыпаем. | There’s half a dinosaur under your seat. We’ll need that back.
Bei Tempo 30 schläft jedes Kind ein. Bei 32 nicht. | На тридцати любой ребёнок спит. Проверено. На тридцати двух уже орёт. | At 30 any child falls asleep. At 32 they don’t.
Ich war seit drei Jahren nicht mehr allein in einem Auto. Schön hier. | Три года не сидел[/а] в машине в тишине. Какая красота. | I haven’t been alone in a car for three years. It’s lovely.
Können wir kurz einfach nur schweigen? Danke. | Давайте минутку помолчим. Просто помолчим. | Could we just say nothing for a minute? Thank you.
#nein
Dafür bekomme ich nicht mal den Kinderwagen. | За такие деньги нам и коляску не продадут. | That wouldn’t even buy me the pushchair.
Ich habe jetzt wirklich keine Zeit zum Handeln. | Некогда торговаться, честное слово. | I really haven’t got time to haggle.
#ja
Ja, gut, Hauptsache heute noch. | Да берите, только сегодня. | Yes, fine, as long as it’s today.
#tschau
Wenn Sie einen Schnuller finden: behalten. | Найдёте соску, она теперь ваша. | If you find a dummy, keep it.
#letzt
Letzter Preis, letzter Nerv, alles ist gerade das Letzte. | Последнее у меня терпение, а цена вон на стекле. | My lowest? You’re looking at it.`);
  art('student', `locker | на расслабоне | laid-back`, { h: 0.72, nl: 0.18, ged: 4, alt: [20, 31] }, `
#gr
Hey, na? Ist er nicht süß? | О, привет! Скажи, красотка? | Hey! Isn’t it cute?
Sorry, hab grad erst geduscht. Also gestern. | Я только из душа. Ну как только. Вчера. | Sorry, just had a shower. Well, yesterday.
Moin! Kaffee? Ich hab nur kein Wasser. | Здорово! Кофе будешь? Воды, правда, нет. И кофе. | Hiya! Coffee? I’ve got everything except water.
#pr
Boah, gute Frage. | Ну ты спросил. | Ooh, good question.
Ganz ehrlich? | Тебе честно или красиво? | Honestly?
Müsste ich im Gruppenchat nachfragen. | Щас в чате спрошу. | I’d have to ask the group chat.
#fa
Damit sind wir bis nach Kroatien. Und fast zurück. | Мы на ней в Хорватию гоняли. Обратно почти доехали. | We took it all the way to Croatia. And almost back.
Der Geruch ist vom Festival. Von welchem, weiß keiner. | Пахнет фестивалем. Каким, никто уже не помнит. | That smell is from a festival. Nobody knows which one.
Kannst du mich kurz an der Mensa rauslassen? War ein Scherz. Oder? | Подкинешь до столовки? Да шучу. А может, подкинешь? | Could you drop me at the canteen? Kidding. Unless?
Ich schreibe morgen Klausur. Ich hab noch nicht angefangen. | Завтра экзамен. Надо бы хоть узнать, по какому предмету. | I’ve got an exam tomorrow. I haven’t started.
Mach mal Musik. Ach nee, das Radio ist ja verkauft. | Музыку врубай! А, я же магнитолу [продал/продала]. | Put some music on. Oh, right, I sold the radio.
Drück ruhig, Papa zahlt die Strafzettel nicht mehr, aber egal. | Жми! Штрафы папа больше не платит, но когда нас это останавливало. | Go on, floor it. Dad’s stopped paying my fines, but whatever.
#nein
Uff, dann kann ich die Miete nicht zahlen. | Не, тогда мне за комнату платить нечем. | Oof, then I can’t pay the rent.
Bruder, nein. | Не-не-не, друг. | Mate, no.
#ja
Okay, aber du nimmst die Pfandflaschen im Kofferraum mit. | Идёт! Но бутылки из багажника едут с тобой. | Okay, but you’re taking the empties in the boot.
#tschau
Mach's gut! Schreib mal, wie es ihm geht. | Ну всё, давай! Напиши, как она там. | See you! Text me how it’s doing.
#letzt
Letzte Preis? Letzte Woche war er höher. | Последняя? На той неделе я больше просил[/а]. Так что да. | My lowest? Last week it was higher.`);
  art('sachlich', `sachlich | деловой | matter-of-fact`, { h: 0.9, nl: 0.12, ged: 3, alt: [34, 60] }, `
#gr
Guten Tag. Mängelliste liegt auf dem Fahrersitz, bitte gegenzeichnen. | Добрый день. Список дефектов на сиденье, прочтите и распишитесь. | Good afternoon. The list of faults is on the driver’s seat, please initial it.
Hallo. Ich schlage vor: Papiere, Rundgang, Probefahrt, Entscheidung. | Здравствуйте. План такой: бумаги, осмотр, поездка, решение. | Hello. I suggest papers, a walk round, a test drive, a decision.
Schön, dass es klappt. Fragen Sie einfach. | Рад[/а], что приехали. Спрашивайте всё. | Good that you could make it. Ask me anything.
#pr
Kurz und klar: | Если коротко: | In short:
Dokumentiert ist Folgendes: | По документам так: | What’s on record is this:
Meines Wissens: | Насколько я знаю, | As far as I know:
#fa
Die Strecke hat Kopfsteinpflaster, dann hören Sie das Fahrwerk. | Сейчас будет брусчатка. Хорошее место послушать подвеску. | There are cobbles along here. That’s where you hear the suspension.
Bremsen Sie einmal kräftig, wenn hinter uns frei ist. | Сзади никого? Тогда тормозните как следует. | Brake hard once, when there’s nobody behind us.
Achten Sie auf die Temperaturanzeige. Sie sollte in der Mitte bleiben. | Поглядывайте на температуру, стрелка должна стоять посередине. | Keep an eye on the temperature. It should stay in the middle.
Im vierten Gang bei 50 voll Gas, dann merken Sie eine rutschende Kupplung. | На четвёртой с пятидесяти дайте полный газ. Если сцепление устало, вы услышите. | Full throttle at 50 in fourth. That’s how you find a slipping clutch.
Lenkrad kurz loslassen, er sollte geradeaus laufen. | Отпустите руль на секунду. Должна ехать прямо. | Let go of the wheel for a second. It should run straight.
Ich sage nichts mehr, hören Sie lieber zu. | Больше ничего не скажу, слушайте её. | I’ll be quiet now. You listen.
#nein
Zu wenig. Der Preis liegt schon unter der Bewertung. | Мало. Она и так дешевле рынка. | Too little. The price is already below what it’s valued at.
Das ist rechnerisch nicht begründet. | Не вижу, откуда взялась эта цифра. | The numbers don’t support that.
#ja
Einverstanden. Das ist nachvollziehbar. | Хорошо. С этим спорить трудно. | Agreed. That makes sense.
#tschau
Bitte zeitnah ummelden. Ich melde den Verkauf heute noch. | Не тяните, поставьте на своё имя. Я сегодня же сообщу, что продал[/а]. | Please register it soon. I’ll report the sale today.
#letzt
Bitte formulieren Sie ein Angebot. | Назовите свою, обсудим. | Please make me an offer.`);
  art('muffel', `wortkarg | немногословный | says little`, { h: 0.78, nl: 0.1, ged: 2, alt: [38, 70] }, `
#gr
Da steht er. | Вон она. | There.
Mhm. | Ага. | Mhm.
Schlüssel steckt. | Ключ там. | Key’s in it.
#pr
Tja. | Ну. | Well.
Hm. | Мм. | Hm.
Steht im Schein. | В бумагах есть. | It’s in the papers.
#fa
... | … | ...
Links. | Сюда. | Left.
Geht doch. | Едет. | See? Runs.
War früher auch schon so. | Она всегда так. | Always did that.
Rot. | Красный. | Red.
Kann man machen. Muss man nicht. | Можно. А можно и не надо. | You can. You don’t have to.
#nein
Nee. | Не. | Nah.
Nein. | Нет. | No.
#ja
Meinetwegen. | Бери. | If you must.
#tschau
Gut. | Бывай. | Right.
#letzt
... | … | ...`);
  art('nett', `herzlich | душевный | warm-hearted`, { h: 0.86, nl: 0.16, ged: 4, alt: [35, 72] }, `
#gr
Da sind Sie ja! Kuchen steht auf dem Dach, greifen Sie zu. | Ну наконец-то! На крыше пирог, берите, пока тёплый. | There you are! There’s cake on the roof, help yourself.
Willkommen! Sie sehen aus wie jemand, der gut zu Autos ist. | Проходите, проходите! По лицу видно, хороший человек. | Welcome! You look like someone who’s kind to cars.
Ach, wie schön. Nehmen Sie sich Zeit, ich habe den ganzen Tag. | Как я рад[/а]! Не спешите, у меня весь день для вас. | Oh, how lovely. Take your time, I’ve got all day.
#pr
Das ist lieb, dass Sie fragen. | Хорошо, что спросили. | How sweet of you to ask.
Da muss ich ein bisschen ausholen. | Ой, это целая история. | Well, that’s a bit of a story.
Wissen Sie, | Знаете что? | You know,
#fa
Hier habe ich meine große Liebe kennengelernt. Und dort drüben die zweite. | Вот здесь я [встретил/встретила] свою любовь. А через дорогу следующую. | This is where I met the love of my life. And over there, the second one.
Sie fahren wunderbar. Mein Neffe fährt wie ein Einkaufswagen. | Как плавно едете! С моим племянником я пристёгиваюсь дважды. | You drive beautifully. My nephew drives like a shopping trolley.
Er brummt ein wenig, wenn er sich freut. | Слышите, урчит? Это она вам рада. | It hums a little when it’s happy.
Möchten Sie ein Bonbon? Es ist von einer Beerdigung, aber sehr gut. | Конфетку? С поминок, но вкусная. | Would you like a sweet? It’s from a funeral, but it’s very good.
Winken Sie der Frau, das ist Gudrun. | Помашите вон той женщине, это Гудрун. Она всегда в окне. | Wave to her, that’s Gudrun.
Ich werde gleich weinen, beachten Sie mich nicht. | Не смотрите на меня, я сейчас немножко поплачу. | I’m going to cry in a minute. Just ignore me.
#nein
Ach, das bricht mir das Herz. Ein bisschen mehr? | Ох, прямо по сердцу. А чуть-чуть побольше? | Oh, you’re breaking my heart. A little more?
So wenig hat er nicht verdient. | Обидно за неё, честное слово. | It deserves better than that.
#ja
Ach, bei Ihnen weiß ich ihn in guten Händen. | Берите. Вы её не обидите, я вижу. | Oh, with you I know it’s in good hands.
#tschau
Schicken Sie mir ein Foto zu Weihnachten! | Пришлите фотографию на Новый год! | Send me a photo at Christmas!
#letzt
Letzter Preis klingt so traurig. Sagen wir: vorletzter. | Не люблю слово «последняя». Пусть будет «предпоследняя». | Lowest sounds so sad. Let’s say second lowest.`);
  art('blender', `Schaumschläger | пускает пыль в глаза | full of hot air`, { h: 0.08, nl: 0.25, ged: 4, alt: [27, 52] }, `
#gr
Mein Freund! Sie kaufen heute keinen Wagen, Sie kaufen ein Lebensgefühl. | Дорогой мой! Машину продаёт любой. Я продаю судьбу. | My friend! You’re not buying a car today, you’re buying a way of life.
Vorsicht, nicht blenden lassen, der Lack ist gerade poliert. | Прикройте глаза, лак сегодня особенно сияет. | Careful, don’t look straight at the paint. I’ve just polished it.
Setzen Sie sich. Merken Sie das? S-Klasse. | Садитесь. Чувствуете? Так сидят министры. | Sit down. Feel that? S-Class.
#pr
Unter uns Profis: | Как специалист специалисту: | Between us professionals:
Gute Frage, sehr gute Frage, | Вот это вопрос! Сразу видно человека! | Good question, very good question,
Ich sage Ihnen ganz offen, und das sage ich nicht jedem: | Другому не сказал[/а] бы, а вам скажу: | I’ll be open with you, and I’m not open with everybody:
#fa
Hören Sie das? Nein? Eben. S-Klasse. | Слышите тишину? За неё люди платят миллионы. | Hear that? No? Exactly. S-Class.
Das Klappern ist die Zentralverriegelung. Von der S-Klasse. | Это позвякивает люкс. Дешёвые так не умеют. | That rattle is the central locking. Out of an S-Class.
Andere zahlen für so ein Fahrgefühl Kurtaxe. | Другие ради таких ощущений летят на море. | Other people pay spa prices for a ride like this.
Die Lampe? Ambientebeleuchtung. | Лампочка горит? Вечерняя подсветка, для уюта. | That light? Mood lighting.
In dem Wagen sitzt man nicht, man thront. | В ней не едут. В ней прибывают. | You don’t sit in this car. You reign.
Ich hatte gestern einen Scheich am Telefon. Er hat geweint. | Вчера звонил один шейх. Просил, умолял. Я сказал[/а]: нет. | I had a sheikh on the phone yesterday. He wept.
#nein
Für das Geld bekommen Sie höchstens den Duft. | За эти деньги могу дать подержаться за руль. | For that money you can have the smell.
Sie wollen mich beleidigen, aber ich mag Sie. Nein. | Вы меня раните. Но я вас люблю. Нет. | You’re trying to insult me, but I like you. No.
#ja
Sie ruinieren mich. Hier, schnell, bevor ich es mir überlege! | Грабёж среди бела дня. Забирайте, пока я не опомнил[ся/ась]! | You’re ruining me. Here, quick, before I change my mind!
#tschau
Und nicht wundern, wenn die Leute grüßen! | Будут махать на улице, машите в ответ! | And don’t be surprised if people salute!
#letzt
Der letzte Preis? Mein Freund, das ist erst der Anfang einer Beziehung. | Последняя? Да мы с вами только познакомились! | My lowest? My friend, our relationship has only just begun.`);
  art('druck', `macht Druck | давит | pushy`, { h: 0.35, nl: 0.14, ged: 2, alt: [25, 58] }, `
#gr
Gut, dass Sie da sind, um drei kommt der Nächste. Mit Bargeld. | Успели. В три приедет другой, с наличными. | Good, you’re here. The next one comes at three. With cash.
Wir müssen schnell machen, drei Leute sind unterwegs. | Быстрее, ещё трое в пути. | We have to be quick, three people are on their way.
Entscheiden Sie sich, dann reden wir. | Сначала берёте, потом спрашиваете. | You decide, then we talk.
#pr
Jaja, | Да-да, короче, | Yes, yes,
Dafür haben wir keine Zeit, aber gut: | Время идёт. Ладно: | No time for that, but all right:
Der Herr um drei hat das nicht gefragt. | Тот, что в три, таких вопросов не задаёт. | The one at three didn’t ask that.
#fa
Weiter, weiter, er läuft doch. | Едем, едем, что вы всё слушаете. | Go on, go on, it runs, doesn’t it?
Mein Telefon klingelt. Das ist der um drei. | Телефон. Это он, который в три. Уже выехал. | My phone’s ringing. That’ll be the one at three.
Noch eine Ampel, dann drehen wir um. | До светофора и назад. | One more set of lights, then we turn round.
Was gibt es da zu hören? Machen Sie das Fenster zu. | Окно закройте, меньше услышите. | What’s there to listen to? Shut the window.
In zehn Minuten ist er weg, ich sag es nur. | Через десять минут её не будет. Просто говорю. | In ten minutes it’s gone, I’m just saying.
Haben Sie das Geld dabei? Ganz sicher? | Деньги с собой? Покажите. | You have the money on you? Quite sure?
#nein
Dann verkaufe ich ihn um drei. | В три часа её купят и без торга. | Then I’ll sell it at three.
Nein. Tick, tack. | Нет. Часики тикают. | No. Tick, tock.
#ja
Abgemacht, zählen Sie, schnell. | Всё, договорились, считайте вслух. | Done. Count it out, quick.
#tschau
So, der Nächste. | Следующий! | Next, please.
#letzt
Letzter Preis war vor zwei Minuten. | Последняя была, когда вы парковались. Теперь другая. | My lowest was two minutes ago.`);
  art('ahnungslos', `verkauft für andere | продаёт за другого | selling for somebody else`, { h: 0.45, nl: 0.2, ged: 3, alt: [19, 66] }, `
#gr
Hallo, ich verkaufe das nur für einen Kumpel. | Здрасьте. Машина не моя, друг попросил. | Hi, I’m only selling this for a mate.
Ich habe von Autos keine Ahnung, aber die Farbe ist rot. Oder? | Я в них не разбираюсь. Но колёса на месте, я считал[/а]. | I don’t know a thing about cars, but this one’s red. Right?
Der Besitzer ist gerade, äh, nicht da. | Хозяин, э-э… вышел. Давно. | The owner is, um, not here.
#pr
Das müsste ich ihn fragen, aber er geht nicht ran. | Это к хозяину, а он трубку не берёт. | I’d have to ask, but nobody’s picking up.
Er hat gesagt, ich soll sagen: | Мне велено говорить так: | I was told to tell you:
Keine Ahnung, ich lese mal vor: | Подождите, у меня записано: | No idea, I’ll read it out:
#fa
Ist das normal so? Ich frage für mich. | А она всегда так делает? Мне просто интересно. | Is it meant to do that? Asking for myself.
Er hat gesagt, wenn es qualmt, Fenster auf. | Хозяин сказал: пойдёт дым, откройте окно. | I was told if it smokes, open a window.
Ich fahre sonst Bus. | Сам[/а] я на автобусе езжу. | I normally take the bus.
Oh, hier war ich noch nie. | О, а где это мы? | Oh, I’ve never been here before.
Darf man da reinfahren? Ach, wir sind schon drin. | Сюда точно можно? А, уже поздно. | Are we allowed in there? Oh. We’re in.
Ich bekomme fünfzig Euro dafür, dass ich hier sitze. | Мне платят полтинник, чтобы я тут сидел[/а]. Хорошая работа. | I get fifty euros for sitting here.
#nein
Da wird er sauer. | Хозяин меня за это убьёт. | Oh, they won’t like that.
Das darf ich nicht, steht auf dem Zettel. | Нельзя, вот тут написано: «не соглашаться». | I’m not allowed to. It says so on my note.
#ja
Ich glaube, das ist okay. Er geht ja nicht ran. | Ну давайте. Он же всё равно не берёт трубку. | I think that’s okay. Nobody’s picking up anyway.
#tschau
Ich sag ihm, Sie waren nett. | Скажу, что вы были вежливые. | I’ll tell them you were nice.
#letzt
Auf dem Zettel steht: bei der Frage lachen. Haha. | Тут написано: «спросят последнюю цену, смейся». Ха. Ха. Ха. | The note says: if they ask that, laugh. Haha.`);
  art('schwoerer', `Verschwörung | теория заговора | conspiracy`, { f: 1, h: 0.7, nl: 0.15, ged: 3, alt: [30, 68], hut: 'alu' }, `
#gr
Handy aus. Der Bordstein hört mit. | Телефон в карман. Нет, в чужой карман. | Phone off. The kerb is listening.
Sind Sie allein? Hat Sie eine Taube verfolgt? | С вами никого? А голубь за вами не летел? | Are you alone? Did a pigeon follow you?
Reden Sie leise, der Wagen hat ein {ding}. | Тише. Внутри {ding}. | Keep your voice down, this car has a {ding}.
#pr
Das wollen {wer} nicht, dass Sie es wissen: | Вам этого знать не положено, так решили {wer}: | {wer} don’t want you to know this:
Schreiben Sie das nicht auf. | Запомните и забудьте. | Don’t write this down.
Offiziell oder die Wahrheit? | Вам как по телевизору или как на самом деле? | The official version, or the truth?
#fa
Sehen Sie die Laterne? Eben hat sie geblinzelt. | Вон тот фонарь. Он на вас посмотрел. | See that street light? It just blinked.
{wer} steuern die Ampeln. Rot heißt: sie haben uns erkannt. | Светофорами управляют {wer}. Красный значит, что нас заметили. | {wer} control the lights. Red means they’ve recognised us.
Das Navi habe ich in Brot eingewickelt. | Навигатор завёрнут в фольгу. И в лаваш, чтобы не догадались. | I’ve wrapped the satnav in bread.
Fahren Sie nie zweimal rechts. Drei Mal ist in Ordnung. | Направо два раза подряд нельзя. Три можно. | Never turn right twice. Three times is fine.
Kreisverkehre sind Antennen. Denken Sie nach. | Кольцевой перекрёсток сверху видели? Вот. Это антенна. | Roundabouts are aerials. Think about it.
Im Reifen ist gar keine Luft. Das glauben alle. | В шинах, говорят, воздух. Кто говорит? То-то. | There’s no air in tyres. People just believe that.
#nein
Diese Zahl haben Ihnen {wer} eingeredet. | Эту цифру вам подсказали {wer}. | {wer} put that number in your head.
Das Angebot wurde manipuliert. Ich spüre es. | Вы хотели назвать другую сумму. Вам помешали. | That offer has been tampered with. I can feel it.
#ja
Nur bar. Scheine unter 2004, die sind noch sauber. | Наличными. И чтобы купюры были старые, с хорошими глазами. | Cash only. Notes from before 2004, those are still clean.
#tschau
Wir haben uns nie gesehen. | Меня здесь не было. Вас тоже. | We’ve never met.
#letzt
Letzter Preis? Es gibt keine Zahlen. Die sind erfunden. | Последняя цифра? Цифры придумали, чтобы нас считать. | Lowest price? There are no numbers. They made them up.
#_ding
Mikrofon im Zigarettenanzünder | микрофон в прикуривателе | microphone in the cigarette lighter
Auge im Lüftungsgitter | глаз за решёткой обдува | eye in the air vent
zweites Kennzeichen, das nur nachts da ist | второй номер, он проступает ночью | second number plate that only shows at night
Sender in der Fußmatte | передатчик под ковриком | transmitter in the floor mat
#_wer
die Leute von der Radkappen-Lobby | владельцы колпаков | the hubcap lobby
die Tauben | голуби | the pigeons
die von der Wetterstation | синоптики | the weather station people
die Teppichhersteller | продавцы ковров | the carpet makers
die Leute mit den Klemmbrettern | люди с планшетками | the people with clipboards
die Schwäne | лебеди | the swans`);
  art('eso', `esoterisch | эзотерика | esoteric`, { f: 1, h: 0.75, nl: 0.2, ged: 4, alt: [28, 65], hut: 'band' }, `
#gr
Atmen Sie erst einmal aus. Der Wagen spürt Ihre Hektik. | Сначала выдохните. Она не любит резких. | Breathe out first. The car can feel you rushing.
Ich habe Ihre Ankunft gependelt. Sie sind etwas eckig. | Маятник ещё вчера сказал, что вы придёте. И что опоздаете. | I asked my pendulum about you. You’re a bit square.
Treten Sie nicht in den Salzkreis. | Соль на асфальте не топчите, это защита. | Don’t step into the salt circle.
#pr
Die Karten sagen {karte}, und das heißt: | Выпала карта «{karte}». Значит: | The cards say {karte}, and that means:
Ich frage kurz den {stein}. | Сейчас спросим {stein}. | Let me just ask the {stein}.
Im früheren Leben war er ein {tier}, aber: | В прошлой жизни она была {tier}, но: | In a past life it was a {tier}, but:
#fa
Dieses Klopfen ist sein Herzchakra. | Стучит? Это у неё открывается сердце. | That knocking is its heart chakra.
Bitte nicht hupen, das zerreißt die Aura. | Не сигнальте, вы поцарапаете ауру. | Please don’t honk, it tears the aura.
Hinten links sitzt ein Geist. Er ist angeschnallt. | Сзади слева сидит дух. Пристегнулся, молодец. | There’s a ghost in the back left. It’s wearing its belt.
Bei Neumond öffnet sich der Kofferraum für Botschaften. | В новолуние багажник открывается сам. Оттуда шепчут. | At new moon the boot opens for messages.
Der {stein} im Handschuhfach ersetzt den Ölwechsel. | Лежит в бардачке {stein}, и масло вечное. | The {stein} in the glovebox replaces the oil change.
Spüren Sie, wie er sich an Sie erinnert? | Вздрогнули? Это она вас узнала. | Can you feel it remembering you?
#nein
Die Zahl hat keine gute Schwingung. | У этого числа тяжёлая энергия. | That number has bad vibrations.
Mein Bauch sagt nein. Mein Knie auch. | Сердце говорит «нет». И левое колено тоже. | My gut says no. So does my knee.
#ja
Das Universum nickt. Ich auch. | Вселенная согласна. А я что, против Вселенной? | The universe is nodding. So am I.
#tschau
Streicheln Sie ihn dienstags. | Гладьте её по вторникам. По капоту. | Stroke it on Tuesdays.
#letzt
Nichts ist jemals das Letzte. Alles kehrt wieder. | Последнего не бывает. Всё идёт по кругу, даже цена. | Nothing is ever the lowest. Everything comes back.
#_karte
der Turm mit Anhängerkupplung | Башня с фаркопом | the Tower with a tow bar
die Königin der Schrauben | Королева гаечных ключей | the Queen of Screws
drei Kelche und ein Kolben | Три кубка и поршень | three cups and a piston
der umgedrehte Wagenheber | Перевёрнутый домкрат | the jack, reversed
#_stein
Rosenquarz | розовый кварц | rose quartz
Bernstein | янтарь | amber
Mondstein | лунный камень | moonstone
Bergkristall | горный хрусталь | rock crystal
#_tier
Dachs | барсуком | badger
Delfin | дельфином | dolphin
Hirsch | оленем | stag
Maulwurf | кротом | mole`);
  art('tuner', `Tuning | тюнер | tuning`, { f: 1, h: 0.4, nl: 0.12, ged: 3, alt: [19, 36], hut: 'cap' }, `
#gr
Digga, hör erst mal. HÖR. Okay, er ist aus, aber stell dir vor. | Слышь, как она рычит? Она заглушена, но ты представь! | Mate, listen first. LISTEN. Okay, it’s off, but imagine it.
Der Aufkleber bringt {ps} PS. Eingetragen ist er nicht, der Aufkleber. | Наклейка плюс {ps} сил. Проверено на глаз. | That sticker’s good for {ps} horsepower. It’s not in the papers, the sticker.
Nicht anfassen, der Spoiler trocknet noch. | Спойлер не трогай, клей ещё сохнет! | Don’t touch, the spoiler’s still wet.
#pr
Alter, | Короче, | Mate,
Kein Witz: | Без обмана: | No joke:
Das hat der Kollege in der Garage gemacht, der ist Bäcker, aber: | Делал пацан в гараже, он вообще пекарь, но руки золотые: | My mate did that in his garage. He’s a baker, but:
#fa
Gib ihm! Also bis dreißig. | Топи! Тут тридцать, но топи до тридцати! | Give it some! Up to thirty, I mean.
Merkst du, wie tief der ist? Das war ein Bordstein. | Чуешь, какая низкая? Это мы пороги оставили на лежачем. | Feel how low it is? That was a kerb.
Ich hab die Luft im Reifen gegen schnellere getauscht. | Воздух в шинах гоночный. Из компрессора друга. | I swapped the air in the tyres for faster air.
Das Ruckeln ist Launch Control. | Не дёргается она, это старт такой, спортивный. | That stutter is launch control.
An der Ampel guckt der im Kombi. Der hat Angst. | Мужик в универсале заметил? Уважает. | The guy in the estate’s looking. He’s scared.
Bass kommt noch rein. Dafür musste das Reserverad raus. Und der Airbag. | Сюда встанет сабвуфер. Запаску выкинул[/а], подушку выкинул[/а], место есть. | Bass is still to come. The spare wheel had to go for it. And the airbag.
#nein
Bro, allein die Ventilkappen haben mehr gekostet. | Да одни колпачки на ниппелях дороже! | Bro, the valve caps alone cost more than that.
Für das Geld kannst du dir ein Lenkrad malen. | За такие деньги нарисую тебе руль. Маркером. | For that you can draw yourself a steering wheel.
#ja
Okay, weil du Ahnung hast. Oder so aussiehst. | Лады, вижу, наш человек! | Okay, because you know your stuff. Or look like it.
#tschau
Niemals Waschanlage, sonst fliegt die Front weg! | На мойку не гони, бампер уплывёт! | Never go in a car wash, the front flies off!
#letzt
Letzte Preis? Letzte Runde, Bruder! | Последняя? Ты сейчас мой выхлоп рассмешил! | My lowest? The car’s lowest, bro!
#_ps
zwölf | двенадцать | twelve
sieben | семь | seven
gefühlt neunzig | девяносто | what feels like ninety
exakt 3,5 | ровно 3,5 | exactly 3.5`);
  art('philosoph', `philosophisch | философ | philosophical`, { f: 1, h: 0.8, nl: 0.18, ged: 5, alt: [40, 75] }, `
#gr
Sie suchen ein Auto. Aber sucht das Auto auch Sie? | Вы ищете машину. Или машина ищет вас? | You are looking for a car. But is the car looking for you?
Was heißt schon Ankommen? Guten Tag. | Вы пришли. Но до конца ли? | What does it even mean to arrive? Good afternoon.
Ist er weiß, oder sehen wir ihn nur so? | Белая ли она? Или мы просто договорились? | Is it white, or do we merely see it that way?
#pr
Zunächst müssen wir klären, was Wahrheit ist. Dann: | Правда у каждого своя. Моя такая: | First we need to settle what truth is. Then:
Die Frage enthält ihre Antwort bereits. | Кто спросил, тот уже знает. | Your question already contains the answer.
Schopenhauer hätte geschwiegen. Ich nicht: | Сократ бы промолчал. Я не Сократ: | Schopenhauer would have kept quiet. I won’t:
#fa
Wir fahren nicht. Die Stadt bewegt sich unter uns weg. | Мы стоим. Это город проезжает мимо. | We are not moving. The city is sliding away beneath us.
Eine rote Ampel ist eine Einladung zum Denken. | Красный. Есть время подумать, зачем мы едем. | A red light is an invitation to think.
Ist eine Kupplung, die rutscht, nicht einfach frei? | Сцепление пробуксовывает. А кто из нас нет? | A clutch that slips. Isn’t it simply free?
Links oder rechts. Und das nennen sie Freiheit. | Налево или направо… И это называют выбором. | Left or right. And they call that freedom.
Der Auspuff gibt zurück, was wir der Welt genommen haben. | Мы сжигаем то, что росло миллионы лет. Ради булочной. | The exhaust gives back what we took from the world.
Jeder Kratzer ist ein Komma im Satz des Lebens. | Царапина это память. Просто снаружи. | Every scratch is a comma in the sentence of life.
#nein
Weniger ist mehr, aber nicht in diesem Fall. | Меньше иногда больше. Сегодня нет. | Less is more. Not in this case, though.
Ihr Angebot existiert, doch es hat kein Wesen. | Ваше предложение существует. Но как-то неуверенно. | Your offer exists, but it has no essence.
#ja
Besitz ist Ballast. Nehmen Sie ihn. | Вещи владеют нами. Освободите меня. | Possessions are ballast. Please, take it.
#tschau
Vergessen Sie nicht: Auch der Tank ist nur halb leer. | Помните: бак наполовину пуст ровно настолько, насколько полон. | Do not forget: the tank, too, is only half empty.
#letzt
Gibt es ein Letztes, ohne dass es ein Erstes gab? | Чтобы назвать последнюю, надо знать, что время кончится. | Can there be a lowest if there never was a highest?`);
  art('zeit', `Zeitreise | путешественник во времени | time traveller`, { f: 1, h: 0.72, nl: 0.22, ged: 3, alt: [33, 71], hut: 'brille' }, `
#gr
Da sind Sie ja wieder! Ach nein, das kommt erst noch. | Опять вы! Ах да, для вас это впервые. | There you are again! Oh no, that’s still to come.
Welches Jahr haben wir? Gut. Dann ist er noch ganz. | Какой сейчас год? Фух, значит, крыло ещё целое. | What year is it? Good. Then it’s still in one piece.
Wir kennen uns aus dem Jahr {jahr}. Sie hatten einen Bart. | Мы же виделись, в {jahr}! Борода вам шла. | We know each other from {jahr}. You had a beard.
#pr
In drei Jahren werden Sie über die Frage lachen. | Через три года вы сами будете над этим смеяться. | In three years you’ll laugh about that question.
Damals, also morgen: | Это случилось давно. На следующей неделе. | Back then, tomorrow I mean:
Ich darf nicht alles verraten, aber: | Всего не скажу, а то вы не родитесь. Но: | I’m not allowed to tell you everything, but:
#fa
Hier steht {jahr} ein Denkmal für Rührei. | В {jahr} на этом месте поставят памятник глазунье. | In {jahr} there’s a monument to scrambled eggs right here.
Achtung, gleich kommt ein blauer Kombi. Oder das war gestern. | Сейчас выедет синий универсал. Или это было в прошлый раз? | Watch out, a blue estate’s coming. Or was that yesterday?
Bei 88 passiert übrigens nichts. Ich hab's versucht. | Восемьдесят восемь миль не помогают. Пробовал[/а]. | Nothing happens at 88, by the way. I’ve tried.
Der Kilometerstand kann bei mir auch kleiner werden, aber ehrlich, ich bin nur rückwärts gereist. | Пробег убывает, это нормально. Я на ней назад ездил[/а]. | My mileage can go down as well, but honestly, I only travelled backwards.
In der Zukunft fahren alle Traktor. Es ist sehr schön. | В будущем все на тракторах. Тихо, красиво. | In the future everybody drives a tractor. It’s lovely.
Drehen Sie das Radio nicht auf 104,3. Da bin ich dran. | Не включайте 104,3. Там говорю я, и я в плохом настроении. | Don’t tune the radio to 104.3. That’s me on there.
#nein
Dieses Angebot lehne ich schon seit {jahr} ab. | Вы мне это уже предлагали, в {jahr}. Я и тогда отказал[ся/ась]. | I’ve been turning that offer down since {jahr}.
Sie zahlen am Ende mehr. Ich war dabei. | Заплатите больше, я видел[/а]. | You end up paying more. I was there.
#ja
Genau, so war es. Steht in meinem Tagebuch von morgen. | Да, точно, так и было! Завтра запишу. | Exactly, that’s how it went. It’s in tomorrow’s diary.
#tschau
Bis vorgestern! | До позавчера! | See you the day before yesterday!
#letzt
Den letzten Preis gibt es erst {jahr}. | Последнюю назовут в {jahr}. Подождёте? | The lowest price doesn’t come out until {jahr}.
#_jahr
2041 | 2041 | 2041
2077 | 2077 | 2077
1893 | 1893 | 1893
2112 | 2112 | 2112`);
  art('tierwahl', `das Tier entscheidet | решает животное | the pet decides`, { f: 1, h: 0.85, nl: 0.16, ged: 3, alt: [26, 78], tier: 1 }, `
#gr
Das ist {name}. {name} entscheidet, ich unterschreibe nur. | Знакомьтесь, {name}. Главный тут не я. | This is {name}. {name} decides, I only sign.
Bitte erst die Hand hinhalten. Zum Schnuppern. Nicht mir. | Протяните ладонь. Нет, не мне. | Hold out your hand first. To be sniffed. Not by me.
{name} mag Sie. Das ist selten, letzte Woche gab es Bisse. | Кажется, {name} не против. Прошлого покупателя мы бинтовали. | {name} likes you. That’s rare, last week there was biting.
#pr
{name} hat gerade geblinzelt, das heißt ja. Also: | {name} моргает. Значит, можно говорить: | {name} just blinked, that means yes. So:
Schau mich nicht so an, {name}, ich sage es ja. | {name}, не сверкай глазами, я всё скажу. | Don’t look at me like that, {name}, I’m telling them.
Dazu möchte {name} sich nicht äußern, ich aber: | {name} воздержится, а я отвечу: | {name} has no comment on that. I do:
#fa
{name} sitzt sonst am Steuer. Also auf dem Lenkrad. | Обычно за рулём {name}. То есть на руле. | {name} normally sits at the wheel. On it, to be exact.
Nicht so scharf bremsen, {name} hat gerade gegessen. | Тормозите мягче, {name} только что из-за стола. | Not so hard on the brakes, {name} has just eaten.
Riechen Sie das? {name} auch nicht mehr. | Запах? Это {name}. Откройте окно. | Smell that? {name} can’t any more either.
Hier wohnt der Pudel, mit dem {name} Streit hat. | На этой улице живёт пудель. {name} всё помнит. | That’s where the poodle lives. {name} and the poodle don’t speak.
Wenn {name} schnurrt, ist die Spur richtig eingestellt. | {name} мурлычет, значит, развал в порядке. | When {name} purrs, the alignment is right.
{name} hat den Führerschein Klasse B. Behauptet {name}. | {name} утверждает, что права есть. Я не спорю. | {name} has a driving licence. Says {name}.
#nein
{name} dreht sich weg. Tut mir leid. | {name} смотрит в стену. Это отказ. | {name} has turned away. I’m sorry.
Bei dem Preis stellt {name} die Haare auf. | {name} шипит. Цена не понравилась. | At that price {name}’s fur stands on end.
#ja
{name} nickt. Glückwunsch, das passiert nie. | {name} кивает! Запишите дату, такого ещё не было. | {name} is nodding. Congratulations, that never happens.
#tschau
{name} kommt einmal im Monat zur Kontrolle. | {name} будет приезжать с проверкой. Раз в месяц, без звонка. | {name} will come by once a month to check.
#letzt
{name} versteht nur ganze Sätze. | {name} слова «последняя» не знает. Есть слово «корм». | {name} only understands full sentences.
#_name
Herr Schröder | господин Шрёдер | Mister Schröder
Mayonnaise | Майонез | Mayonnaise
Frau Doktor | фрау Доктор | Frau Doktor
Kardinal | Кардинал | Cardinal
Zündkerze | Свеча | Spark Plug
Gulasch | Гуляш | Goulash
Admiral | Адмирал | Admiral
Brezel | Брецель | Pretzel`);
  art('prepper', `Prepper | готовится к концу света | prepper`, { f: 1, h: 0.8, nl: 0.14, ged: 3, alt: [32, 66], hut: 'helm' }, `
#gr
Parole? Egal. Schnell rein, bevor das Wetter kippt. | Пароль? Ладно, заходите, пока небо чистое. | Password? Never mind. Get in, before the weather turns.
Der Wagen hat Vorräte für {tage}. Die Bohnen bleiben meine. | В багажнике еды на {tage}. Фасоль поедет со мной. | There’s food for {tage} in this car. The beans stay mine.
Sie sind nicht aus dem Bunker, das sehe ich an der Haut. | Загар у вас. Значит, вы сверху. | You’re not from the bunker. I can tell by your skin.
#pr
Im Ernstfall zählt nur eins: | Когда всё рухнет, важно будет вот что: | When it happens, only one thing counts:
Steht im Notfallplan, Blatt neun: | Инструкция, лист девять: | It’s in the emergency plan, sheet nine:
Wenn alles vorbei ist, fragt das keiner mehr, aber: | Потом уже не спросят, но: | Once it’s all over nobody will ask, but:
#fa
Merken Sie sich die Fluchtwege. Links Bäcker, rechts Baumarkt. | Запоминайте: слева хлеб, справа доски и гвозди. | Remember the escape routes. Left, the baker. Right, the DIY store.
Unter Ihrem Sitz sind {tage} Linseneintopf. | Под вами чечевичный суп. На {tage}. | Under your seat there’s lentil stew for {tage}.
Die Kurve kann man auch ohne Räder nehmen. Geübt. | Этот поворот проходится и без колёс. Мы тренировались. | You can take that bend without wheels. I’ve practised.
Tunnel meide ich. Man weiß nie, was herauskommt. | В туннель не поеду. Мало ли кто там. | I avoid tunnels. You never know what comes out.
Zählen Sie die Enten. Fehlt eine, wird es ernst. | Считайте уток. Не хватит одной, глушим мотор. | Count the ducks. If one’s missing, it’s serious.
Nachts parke ich ihn quer, wegen der Druckwelle. | Ночью ставлю её бортом к дороге. От взрывной волны. | At night I park it sideways. Because of the blast.
#nein
Dafür tausche ich nicht mal eine Dose Pfirsiche. | За столько не отдам и банку персиков. | I wouldn’t swap a tin of peaches for that.
Nach dem Zusammenbruch ist er das Zehnfache wert. | Подождите до катастрофы, вот тогда поговорим о цене. | After the collapse it’s worth ten times as much.
#ja
Gut. Aber ich nehme auch Konserven. | Идёт. Тушёнкой тоже принимаю. | Good. I take tins as well, though.
#tschau
Wasser, Decke, Kurbelradio. Immer im Kofferraum! | Вода, плед, радио с ручкой. Каждый день! | Water, blanket, wind-up radio. Always in the boot!
#letzt
Am letzten Tag zählt kein Preis. | Наступит последний день, и цены отменят. | On the last day no price matters.
#_tage
vierzig Tage | сорок дней | forty days
neun Wochen | девять недель | nine weeks
zwei Winter | две зимы | two winters
genau ein Wochenende | одни выходные | exactly one weekend`);
  art('dichter', `reimt | говорит стихами | speaks in rhyme`, { f: 1, h: 0.78, nl: 0.2, ged: 4, alt: [24, 70], hut: 'barett' }, `
#gr
Willkommen hier am Straßenrand, der Schlüssel liegt in meiner Hand. | Стою у края мостовой, и ключ от счастья здесь, со мной. | Come in, my friend, the gate’s ajar, and there she stands, my lovely car.
Tritt näher, Freund, und fürcht dich nicht, der Wagen hat noch Rückenlicht. | Не бойтесь, подходите ближе: она светлее, чем в Париже. | Step up, step up, don’t be afraid, this car was very nearly well made.
Er ist nicht jung, er ist nicht neu, doch blieb er mir im Regen treu. | Пусть не из первых рук она, зато как песня, хоть одна. | She isn’t young, she isn’t new, but in the rain she saw me through.
#pr
Du fragst mich viel, ich sag es dir, die Wahrheit steht wie Schaum auf Bier: | Вопрос услышан, вот ответ, в нём ни полслова лжи, о нет: | You ask a lot, I’ll tell you true, as true as skies are sometimes blue:
Ob Reim, ob Rost, ob Rückwärtsgang: | Скажу, как есть, скажу, как знаю: | In rhyme or rust, in first or third:
Kein Vers zu lang, kein Weg zu weit: | Не буду долго говорить: | No line too long, no road too far:
#fa
Der Motor singt, das Blech singt mit, der Auspuff klappert Schritt für Schritt. | Поёт мотор, звенит металл, а я полночи не дремал. | The engine sings, the panels hum, the exhaust pipe bangs along like a drum.
Die Ampel rot, das Herz ist weit, wir haben alle Zeit der Zeit. | Горит, горит нам красный свет, а нас нигде как будто нет. | The light is red, my heart is wide, there’s time for one more verse inside.
Ein Schlagloch kam, ein Schlagloch ging, mein Blinker ist ein zartes Ding. | Вот яма раз, вот яма два, моя кружится голова. | A pothole came, a pothole went, and now my poor old rim is bent.
Die Bremse quietscht, der Mond, er lacht, ich hab das nachts um drei erdacht. | Скрипят колодки при луне, и это нравится не мне. | The brakes, they squeal, the moon, it grins, that’s how a three o’clock poem begins.
Nach links, nach rechts, wohin auch immer, zu Hause wartet nur mein Zimmer. | Налево нам иль всё же прямо? Так говорила ваша мама. | Go left, go right, go where you may, there’s no one home for me today.
Ein Öltropf fällt, ein Dichter weint, die Sonne trotzdem weiter scheint. | На землю капля упала, и сердце чуть-чуть застучало. | A drop of oil, a poet’s tear, and still the sun is shining here.
#nein
Das Angebot, es ist zu klein, drum sag ich leise: leider nein. | Цена такая, милый друг, что валится перо из рук. | Your offer, friend, is far too small. I whisper no, and that is all.
Für dieses Geld, ich bitte sehr, bekommst du höchstens Wind vom Meer. | За столько я могу продать лишь ветер, да и тот не дать. | For that amount, I must insist, you’ll get the wind, a bit of mist.
#ja
Schlag ein, schlag ein, der Kauf ist dein! | Решили, хлопнем по рукам, и ключ я вам сейчас отдам! | Shake on it, do, she goes with you!
#tschau
Fahr wohl, fahr sacht, und gib gut acht. | Дорога скатертью легла, езжайте, все мои дела. | Drive well, drive slow, and off you go.
#letzt
Der letzte Preis, das letzte Wort, die gehen beide wieder fort. | «Последняя»… Какое слово! Сказать такое, как сурово! | The lowest price, the final word, are two things that I never heard.`);
  art('agent', `angeblich Geheimdienst | якобы бывший агент | claims to be ex-secret service`, { f: 1, h: 0.55, nl: 0.12, ged: 3, alt: [44, 72], hut: 'sonne' }, `
#gr
Der Adler ist gelandet. Sie sollten jetzt antworten. | Орёл сел. Ваша реплика. | The eagle has landed. This is where you answer.
Gehen Sie weiter. Nein, kommen Sie zurück. Unauffällig. | Идите мимо. Стойте. Вернитесь, как будто забыли зонт. | Keep walking. No, come back. Casually.
Ich heiße heute {deck}. | Для вас я сегодня {deck}. | Today my name is {deck}.
#pr
Das ist geschwärzt, aber: | За это сажают, но: | That’s been blacked out, but:
Darüber darf ich seit {ort} nicht sprechen. Also gut: | После операции «{ort}» я подписал[/а] бумагу. Ладно: | I haven’t been allowed to talk about that since {ort}. All right:
Falls Sie gefasst werden, wissen Sie das nicht von mir: | Спросят, от кого узнали, скажите: от мамы. | If they catch you, you didn’t hear this from me:
#fa
Der Hund da vorne arbeitet für uns. Oder für den Bäcker. | Та такса наша. Или булочника, мы не уверены. | That dog there works for us. Or for the baker.
In {ort} haben wir so einen im See versenkt. Er lief weiter. | Про операцию «{ort}» молчу. Но такая же машина уехала там по дну озера. | In {ort} we sank one like this in a lake. It kept running.
Drücken Sie nie den Heckscheibenheizer dreimal. | Обогрев стекла три раза не нажимайте. Просто не надо. | Never press the rear window heater three times.
Wir werden verfolgt. Seit 1987. | За нами хвост. С восемьдесят седьмого. | We’re being followed. Since 1987.
Ihr Fahrstil steht jetzt in einer Akte. | Как вы переключаете, уже записано. | Your driving is in a file now.
Blinken Sie zweimal für „Mission erfüllt“. | Моргните два раза. Пусть видят, что всё хорошо. | Flash twice for “mission accomplished”.
#nein
Die Zentrale lehnt ab. Die Zentrale bin ich. | Центр против. Я и есть центр. | Headquarters says no. I am headquarters.
Für die Summe habe ich nicht mal ein Alibi verkauft. | За столько я не продам и чужую биографию. | I haven’t sold so much as an alibi for that.
#ja
Übergabe genehmigt. Der Kugelschreiber zerstört sich gleich. | Передача состоялась. Ручку выбросьте, она тикает. | Handover approved. The pen will destroy itself.
#tschau
Diese Anzeige hat es nie gegeben. | Объявления не было. Машины не было. Дождь был. | This ad never existed.
#letzt
Diese Information kostet extra. | За это знание доплачивают. | That information costs extra.
#_deck
Herbert | Герберт | Herbert
Specht | Дятел | Woodpecker
Nummer Neun | Номер Девять | Number Nine
Frau Meier | фрау Майер | Mrs Meier
#_ort
Bad Salzuflen | Бад-Зальцуфлен | Bad Salzuflen
Wanne-Eickel | Ванне-Айкель | Wanne-Eickel
Buxtehude | Букстехуде | Buxtehude
Castrop-Rauxel | Кастроп-Рауксель | Castrop-Rauxel`);
  art('coach', `Motivation | мотивационный коуч | motivation`, { f: 1, h: 0.45, nl: 0.17, ged: 4, alt: [27, 50], hut: 'band' }, `
#gr
Stopp! Sag laut: Ich bin bereit für dieses Auto. | Стоп! Скажи громко: «Эта машина меня заслужила!» | Stop! Say it out loud: I am ready for this car.
Du kaufst keinen Gebrauchtwagen, du investierst in dein stärkstes Ich. | Ты покупаешь не машину. Ты покупаешь себя завтрашнего. | You’re not buying a used car, you’re investing in your strongest self.
High five! Noch mal, mit Gefühl. | Дай пять! Вяло. Ещё раз! | High five! Again, with feeling.
#pr
Probleme? Nenn sie Startrampen. | Не говори «проблема», говори «трамплин»! | Problems? Call them launch pads.
Spür in die Frage hinein. Und jetzt: | Вдохни этот вопрос. Выдохни. А теперь: | Feel your way into that question. And now:
Gewinner fragen das. Darum: | Так спрашивают чемпионы! Слушай: | Winners ask that. So:
#fa
Schneller! Im Kopf! Auf der Straße bitte fünfzig. | Быстрее! В голове! На дороге пятьдесят. | Faster! In your head! On the road, fifty please.
Rote Ampel? Das ist dein Moment. | Красный? Отлично, назови три цели на год! | Red light? This is your moment.
Wer bremst, glaubt nicht an sich. Jetzt bitte bremsen. | Кто тормозит, тот сомневается. Сейчас посомневайся, там автобус. | Braking means you don’t believe in yourself. Now please brake.
Das Klackern sind alte Glaubenssätze, die sich lösen. | Щёлкает? Это отваливаются твои страхи. | That clicking is old beliefs coming loose.
Ich stehe um vier auf. Danach lege ich mich wieder hin. | Я встаю в четыре утра! И ложусь обратно. | I get up at four. Then I go back to bed.
Schrei mal aus dem Fenster, was du willst! Ich fange an: PAPRIKA! | Крикни в окно свою мечту! Я первы[й/ая]: БЛИНЫ! | Shout what you want out of the window! I’ll start: PAPRIKA!
#nein
Das ist der Preis deiner Angst, nicht deines Traums. | Это цена твоего страха! | That’s the price of your fear, not of your dream.
Denk größer. Zehnmal größer. Oder nimm meinen Preis. | Умножай на десять! Ну, или заплати, сколько прошу. | Think bigger. Ten times bigger. Or take my price.
#ja
JA! Das ist Wachstum! Für dich, nicht für mich. | ДА! Вот это рост! Мой, в основном. | YES! That’s growth! For you, not for me.
#tschau
Der Kurs dazu kostet 499 Euro. Denk drüber nach. | Мой курс всего 499 евро. Ты уже почти готов! | The course that goes with it is 499 euros. Think about it.
#letzt
Wer nach dem Letzten fragt, wird Letzter. | Победители не спрашивают о последнем! | Ask for the lowest and that’s where you’ll stay.`);
  art('geizhals', `geizig | скряга | stingy`, { f: 1, h: 0.75, nl: 0.05, ged: 3, alt: [38, 82] }, `
#gr
Die Fußmatten kosten extra. Die Aussicht auch. | Коврики отдельно. И воздух в салоне мой. | The floor mats are extra. So is the view.
Nicht so oft die Tür auf und zu, das nutzt sich ab. | Дверью меньше хлопайте, петли не казённые. | Don’t keep opening that door, it wears out.
Schauen ist kostenlos. Noch. | Смотрите. Пять минут бесплатно. | Looking is free. For now.
#pr
Die Antwort gibt es ausnahmsweise umsonst: | Так и быть, даром: | This answer is free, as an exception:
Reden trocknet die Kehle aus. Kurz: | От болтовни в горле сохнет, а вода денег стоит. Коротко: | Talking dries out your throat. Briefly:
Zwanzig Cent für die Auskunft. Na gut: | Справка двадцать центов. Ладно, первая в подарок: | Information is twenty cents. Oh, all right:
#fa
Rollen lassen! ROLLEN! Das ist Sprit für vier Cent! | Накатом, накатом! Вы только что сожгли четыре цента! | Let it roll! ROLL! That’s four cents of petrol!
Licht aus, es ist erst dämmrig. | Фары погасите, ещё видно. | Lights off, it’s only dusk.
Der Regen wäscht umsonst. Fahren Sie langsam. | Дождь! Помедленнее, пусть помоет как следует. | Rain washes for free. Drive slowly.
Die Luft in den Reifen ist noch die erste. | Воздух в шинах ещё заводской, не разбазаривайте. | That’s still the original air in the tyres.
Rechts ist die Tankstelle zwei Cent billiger. Ich kenne alle. | Вон там бензин на два цента дешевле. Я все цены помню. | The station on the right is two cents cheaper. I know them all.
Hupen kostet Strom. | Не сигнальте, это же ток! | Honking costs electricity.
#nein
Dafür bekommen Sie das Lenkrad. Ohne Hupe. | За столько отдам руль. Сигнал выкрутил[/а]. | For that you get the steering wheel. No horn.
Jeder Cent hat eine Familie. | Каждый цент мне как родной. | Every cent has a family.
#ja
Ich werde heute Nacht nicht schlafen. Einverstanden. | Ночь не посплю. Забирайте. | I won’t sleep tonight. Agreed.
#tschau
Die halbe Tankfüllung stelle ich Ihnen nicht in Rechnung. Fast. | В баке половина. Это подарок. Запомните этот день. | I won’t charge you for the half tank of petrol. Almost.
#letzt
Zwei Cent runter. Das ist mein letztes Hemd. | Скину два цента. Последнее отдаю. | Two cents off. That’s the shirt off my back.`);
  art('influ', `filmt alles | всё снимает | films everything`, { f: 1, h: 0.5, nl: 0.15, ged: 3, alt: [18, 33], hut: 'kopfh' }, `
#gr
Hey Leute, da ist der Käufer! Sag was in die Kamera! | Всем привет, это снова мы, а вот и покупатель! Помаши! | Hey guys, here’s the buyer! Say something to the camera!
Kannst du noch mal ankommen? Der Ton war aus. | Зайди ещё раз, звук не писался! | Could you arrive again? The sound was off.
Kurz lächeln. Nein, echter. | Улыбнись! Не так. Так тоже не надо. | Smile for a second. No, more real.
#pr
Leute, er fragt das wirklich! | Вы это слышали?! Он реально спросил! | Guys, that was an actual question!
Das beantworte ich im zweiten Teil. Ach, okay: | Ответ в следующем выпуске. Ладно, сейчас: | I’ll answer that in part two. Oh, okay:
Kein Sponsoring, ehrlich: | Это не реклама: | Not sponsored, honestly:
#fa
Schreibt mal in die Kommentare, wie er schaltet. | Как он переключает? Пишите в комменты! | Tell me in the comments how you like the gear change.
Fahr noch mal durch die Pfütze, das Licht ist top. | Ещё раз через лужу, солнце бомба! | Drive through that puddle again, the light’s amazing.
{zahl} schauen zu. Meine Mutter ist zwei davon. | Нас смотрят {zahl}! Мама, привет! | {zahl} are watching. Two of them are my mum.
Dieses Klappern wird ein Trend. | Стук оставим, под него бит положу. | This rattle’s going to be a trend.
Mach mal Drama! Nein, nicht SO viel Drama! | Добавь драмы! Стой, это перебор! | Give me drama! No, not THAT much drama!
Der Rückspiegel ist nur für Selfies eingestellt. | Зеркало не крути, оно под моё лицо. | The mirror’s only set up for selfies.
#nein
Dislike. | Палец вниз. | Dislike.
Dafür verlinke ich dich nicht mal. | За такое я тебя в кадр не возьму. | I wouldn’t even tag you for that.
#ja
Deal! Und das machen wir noch mal in Zeitlupe. | Есть! Сделка! Теперь медленно и ещё раз! | Deal! And now once more in slow motion.
#tschau
Lass ein Abo da! Also bei mir, nicht beim Auto. | Подпишись, а то машина обидится! | Hit subscribe! To me, not to the car.
#letzt
Der Kommentar wird angepinnt. Zum Schämen. | Закреплю этот вопрос первым, пусть полюбуются. | That comment gets pinned. For shame.
#_zahl
elf Leute | одиннадцать человек | eleven people
vier Leute | четыре человека | four people
siebzehn Leute | семнадцать человек | seventeen people
drei Leute und ein Bot | трое и бот | three people and a bot`);
  art('ritter', `mittelalterlich | средневековый | medieval`, { f: 1, h: 0.82, nl: 0.15, ged: 4, alt: [29, 61], hut: 'krone' }, `
#gr
Seid gegrüßt, Wanderer! Das Ross steht gesattelt. | Здрав будь, путник! Скакун у ворот, копытом бьёт. | Hail, traveller! The steed stands saddled.
Wer naht meiner Einfahrt? Freund oder TÜV? | Кто идёт? Друг али техосмотр? | Who nears my driveway? Friend or inspector?
Legt die Waffen ab. Der Eiskratzer zählt auch. | Оружие сдай. И скребок тоже. | Lay down thine arms. The ice scraper counts.
#pr
Bei meiner Ehre, | Не лгу, клянусь щитом: | Upon mine honour,
Der Schmied zu {burg} sprach: | Кузнец из {burg} сказывал: | Thus spake the smith of {burg}:
Höret und staunet: | Слушай и дивись: | Hear ye, and marvel:
#fa
Sprengt voran! Doch achtet der Dreißigerzone. | Вперёд, галопом! Но тут тридцать, чти закон. | Ride forth! But mind the thirty zone.
Der Drache dort ist ein Linienbus. Lasst ihm Vortritt. | Змей огромный! А, это автобус. Уступи. | Yon dragon is a bus. Give it way.
Zu {burg} ritt ich dereinst mit fünfen und einer Kühlbox. | До {burg} впятером скакали, да с сумкой-холодильником. | Once I rode to {burg} with five men and a cool box.
Das Klappern sind die Hufe. | Стучит? То копыта. | That clatter is but the hooves.
Reicht mir den Met. Ach, das ist Scheibenklar. | Подай мёду! Тьфу, омывайка. | Pass me the mead. Ah. That is screenwash.
Ein Recke bremst nicht für Pfützen. Aber für Omas. | Рыцарь лужи не страшится. А бабушке уступит. | A knight brakes not for puddles. For grandmothers he does.
#nein
Dies Angebot beleidigt mein Wappen. | Сим предложением ты плюнул на мой герб. | This offer doth insult my coat of arms.
Eher verkaufe ich die Burg. Also die Garage. | Прежде продам я замок. С воротами на пульте. | Sooner would I sell the castle. The garage, I mean.
#ja
So sei es! Der Pakt gilt bis zum Jüngsten Tag oder zur nächsten HU. | Быть по сему! До Страшного суда иль до техосмотра. | So be it! The pact holds till Judgement Day, or the next inspection.
#tschau
Möge Eure Batterie niemals sinken! | Да не иссякнет твой аккумулятор! | May thy battery never fade!
#letzt
Der letzte Preis wird im Turnier entschieden. | О последней цене вопрошай на турнире. | The lowest price is settled by joust.
#_burg
Burg Schraubstein | Гаечного замка | Castle Benchvice
Rüsselsheim | Рюссельсхайма | Rüsselsheim
Feste Ölfels | крепости Поддон | Fort Oilrock
Schloss Auspuffhausen | замка Глушитель | Tailpipe Hall`);
  art('haendler', `Gewerbe | торговец | dealer`, { gew: 1, h: 0.62, nl: 0.1, ged: 3, alt: [30, 60] }, `
#gr
Tach. Umschauen kostet nix, anfassen auch nicht. | Заходите. За погляд денег не берём. | Hello. Looking costs nothing, neither does touching.
Alles geprüfte Ware. Der ist frisch reingekommen. | Все проверенные! Эту вот только с эвакуатора сняли. | All checked. That one’s only just come in.
Finanzierung? Inzahlungnahme? Kaffee? | Рассрочка? Обмен? Кофе из автомата? | Finance? Part exchange? Coffee?
#pr
Laut unserer Aufnahme: | Мы её смотрели, пишем так: | Our records say:
Steht alles auf dem Preisschild. Also: | На бумажке под стеклом всё есть. Но если надо: | It’s all on the price tag. So:
Der Kollege hat ihn angenommen, aber: | Это не я принимал, но: | My colleague took that one in, but:
#fa
Einmal um den Block, bitte, Tank ist auf Reserve. | Вокруг квартала и обратно, там на донышке. | Once round the block, please, it’s running on fumes.
Rote Kennzeichen kosten uns auch Geld. | Красные номера тоже не бесплатные, учтите. | Red plates cost us money too.
Der geht heute noch raus, da wette ich. | До вечера её не будет, вот увидите. | That one’s gone by tonight, I’d bet on it.
Gewährleistung gibt es ein Jahr, steht im Gesetz. Leider. | Год отвечаем, так закон велит. Не мы придумали. | You get a year’s warranty. It’s the law. Unfortunately.
Der Vorbesitzer war Arzt. Alle unsere Vorbesitzer waren Ärzte. | Прежний хозяин врач. У нас все хозяева врачи. | The last owner was a doctor. All our last owners were doctors.
Schön ziehen lassen, dann wieder links. | Дайте ей раздышаться и налево. | Give it a nice pull, then left again.
#nein
Da legen wir ja drauf. | Нам самим дороже досталась. | We’d be paying you to take it.
Da muss ich den Chef fragen. Der Chef sagt nein. | Спрошу у начальника. Начальник говорит нет. Начальник я. | I’d have to ask the boss. The boss says no.
#ja
Weil Montag ist. Machen wir. | Ладно, поймали настроение. По рукам. | Because it’s Monday. Done.
#tschau
Empfehlen Sie uns weiter! | Друзей приводите! | Tell your friends!
#letzt
Letzter Preis steht hinter der Scheibe. Vorletzter auch. | Последняя на стекле. Перечёркнутая тоже. | The lowest price is on the windscreen. So is the one before it.`);

  /* Gewerbliche Plätze: die einzigen, die mehrfach auftauchen */
  const PLATZ = [
    { id: 'markt', ort: 'handel', n: { de: 'Automarkt Mainbrück', ru: 'Automarkt Mainbrück', en: 'Automarkt Mainbrück' }, h: 0.85, auf: 1.2, kl: 'gut' },
    { id: 'ost', ort: 'platz2', n: { de: 'Gebrauchtwagen am Ostring', ru: 'Gebrauchtwagen am Ostring', en: 'Gebrauchtwagen am Ostring' }, h: 0.5, auf: 1.06, kl: 'mittel' },
    { id: 'hafen', ort: 'platz3', n: { de: 'Export-Kfz Osthafen', ru: 'Export-Kfz Osthafen', en: 'Export-Kfz Osthafen' }, h: 0.2, auf: 0.92, kl: 'kies' },
    { id: 'falken', ort: 'platz4', n: { de: 'Autohof Falken', ru: 'Autohof Falken', en: 'Autohof Falken' }, h: 0.62, auf: 1.02, kl: 'mittel' }];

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
  function zeile(p, l, x) { const A = ART[p.art], f = (s, q) => geschl(s.replace(/\{(\w+)\}/g, (_, k) => { const M = A['_' + k]; return M ? M[Math.floor(hash(p.s, k.charCodeAt(0) + k.length * 7) * M.length)][q] : x?.[k]?.[q] ?? x?.[k] ?? ''; }), p.w).replace(/(^|[.!?] )([a-zа-яäöü])/g, (m, a, b) => a + b.toUpperCase()); return { de: f(l.de, 'de'), ru: f(l.ru, 'ru'), en: f(l.en, 'en') }; }
  /** Zeile aus dem Vorrat des Charakters, n zählt weiter, damit sich nichts sofort wiederholt */
  function sag(p, was, n = 0) { const L = ART[p.art][was]; return L ? zeile(p, L[(Math.floor(hash(p.s, was.length * 31 + was.charCodeAt(0)) * L.length) + n) % L.length]) : null; }
  /** Wer duzt oder ihrzt, sagt kein „Sie“ */
  const ohneSie = (L) => L.filter((q) => !/\b(Sie|Ihnen|Ihre?[nrms]?)\b/.test(q.de) && !/(^|[^а-яё])(вы|вас|вам|вами|ваш[а-я]*|[а-яё]+[йиь]те(сь)?)(?![а-яё])/i.test(q.ru));
  const feld = (L) => (p, i) => { const l = L[i]; return { de: geschl(l.de, p.w), ru: geschl(l.ru, p.w), en: geschl(l.en, p.w) }; };
  /** Die eigene Person: Aussehen aus dem Spielstand (s.ich), sonst eine Vorgabe */
  const ICH = { w: 0, haut: '#eabf9f', haar: '#4a3223', hemd: '#3d74a8', lang: 0, bart: 0, brille: 0, glatze: 0, hut: '' };
  K.Ich = { VOR: ICH, FARBE: { haut: ['#f6d9c4', '#f3cfb3', '#eabf9f', '#d9a27c', '#b97f58', '#8f5d3d', '#5f3d28'], haar: ['#1a1a1d', '#2b1f18', '#4a3223', '#7a5230', '#b98a4a', '#e0c27a', '#8c3b1f', '#b9b9b6', '#2f6fb0', '#c2477f'], hemd: ['#3d74a8', '#1f3554', '#a13b3b', '#4f8757', '#c4571a', '#6d5a94', '#2a8080', '#22262c', '#d9d6cc', '#c2a549'] }, person: (s) => { const q = { ...ICH, ...(s?.ich || {}) }; return { i: 2, s: 40, w: q.w, art: 'nett', alter: 19, n: q.n || '', vn: '', mk: { haut: q.haut, haar: q.haar, hemd: q.hemd, kragen: '#22262c', lang: !!q.lang, bart: !!q.bart && !q.w, brille: !!q.brille, glatze: !!q.glatze && !q.w, hut: q.hut || '' } }; } };
  K.Leute = { person, haendler, sag, zeile, ohneSie, ART, PLATZ, FREAK, NORMAL, hash, beruf: (p) => (p.gew ? { de: 'Verkauf', ru: 'торговец', en: 'dealer' } : feld(BERUF)(p, p.beruf)), grund: (p) => (p.gew ? { de: 'Das ist unser Geschäft.', ru: 'Мы этим живём.', en: 'This is what we do for a living.' } : feld(GRUND)(p, p.grund)), marotte: (p, n = 0) => feld(MAROTTE)(p, n % 2 ? p.mar2 : p.mar), spruch: (p) => feld(SPRUCH)(p, p.spr), ALLE: { BERUF, GRUND, MAROTTE, SPRUCH } };
})(globalThis);
