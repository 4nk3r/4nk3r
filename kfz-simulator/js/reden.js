/* Mehr Worte für die Menschen aus leute.js: erste Antwort im Chat (da), Einladung (tm), Begrüßung (gr) und was sonst zu Charakteren gehört.
   Zeilen wie dort: deutsch | russisch. {wagen}, {kmst} und {bj} kommen aus dem Inserat. Welche Zeile dran ist, regelt rede() in markt.js: erst wenn alle dran waren, wiederholt sich eine. */
(function (G) {
  const K = G.KFZ, U = K.Leute, A = U.ART, Z = (s) => s.trim().split('\n').map((l) => { const [de, ru, en] = l.split('|').map((x) => x.trim()); return { de, ru, en }; });
  const teile = (T) => { const S = {}; let k = null; for (const l of T.trim().split('\n')) { const m = /^\s*#(\w+)\s*$/.exec(l); if (m) S[(k = m[1])] = ''; else S[k] += l + '\n'; } return Object.fromEntries(Object.entries(S).map(([q, v]) => [q, Z(v)])); };
  const mehr = (id, T) => { for (const [q, L] of Object.entries(teile(T))) (A[id][q] ||= []).push(...L); };

  mehr('rentner', `
#da
Sehr geehrte Damen und Herren, der Wagen ist noch verfügbar. Mit freundlichen Grüßen. | Здравствуйте. Автомобиль не продан. С уважением, владелец. | Dear Sir or Madam, the car is still available. Yours faithfully.
Jawohl. Er steht in der Garage, Stellplatz 4, Fahrtrichtung Ausgang. | Стоит в гараже, место четвёртое, носом на выход. | It is. Garage, bay four, facing the exit.
Ihre Nachricht habe ich um 14:07 Uhr erhalten. Ja, er ist noch da. | Ваше письмо пришло в 14:07. Отвечаю: да. | I received your message at 14:07. The answer is yes.
Er ist noch da. Bitte schreiben Sie in ganzen Sätzen, dann antworte ich auch so. | Да. И впредь, пожалуйста, с заглавной буквы. | Yes. Kindly write in full sentences and so will I.
Noch da. Mein Enkel hat mir gezeigt, wie man hier antwortet. | Есть. Внук показал, куда тут нажимать. | It is. My grandson showed me which button to press.
Verfügbar, ja. Ich habe bisher vier Interessenten abgelehnt, zwei wegen der Rechtschreibung. | Не продан. Четверым я отказал[/а]: двое не поздоровались, двое писали без запятых. | Available. I have refused four people so far, two of them over their spelling.
#tm
Donnerstag, 10 Uhr. Um 9:55 Uhr mache ich das Hoftor auf. | Четверг, десять утра. Ворота открою без пяти. | Thursday, ten o’clock. I open the gate at five to.
Kommen Sie gern. Bringen Sie Führerschein, Ausweis und Zeit mit. | Жду. С собой права, паспорт и терпение. | You may come. Bring your licence, your ID and some time.
Einverstanden. Bitte nicht zwischen zwölf und eins, da wird gegessen. | Можно. Кроме как с двенадцати до часа, я обедаю. | Agreed. Not between twelve and one, that is lunch.
Ich habe den Termin mit Bleistift eingetragen. Bei Ankunft wird er mit Tinte bestätigt. | Записал[/а] карандашом. Придёте, обведу ручкой. | I have pencilled you in. When you arrive I shall go over it in ink.
#gr
So, Sie sind das. Ich habe mir Ihre Nachricht ausgedruckt. | Вот вы, значит, какие. Ваше письмо у меня распечатано. | So this is you. I printed your message.
Da ist er, der {wagen}. Erstzulassung {bj}, seitdem steht er immer mit der Schnauze nach Osten. | {wagen}, {bj} год. Всю жизнь стоит носом на восток. | There it is, the {wagen}. First registered {bj}, and it has faced east ever since.
Guten Tag. Reifendruck heute früh gemessen, viermal, steht hier. | Добрый день. Давление в шинах мерил[/а] с утра. Четыре раза. | Good afternoon. Tyre pressures, taken this morning. Four times.
Bitte stellen Sie sich nicht auf den Rasen. So. Jetzt können wir. | По траве не ходить. Вот сюда можно. | Off the lawn, if you please. Thank you. Now we can begin.
Meine Frau hat Kaffee gemacht. Den gibt es aber erst nach dem Unterboden. | Кофе готов. Но сначала вы заглянете под машину. | There is coffee. After you have looked underneath.
{kmst} Kilometer. Ich kenne die meisten davon persönlich. | {kmst} километров. Могу рассказать про каждый. | {kmst} kilometres. I know most of them personally.
Den Lappen auf der Haube nehme ich selbst weg, vielen Dank. | Чехол сниму сам[/а], у вас руки с дороги. | I take the cover off myself, thank you very much.
#pr
Das steht in Spalte sechs. | У меня это в шестой колонке. | That is in column six.
Eine berechtigte Frage. | Правильный вопрос. | A fair question.
Ich setze dafür kurz die Lesebrille auf. | Минуту, очки. | Allow me to put my glasses on.
#letzt
Diese Frage überhöre ich. Einmal. | Я сделаю вид, что не слышал[/а]. | I did not hear that. Once.
Was letzte Preis, was letzte Grammatik. | Сначала говорят «здравствуйте». | One says good afternoon first.
Der Preis ist mit Schreibmaschine geschrieben. Da ändert man nichts mehr. | Цена напечатана на машинке. Стереть нечем. | The price was typed on a typewriter. It cannot be changed.
#nein
Dafür habe ich allein in Politur mehr ausgegeben. | Одна полироль обошлась дороже. | I have spent more than that on polish.
Ich habe 1968 schon einmal schlecht verkauft. Das passiert nicht wieder. | Я уже раз уступил[/а]. В шестьдесят восьмом. До сих пор жалею. | I sold something too cheaply in 1968. It will not happen twice.
#ja
Handschlag. Aber einen ordentlichen. | По рукам. Жмите крепче, не стесняйтесь. | We shake hands on it. Properly, please.
In Ordnung. Ich hole den Stempel. | Хорошо. Сейчас принесу печать. | Very well. I shall fetch the stamp.
#tschau
Und bitte warmfahren. Zehn Minuten. Ich höre das bis hierher. | Первые десять минут не газуйте. Я услышу. | Ten minutes gently until it is warm. I can hear you from here.
Auf Wiedersehen. Den Parkplatz lasse ich noch eine Woche frei, falls er zurückwill. | Её место в гараже неделю постоит пустым. Вдруг затоскует. | I shall keep its parking space free for a week. In case it wants to come home.
#fa
An dieser Kreuzung habe ich 1983 den Vorfahrtfehler eines Beamten dokumentiert. | На этом перекрёстке я в восемьдесят третьем записал[/а] номер одного чиновника. | At this junction, in 1983, I wrote down an official’s number plate.
Spiegel, Schulterblick, Blinker. In dieser Reihenfolge. | Зеркало, голову повернуть, поворотник. Именно так. | Mirror, shoulder, indicator. In that order.`);
  mehr('familie', `
#da
Ja noch da sorry tippe mit einer Hand | есть есть простите пишу одной рукой во второй ребёнок | yes still here sorry typing with one hand
Ist noch da! Antworte später genauer, hier brennen gerade die Fischstäbchen. | Есть! Перезвоню, у нас что-то горит. Кажется, ужин. | Still here! More later, the fish fingers are on fire.
hhhhhjk. Entschuldigung, das war der Kleine. Ja, noch zu haben. | ппппыыы. Это не я, это младший. Да, продаём. | hhhhhjk. Sorry, that was the little one. Yes, for sale.
Ja! Ist er noch! Können Sie heute? Morgen haben wir Laternenumzug. | Есть! Можете сегодня? Завтра к нам придут двенадцать детей. | Yes! Can you do today? Tomorrow I’ve got twelve children coming.
Noch da. Die Kindersitze sind schon draußen, die Krümel nicht. | Есть. Детские кресла вынули. Печенье ещё нет. | Still here. The child seats are out. The crumbs aren’t.
Ja, er steht noch in der Einfahrt, hinter dem Bobbycar. | Стоит у дома, за трёхколёсным великом. | It’s in the drive, behind the tricycle.
#tm
Zwischen Turnen und Zahnarzt, also 15:40 bis 15:52 Uhr. | Между танцами и зубным. С 15:40 до 15:52. | Between gym and the dentist. So 15:40 to 15:52.
Kommen Sie einfach, irgendwer ist immer zu Hause. Leider. | Приезжайте когда угодно, мы никуда не ходим. Уже годы. | Come whenever, somebody’s always home. Sadly.
Ja, bitte. Nicht klingeln, klopfen! Mittagsschlaf. | Приезжайте. Только не звоните в дверь! Скребитесь. | Do come. Don’t ring, knock! Nap time.
Passt. Wenn ein Kind aufmacht, lassen Sie sich nichts verkaufen. | Договорились. Откроет маленький продавец лимонада, денег ему не давайте. | Great. If a child opens the door, don’t let them sell you anything.
#gr
Sind Sie der Klavierlehrer? Ach, das Auto! Kommen Sie, kommen Sie. | Вы на пианино? А, на машину! Заходите. | Are you the piano teacher? Oh, the car! Come in, come in.
Achtung, Roller! So. Hallo. Da steht der {wagen}. | Самокат под ногами! Поздно. Здравствуйте. Это {wagen}. | Mind the scooter! Too late. Hello. That’s the {wagen}.
Ich habe ihn gesaugt. Fast überall. Unter den Sitz bitte nicht schauen. | Мы всё пропылесосили. Кроме того, куда вы сейчас посмотрите. | I’ve hoovered it. Nearly everywhere. Don’t look under the seat.
Oh gut, ein erwachsener Mensch. Reden Sie einfach, ich höre zu. | Взрослый человек! Поговорите со мной о чём-нибудь. | Oh good, a grown-up. Say something, anything.
Moment, ich habe hier noch einen Schuh. Nicht meiner. Guten Tag! | Здрасьте, подержите ботинок. Он не мой, но пусть будет. | Hang on, I’m holding a shoe. It isn’t mine. Hello!
Wir haben noch elf Minuten Fernsehen. Also elf Minuten Ruhe. | Мультик на одиннадцать минут. Время пошло. | There’s eleven minutes of cartoon left. So eleven minutes of peace.
Schnell, bevor die da drinnen merken, dass ich draußen bin. | Тише, они ещё не знают, что я на улице. | Quick, before they notice I’m outside.
#pr
Nein, es gibt jetzt kein Eis! Nicht Sie. | Нет, мороженое после супа! Извините, это не вам. | No, no ice cream now! Not you.
Sekunde, ich zähle nur durch. Drei. Alle da. | Секунду. Один, два… три. Все. Так вот: | One second, I’m counting. Three. All here.
Ich habe seit 2019 nicht geschlafen, aber: | Я не сплю шестой год, но попробую: | I haven’t slept since 2019, but:
#letzt
Zahlen kann ich gerade nicht, ich zähle Kinder. | Я сейчас считаю детей, не деньги. | I can’t do numbers right now, I’m counting children.
Haben Sie auch so kurze Sätze von Ihren Kindern gelernt? | Вы тоже разговариваете, как мой средний: только главное. | Did your kids teach you to talk like that?
Mama, wer ist das? Niemand, Schatz, der will nur handeln. | «Кто там?» Никто, зайка, тут торгуются. | Who’s that? Nobody, darling, just someone haggling.
#nein
Wissen Sie, was Winterschuhe kosten? Mal drei? | Трое детей. Умножьте ботинки на три. На зиму. | Do you know what winter shoes cost? Times three?
Nein, und ich habe das Neinsagen heute schon sehr geübt. | Нет. Я сегодня говорю «нет» с шести утра, у меня хорошо выходит. | No. I’ve been practising that word since six this morning.
#ja
Verkauft! Darf ich mich kurz hinsetzen? | Ваша! Можно я просто посижу минутку? | Sold! Can I sit down for a minute?
Gut. Unterschreiben Sie da, wo kein Buntstift ist. | Хорошо. Распишитесь вот тут, между жирафом и солнышком. | Fine. Sign where there’s no crayon.
#tschau
Tschüss! Falls es im Lüfter rasselt: Das ist eine Perle. | В печке иногда гремит. Это бусы. Мы искали. | Bye! If the heater rattles, that’s a bead. We’ve looked.
Winkt mal alle! Ja, ihr auch. Auch du, Leon. | Все помахали! Леон, рукой, а не котлетой. | Everybody wave! You too, Leon. With your hand.
#fa
Wir haben hier mal wegen einer Socke angehalten. Es war ein sehr langer Tag. | Здесь мы однажды искали носок. До темноты. | We once stopped here because of a sock. It was a very long day.
Darf ich das Lied anmachen? Nein, das andere. Ich kenne nur noch Kinderlieder. | Поставить музыку? Только учтите, у меня одни песни про ёжиков. | Shall I put some music on? I only know songs about hedgehogs now.`);
  mehr('student', `
#da
jo ist noch da | агась | yep still here
Yes, noch da. Also gestern Abend war er noch da. | Да, на месте. Вчера была точно. | Yeah. Well, it was last night.
Ey ja, sorry, hab gepennt. Ist noch zu haben. | ой да, прости, только встал[/а]. продаю | oh yeah sorry, was asleep. still for sale
Klar! Bist die erste Person, die schreibt. Also heute. | Есть! Ты сегодня первый. Правда, и время обеда. | Sure! You’re the first person to write. Today, I mean.
Steht noch da, wo der Tank leer war. | Стоит там, где бензин кончился. | It’s still where it ran out of petrol.
Ja, Mann. Meine WG will ihn als Schrank behalten, aber ich verkaufe. | Есть. Соседи по комнате предлагают сделать из неё шкаф, поторопись. | Yeah. My flatmates want to use it as a wardrobe, so hurry.
#tm
Komm rum, ich bin eh wach. Ab 14 Uhr. | Приезжай, я не сплю. Ну, часов с двух. | Come over, I’m awake anyway. From two in the afternoon.
Safe. Klingel geht nicht, einfach rufen. | Давай. Звонок сломан, ори под окном. | Cool. The bell’s broken, just shout.
Passt, ich hab nur Vorlesung, also passt es. | Подходит. У меня там лекция, значит, точно [свободен/свободна]. | Works for me. I’ve got a lecture, so I’m free.
Jo, komm vorbei. Wenn du Kaffee mitbringst, zeig ich dir auch den Kofferraum. | Жду. С тебя кофе, с меня открытый багажник. | Come round. Bring coffee and I’ll show you the boot.
#gr
Ah, du bist das! Dachte schon, der Vermieter. | А, это ты! А я испугал[ся/ась], что хозяйка за квартплатой. | Oh, it’s you! I thought it was the landlord.
Yo. Nicht erschrecken, der {wagen} sieht nur aus wie verlassen. | Не пугайся, {wagen} только с виду брошена. | Hey. Don’t worry, the {wagen} only looks abandoned.
Hi! Warte, ich räum kurz mein Bett aus dem Kofferraum. | О, привет! Щас, только спальник из багажника вытащу. | Hi! Wait, I’ll just get my bed out of the boot.
Servus. Ich hab extra den Pizzakarton rausgenommen. | Здорово. Коробку от пиццы я ради тебя выкинул[/а]. | Hello. I took the pizza box out specially.
Cool, dass du da bist. Hast du zufällig Starthilfekabel dabei? Nur so. | Супер, что ты здесь! А проводов прикурить у тебя нет? Ну, вдруг. | Great, you’re here. You don’t have jump leads on you? Just asking.
Na? {kmst} Kilometer, und ich war nur bei der Hälfte dabei. | {kmst} километров. Половину накатали мы, на море и обратно. | {kmst} kilometres, and I was only there for half of them.
Willkommen im Audimax. Setz dich, wo Platz ist. | Садись. Если найдёшь куда. | Take a seat. If you find one.
#pr
Puh. | Ой. | Phew.
Das kam in der Prüfung nicht dran. | Этого не проходили. | That wasn’t in the exam.
Ich google das kurz. Okay, kein Netz. | Щас гляну. А, интернета нет. Тогда так: | Let me google that. Okay, no signal.
#letzt
Bruder, das ist mein Mietanteil. | Друг, это моя еда за два месяца. | Mate, that’s my share of the rent.
Ich nehm auch Mensakarten. Mit Guthaben. | Беру ещё талонами в столовую. | I also take canteen cards. With money on.
Letzter Preis steht noch in Klärung mit meiner Bank. | Мне сначала с банком посоветоваться. Мы с ним в ссоре. | I’d have to talk to my bank first. We’re not on speaking terms.
#nein
Digger, davon kann ich nicht mal zwei Wochen Nudeln kaufen. | На это даже лапши не хватит. | That’s not even two weeks of noodles.
Nee, lass mal. Ich hab Bafög, aber auch Stolz. | Не, ну у меня же есть гордость. Стипендии нет, а гордость есть. | Nah. I’m broke, but I’ve got my pride.
#ja
Deal. Ich geh heute einkaufen. Mit Käse! | Есть! Сегодня ужин с сыром! | Deal. Tonight there’s cheese!
Passt. Hast du einen Stift? Ich hab nur einen Eyeliner. | Идёт. Ручка есть? У меня только маркер. | Okay. Got a pen? I’ve only got eyeliner.
#tschau
Hau rein. Und falls du meinen Studienausweis findest: her damit. | Найдёшь студенческий, скинь фотку. | See you. If you find my student card, I want it back.
Tschau, Dicker. Also er. Nicht du. | Прощай, старушка. Это я ей, не тебе. | Bye, old thing. The car, not you.
#fa
Hier rechts wohnt meine Ex. Bitte zügig. | Тут живёт моя бывшая. Газку, пожалуйста. | My ex lives here on the right. A bit faster, please.
Wenn er ausgeht, einfach rollen lassen und so tun, als wäre es Absicht. | Заглохнет, катись с умным видом. | If it stalls, let it roll and look like you meant it.`);
  mehr('sachlich', `
#da
Guten Tag, ja, das Fahrzeug ist verfügbar. Besichtigung nach Absprache. | Добрый день. Да, продаётся. Приезжайте, договоримся о времени. | Hello, yes, it’s available. Viewings by arrangement.
Ja. Zwei Anfragen, keine Reservierung. | Да. Спрашивали двое, задатка никто не внёс. | Yes. Two people have asked, nobody has reserved it.
Noch verfügbar. Preis und Zustand wie in der Anzeige. | Продаётся. Всё как в объявлении. | Available. Price and condition are as in the ad.
Hallo. Der {wagen} ist noch da, Unterlagen liegen bereit. | Здравствуйте. {wagen} на месте, документы собраны. | Hello. The {wagen} is here and the papers are ready.
Ja, ist er. Welche Angaben brauchen Sie noch? | Да. Что ещё рассказать? | It is. What else would you like to know?
Verfügbar. Ich antworte werktags innerhalb einer Stunde. | Да. В будни отвечаю за час. | Yes. On weekdays I answer within the hour.
#tm
Gern. Eine Hebebühne kann ich auf Wunsch organisieren. | Приезжайте. Если хотите, договорюсь насчёт подъёмника. | Fine. I can arrange a lift if you’d like one.
Termin bestätigt. Der Motor bleibt bis dahin kalt, damit Sie den Kaltstart hören. | Жду вас. Мотор заводить не буду, послушаете, как она с холода. | That’s settled. I’ll leave the engine cold so you can hear it start.
In Ordnung. Rechnen Sie mit 45 Minuten. | Хорошо. На всё уйдёт минут сорок пять. | All right. Allow about 45 minutes.
Passt mir. Die Adresse schicke ich Ihnen jetzt. | Подходит. Сейчас пришлю адрес. | Suits me. I’ll send you the address now.
#gr
Guten Tag, gut hergefunden? Der Wagen steht offen, sehen Sie sich in Ruhe um. | Нашли без труда? Машина открыта, смотрите. | Hello, did you find it all right? It’s open, have a look round.
Hallo. Zum Einstieg: Baujahr {bj}, {kmst} Kilometer, alles Weitere auf Nachfrage. | Здравствуйте. {bj} год, {kmst} километров. Остальное спрашивайте. | Hello. To begin with: built {bj}, {kmst} kilometres. Ask me for the rest.
Willkommen. Ich habe eine Taschenlampe für den Unterboden hingelegt. | Добрый день. Фонарик на сиденье, вниз лучше светить им. | Welcome. There’s a torch on the seat for the underside.
Da sind Sie. Erst kalt starten oder erst die Papiere? | Добрались, хорошо. С чего начнём: завести или бумаги? | There you are. Cold start first, or papers?
Guten Tag. Den Wagen habe ich nicht gewaschen, dann sehen Sie, wo es feucht ist. | Добрый день. Мыть нарочно не стал[/а], чтобы видно было, где сыро. | Hello. I haven’t washed it, so you can see where it’s damp.
Schön, dass Sie pünktlich sind. Dann beginnen wir vorn links und gehen einmal herum. | Вовремя, спасибо. Пойдём по кругу, от левой фары. | Good, you’re on time. Let’s start at the front left and go round once.
Hallo, ich halte mich zurück. Rufen Sie, wenn Sie etwas brauchen. | Здравствуйте. Стоять над душой не буду, зовите. | Hello, I’ll stay out of your way. Call me if you need me.
#pr
Soweit belegt: | По бумагам: | As far as I have it on paper:
Stand heute: | На сегодняшний день: | As of today:
Dazu habe ich eine Rechnung. | На это есть чек. | I have a bill for that.
#letzt
Verhandelt wird am Fahrzeug, nicht im Chat. | О цене поговорим, когда вы её увидите. | Let’s talk about the price when you’ve seen it.
Nennen Sie eine Zahl und einen Grund. | Назовите сумму и скажите, почему столько. | Give me a figure, and a reason.
Ein Richtwert steht in der Anzeige. Bitte dort beginnen. | Цифра в объявлении. От неё и пойдём. | The figure is in the ad. Let’s start from there.
#nein
Ihre Mängel sind im Preis schon enthalten. | Всё, что вы нашли, в цене уже есть. | The price already allows for what you found.
Da kommen wir nicht zusammen. Haben Sie ein zweites Argument? | Так не договоримся. Есть ещё доводы? | We won’t meet there. Is there another argument?
#ja
Akzeptiert. Den Vertrag habe ich vorbereitet. | Соглас[ен/на]. Договор вот. | Accepted. I have the contract here.
Gut, das ist für beide Seiten fair. | Хорошо. Так честно и вам, и мне. | Good, that’s fair on both of us.
#tschau
Alles Gute. Bei Fragen zur Historie erreichen Sie mich. | Всего доброго. Вспомните вопрос, звоните. | All the best. If you have questions about its history, call me.
Danke für das sachliche Gespräch. | Спасибо, приятно было иметь дело. | Thank you, it was a pleasure doing business.
#fa
Schalten Sie einmal vom dritten in den zweiten. Da kratzt es, wenn die Synchronringe verschlissen sind. | С третьей на вторую. Захрустит, значит, коробка устала. | Go from third to second. If it crunches, the synchros are worn.
Fahren Sie mit halb offenem Fenster an der Mauer entlang, dann hören Sie die Radlager. | Проедьте вдоль стены с открытым окном. Подшипники сразу слышно. | Drive along the wall with the window open. You’ll hear the wheel bearings.`);
  mehr('muffel', `
#da
Ja. | Да. | Yes.
Jo. | Ага. | Yep.
Steht. | Стоит. | It is.
Sonst wär die Anzeige weg. | Раз висит, значит, есть. | Ad’s still up, isn’t it?
Noch. | Пока. | Still.
Anscheinend. | Вроде. | Seems so.
#tm
Bin da. | Буду. | I’m in.
Klingeln. | Звоните. | Ring.
Kommen Sie halt. | Ну, езжайте. | Come, then.
Hof hinten. | Во двор. | Yard. Back.
#gr
Tür ist offen. | Открыто. | It’s open.
Sie also. | А. Вы. | You, then.
Der da. Nicht der andere. | Эта. Не та. | That one. Not the other one.
Tach. | Здрасьте. | Hello.
Regnet gleich. | Дождь будет. | Going to rain.
{wagen}. Wie im Text. | {wagen}. Вот. | {wagen}. Like I wrote.
Machen Sie mal. | Давайте. | Go on.
#pr
Joa. | Ну. | Well.
Weiß man nicht. Doch: | Как сказать. | Hard to say. But:
Fragen Sie den TÜV. | На техосмотре спросите. | Ask the inspector.
#letzt
Lesen können Sie? | Читали? | Can you read?
Nö. | Не. | Nope.
Steht da. | Написано же. | It’s written there.
#nein
Dann nicht. | Не надо так не надо. | Then don’t.
Zu wenig. | Мало. | Too little.
#ja
Von mir aus. | Можно. | Fine by me.
Is gut. | Добро. | All right.
#tschau
Tschüss. | Ну. | Bye.
Tor zumachen. | Ворота. | Shut the gate.
#m0
Nein. | Нет. | No.
Nix. | Ничего. | Nothing.
Alles gut. | Всё цело. | All good.
Wüsste nicht. | Не слыхал[/а]. | Not that I know.
#ml
Ja: | Есть: | Yes:
Das da: | Вот: | This:
#ma
Gucken Sie selbst. | Смотрите сами. | Look yourself.
Hm. | Хм. | Hm.
Weiß nicht. | Кто ж знает. | Dunno.
#mg
Nö. | Да нет. | Nope.
Passt schon. | Сойдёт. | It’ll do.
#mlug
Nix. | Ничего. | Nothing.
Alles neu. Fast. | Новое. Почти. | All new. Nearly.
#nach
So. | Вот. | There.
Reicht. | Хватит. | That’ll do.
Weiter. | Ещё? | Next.
#wieder
Wieder da. | Опять. | Back again.
Hm. Sie. | А. Вы. | Hm. You.
#noch
Ja. Immer noch. | Да. Стоит. | Yes. Still.
Ja doch. | Да, да. | Yes, yes.
#fahrt
Und? | Ну? | And?
Fährt. | Едет. | Runs.
#fa
Schlagloch. | Яма. | Pothole.
Ist halt ein Auto. | Машина. | It’s a car.`);
  mehr('nett', `
#da
Ja, er ist noch da! Wie schön, dass Sie schreiben. | Есть, есть! Как славно, что вы написали. | Yes, still here! How lovely of you to write.
Hallo! Er ist noch da und freut sich auf Besuch. | Здравствуйте! Она ещё с нами и любит гостей. | Hello! It’s here, and it likes visitors.
Noch zu haben, ja. Sind Sie auch so ein Autonarr? | Есть. А вы машины любите? По письму вижу, любите. | Still for sale. Are you mad about cars too?
Aber ja! Ich habe gerade noch mit ihm gesprochen. | Конечно! Мы с ней как раз завтракали. | Of course! We were just having a little chat, the car and I.
Ja, noch da. Ich will ihn nur an jemanden geben, der ihn mag. | Есть. Мне бы отдать её в хорошие руки, а не кому попало. | Yes, still here. I only want it to go to someone who’ll like it.
Er ist noch da. Entschuldigen Sie die späte Antwort, ich war im Garten. | Есть. Простите, что не сразу, я в огороде был[/а]. | It is. Sorry I’m late, I was in the garden.
#tm
Gern! Trinken Sie Kaffee oder Tee? | Приезжайте! Вам чай или кофе? | Do come! Tea or coffee?
Kommen Sie, wann Sie mögen. Ich bin da und der Hund auch. | Когда удобно, тогда и приезжайте. Мы с собакой всегда дома. | Come whenever you like. I’m in, and so is the dog.
Schön! Ich stelle Ihnen einen Parkplatz frei. | Чудесно! Я вам и место у ворот расчищу. | Wonderful! I’ll keep a space free for you.
Abgemacht. Ziehen Sie sich warm an, es zieht im Hof. | Жду. Оденьтесь теплее, у нас ветер. | It’s a date. Wrap up warm, it’s draughty in the yard.
#gr
Hallo, hallo! Haben Sie gut hergefunden? Hier steht das gute Stück. | Заходите, заходите! Дорога как? А вот и она. | Hello, hello! Did you find us all right? And here’s the dear old thing.
Ich habe ihm gesagt, dass heute jemand Nettes kommt. | Я ей с утра сказал[/а]: сегодня приедет хороший человек. | I told it somebody nice was coming today.
Kommen Sie, kommen Sie. Das Tor klemmt, das hat aber Charakter. | Ворота толкните посильнее, они с характером. | Come in, come in. That gate sticks, it’s got character.
Sie erinnern mich an jemanden. Egal, an jemanden Liebes. Guten Tag! | Вы мне кого-то напоминаете. Кого-то хорошего. | You remind me of someone. Someone nice. Hello!
Ach, da werde ich doch gleich ein bisschen wehmütig. Der {wagen} und ich, seit Jahren. | Ох. Столько лет вместе, {wagen} и я. Не обращайте внимания, сейчас пройдёт. | Oh dear, now I’m getting sentimental. All those years, the {wagen} and me.
Grüß Gott, oder wie man hier sagt. Fühlen Sie sich wie zu Hause. | Милости просим! Руки мыть вон там, пирог вон тут. | Make yourself at home. Hands wash there, cake’s there.
Setzen Sie sich erst mal rein. Er mag das. | Вы посидите в ней сначала. Просто посидите. | Just sit in it for a while first. It likes that.
#pr
Das hat mich noch niemand so freundlich gefragt. | Как вежливо вы спросили! | Nobody has ever asked me so nicely.
Also, unter uns: | Только между нами: | Well, between you and me:
Jetzt muss ich überlegen, warten Sie. | Дайте вспомнить. | Let me think, wait a moment.
#letzt
Ach je. Fragen Sie das auch beim Bäcker? | Ой. А в булочной вы тоже так? | Oh dear. Do you ask that at the baker’s too?
Kommen Sie erst einmal vorbei, dann finden wir eine schöne Zahl. | Приезжайте, а цифру мы вместе придумаем. | Come and see me first, then we’ll find a nice number.
So reden junge Leute heute, nicht wahr? | Это теперь так молодые говорят? | Is that how young people talk these days?
#nein
Das kann ich ihm nicht antun, er hört ja mit. | Тише вы, она же слышит. | I couldn’t do that to it. It’s listening.
Seien Sie mir nicht böse, aber nein. | Не обижайтесь, но нет. | Don’t be cross with me, but no.
#ja
Ja. Und Sie nehmen den Kuchen auch mit. | Берите. И пирог берите, я ещё испеку. | Yes. And you’re taking the cake with you.
Abgemacht! Darf ich Sie drücken? Nein? Auch gut. | По рукам! Обняться можно? Нет? Ну, в другой раз. | Done! May I give you a hug? No? That’s fine too.
#tschau
Gute Fahrt! Er steht nachts gern unter einem Baum. | На ночь ставьте её под дерево, она привыкла. | Drive safely! At night it likes to stand under a tree.
Passen Sie auf sich auf. Und auf ihn. Aber auf sich zuerst. | Берегите себя. Её тоже, но себя сначала. | Look after yourself. And the car. But yourself first.
#fa
Schauen Sie, der Kirschbaum! Den habe ich als Kind gepflanzt. Oder dieser da. | Вишня, видите? Я её [посадил/посадила]. А может, вон ту. | Look, the cherry tree! I planted that as a child. Or was it that one?
Nehmen Sie ruhig den längeren Weg. Es ist ja der letzte. | Давайте подлиннее, ладно? Мне с ней больше не ездить. | Take the long way, would you? It’s our last one.`);
  mehr('blender', `
#da
Mein Freund, noch ist er da. Noch! | Пока моя! Но дышите чаще, время уходит. | My friend, it’s still here. Still!
Ja, aber der Preis steigt stündlich. Kleiner Scherz. Oder? | Да, и с каждым часом дороже. Шучу. А может, и нет. | Yes, but the price goes up by the hour. Just joking. Or am I?
Für Sie immer. Sie haben Geschmack, das merke ich am Hallo. | Вам отвечу лично. По одному вашему «здравствуйте» видно вкус. | For you, always. You have taste, I could tell from your hello.
Er steht hier und glänzt. Ein {wagen}, wie ihn das Werk nie wieder hinbekommen hat. | Стоит и слепит прохожих. {wagen}, второй такой завод не осилил. | It stands here gleaming. A {wagen} the factory never managed to repeat.
Glückwunsch! Sie sind auf der Shortlist. | Поздравляю, вы прошли отбор. | Congratulations! You’ve made the shortlist.
Noch frei, aber zwei Sammler aus München rufen an. Einer davon weint. | Да, но из Мюнхена звонят двое, и один из них плачет. | Yes, but two collectors keep calling. One of them is crying.
#tm
Kommen Sie heute. Bringen Sie Bargeld und eine Sonnenbrille mit. | Сегодня. Берите наличные и тёмные очки. | Come today. Bring cash and sunglasses.
Der rote Teppich ist in der Reinigung, aber kommen Sie trotzdem. | Ковровая дорожка в чистке, но приезжайте. | The red carpet’s at the cleaner’s, but do come.
Für Sie räume ich meinen Kalender frei. Er war leer. | Ради вас сдвину все дела. Дел не было, но я сдвину. | For you I’ll clear my diary. It was empty.
VIP-Termin, nur Sie und die Legende. | Вы и она, больше никого. Закрытый показ. | A private viewing. Just you and the legend.
#gr
Stehen bleiben. Von genau dort sieht er am besten aus. | Стоп! Отсюда смотрите. Отсюда она ранит в самое сердце. | Stop! Right there. That’s where it looks best.
Da ist ja mein Lieblingskunde! Wie war der Name? | А вот и мой любимый покупатель! Как вас зовут? | There’s my favourite customer! What was the name again?
Riechen Sie das? Das ist nicht Frostschutz. Das ist Erfolg. | Чувствуете, чем пахнет? Нет, не антифриз. Успехом! | Smell that? That’s not antifreeze. That’s success.
Ein {wagen}! Andere haben Tapeten, ich habe das. | {wagen}! Люди вешают картины, а я паркую. | A {wagen}! Other people hang pictures. I park this.
Sie kommen spät. Vor einer Stunde war er noch teurer. | Опоздали. Час назад она была на тысячу скромнее. | You’re late. An hour ago it was a thousand cheaper.
Bitte nicht so laut, sonst hören uns die Nachbarn und bieten mit. | Тише. Соседи и так плохо спят от зависти. | Shh. The neighbours are listening, and they’ll bid against you.
{kmst} Kilometer, und jeder einzelne war First Class. | {kmst} километров, и все по ковровой дорожке. | {kmst} kilometres, every single one first class.
#pr
Ich bin froh, dass Sie das ansprechen: | Я ждал[/а], когда вы спросите: | I was hoping you’d ask that:
Ein Kenner, ich sehe schon. | Знаток! Не зря приехали. | Ah, a connoisseur.
Hand aufs Herz: | Клянусь её хромом: | Hand on heart:
#letzt
Bei Kunst fragt auch niemand nach dem letzten Preis. | В музее вы тоже так спрашиваете? | Nobody asks that in a museum.
Mein Freund, setzen Sie sich erst hin. | Дорогой мой, вам бы присесть. | My friend, sit down first.
Den nenne ich nur unter Tränen. | Скажу. Но сначала дайте платок. | I can only say that number in tears.
#nein
Dafür gebe ich Ihnen ein signiertes Foto. | За столько дам свою фотографию. С подписью. | For that you get a signed photo of me.
Haha! Sie sind gut. Und jetzt im Ernst. | Ха! Ещё, ещё, вы так хорошо шутите. | Haha! You’re funny. Now seriously.
#ja
Zugeschlagen! Morgen bereue ich es, heute sind wir Brüder. | Ваша! Завтра буду рыдать, а сегодня мы братья. | Sold! Tomorrow I’ll regret it, today we’re family.
Weil Sie es sind. Wer sind Sie noch mal? | Только вам. Как, говорите, вас зовут? | Because it’s you. Who were you again?
#tschau
Grüßen Sie ihn von mir. Er wird Sie erkennen. | Скажите ей, что от меня. Она поймёт. | Give it my love. It’ll recognise you.
Meine Nummer ändert sich übrigens morgen. | Да, и номер у меня завтра меняется. Просто так. | My number changes tomorrow, by the way.
#fa
Fahren Sie langsam, damit die Leute etwas davon haben. | Помедленнее. Пусть народ полюбуется. | Slowly, so people get something out of it.
Das war kein Knall. Das war Applaus. | Это не хлопнуло. Это вам аплодируют. | That wasn’t a bang. That was applause.`);
  mehr('druck', `
#da
Ja, aber schnell. Drei andere schreiben gerade. | Есть, но пишут ещё трое. Решайте. | Yes, but quick. Three others are typing.
Noch da. Wann kommen Sie? Heute? In einer Stunde? | Есть. Едете? Через час успеете? | Still here. When can you come? Today? In an hour?
Ist da. Wer zuerst zahlt, fährt. | Есть. Деньги первые, машина ваша. | It is. First to pay drives off.
Ja. Fragen Sie nicht, kommen Sie. | Есть. Меньше пишите, быстрее едьте. | Yes. Don’t ask, come.
Noch. Ich habe die Finger schon auf Löschen. | Пока есть. Палец на кнопке «удалить». | For now. My finger’s on delete.
Ja, bis 18 Uhr. Danach nicht mehr. | До шести есть, после шести нет. | Until six. After that, no.
#tm
Halbe Stunde. Ich warte nicht. | У вас полчаса. | Half an hour. I don’t wait.
Gut, vor dem um drei. Nicht danach. | До трёх. В три приедет другой. | Fine, but before the one at three. Not after.
Kommen Sie, und bringen Sie das Geld gleich mit. | Приезжайте. С деньгами, не с вопросами. | Come, and bring the money.
Sofort oder gar nicht. Also sofort. | Сейчас или никогда. Лучше сейчас. | Now or never. So now.
#gr
Sie sind zu spät. Oder zu früh. Egal, los. | Опоздали. Или рано. Быстрее, короче. | You’re late. Or early. Whatever, get going.
Fünf Minuten, dann muss ich wissen, was Sache ist. | Пять минут вам хватит. Мне бы хватило. | You’ve got five minutes. I’d only need two.
Der {wagen}, vier Räder, Motor, fertig. Nehmen Sie ihn? | {wagen}. Колёса есть, мотор есть. Берёте? | The {wagen}. Four wheels, engine, done. Are you taking it?
Haben Sie den da drüben gesehen? Der wartet nur, dass Sie gehen. | Вон того видите, в кепке? Он ждёт, когда вы уйдёте. | See that one over there? Just waiting for you to leave.
Nicht so viel gucken, das sieht man doch alles. | Что вы её разглядываете, это же не картина. | Don’t stare so long, it’s all there to see.
Kommen Sie vom Handel? Nein? Gut. Dann zack, zack. | Вы для себя или продать? Для себя? Тогда живо. | Are you a dealer? No? Good. Chop chop.
Telefon klingelt schon wieder. Sehen Sie? Alle wollen ihn. | Опять звонят. Слышите? Слышите?! | Phone again. You see? Everybody wants it.
#pr
Kurz, die Uhr läuft: | Коротко: | Quick, the clock’s ticking:
Wieder so eine Frage. | Опять вопросы. | Another question.
Zum letzten Mal: | Говорю один раз: | For the last time:
#letzt
Fragen kostet Zeit. Zeit kostet extra. | Время деньги, а вы тратите и то и другое. | Questions cost time. Time costs extra.
Kommen, zahlen, mitnehmen. Das ist der letzte Preis. | Приехал, заплатил, уехал. Вот вам последняя. | Come, pay, go. That’s my lowest.
Der Nächste fragt so etwas nicht. | Следующий не спросит, следующий заплатит. | The next one won’t ask that.
#nein
Schade um Ihre Anfahrt. | И стоило бензин жечь. | Shame about the petrol you used.
Noch so eine Zahl und ich mache das Tor zu. | Ещё раз такое скажете, и я ставлю замок. | One more number like that and I’m shutting the gate.
#ja
Na endlich. Hier, hier und hier unterschreiben. | Наконец! Здесь, здесь и здесь. | At last. Sign here, here and here.
Gut, gut, gut. Geld, Schlüssel, tschüss. | Всё, всё, всё. Деньги, ключ, до свидания. | Good, good, good. Money, key, bye.
#tschau
Weg da, die Einfahrt wird gebraucht. | Отъезжайте, сейчас другой встанет. | Move, somebody needs the drive.
Ich sage dem um drei ab. Falls es ihn gibt. | Позвоню тому, что в три. Если найду номер. Если он есть. | I’ll cancel the one at three. If there is one.
#fa
Abkürzung! Hier! Zu spät. | Сюда! Срезаем! А, проехали. | Short cut! Here! Too late.
Reicht das nicht langsam? Autos fahren halt. | Ну всё, едет же. Хватит? | Isn’t that enough? Cars drive. That’s what they do.`);
  mehr('ahnungslos', `
#da
Ich glaube schon, ich gucke mal aus dem Fenster. Ja. | Сейчас, гляну в окно. Да, стоит. | I think so. Let me look out of the window. Yes.
Äh, ja? Er hat nichts anderes gesagt. | Э-э… да? Мне больше ничего не сказали. | Um, yes? Nobody told me anything else.
Welcher Wagen? Ach der. Ja. | Какая? А, эта! Да. | Which car? Oh, that one. Yes.
Hallo, hier ist nicht der Besitzer. Aber ja. | Здравствуйте, я не хозяин. Но говорю «да». | Hello, I’m not the owner. But yes.
Ja, der steht noch da. Ist das gut oder schlecht? | Стоит. А что, это плохо? | Yes, it’s still there. Is that good or bad?
Auf dem Zettel steht: „Immer ja sagen.“ Also ja. | Тут написано: «Отвечать: да». Да. | My note says: “Always say yes.” So yes.
#tm
Darf man das einfach so? Dann ja. | А так можно? Тогда приезжайте. | Can you just do that? Then yes.
Kommen Sie, ich finde bis dahin den Schlüssel. Hoffe ich. | Приезжайте. Ключ я к тому времени найду. | Come over, I’ll have found the key by then. I hope.
Ich frage ihn. Er geht nicht ran. Also ja. | Спросил[/а] хозяина. Молчит. Значит, можно. | I’ll ask. Nobody’s picking up. So yes.
Klar, ich bin die Person mit dem ratlosen Gesicht. | Давайте. Узнаете меня по лицу, оно растерянное. | Sure. I’m the one with the puzzled face.
#gr
Sind Sie vom Amt? Nein? Dann ist es dieser hier. | Вы из полиции? Уф. Тогда вот она. | Are you from the council? No? Then it’s this one.
Guten Tag. Das ist vorne. Glaube ich. | Здравствуйте. Это перёд. Мне кажется. | Hello. This is the front. I think.
Hallo! Ich habe den Zettel mit den Antworten dabei. | Привет! Бумажка с ответами у меня в руке. | Hi! I’ve got my note with the answers.
Also das ist ein, Moment, {wagen}. Steht hinten drauf. | Это, секунду… {wagen}. Вон, сзади написано. | So this is a, hang on, {wagen}. It says so on the back.
Ich passe nur auf, dass Sie nichts abschrauben. Hat er gesagt. | Мне сказали следить, чтобы вы ничего не открутили. | I’m only here so you don’t unscrew anything. That’s what I was told.
Ich hätte ja lieber das Fahrrad verkauft, damit kenne ich mich aus. | Вот был бы это велосипед, я бы вам рассказал[/а]! | If only it were a bicycle. I know about bicycles.
Schön, dass Sie da sind. Wissen Sie, wie die Haube aufgeht? | Как хорошо, что вы пришли. Вы умеете открывать капот? | So glad you’re here. Do you know how the bonnet opens?
#pr
Zeile vier, glaube ich: | Кажется, это четвёртая строчка: | Line four, I think:
Oh, da ist ein Kaffeefleck drauf. Ungefähr: | Тут кофе пролили. Похоже на: | Oh, there’s a coffee stain. Roughly:
Dafür habe ich einen Telefonjoker, aber der schläft. | Позвонил[/а] бы хозяину, но он спит. Наверное, так: | I could phone the owner, but they’re asleep. Probably:
#letzt
Ich darf Zahlen nur vorlesen, nicht ändern. | Цифры мне можно только читать. | I’m only allowed to read numbers out.
Den letzten? Er hat mir nur den ersten gesagt. | Последнюю? Мне сказали одну. | The lowest? They only gave me the one.
Da muss ich ihn anrufen. Tut, tut, tut. Nein. | Сейчас наберу. Гудки. Гудки. Занято. | I’ll call. Ringing. Ringing. No.
#nein
Ich glaube, da bekomme ich Ärger. | Ой, мне за это попадёт. | I think I’d get into trouble.
Rot unterstrichen steht hier: Nein. | Тут красным подчёркнуто: «нет». | It says here, underlined in red: no.
#ja
Er hat gerade eine Daumen-hoch geschickt. Oder eine Faust. Also ja. | Прислал палец вверх. Или это кулак? Пусть будет «да». | I got a thumbs up. Or is it a fist? Yes, then.
Klingt nach viel Geld. Einverstanden! | Ого, сколько денег! Согласны! | Sounds like a lot of money. Agreed!
#tschau
Tschüss! Vergessen Sie das Auto nicht. | До свидания! Машину не забудьте! | Bye! Don’t forget the car.
War ich gut? Das war mein erstes Mal. | Нормально я справил[ся/ась]? Первый раз продаю. | Was I any good? It was my first time.
#fa
Der Pfeil da ist grün. Grün ist doch immer gut. | Горит зелёная стрелочка. Зелёное ведь к добру? | That arrow’s green. Green’s always good, isn’t it?
Wofür ist das dritte Pedal? | А третья педаль от чего? | What’s the third pedal for?`);
  mehr('schwoerer', `
#an
Diese Anzeige wurde dreimal gelöscht. Fragen Sie sich, warum. | Объявление удаляли трижды. Кому-то оно мешает. | This ad has been deleted three times. Ask yourself why.
Was hier nicht steht, ist das Wichtigste. | Главного здесь не написано. Поймёт тот, кому надо. | The important part isn’t written here.
Kein GPS, kein Bluetooth, keine Tauben. | В машине нет GPS. И голубей. Проверено. | No GPS, no Bluetooth, no pigeons.
#da
Wer fragt? Und wer fragt wirklich? | А кто спрашивает? И кто за вами стоит? | Who’s asking? And who’s really asking?
Der Wagen ist da. Offiziell war er nie weg. | Она здесь. По документам она нигде и не была. | It’s here. Officially it never left.
Ja. Löschen Sie diese Nachricht, nachdem Sie sie gegessen haben. | Да. Прочтите и съешьте. Можно с маслом. | Yes. Eat this message after reading.
Er steht noch da, aber der Schatten fällt falsch. | Стоит. Но тень у неё сегодня не с той стороны. | It’s still here, but its shadow falls the wrong way.
Interessant, dass Sie das genau jetzt fragen. Ja, er ist da. | Вы написали ровно тогда, когда я о вас подумал[/а]. Да. | Interesting that you ask right now. Yes, it’s here.
Noch da. {wer} waren schon zweimal hier. | Здесь. {wer} уже приходили. Дважды. | Still here. {wer} have been round twice.
#tm
Kommen Sie zu Fuß durch den Regen. Regen löscht Spuren. | Идите пешком, желательно под дождём. Он смывает следы. | Come on foot, in the rain. Rain washes out your tracks.
Einverstanden. Erkennungszeichen: Sie tragen eine Banane. | Хорошо. Держите в руке банан, так я пойму, что вы это вы. | Agreed. So I know it’s you, carry a banana.
Gut. Falls ich Sie nicht grüße, bin ich es. | Договорились. Если не поздороваюсь, значит, это я. | Good. If I don’t greet you, that’s me.
Biegen Sie vorher zweimal falsch ab. | По дороге два раза сверните не туда. Пусть запутаются. | Take two wrong turns on the way.
#gr
Sie sind also der Mensch von der Nachricht. Sagen Sie etwas, das nur Menschen sagen. | Вы из переписки? Скажите что-нибудь, чего робот не скажет. | So you’re the one from the message. Say something only a human would say.
Bleiben Sie im Schatten vom {wagen}. Von oben sieht man sonst alles. | Встаньте сюда, в тень, {wagen} закроет. Сверху всё видно. | Stay in the shadow of the {wagen}. They see everything from above.
Pssst. Gut. Jetzt normal weiteratmen. | Т-с-с. Теперь дышите. Только не в ритме. | Shh. Good. Now breathe normally.
Haben Sie heute schon eine Straßenlaterne tagsüber brennen sehen? Eben. | Фонарь днём горел? Горел. То-то. | Ever seen a street light on in the daytime? Well, then.
{wer} wissen, dass Sie hier sind. Kaffee? | {wer} знают, что вы пришли. Чаю? | {wer} know you’re here. Coffee?
Den Kilometerstand haben {wer} freigegeben. Ich sage nur: {kmst}. | Говорят, {kmst}. А кто говорит? {wer}! | {wer} cleared the mileage for release. All I’ll say is {kmst}.
Drehen Sie sich langsam um. Gut. Kein Reißverschluss am Rücken. | Повернитесь спиной. Так. Молнии нет, вы настоящий человек. | Turn round slowly. Good. No zip down your back.
#pr
Wer hat Ihnen diese Frage gegeben? | Кто вам велел это спросить? | Who gave you that question?
Ich sage es, aber ich bewege dabei die Lippen nicht. | Скажу, но не шевеля губами: | I’ll tell you, but I won’t move my lips.
Es gibt eine Akte dazu. Darin steht: | Есть папка. Папки нет. В ней написано: | There’s a file on this. It says:
#letzt
Genau diesen Satz sagen {wer} auch immer. | Так говорят {wer}. Слово в слово. | That’s exactly what {wer} always say.
Aha. Sie sind also einer von denen. | Ага. Вот вы и выдали себя. | Aha. So you’re one of them.
Der letzte Preis liegt in einem Schließfach. | Последняя лежит на вокзале, ячейка девять. Ключ у голубя. | The lowest price is in a locker. A pigeon has the key.
#nein
Sie blinzeln im Takt. Nein. | Вы моргаете азбукой Морзе. Я прочёл[/ла]. Нет. | You’re blinking in code. No.
So viel zahlen {wer} allein für Schweigen. | {wer} больше платят, чтобы я просто молчал[/а]. | {wer} pay me more than that for keeping quiet.
#ja
Gut. Der Vertrag ist mit Zitronensaft geschrieben. | Хорошо. Подпишем лимонным соком. | Good. The contract is written in lemon juice.
Einverstanden. Sprechen Sie das nie laut aus. | Соглас[ен/на]. И больше ни слова об этом. | Agreed. Never say that out loud.
#tschau
Gehen Sie rückwärts, dann sieht es aus, als kämen Sie. | Уходите спиной вперёд. Подумают, что вы пришли. | Walk backwards. It looks like you’re arriving.
Wir hören uns. Alle hören uns. | На связи. Мы все на связи, в том-то и беда. | We’ll be in touch. Everyone’s in touch, that’s the problem.
#fa
Der Zebrastreifen ist ein Strichcode. Fahren Sie nicht zu langsam drüber. | Зебра это штрихкод. Не задерживайтесь на нём. | That crossing is a barcode. Don’t drive over it too slowly.
Hinter uns ist seit zwei Minuten niemand. Das ist doch verdächtig. | За нами две минуты никого. Вам это не странно? | There’s been nobody behind us for two minutes. Suspicious, isn’t it?`);
  mehr('eso', `
#an
Dieser Wagen hat mich gefunden, nicht umgekehrt. Nun zieht er weiter. | Она нашла меня сама. Теперь ищет вас. | I didn’t find this car. It found me. Now it’s moving on.
Bei Vollmond gewaschen, bei Neumond getankt. | Мыла её полная луна, заправляла молодая. | Washed at full moon, filled up at new moon.
Abzugeben an eine Seele mit Garage. | Отдам душе, у которой есть гараж. | Free to a good soul with a garage.
#da
Er ist da. Sind Sie es auch? | Она здесь. А вы здесь? | It is here. Are you?
Ich habe Ihre Nachricht gespürt, bevor sie kam. Ja. | Я знал[/а], что вы напишете. Правда, думал[/а], вчера. | I felt your message before it came. Yes.
Alles ist noch da, nichts geht je verloren. Der Wagen auch nicht. | Ничего никуда не исчезает. И она тоже. | Nothing is ever lost. Nor is the car.
Das Pendel sagt ja. Ich habe auch in die Garage geschaut. | Маятник качнулся: да. И в гараж я на всякий случай сходил[/а]. | The pendulum says yes. I looked in the garage as well.
Noch hier. Er wartet auf jemanden mit Sternzeichen Waage. | Есть. Ждёт кого-нибудь под знаком Весов. | Still here. It’s waiting for a Libra.
Ja, Lichtwesen, er ist noch da. | Да, светлая душа, стоит. | Yes, being of light, it’s still here.
#tm
Kommen Sie, wenn die Sonne über dem Carport steht. | Приходите, когда солнце сядет на крышу гаража. | Come when the sun stands over the carport.
Gern. Bitte vorher nichts mit Zwiebeln essen. | Буду рад[/а]. Утром не ешьте лука, она чувствует. | Gladly. Please don’t eat onions first.
Der Kosmos hat Mittwoch frei. Ich auch. | Звёзды в среду свободны, и я тоже. | The cosmos has Wednesday off. So have I.
Ja. Ich räuchere ihn noch schnell aus. | Приходите. Я только окурю её шалфеем. | Yes. I’ll just smudge it with some sage.
#gr
Willkommen. Stellen Sie sich dem {wagen} bitte kurz vor. | Познакомьтесь. Сначала с ней: {wagen}. | Welcome. Please introduce yourself to the {wagen}.
Ihre Aura ist heute metallic. Das passt. | У вас сегодня аура цвета «серебристый металлик». Ей идёт. | Your aura is metallic today. It suits you.
Leise, er meditiert. Seit Dienstag. Er springt dann auch nicht an. | Тише, она медитирует. С прошлого вторника, даже не заводится. | Quietly, it’s meditating. Since Tuesday. It won’t start either.
Ich habe die Reifen nach den Himmelsrichtungen benannt. Das ist Nordwest. | Это колесо зовут Северо-Запад. Остальные догадайтесь. | I’ve named the tyres after the points of the compass. That’s Northwest.
Legen Sie die Hand aufs Dach. Spüren Sie {kmst} Kilometer Erinnerung? | Ладонь на крышу. Чувствуете? {kmst} километров, и все вздыхают. | Put your hand on the roof. Can you feel {kmst} kilometres of memories?
Kommen Sie herein, das Räucherstäbchen brennt noch. Das andere war der Kabelbaum. | Это пахнет ладаном. А вот это уже проводкой. | Come in. That smell is incense. The other one was the wiring.
Sie sind eine alte Seele. Das merkt man an den Schuhen. | Вы старая душа. Я по обуви вижу. | You’re an old soul. I can tell from your shoes.
#pr
Lassen Sie die Antwort zu uns kommen. Da ist sie: | Подождём, ответ сам придёт. Пришёл: | Let the answer come to us. Here it is:
Mein Ohrläppchen kribbelt, das bedeutet: | Ухо зачесалось. Значит, так: | My earlobe is tingling, that means:
Die Frage ist gelb. Die Antwort ist blau: | Вопрос жёлтый, а ответ на него синий: | The question is yellow. The answer is blue:
#letzt
Preise sind nur Energie mit Komma. | Деньги тоже энергия. Ваша сейчас просела. | Prices are only energy with a decimal point.
Fragen Sie das Ihr inneres Sparschwein. | Спросите у своей внутренней копилки. | Ask your inner piggy bank.
Oh, da hat sich gerade etwas verschlossen. | Ой. У меня что-то закрылось. Чакра, кажется. | Oh. Something in me has just closed.
#nein
Der {stein} ist gerade matt geworden. | Мой {stein} помутнел. Это из-за вас. | The {stein} has gone dull.
Das würde sein Karma verbeulen. | Такая цена сомнёт ей карму. | That would dent its karma.
#ja
Ja. Ich habe gerade eine Gänsehaut. Sie auch? | Да. Мурашки! У вас тоже? | Yes. I’ve got goosebumps. You too?
Es fließt. Unterschreiben wir im Uhrzeigersinn. | Пошёл поток. Подписывайте по часовой стрелке. | It’s flowing. Let’s sign it clockwise.
#tschau
Bedanken Sie sich bei jeder Tankstelle. | Говорите «спасибо» каждой заправке. | Say thank you at every petrol station.
Gehen Sie in Licht. Und in Abblendlicht. | Да пребудет с вами свет. И ближний, и дальний. | Go in light. And in low beam.
#fa
Schalten Sie mit dem Herzen, nicht mit der Hand. Doch, mit der Hand. | Переключайте сердцем. Нет, всё-таки рукой. | Change gear with your heart, not your hand. No, use your hand.
In dieser Kurve lade ich mich immer auf. | Помолчим. На этом повороте я заряжаюсь. | I always recharge in this bend.`);
  mehr('tuner', `
#an
Tiefer, breiter, lauter. Ein {wagen} für echte Männer, Frauen und Ohrenärzte. | Ниже, шире, громче! {wagen} для тех, кто не прячется! | Lower, wider, louder. A {wagen} for people with good insurance.
Umbau zu 80 % fertig. Seit vier Jahren. | Проект готов на 80 %. Четвёртый год подряд. | Project 80 % finished. For four years now.
Alles legal, bis auf das Meiste. | Всё вписано в документы. Почти. Местами. Ничего не вписано. | Everything’s legal. Except for most of it.
#da
Jo, steht noch da, Bro. Konnte noch keiner über die Ausfahrt. | Стоит, бро! Такая низкая, что со двора не выезжает. | Yo, still here, bro. It can’t get over the kerb.
Ja man, noch da. Aber kein Tausch gegen Roller! | Есть! На скутер не меняю, даже не пиши! | Yeah man, still here. No, I don’t want your scooter!
Klar, Digga. Hört man das nicht bis zu dir? | Есть! Ты что, её оттуда не слышишь? | Sure, mate. Can’t you hear it from there?
Noch da. Hab nur kurz die Felgen im Bett. | Есть. Диски у меня в комнате, на тумбочке, но они едут с ней. | Still here. The rims are in my bed, but they come with it.
Bruder ja. Bist du dezent oder willst du auffallen? | Есть, бро. Тебе потише или чтоб стёкла дрожали? | Bro, yes. Do you like it quiet, or do you like it right?
Er lebt! Also er steht noch zum Verkauf. | Живая! В смысле, не продана. | It’s alive! For sale, I mean.
#tm
Komm zum Hof, hör einfach auf den Bass. | Заезжай во двор. Иди на бас. | Come to the yard and follow the bass.
Safe, Bro. Aber park nicht so nah, der Lack ist frisch. | Давай. Только близко не паркуйся, краска ещё липнет. | Safe, bro. Don’t park too close, the paint’s wet.
Komm nach acht, dann sieht man die Unterbodenbeleuchtung. | Приезжай, когда стемнеет. Там подсветка снизу! | Come after eight, then you can see the underglow.
Passt. Bring Ohrstöpsel mit, ist besser. | Замётано. Беруши захвати. | Sorted. Bring earplugs.
#gr
Yo! Bleib da stehen, ich mach kurz die Haube auf. Mit Musik. | Стой! Не двигайся! Сейчас открою капот под музыку. | Yo! Stay there, I’m opening the bonnet. With music.
Was geht! {bj}er {wagen}, eine Legende. Das sag nicht nur ich. Doch, nur ich. | {wagen}, {bj} год, легенда района! Ну, двора. Ну, моя. | What’s up! A {bj} {wagen}, a legend. Not just me saying that. Okay, just me.
Nicht aufs Schwellerblech treten, das ist Spachtel. | На порог не дави, он из шпаклёвки. | Don’t step on the sill, that’s filler.
Guck dir den Spalt an. Da passt kein Finger rein. Hab's probiert. Pflaster? | Палец в арку не лезет, видал? Мой не влез. Пластырь есть? | Look at that gap. No finger fits in there. I tried. Got a plaster?
Digga, du kommst genau richtig, der Endtopf ist gerade abgefallen. Also hör mal! | Успел! Только что глушитель отвалился. Послушай, какой звук! | Mate, perfect timing, the silencer just fell off. Now listen to that!
Willkommen beim Projekt. Kostenpunkt bis heute: frag nicht. | Сколько я в неё вложил[/а]? Не спрашивай. Мама тоже не знает. | Welcome to the project. What it’s cost so far? Don’t ask.
Ey, nice, dass du da bist. Hast du 'nen Wagenheber? Meiner ist drunter. | Здорово! Домкрат есть? Мой под ней остался. | Hey, nice, you’re here. Got a jack? Mine’s underneath.
#pr
Bruder, hör zu: | Бро, слушай: | Bro, listen:
Safe, pass auf: | Смотри сюда: | Right, check this:
Da hat der TÜV auch gefragt. | Меня на техосмотре о том же спрашивали: | The inspector asked that too.
#letzt
Bro, die Folie allein war teurer als dein Fahrrad. | Плёнка на ней дороже твоего велика! | Bro, the wrap alone cost more than your bike.
Letzte Preis fragt man nicht, letzte Preis fühlt man. | Такую цену не спрашивают. Её чувствуют. Попой. | You don’t ask for the lowest. The lowest is what you feel.
Ich geb dir gleich letzte Warnung, haha. | Сейчас тебе будет последнее китайское, ха! | Lowest? The car’s lowest. I’m not.
#nein
Nee, Bro. Da lacht ja die Domstrebe. | Не, бро. Слышишь? Спойлер смеётся. | Nah, bro. Even the spoiler’s laughing.
Junge, für den Preis kriegst du den Aufkleber. Den kleinen. | За столько дам наклейку. Маленькую. | For that you can have the sticker. The small one.
#ja
Ehrenmove! Pack die Hand hier drauf. | Уважуха! Держи краба! | Respect! Shake on it!
Okay, nimm ihn. Aber wehe, du machst ihn höher. | Забирай. Но если поднимешь подвеску, я найду тебя. | Okay, take it. But if you raise it, I’ll find you.
#tschau
Bordsteine immer schräg, Bruder. Immer schräg. | Лежачие бери наискосок! Только наискосок! | Kerbs at an angle, bro. Always at an angle.
Schick Video, wenn du ihn anlässt! | Заведёшь, скинь видос! | Send me a video when you start it!
#fa
Tunnel! Fenster runter! Ach, das ist nur eine Brücke. Egal! | Туннель! Окна вниз! А, это мост. Всё равно вниз! | Tunnel! Windows down! Oh, it’s a bridge. Still!
Vorsicht, Blatt auf der Straße. Da setzen wir auf. | Осторожно, листик на дороге! Зацепим! | Careful, there’s a leaf on the road. We’ll scrape.`);
  mehr('philosoph', `
#an
Verkaufe ich ein Auto, oder verkaufe ich nur die Vorstellung davon? | Продаю машину. Или только мысль о ней, решать вам. | Am I selling a car, or only the idea of one?
Was bleibt von einem {wagen}, wenn niemand hinsieht? Ungefähr eine Tonne. | {wagen}. Когда на неё никто не смотрит, она всё равно весит тонну. | What is left of a {wagen} when nobody looks at it? About a ton.
Alles rollt. | Всё течёт. Кроме масла, масло держит. | Everything flows. Except the oil, the oil stays in.
#da
Was heißt „noch“? Aber ja. | Что такое «ещё»? Но да. | What does “still” mean? But yes.
Er ist. Mehr lässt sich über ein Auto kaum sagen. | Она есть. Точнее о машине не скажешь. | It is. There’s hardly more you can say about a car.
Ich sehe ihn. Also ist er da. | Я смотрю на неё, значит, один из нас точно существует. | I see it. Therefore it is here.
Da ist er. Ob noch oder schon wieder, wer weiß. | Здесь. Ещё или уже, это как посмотреть. | It’s here. Still, or once more, who can tell?
Ja. Obwohl das Ja die Frage nicht erschöpft. | Да. Хотя это слово многого не объясняет. | Yes. Though yes doesn’t exhaust the question.
Solange Sie fragen, bleibt er im Raum. In der Garage, genauer gesagt. | Пока вы спрашивали, она присутствовала. В гараже. | As long as you ask, it remains in the room. In the garage, to be precise.
#tm
Kommen Sie. Man muss den Dingen begegnen. | Приезжайте. О вещах нельзя судить по фотографии. | Do come. One has to encounter things.
Jeder Zeitpunkt ist der richtige, außer Dienstag, da ist Müllabfuhr. | Любой час хорош, кроме вторника: мусор вывозят. | Any time is the right time, except Tuesday. The bins go out.
Der Weg ist das Ziel, aber die Hausnummer ist wichtig. | Важен путь. Но дом двенадцать тоже важен. | The journey is the destination, but the house number matters.
Einverstanden. Bringen Sie Ihre Zweifel mit. | Приезжайте. Сомнения можно взять с собой. | Agreed. You may bring your doubts.
#gr
Sie sind gekommen. Sie hätten auch nicht kommen können. Beachtlich. | Вы пришли, а могли не прийти. Об этом стоит подумать. | You came. You could also not have come. Think about that.
Dies ist der {wagen}. Oder das, was wir so nennen. | Это {wagen}. Так, по крайней мере, договорились люди. | This is the {wagen}. Or what we’ve agreed to call one.
Setzen wir uns kurz auf den Bordstein und fangen beim Rad an. Historisch. | Сядем на бордюр. Начнём с колеса, то есть с самого начала. | Let’s sit on the kerb and begin with the wheel. Historically.
Guten Tag. Der Rost und ich, wir haben Frieden geschlossen. | Здравствуйте. Со ржавчиной мы друг друга приняли. | Good afternoon. The rust and I have made our peace.
{kmst} Kilometer, und doch steht er wieder hier. | {kmst} километров пути, а стоит там же, откуда выехала. | {kmst} kilometres, and yet here it stands again.
Man steigt nie zweimal in dasselbe Auto. Der Sitz verstellt sich nämlich. | В одну машину нельзя сесть дважды. Во второй раз сиденье уже продавлено. | You never get into the same car twice. The seat moves.
Bevor Sie fragen: Ich weiß es auch nicht. | Не спрашивайте. Я и сам[/а] себя об этом спрашиваю. | Before you ask: I don’t know either.
#pr
Betrachten wir es andersherum. | Зайдём с другой стороны. | Let’s look at it from the other side.
Schon das Wort „stimmt“ ist schwierig, jedoch: | Правда неудобная вещь, но: | Even the word “true” is difficult, and yet:
Der Weise schweigt, der Verkäufer sagt: | Мудрый молчит. Я продаю, поэтому: | The wise are silent. I’m selling, so:
#letzt
Der letzte Preis ist der, den wir am Ende bereuen. | Последняя та, о которой жалеют оба. | The lowest price is the one we both regret.
Sie fragen nach dem Preis, aber nicht nach dem Wert. Schade. | Вы спросили, сколько стоит, а не что стоит. Жаль. | You ask about the price, not the value. A pity.
Mit der Grammatik haben Sie auch die Welt vereinfacht. | Три слова, и мир стал таким маленьким. | Such a short question for such a long silence.
#nein
Diese Zahl ist möglich, aber nicht notwendig. | Такая сумма возможна. Но не обязательна. | That figure is possible, but not necessary.
Ich erkenne Ihr Angebot an. Ich nehme es nur nicht an. | Я понимаю ваше предложение. Понимать не значит согласиться. | I acknowledge your offer. I simply don’t accept it.
#ja
Wer loslässt, hat beide Hände frei. Einverstanden. | Отпустил, и руки свободны. Держите ключ. | Let go, and you have both hands free. Agreed.
Ja. Der Zweifel kommt dann heute Abend. | Да. Жалеть начну вечером, по расписанию. | Yes. The doubt will come this evening.
#tschau
Fahren Sie nicht weg. Fahren Sie hin. | Не уезжайте от чего-то. Езжайте куда-то. | Don’t drive away. Drive towards.
Nun haben Sie ein Auto. Oder es Sie. | Теперь у вас есть машина. Или у неё есть вы. | Now you have a car. Or it has you.
#fa
Der Rückspiegel zeigt uns, was war, und einen Lieferwagen. | В зеркале прошлое. И фургон, он слишком близко. | The mirror shows us what was. And a delivery van.
Wir halten. Doch was hält uns? Ach so, die Bremse. | Мы стоим. Что нас держит? А, ручник. | We’ve stopped. But what is holding us? Ah, the handbrake.`);
  mehr('zeit', `
#an
Dieses Inserat habe ich {jahr} geschrieben. Bitte rechtzeitig antworten. | Объявление написано в {jahr}. Отвечайте заранее. | I wrote this ad in {jahr}. Please reply in good time.
Unfallfrei bis nächsten Sommer. | Без аварий. До июля. | No accidents until next summer.
Baujahr {bj}, ich war dabei. Zweimal. | {bj} год. Я был[/а] при сборке. Оба раза. | Built {bj}. I was there. Twice.
#da
Heute ja. Morgen haben Sie ihn schon. | Сегодня да. Завтра она уже у вас во дворе. | Today, yes. By tomorrow it’s yours.
Wann ist „noch“? Aber ja, in diesem Jahr ist er da. | «Ещё»? В этом году да. | When is “still”? But yes, this year it’s here.
Das haben Sie mich {jahr} auch gefragt. Ja. | Вы спрашивали то же самое в {jahr}. Отвечаю так же: да. | You asked me that in {jahr} too. Yes.
Er ist da, war da und wird da gewesen sein. | Была, есть и будет. С перерывами. | It is, it was and it will have been here.
Ich antworte Ihnen aus dem Mittwoch. Ja. | Пишу вам из следующей среды: да, есть. | I’m answering from next Wednesday. Yes.
Noch da! Puh, dann bin ich im richtigen Jahrzehnt. | Есть! Фух, я попал[/а] в нужное десятилетие. | Still here! Phew, so I’m in the right decade.
#tm
Kommen Sie gestern, da habe ich Zeit. Sonst heute. | Вчера вам удобно? Нет? Тогда сегодня. | Come yesterday, I’m free then. Otherwise today.
Wir sehen uns um drei. Sie werden vier sagen. | В три. Вы опоздаете на час, я подожду. | See you at three. You’ll say four.
Abgemacht. Ich fahre kurz vor und warte. | Хорошо. Я перескочу туда и встречу вас. | Done. I’ll hop ahead and wait for you.
Einverstanden. Ziehen Sie das blaue Hemd an, wie immer. | Договорились. Наденьте синюю рубашку, как в тот раз. | Agreed. Wear the blue shirt, like last time.
#gr
Ah, der entscheidende Moment! In den Büchern steht er falsch. | О, тот самый миг! В учебнике он описан скучнее. | Ah, the moment itself! The history books get it wrong.
Setzen Sie sich noch nicht. Gleich hupt jemand. Nein? Dann war das {jahr}. | Не садитесь пока. Сейчас посигналят… Нет? Значит, это было в {jahr}. | Don’t sit down yet. Someone’s about to honk. No? Then that was {jahr}.
Sie sehen jünger aus als nachher. | Как вы молодо выглядите! Потом это пройдёт. | You look younger than you will later.
Der {wagen}! In {jahr} steht er im Museum. Ohne Räder, aber immerhin. | {wagen}! В {jahr} она стоит в музее. Без колёс, зато под стеклом. | The {wagen}! In {jahr} it’s in a museum. No wheels, but still.
Guten Morgen, Tag und Abend. So liege ich immer richtig. | Доброе утро, день и вечер. Одно из трёх сойдётся. | Good morning, afternoon and evening. That way I’m always right.
Entschuldigen Sie die Verspätung, ich musste noch ins Jahr {jahr}. | Простите, задержал[ся/ась]. В {jahr} сплошные пробки. | Sorry I’m late, there was traffic in {jahr}.
Gut, dass Sie es doch noch geschafft haben. Beim letzten Mal kam eine Ziege. | Хорошо, что это вы. В прошлый раз на этом месте была коза. | Good that it’s you. Last time a goat turned up.
#pr
Das klärt sich nächste Woche von selbst, aber: | На той неделе это само выяснится, но: | Next week that sorts itself out, but:
Nach heutigem Stand der Geschichte: | Если историю опять не переписали, то: | As history stands today:
Moment, ich schlage in den Erinnerungen nach. | Минуту, я это помню. Оно ещё не случилось. | Wait, I remember this. It hasn’t happened yet.
#letzt
Letzter Preis kommt nach dem vorletzten. So ist die Zeit. | Последняя идёт после предпоследней. Так устроено время. | The lowest price comes after the second lowest. That’s time for you.
Den haben Sie schon bezahlt. Sie erinnern sich nur noch nicht. | Вы её уже заплатили. Просто ещё не знаете. | You’ve already paid it. You just don’t remember yet.
In {jahr} zahlt man in Muscheln. Wollen Sie warten? | В {jahr} платят ракушками. Подождём? | In {jahr} they pay in seashells. Would you like to wait?
#nein
In allen Zeitlinien sage ich hier nein. | Я проверил[/а] все варианты будущего. Везде «нет». | In every timeline I say no at this point.
Ihr Enkel wird mir recht geben. | Ваши внуки меня поймут. | Your grandchild will agree with me.
#ja
Na endlich, ich kenne den Satz schon auswendig: Einverstanden! | Вот оно! Дальше вы жмёте мне руку. Жмите! | At last, I know this line by heart: agreed!
Ja. Damit ist {jahr} gerettet. | Да. {jahr} год спасён. | Yes. That saves the year {jahr}.
#tschau
Wir treffen uns wieder. Sie haben dann meinen Regenschirm. | Ещё увидимся. Мой зонт будет у вас. | We’ll meet again. You’ll have my umbrella.
Falls Sie mich morgen sehen: Nicht ansprechen, da kenne ich Sie noch nicht. | Встретите меня завтра, не здоровайтесь: мы ещё не знакомы. | If you see me tomorrow, don’t say hello. I won’t know you yet.
#fa
An dieser Ampel stehen wir noch. In gewisser Weise für immer. | На этом светофоре мы до сих пор стоим. В каком-то смысле. | We’re still waiting at that light. In a way, forever.
Hier links war früher Zukunft. | Слева раньше было будущее. Теперь мебельный. | There used to be future on the left here. Now it’s a furniture shop.`);
  mehr('tierwahl', `
#an
{name} entscheidet, wer ihn bekommt. | {name} ищет, кому доверить машину. | {name} decides who gets it.
Halter laut Papieren: ich. Halter in Wirklichkeit: {name}. | По бумагам хозяин я. По жизни хозяин {name}. | Owner on paper: me. Owner in practice: {name}.
Haare auf dem Sitz sind serienmäßig. | Шерсть на сиденьях родная, с завода. | The hair on the seats is factory standard.
#da
{name} sitzt noch drin, also ja. | {name} сидит в машине. Значит, есть. | {name} is still sitting in it, so yes.
Ja. {name} hat auf die Tastatur gedrückt, das war die Zusage. | {name} ходит лапами по клавишам. Перевожу: да. | Yes. {name} walked across the keyboard, that was your confirmation.
Noch da. {name} prüft gerade Ihr Profil. | Есть. {name} смотрит ваш профиль. Долго смотрит. | Still here. {name} is studying your profile.
Ist noch zu haben. Mögen Sie Tiere? Überlegen Sie gut. | Есть. А животных вы любите? Не торопитесь с ответом. | Still for sale. Do you like animals? Think before you answer.
Ja, aber {name} schläft auf der Motorhaube. Vor vier geht nichts. | Есть, но {name} спит на капоте. До четырёх не трогаем. | Yes, but {name} is asleep on the bonnet. Nothing moves before four.
{name} sagt ja. Also ich sage ja, {name} schaut. | {name} не возражает. Это почти «да». | {name} says yes. That is, I say yes and {name} stares.
#tm
{name} hat nach dem Mittagessen Zeit. | {name} принимает после обеда. | {name} receives visitors after lunch.
Kommen Sie, aber bitte kein Parfüm. | Приезжайте. И без духов, пожалуйста. | Come along, but no perfume, please.
Gern. Leckerli helfen, das ist keine Bestechung. | Жду. Лакомство не взятка, а вежливость. | Gladly. A treat isn’t a bribe, it’s manners.
Passt. Wenn {name} die Tür nicht freigibt, klopfen Sie noch mal. | Договорились. Если {name} не пустит, попробуйте ещё раз с колбасой. | Fine. If {name} blocks the door, try again with sausage.
#gr
Bleiben Sie kurz stehen. {name} umrundet Sie einmal. Gut, bestanden. | Стойте спокойно, {name} вас обойдёт. Всё, вы приняты. | Stand still a moment. {name} will walk round you. Good, you’ve passed.
Nicht den Wagen zuerst begrüßen! {name} ist sonst drei Tage beleidigt. | Поздоровайтесь сначала с хозяином. Нет, ниже. {name} обижается, как министр. | Don’t greet the car first! {name} will sulk for three days.
Guten Tag. Die Pfotenabdrücke auf dem {wagen} sind Unterschriften. | {wagen} в отпечатках лап. Это не грязь, это автографы. | Hello. The paw prints on the {wagen} are autographs.
Ah, Sie. {name} hat Sie sich größer vorgestellt. | А, вот и вы. {name} ждёт кого-то повыше. | Oh, it’s you. {name} expected someone taller.
{name} spricht, ich übersetze. Fangen Sie an. | {name} говорит, я перевожу. Начинаем. | {name} talks, I translate. Go ahead.
Hallo! Setzen Sie sich, aber nicht dahin. Und nicht dahin. | Садитесь! Только не сюда. И сюда нельзя. Постойте. | Hello! Sit down, but not there. And not there.
{name} hat gegähnt. Das ist ein sehr gutes Zeichen. | {name} зевает. Прошлому покупателю так не повезло. | {name} yawned. That’s a very good sign.
#pr
{name} hebt die linke Pfote, das heißt: | {name} поднимает левую лапу. Это значит: | {name} is lifting a paw, and that means:
Fragen Sie bitte etwas langsamer, {name} denkt mit. | Спрашивайте медленно, {name} думает. | A bit slower, please, {name} is thinking along.
Ohren nach vorn, also ehrlich: | Уши торчком. Придётся правду: | Ears forward, so honestly:
#letzt
{name} hat gerade den Raum verlassen. | {name} уходит из комнаты. Доигрались. | {name} has just left the room.
Den letzten Preis kennt nur {name}. Fragen Sie mit einer Bürste in der Hand. | Последнюю знает только {name}. Почешите за ухом и спросите. | Only {name} knows the lowest price. Ask again with a brush in your hand.
{name} knurrt nicht. Das bin ich. | Рычит не {name}. Рычу я. | {name} isn’t growling. That’s me.
#nein
Schwanz unten. Das ist ein Nein. | {name} опускает хвост. Это «нет». | Tail down. That’s a no.
{name} hat auf Ihr Angebot gesetzt. Wörtlich. | {name} садится на вашу бумажку с цифрой. Переговоры окончены. | {name} has sat on your offer. Literally.
#ja
{name} legt die Pfote drauf. Das ist rechtsgültig. | {name} ставит лапу. По нашим законам это подпись. | {name} has put a paw on it. That’s legally binding.
Ja! {name} hat Sie adoptiert. Der Wagen gehört dazu. | Да! {name} берёт вас к себе. Машина в придачу. | Yes! {name} has adopted you. The car comes with it.
#tschau
{name} winkt. Nein, da war eine Fliege. | {name} машет вам. А нет, это муха. | {name} is waving. No, that was a fly.
Hören Sie es miauen, ist {name} mitgefahren. Bitte melden. | Услышите сзади сопение, звоните: значит, {name} едет с вами. | If you hear breathing in the back, {name} went with you. Please call.
#fa
Bitte alle 500 Meter kurz loben. Nicht mich. | {name} ждёт похвалы каждые пятьсот метров. | Some praise every 500 metres, please. Not for me.
{name} hasst diesen Briefkasten. Schneller vorbei. | Мимо этого почтового ящика быстрее. {name} не выносит этот ящик. | {name} hates that postbox. Quickly past it.`);
  mehr('prepper', `
#an
Vollgetankt für den Ernstfall. Der Ernstfall war dann doch keiner. | Бак полный, на чёрный день. День так и не почернел. | Full tank for when it all goes wrong. It hasn’t yet.
{wagen}, einsatzbereit, Farbe tarnt hervorragend vor Supermärkten. | {wagen}. К концу света готова. Цвет сливается с супермаркетом. | {wagen}, ready for action, excellent camouflage in front of supermarkets.
Notfall-Dosenöffner im Lieferumfang. | Консервный нож прилагается. И запасной. | Comes with an emergency tin opener.
#da
Bestätige: Fahrzeug steht in Stellung. | Машина на месте. Повторяю: на месте. | Confirmed. Vehicle in position.
Ja. Noch steht alles. Das kann sich ändern. | Да. Пока всё тихо. Мне это не нравится. | Yes. Everything is still standing. That can change.
Fahrzeug vorhanden. Lage ruhig. Zu ruhig. | В наличии. Обстановка спокойная. Подозрительно спокойная. | Vehicle present. Situation quiet. Too quiet.
Noch da. Sie haben Internet? Dann ist es noch nicht so weit. | Есть. У вас ещё есть интернет? Хорошо, значит, не началось. | Still here. You have internet? Then it hasn’t started.
Ja. Tarnnetz ist nur für die Vögel. | Есть. Сетка на ней от голубей. От голубей, сказал[/а]! | Yes. The net is only for the birds.
Steht bereit. Antworten Sie, solange es Strom gibt. | Готова. Пишите, пока дают электричество. | It’s ready. Reply while there’s electricity.
#tm
Kommen Sie bei Tageslicht. Nachts sind die Glöckchen gespannt. | Приезжайте засветло. После заката натянуты верёвочки с колокольчиками. | Come in daylight. After dark the little bells are up.
Treffpunkt Garage. Bei Alarm: Ausweichpunkt Bäckerei. | Встречаемся у гаража. Если тревога, то у пекарни. | Meet at the garage. If there’s an alarm, the bakery.
Genehmigt. Eine Person, kein Rucksack. | Можно. Без сопровождения и без рюкзака. | Approved. One person, no backpack.
Ja. Bringen Sie Wasser mit, das zählt als Eintritt. | Приезжайте. Вход: одна бутылка воды. | Yes. Bring water. That’s the entrance fee.
#gr
Halt. Schuhe zeigen. Damit laufen Sie keine drei Tage. Na gut. | Стойте. Покажите подошву. Н-да, в таких до леса не дойти. | Halt. Show me your shoes. You won’t last three days in those. All right.
Sie kommen ohne Helm? Mutig. Da steht der {wagen}. | Без каски? Смелый вы человек. Вот {wagen}. | No helmet? Brave. There’s the {wagen}.
Schön. Sie sind Nummer drei auf meiner Liste der Überlebenden. | У меня список, кого взять в бункер. Вы третий номер. | Good. You’re number three on my list of survivors.
Zehn Liter Kanister rechts, Beil links, Auto Mitte. Willkommen. | Справа канистра, слева топор, посередине машина. Не перепутайте. | Canister right, axe left, car in the middle. Don’t mix them up.
Hören Sie den Wind? Ich auch nicht. Genau das ist es. | Слышите ветер? И я не слышу. Плохо. | Hear the wind? Neither do I. That’s just it.
Willkommen auf der sicheren Seite vom Gartenzaun. | Проходите за забор. Здесь безопасно. Пока. | Welcome to the safe side of the fence.
Der Wagen kann alles: fahren, schlafen, Dosen wärmen. Auf dem Krümmer. | Едет, греет, в ней спят. На моторе жарится яичница. | It drives, you can sleep in it, and it heats tins. On the exhaust.
#pr
Lagebericht: | Докладываю: | Situation report:
Dafür habe ich eine laminierte Karte. | На это у меня карточка. Ламинированная. | I have a laminated card for that.
Vor dem Stromausfall noch schnell: | Быстро, пока есть свет: | Quick, before the power goes:
#letzt
Handeln ist gut, Tauschhandel ist besser. Haben Sie Batterien? | Деньги это бумага. Батарейки есть? | Money’s only paper. Have you got batteries?
Unter Beschuss verhandle ich nicht. | Под обстрелом не торгуюсь. | I don’t negotiate under fire.
Letzter Preis ist mein Codewort. Jetzt muss ich es ändern. | «Последняя цена» это мой пароль. Был. | “Lowest price” was my password. Now I have to change it.
#nein
Dafür gibt es bei mir eine halbe Kerze. | За столько полсвечки. Без спичек. | For that I can do half a candle.
Abgelehnt. Vorräte schonen. | Отказ. Запасы не раздаю. | Denied. I’m saving supplies.
#ja
Einverstanden. Der Klappspaten geht mit. | Идёт. Лопатка ваша, она вам пригодится. | Agreed. The folding spade is yours too.
Genehmigt. Quittung in doppelter Ausführung, eine wird vergraben. | Согласовано. Расписка в двух экземплярах, один закопаем. | Approved. Receipt in duplicate, one gets buried.
#tschau
Halb voll ist leer! Immer tanken! | Половина бака это пустой бак! Запомните! | Half full is empty! Always fill up!
Wenn die Sirene geht: Das ist samstags nur die Probe. | В субботу завоет сирена. Это проверка. Наверное. | If the siren goes on a Saturday, it’s only a test. Probably.
#fa
Merken: Diese Brücke hält Panzer. Und Reisebusse. | Этот мост держит танк. Я считал[/а]. | Remember: this bridge holds a tank. And coaches.
Hier könnte man sich eingraben. Nur so ein Gedanke. | Вот тут хорошо бы окопаться. Просто смотрю. | You could dig yourself in here. Just a thought.`);
  mehr('dichter', `
#an
Vier Räder, Blech und etwas Lack, dazu im Kofferraum ein Sack. | Четыре колеса, металл и лак, сиденье, руль, в багажнике рюкзак. | Four wheels, some metal, some paint, and in the boot a bag of cement.
Er fuhr mich fort, er fuhr mich heim, nun fährt er dich, so will's der Reim. | Возила в зной, возила в лёд, теперь другого повезёт. | It took me out, it took me back, now it needs a different track.
Ein {wagen}, treu bei Wind und Schnee, der Abschied tut mir leise weh. | Не роскошь, братцы, не дворец, но заведётся, молодец. | A {wagen}, true in wind and snow. It hurts a bit to let it go.
#da
Er ist noch hier, er wartet still, auf einen, der ihn haben will. | Стоит, родная, у окна, ничья пока, стоит одна. | It’s still right here, it waits its turn, for someone with some fuel to burn.
Ja, noch steht er auf dem Hof, ihn nicht zu kaufen, wäre doof. | Покуда здесь, покуда ждёт, кто первым руль её возьмёт. | It’s in the yard, it hasn’t strayed, and nobody so far has paid.
Verkauft ist nicht, vergeben kaum, er steht noch unterm Apfelbaum. | Не продана, не отдана, под старой яблоней видна. | Not sold, not promised, not yet gone, it’s parked beside the garden gnome.
Du fragst, ob er noch da ist? Ja! Und falls du kommst, bin ich auch da. | Вы спросите: «Ещё жива?» Отвечу в рифму: да, жива. | You ask me if it’s here? It’s true! And so am I. I’ll wait for you.
Noch glänzt er hier im Abendlicht, verkauft hab ich ihn bisher nicht. | Хотели взять её вчера, но, видно, не пришла пора. | It gleams here in the evening light, still up for sale again tonight.
Er ist noch frei, er ist noch mein, doch morgen könnt er deiner sein. | Она пока ещё моя, но завтра, может, не моя. | It isn’t sold, it’s mine today, but you could take it all away.
#tm
So komm herbei, so komm geschwind, bevor ein andrer ihn gewinnt. | Спешите, ветер у ворот, и чайник песенку поёт. | So come on by, and don’t be slow, before some other makes it go.
Komm, wann du magst, ich bin zu Haus, bei Regen auch, ich geh nicht raus. | Любой мне день и час хорош, хоть будет снег, хоть будет дождь. | Come when you like, I’m always in, through rain and wind, through thick and thin.
Am Tor, da klingle nur nicht lang, sonst fängt der Hund mit Singen an. | Звоните тихо, лишь слегка: собака вспыльчива пока. | But at the gate, don’t ring too long, or else the dog breaks into song.
Ich freu mich sehr auf dein Gesicht, vergiss nur deinen Ausweis nicht. | Я жду вас, путь ваш будет прям, и паспорт захватите там. | I can’t wait to see your face, bring ID, just in case.
#gr
Da bist du ja, da steht er auch, mit altem Blech und rundem Bauch. | А вот и вы, а вот она, немного, кажется, бледна. | So there you are, and there’s the car, a little round, a little scar.
Sei leis, er schläft noch, sei galant und streich ihm sanft den Kotflügelrand. | Потише, спит ещё мотор, не заводите разговор. | Speak softly, please, it’s still asleep, its dreams are long, its snores are deep.
Der Himmel grau, der Asphalt nass, doch dieser {wagen} macht dir Spaß. | Асфальт блестит, с утра лило, а нам с машиной повезло. | The sky is grey, the road is wet, this {wagen} is the best you’ll get.
Hereinspaziert, nur frisch, nur munter, der Preis, mein Freund, geht schwer herunter. | Входите, лужу обогнув, и цену сразу не согнув. | Come in, come in, and mind the price, I’ve looked at it, and it looks nice.
Die Hand zum Gruß, der Wind weht lau, gestatten: Dichter. Himmelblau. | Мне имя скажете потом, стою пред вами я с ключом. | How do you do? The wind is mild. I am a poet. Slightly wild.
Er lief im Schnee, er lief im Mai, und manchmal lief auch Öl dabei. | {kmst} отмахала, и масла съела, но так мало. | It ran in May, it ran in snow, and sometimes oil ran too, you know.
Wie schön, ein Gast, ein Käufer gar, das reimt sich fast auf Januar. | Как славно, гость! А может быть, решитесь вы её купить? | A guest, a buyer, what a day! That very nearly rhymes with May.
#pr
Die Antwort ist nicht lang, nicht kurz, und dies ist auch kein Wassersturz: | Ответ короткий у меня, и в нём ни капельки вранья: | The answer’s neither long nor short, it’s just a tiny news report:
Hör zu, hör hin, hör gut hinein: | Услышьте, что скажу сейчас: | Now hear me out, now hear me well:
Ich reime nicht, wenn ich es sag: | Скажу без рифмы, силы нет: | No rhyme this time, I’ll simply say:
#letzt
Was letzte Preis? O welche Qual, die Frage hör ich hundertmal. | Опять «последняя»! О, боль! Вы так играете мне роль! | “The lowest price!” Oh cruel fate, I’ve heard it since a quarter to eight.
Der Preis, er steht, er steht so fest wie Tauben in dem Taubennest. | Цена, как на горе сосна: ей буря даже не страшна. | The price stands firm, it stands as proud as any chimney in a cloud.
Drei Worte nur, und keins gebeugt, das hat die Muse nicht erzeugt. | Три слова, и уходит прочь моя поэзия. Прочь, в ночь. | Four little words, and not one rhyme. My muse has gone. She left. This time.
#nein
Mein Herz sagt nein, mein Konto auch, mir knurrt dabei sogar der Bauch. | И разум «нет» мне говорит, и кошелёк ему вторит. | My heart says no, my bank does too, my stomach’s growling: what’s it to you?
Zu wenig ist es, viel zu wenig, ich bin doch Dichter und kein König. | Так мало, что дрожит строка. Поэту грустно. Нет пока. | Too little, friend, by quite a bit. I may write verse, but I’m not lit.
#ja
So schlag denn ein, dann ist er dein, und mög der Himmel heiter sein. | Да будет так! Берите руль, и не считайте в баке ноль! | So shake my hand and it is yours, with all its rust and all its doors!
Ein Reim, ein Wort, ein Schlüsselbund, wir schließen ab, die Sach ist rund. | Договорились, спору нет, ключи, и мой вам всем привет! | A rhyme, a key, a word, a grin: the deal is done, now get right in.
#tschau
Leb wohl, mein Blech, leb wohl, mein Glück, und bring mir ja das Radio zurück. | Прощай, железная моя, теперь другие вам края! | Farewell, my car, farewell, my friend, and bring the radio back in the end.
Die Straße ruft, der Abend sinkt, pass auf, dass dir kein Blitzer winkt. | Дорога дальняя, темно, на камеру не жмите, но… | The road, it calls, the day grows late. Watch for the camera by the gate.
#fa
Der dritte Gang, der zweite Reim, so schaukeln wir gemütlich heim. | Мы едем кругом, круг кружит, и у меня в глазах рябит. | Third gear now, and second rhyme, we’ll rattle home in our own time.
Ein Kreisverkehr, der dreht sich rund, wir drehen mit, das ist gesund. | Вторая. Рифма. Третий ход. Коробка с рифмою идёт. | A roundabout goes round and round, and round we go, that’s safe and sound.`);
  mehr('agent', `
#an
Objekt {wagen}. Zustand: vertraulich. | Объект «{wagen}». Гриф: секретно. Пробег: тоже. | Object {wagen}. Condition: classified.
Fahrzeug war offiziell nie in {ort}. | В {ort} эта машина никогда не бывала. Запомните это. | This vehicle has never been in {ort}. Remember that.
Nur ernst gemeinte Tarnidentitäten. | Без легенды не звонить. | Serious cover identities only.
#da
Verstanden. Objekt ist vor Ort. Ende. | Принято. Объект на месте. Приём. | Understood. Object is on site. Over.
Kommt darauf an, wer fragt. Für Sie: ja. | Смотря кто спрашивает. Вам скажу: да. | Depends who’s asking. For you: yes.
Diese Leitung ist sicher. Halbwegs. Ja, er ist da. | Линия чистая. Почти. Да, здесь. | This line is safe. More or less. Yes, it’s here.
Der Fuchs ist noch im Bau. Der Fuchs ist der Wagen. | Лиса в норе. Поясняю: машина в гараже. | The fox is still in its den. The fox is the car.
Bestätigt. Antworten Sie mit „Rhabarber“, falls Sie Interesse haben. | Есть. Если интересно, напишите в ответ «ревень». | Confirmed. If interested, reply “rhubarb”.
Ich habe Ihr Profil überprüft. Sie mögen Käsekuchen. Er ist noch da. | Мы вас проверили. Вы любите творожный пирог. Машина есть. | I checked your profile. You like cheesecake. It’s still here.
#tm
Parkbank gegenüber, Zeitung von gestern, Seite vier. Oder einfach klingeln. | Скамейка у пруда, газета вчерашняя, страница четыре. Или просто позвоните в дверь. | Park bench opposite, yesterday’s paper, page four. Or just ring the bell.
Genehmigt. Kommen Sie allein oder in Begleitung eines Busfahrers. | Разрешаю. Можно с водителем автобуса, он наш. | Approved. Come alone, or accompanied by a bus driver.
Koordinaten folgen. Es ist eine ganz normale Adresse. | Координаты вышлю. На вид обычный адрес. | Coordinates to follow. It’s a perfectly ordinary address.
Einverstanden. Wir haben uns dann zufällig getroffen. | Договорились. Встретимся случайно. | Agreed. We’ll have met by chance.
#gr
Nicht umdrehen. Doch, umdrehen, da steht der {wagen}. | Не оборачивайтесь. Хотя нет, обернитесь, она сзади. {wagen}. | Don’t turn round. Do turn round, that’s the {wagen}.
Sie wurden auf drei Kameras gesehen. Eine davon ist meine Türklingel. | Вас сняли три камеры. Одна из них мой звонок. | Three cameras have seen you. One of them is my doorbell.
Kein Name, bitte. Ich weiß ihn, Sie wissen ihn, das reicht. | Без имён. Вы моё не знаете, я ваше знаю, этого хватит. | No names, please. I know it, you know it, that will do.
Gut getarnt. Fast hätte ich Sie für einen Käufer gehalten. | Отличная маскировка. Ну вылитый покупатель. | Good disguise. I almost took you for a buyer.
Die Übergabe beginnt. Hosentaschen leer? Gut, meine auch. | Начинаем передачу. Карманы покажите. И я покажу. | The handover begins. Pockets empty? Good, so are mine.
{kmst} Kilometer, davon achtzig geheim. | {kmst} километров. Восемьдесят из них я отрицаю. | {kmst} kilometres, eighty of them secret.
Der Milchmann ist keiner. Aber die Milch ist gut. Guten Tag. | Молочник не молочник. Но сливки у него хорошие. Добрый день. | The milkman isn’t one. The milk is good, though. Good afternoon.
#pr
Freigabestufe zwei, das dürfen Sie hören: | У вас второй допуск, это вам можно: | Clearance level two, you may hear this:
Mein Anwalt nickt. | Адвокат кивнул, говорю: | My lawyer is nodding.
Unter meinem Decknamen sage ich: | Скажу, но не я и не вам: | Under my cover name I say:
#letzt
Diese Formulierung nutzt sonst nur die Gegenseite. | Так говорит только противник. | Only the other side talks like that.
Der letzte Mann, der das fragte, wohnt jetzt in {ort}. | Последний, кто спросил, живёт теперь в {ort}. Под другой фамилией. | The last person who asked that now lives in {ort}. Under another name.
Netter Versuch. Wird notiert. | Неплохая попытка. Записал[/а]. | Nice try. It has been noted.
#nein
Negativ. Ich wiederhole: negativ. | Отказ. Повторяю по буквам: нет. | Negative. I repeat: negative.
Dafür bekommen Sie nur die Sonnenbrille. Leihweise. | За столько дам очки с усами. До среды. | For that you get the sunglasses. On loan.
#ja
Zugriff! Also: Einverstanden. | Объект ваш. То есть: соглас[ен/на]. | Go, go, go! I mean: agreed.
Akte geschlossen. Der Wagen gehört Ihnen. | Дело закрываем. Вы меня не видели. | File closed. You never saw me.
#tschau
Zählen Sie bis dreißig, dann fahren Sie los. Ich bin dann schon ein Busch. | Сосчитайте до тридцати и трогайтесь. Я буду вон тем кустом. | Count to thirty, then drive. By then I’ll be a bush.
Falls jemand fragt: Ich bin Zahnarzt. | Спросят, я зубной врач. | If anyone asks, I’m a dentist.
#fa
Der Lieferwagen hinter uns liefert nichts. Seit Jahren. | Фургон сзади. Он ничего не везёт. Уже восемь лет. | The van behind us delivers nothing. Hasn’t for years.
Fahren Sie unauffällig. Noch unauffälliger. Jetzt sind Sie zu unauffällig. | Едьте незаметно. Ещё незаметнее. Всё, вас уже не видно, вернитесь. | Drive inconspicuously. More so. Now it’s too inconspicuous.`);
  mehr('coach', `
#an
Dieser {wagen} ist kein Auto. Er ist eine Entscheidung. | Это не {wagen}. Это твой следующий уровень! | This {wagen} isn’t a car. It’s a decision.
Hör auf zu suchen, fang an zu besitzen! | Хватит листать! Пора рулить! | Stop searching, start owning!
Rost ist nur Metall außerhalb der Komfortzone. | Ржавчина это металл, который не побоялся меняться! | Rust is just metal that left its comfort zone.
#da
JA! Und du bist es auch! | ДА! Она есть! И ты есть! | YES! And so are you!
Er ist da, weil das DEIN Moment ist. | Есть, потому что это ТВОЙ день! | It’s here because this is YOUR moment.
Noch da! Du hast den ersten Schritt gemacht. Respekt! | Есть! Ты пишешь, а миллионы только думают! | Still here! You took the first step. Respect!
Frag nicht, ob er da ist. Frag, ob du da bist. Ja, er ist da. | Вопрос не в том, есть ли она. Есть ли у тебя смелость? Она есть. | Don’t ask if it’s still here. Ask if YOU are. Yes, it’s here.
Gute Energie in deiner Nachricht! Ja, verfügbar. | Какая мощная энергия в трёх словах! Да! | Great energy in that message! Yes, available.
Verfügbar! Atme ein. Atme aus. Schreib weiter. | Есть! Вдохни. Выдохни. Приезжай. | Available! Breathe in. Breathe out. Keep typing.
#tm
Yes! Termine sind Träume mit Uhrzeit. | Мечта с точным временем называется встречей! Записываю! | Yes! An appointment is a dream with a time.
Komm als Interessent, geh als Legende. | Приедешь покупателем, уедешь легендой! | Come as a visitor, leave as a legend.
Ich blocke dir einen Slot. Alle Slots sind frei. | Вношу тебя в план! Он пустой, это знак! | I’m blocking a slot for you. All my slots are free.
Top! Zieh etwas an, worin du gewinnst. | Супер! Надень то, в чём побеждают! | Super! Wear something you win in.
#gr
Da ist sie, die neue Version von dir! Und da ist dein {wagen}. | Вот он, новый ты! А это твоя {wagen}! | There it is, the new version of you! And there’s your {wagen}.
Bevor wir reden: drei Kniebeugen. Ich zähle. Nein? Auch eine Entscheidung. | Сначала три приседания! Не хочешь? Тоже выбор! | Before we talk: three squats. I’ll count. No? That’s a choice too.
Schultern zurück, Kinn hoch. So kauft man ein Auto. | Грудь вперёд! Так входят в автосалон! | Shoulders back, chin up. That’s how you buy a car.
Weißt du, was dich von anderen unterscheidet? Du bist hier. Die sitzen auf dem Sofa. | Ты здесь, а остальные на диване! Чувствуешь разницу? | Know what sets you apart? You’re here. They’re on the sofa.
{kmst} Kilometer Lebenserfahrung stehen vor dir! | {kmst} километров, и ни разу не сдалась! | {kmst} kilometres of life experience, right in front of you!
Heute ist Tag eins. Gestern war auch Tag eins. Läuft bei mir. | Сегодня первый день твоей жизни! Вчера я говорил[/а] то же самое! | Today is day one. Yesterday was day one too. I’m on a roll.
Umarmung oder Faust? Ich nehme beides. Willkommen! | Обнимемся? Кулачок? Давай всё сразу! | Hug or fist bump? I’ll take both. Welcome!
#pr
Deine Frage zeigt Größe. | Ты мыслишь масштабно! Слушай: | That question shows greatness.
Drei Dinge dazu. Erstens: | Три мысли. Первая: | Three things. First:
Nicht „kaputt“ denken, „im Prozess“ denken. | Не «сломано», а «растёт»! Итак: | Don’t think “broken”. Think “in progress”.
#letzt
Du verhandelst gerade mit dir selbst. Und verlierst. | Ты торгуешься с собой! И проигрываешь! | You’re negotiating with yourself. And losing.
Champions fragen nach dem ersten Schritt. | Победители спрашивают про первый шаг! | Champions ask about the first step.
Streich das Wort „letzte“ aus deinem Leben. | Выбрось слово «последняя»! Прямо сейчас, вон урна! | Strike the word “lowest” from your life.
#nein
Das war ein Aufwärmangebot, oder? | Это была разминка, да? | That was a warm-up offer, right?
Nein ist nur ein Ja mit Rückenwind. Aber heute: nein. | Моё «нет» это «да», которое ещё спит. Крепко спит. | No is just a yes with a tailwind. But today: no.
#ja
Boom! Schreib dir das heute ins Erfolgstagebuch. | БУМ! Запиши это в дневник успеха! | Boom! Put that in your success diary.
Gekauft! Und jetzt schrei: Ich habe geparkt! | Твоя! А теперь на всю улицу: У МЕНЯ ПОЛУЧИЛОСЬ! | Sold! Now shout: I DID IT!
#tschau
Bleib hungrig. Aber iss nicht im Auto. | Оставайся голодным! Но не в машине, крошки! | Stay hungry. But don’t eat in the car.
Du schaffst das! Der Wagen vielleicht auch. | У тебя получится! У неё тоже, наверное! | You can do it! The car probably can too.
#fa
Sag dem Schalthebel, was du fühlst. | Скажи рычагу, что ты чувствуешь! | Tell the gear lever how you feel.
Fünfzig ist keine Grenze. Doch. Fünfzig ist eine Grenze. | Пятьдесят это не предел! А, нет. Предел. | Fifty is not a limit. Okay. Fifty is a limit.`);
  mehr('geizhals', `
#an
Kurz, Buchstaben kosten: {wagen}, fährt. | {wagen}. Ездит. Буквы платные. | Briefly, letters cost money: {wagen}, runs.
Fotos nur drei, das reicht. | Три фото. Четвёртое дорого. | Only three photos, that’s plenty.
Tankinhalt wird gesondert berechnet. | Бензин в баке отдельной строкой. | Petrol in the tank is charged separately.
#da
Ja. (Kurz, wegen Datenvolumen.) | Да. | Yes. (Short, because of my data.)
Noch da. Rückruf bitte auf Ihre Kosten. | Есть. Позвоните сами, у меня исходящие. | Still here. Call me, on your bill.
Ja, aber antworten Sie schnell, sonst kostet die Anzeige noch einen Tag. | Есть, но решайте: завтра за объявление опять платить. | Yes, but hurry, or I’m paying for another day of this ad.
Ist da. Ich bewege ihn nicht, das nutzt ihn ab. | Есть. Сам[/а] не езжу, жалко. | It is. I don’t drive it, that wears it out.
Ja. Sie hätten auch vorbeilaufen können, das wäre gratis. | Есть. Зашли бы пешком, сэкономили бы оба. | Yes. You could have walked over, that’s free.
Noch zu haben. Zum vollen Preis, das ist ja klar. | Есть. По той цене, что написана. По всей. | Still for sale. At the full price, naturally.
#tm
Bitte tagsüber, dann brauchen wir kein Licht. | Днём. Вечером свет жечь. | In the daytime, please. Then we won’t need the light.
Kommen Sie. Getränke bitte selbst mitbringen. | Приезжайте. Чай свой. | Come along. Bring your own drinks.
Einverstanden. Nicht klingeln, das zieht Strom. | Можно. В звонок не звоните, стукните. | Agreed. Don’t ring, it uses electricity.
Gern, solange Sie nicht auf meinem Kies parken. Der wandert sonst mit. | Приезжайте. На гравий не вставайте, вы его увозите в протекторе. | Gladly, as long as you don’t park on my gravel. You’d leave with some.
#gr
Treten Sie näher, aber nicht auf die Fugen. Die sind neu. Von 1996. | По плитке идите, а по швам нет. Девяносто шестой год! | Come closer, but don’t step on the joints. They’re new. From 1996.
Guten Tag. Der {wagen} hat einen halben Liter mehr im Tank als nötig. Das kommt noch auf die Rechnung. | Добрый день. {wagen}, в баке лишние пол-литра. Я запомнил[/а]. | Hello. The {wagen} has half a litre more in it than it needs. I’ll be adding that.
Schließen Sie das Tor, die Wärme geht raus. Ja, auch draußen. | Ворота прикройте, тепло уходит. Знаю, что лето. | Shut the gate, the heat’s getting out. Yes, outside too.
Da sind Sie. Hoffentlich zu Fuß, alles andere kostet. | Пришли? Пешком? Уважаю. | There you are. On foot, I hope. Anything else costs.
Händeschütteln ja, aber kurz, sonst nutzt sich der Ärmel ab. | Руку пожму один раз, рукав протирается. | We can shake hands, but briefly. It wears out the sleeve.
Die Fußmatten liegen umgedreht drin. So halten sie doppelt. | Коврики лежат наизнанку, так им ещё десять лет. | The mats are in upside down. They last twice as long.
{kmst} Kilometer. Davon die Hälfte im Windschatten. | {kmst} километров, и половина за фурой, накатом. | {kmst} kilometres. Half of them behind a lorry.
#pr
Das ist jetzt die zweite Gratisantwort: | Второй бесплатный ответ. Третьего не будет: | That’s your second free answer:
Ich sage es einmal, wiederholen kostet: | Говорю один раз, повторять накладно: | I’ll say it once, repeating costs extra:
Auskunft ohne Gewähr und ohne Kaffee: | Без гарантии и без кофе: | No guarantee and no coffee:
#letzt
Meinen letzten Preis nehme ich mit ins Grab. Ein günstiges. | Последнюю я заберу в могилу. Самую скромную. | I’m taking my lowest price to the grave. A cheap one.
Sie wollen handeln? Ich auch. Zwanzig Euro rauf. | Поторгуемся! Начинаю: плюс двадцать. | You want to haggle? So do I. Twenty euros up.
Fragen nach Rabatt: fünfzig Cent Bearbeitung. | За вопрос о скидке пятьдесят центов. | Asking for a discount: fifty cents handling fee.
#nein
Mir wird schwindlig. Nein. | Мне нехорошо. Нет. | I feel faint. No.
Da behalte ich ihn lieber und heize damit. | Да лучше пусть стоит. | I’d rather keep it and burn it for heat.
#ja
Gut, aber den Kugelschreiber geben Sie mir zurück. | Ладно. Ручку верните. | Fine, but I want the pen back.
Abgemacht. Das Wechselgeld habe ich leider nicht klein. | По рукам. Сдачи нет. | Done. I’m afraid I have no change.
#tschau
Den Parkschein im Fenster können Sie noch bis 16 Uhr nutzen. | Талон на стоянку под стеклом, до четырёх действует! Не пропадать же. | The parking ticket in the window is good until four. Don’t waste it.
Tür leise schließen. Das ist jetzt Ihr Gummi. | Дверь тихонько. Хотя теперь она ваша, хлопайте. | Close the door gently. Those are your seals now.
#fa
Nicht bremsen, die Beläge! Früher vom Gas! | Не тормозите! Газ отпускайте! Колодки же! | Don’t brake, the pads! Lift off earlier!
Hier gibt es kostenlose Papiertüten. Am Automaten. Nur so als Tipp. | В той булочной пакеты даром. Никому не говорите. | There are free paper bags at that baker’s. Just a tip.`);
  mehr('influ', `
#an
Bekannt aus meinem Kanal! Ja, dem mit den elf Leuten. | Её знают все! Все одиннадцать подписчиков! | As seen on my channel! Yes, the one with eleven followers.
Unboxing dieses {wagen}: siehe Teil 1 bis 14. | Распаковка этой {wagen}: смотри выпуски с 1 по 14! | Unboxing this {wagen}: see parts 1 to 14.
Verkauf wird gefilmt. Keine Sorge, ich schneide dich gut. | Продажу снимаем! Не бойся, пузико замажу! | We film the sale. Don’t worry, I’ll edit you nicely.
#da
Omg ja, noch da! Darf ich deine Nachricht vorlesen? | Омг, есть! Можно я твоё сообщение в эфире прочту? | Omg yes, still here! Can I read your message out?
Yes! Und du bist live. Spaß. Oder? | Есть! И ты сейчас в эфире. Шучу. Или… | Yes! And you’re live. Kidding. Or am I?
Noch da, Link ist in der Bio. Ach nee, das ist ja der Wagen. | Есть, ссылка в профиле! Ой, это же машина. | Still here, link in bio. Oh no, that’s the car.
Ja! Er hat sogar ein eigenes Profil. Folg ihm mal. | Есть! У неё свой профиль, подпишись! | Yes! It’s even got its own profile. Follow it.
Hiii! Ja, noch zu haben, Storytime folgt. | Приветики, есть! История в сторис! | Hiii! Yes, still for sale, storytime coming.
Noch da! Antwort Teil 2 kommt morgen. Nein, warte: ja, kannst kommen. | Есть! Остальное в следующем выпуске. Ладно, приезжай. | Still here! Part two of this answer tomorrow. Okay, fine: yes, come.
#tm
Mega! Komm zur goldenen Stunde, dann ist das Licht krass. | Давай на закате, свет будет нереальный! | Amazing! Come at golden hour, the light’s insane.
Passt! Zieh nichts Kariertes an, das flimmert. | Супер! Только не в клеточку, камера рябит! | Great! Don’t wear checks, they flicker.
Ja, komm! Wir machen ein Collab. | Ура, коллаб! | Yes, come! It’s a collab.
Safe. Ich baue bis dahin das Stativ auf. | Идёт! Пойду ставить штатив! | Safe. I’ll set up the tripod.
#gr
Und da ist schon der Besuch, meine Damen und Herren und Bots! | А вот и наш гость! Дамы, господа и боты! | And here’s our guest, ladies, gentlemen and bots!
Kurz der Haftungshinweis: Du bist jetzt Content. | Предупреждаю сразу: ты теперь контент. | Quick disclaimer: you’re content now.
Drei, zwei, eins: Heeey! Und das ist der {wagen}! | Три, два, один… Всем приве-ет! С нами {wagen}! | Three, two, one: heeey! And this is the {wagen}!
Stell dich mal da hin, da ist dein Kinn besser. Perfekt. Hallo! | Подбородок правее. Идеально. Теперь привет! | Stand over there, your chin’s better. Perfect. Hello!
Ich sag dir gleich, der Wagen hat mehr Follower als ich. | Подписчиков у неё больше, чем у меня. Я не злюсь. | I’ll be honest, the car’s got more followers than me.
Hi! Nicht wundern, das Mikro ist im Blumentopf. | Привет! Горшок с цветком не трогай, там микрофон. | Hi! Don’t mind the flowerpot, that’s the mic.
Okay, Szene eins, Käufer trifft Auto, und bitte! | Сцена первая: первая встреча. Камера! | Okay, scene one, buyer meets car, and action!
#pr
Gute Frage für die Community: | О, это для народа! Слушайте: | Great question for the community:
Das schneide ich raus, aber: | Это потом вырежу, но: | I’m cutting this out, but:
Kurz Ton aus. So. | Стоп, звук. Всё, говорю: | Sound off for a second. Right.
#letzt
Cringe. Aber gut für die Reichweite. | Кринж. Но охваты будут! | Cringe. Good for reach, though.
Das wird mein neuer Klingelton. | Ставлю это на звонок! | That’s my new ringtone.
Leute, die Frage ist gefallen! Bingo! | Вы это слышали? Бинго, чат! | Guys, there it is, the question! Bingo!
#nein
Community sagt nein. Alle elf. | Чат против. Все одиннадцать. | The community says no. All eleven.
Autsch. Das kriegt einen traurigen Filter. | Ай. Сюда пойдёт грустная скрипка. | Ouch. That’s getting a sad filter.
#ja
Yesss! Konfetti! Warte, ich hab nur Papiertaschentücher. | А-а-а! Конфетти! У меня только салфетки, но всё равно! | Yesss! Confetti! Wait, I’ve only got tissues.
Abgemacht! Und jetzt beide in die Kamera. Danke. | Договорились! Оба в камеру! Моргнул. Ещё раз! | Done! Now both of us into the camera. You blinked. Again!
#tschau
Ciao Kakao! Markier uns, wenn er irgendwo stehen bleibt! | Чмоки! Заглохнешь, отметь нас! | Byeee! Tag us when it breaks down!
Das war's für heute. Glocke nicht vergessen! | На этом всё! Колокольчик не забудь! | That’s it for today. Don’t forget the bell!
#fa
Kannst du mal mit Gefühl blinken? Fürs Intro. | Включи поворотник, но с чувством. Для заставки. | Could you indicate with feeling? For the intro.
Akku zwei Prozent! Fahr dramatischer! | Два процента зарядки! Рули эффектнее! | Battery at two per cent! Drive more dramatically!`);
  mehr('ritter', `
#an
Edles Ross von {bj}, wohlgenährt, scheut nur den Prüfer. | Скакун {bj} года, сыт, подкован, страшится одного лишь техосмотра. | Noble steed of {bj}, well fed, fears naught but the inspector.
Zu verkaufen: {wagen}, bewährt in mancher Schlacht um Parkplätze. | Сия {wagen} прошла сто битв за место у подъезда. | For sale: a {wagen}, proven in many a battle for parking spaces.
Bezahlung in Talern, hilfsweise in Euro. | Плата талерами. Ну, или евро, коль нет талеров. | Payment in ducats. Or euros, should ye have none.
#da
Fürwahr, das Ross steht noch im Stall. | Воистину, скакун в стойле. | Verily, the steed yet standeth in its stable.
Es ist noch mein, edler Fremder. | Ещё мой, о незнакомец. | It is still mine, noble stranger.
Der Bote brachte Eure Frage. Die Antwort lautet: ja. | Гонец прочёл мне твой вопрос. Ответ: да. | The messenger brought thy question. The answer is aye.
Noch wiehert er im Hofe. Meist beim Kaltstart. | Ржёт во дворе. С холода особенно. | It still neigheth in the yard. Mostly on cold starts.
Ja, bei Schild und Schraubenschlüssel! | Да, клянусь щитом и ключом на тринадцать! | Aye, by shield and by spanner!
Wohlan, der {wagen} harret Euer. | Ведай же: {wagen} ждёт. | Behold, the {wagen} awaiteth thee.
#tm
So reitet herbei, die Zugbrücke ist unten. | Скачи! Мост опущен, шлагбаум тоже. | Ride hither, then. The drawbridge is down.
Kommt zur neunten Stunde. Vorher ist Markt. | После девятого удара часов. До того мне за хлебом. | Come at the ninth hour. Before that I must to market.
Es sei. Mein Knappe räumt die Mülltonnen beiseite. | Быть по сему. Оруженосец уберёт мусорные баки. | So be it. My squire shall move the bins.
Euch sei Einlass gewährt. Klingel ist kaputt, blaset ins Horn. | Врата открыты. Звонок сломан, труби в рог. | Thou mayst enter. The bell is broken, blow thy horn.
#gr
Tretet ein in meinen Burghof! Achtung, Gartenschlauch. | Вступи во двор замка! О шланг не споткнись. | Enter my castle yard! Mind the garden hose.
Heil Euch, müder Reisender! War die Umgehungsstraße frei von Räubern? | Привет, путник! Разбойники на кольцевой не досаждали? | Hail, weary traveller! Was the ring road free of robbers?
Seht her: der {wagen}, Schrecken aller Radwege. | Узри: {wagen}, гроза велосипедной дорожки! | Behold: the {wagen}, terror of the cycle lanes!
Kniet nieder! Dann seht Ihr den Unterboden besser. | Преклони колено! Так и днище видно. | Kneel! Then thou seest the underside better.
Man sagte mir, ein Käufer nahe. Man sagte nicht, wie mutig er blickt. | Донесли мне, что едет покупатель. Не донесли, что с такой осанкой. | They told me a buyer drew near. They said not how bold of eye.
{kmst} Kilometer trug er mich, und nur dreimal den Abschlepper. | {kmst} вёрст нёс он меня. И трижды мы оба ехали на эвакуаторе. | {kmst} kilometres it bore me, and thrice the tow truck bore us both.
Ein Trunk gefällig? Es gibt Apfelschorle. | Жажда мучит? Есть морс. | Some refreshment? There is apple juice.
#pr
Die Chronik berichtet: | В летописи писано: | The chronicle saith:
Ihr sprecht kühn. | Дерзок ты, но отвечу: | Thou speakest boldly.
So wahr mir das Warndreieck helfe: | Да поможет мне знак аварийной остановки: | So help me my warning triangle:
#letzt
Welch Mundart ist dies? Kommt Ihr aus fernen Landen? | На каком наречии ты молвишь? | What tongue is this? Hailest thou from distant lands?
Um Gold feilscht man nicht in halben Sätzen. | О золоте обрывками не говорят. | Of gold one speaketh not in haste.
Mein Herold hat sich vor Schreck gesetzt. | Глашатай мой, услыхав, присел. | My herald had to sit down.
#nein
Für diese Summe bekommt Ihr den Hafer, nicht das Ross. | За столько получишь овса. Коня не получишь. | For that sum thou gettest the oats, not the horse.
Mein Schatzmeister schüttelt das Haupt. | Казначей мой покачал главой. | My treasurer shaketh his head.
#ja
Topp! So wechselt das Ross den Herrn. | По рукам! У коня новый господин. | Done! Thus the steed changeth masters.
Es ist besiegelt. Das Wachs ist von einer Geburtstagskerze. | Скрепляю печатью. Воск от именинного пирога. | It is sealed. The wax is off a birthday candle.
#tschau
Zieht in Frieden, und meidet die Umweltzone! | Ступай с миром и обходи стороной зелёную зону! | Go in peace, and shun the low emission zone!
Gehabt Euch wohl. Der Schlüssel klemmt, das ist der Fluch. | Прощай. Ключ в замке заедает, то проклятие. | Fare thee well. The key sticks. That is the curse.
#fa
Der Zoll der Parkuhr ward schon mancher Ritter Untergang. | Паркомат сгубил больше рыцарей, чем дракон. | The parking meter hath slain more knights than the dragon.
Haltet ein! Ein Fräulein mit Rollator quert den Weg. | Стой! Дама с ходунками. Склони голову. | Hold! A lady with a walking frame crosseth our path.`);
  mehr('haendler', `
#gr
Moin. Suchen Sie was Bestimmtes, oder suchen Sie einfach? | Привет. Ищете что-то или так, от скуки? | Hello. Looking for something special, or just looking?
Guten Tag, willkommen auf dem Platz. Der {wagen}? Gutes Auge. | Добрый день! {wagen}? Глаз у вас хороший. | Hello, welcome to the lot. The {wagen}? Good eye.
Den haben wir gestern erst aufbereitet. Der Duft ist noch frisch. | Вчера намыли. Не прислоняйтесь, ещё мокрая. | We only did that one up yesterday. Don’t lean on it.
Schlüssel hängt am Brett. Warten Sie, ich finde ihn. | Ключ был на гвоздике. Гвоздик вот. | The key’s on the board. Wait, I’ll find it.
Hallo! Fähnchen, Luftballons, Kaffeeautomat: Sie sind hier richtig. | Заходите! Флажки есть, шарики есть, кофе в автомате тоже есть, но не советую. | Come in! Flags, balloons, a coffee machine. I wouldn’t, though.
Schauen Sie in Ruhe. Ich stehe rein zufällig immer neben Ihnen. | Смотрите спокойно. Я просто постою рядом. Очень рядом. | Take your time. I just happen to be standing next to you.
Baujahr {bj}, {kmst} Kilometer, steht erst kurz hier. Kurz ist ein dehnbares Wort. | {bj} год, {kmst} километров. Привезли только что. Весной. | Built {bj}, {kmst} kilometres, came in a short while ago. Short is a flexible word.
Guten Tag. Der Chef ist nicht da, also können Sie offen reden. | Добрый день. Начальник уехал, можно говорить прямо. | Hello. The boss is out, so we can talk freely.
Da sind Sie ja. Oder waren Sie gestern jemand anderes? | Снова вы! А, нет, вчера был похожий. | There you are again. Or was that somebody else yesterday?
Tür klemmt nur am Büro, nicht am Auto. | Дверь заедает только в конторе. У машин всё открывается. | Only the office door sticks. The cars all open.
#pr
Moment, ich schaue in den Computer: | Сейчас, компьютер думает: | One moment, I’ll ask the computer:
Das kann ich Ihnen schriftlich geben. | Могу и на бумаге: | I can give you that in writing.
Wie es im Aushang steht: | На листочке так: | As it says on the sheet:
Da haben Sie genau den Richtigen gefragt. | С этим точно ко мне: | You’ve come to exactly the right person.
#letzt
Dann verdiene ich ja nur noch das Schild. | Тогда я на ней заработаю листочек с ценой. | Then all I earn is the price tag.
Der Preis ist scharf kalkuliert. Schärfer schneidet man sich. | Я уже резал[/а] эту цену. Осталась кость. | I’ve already cut that price. There’s only bone left.
Sagen Sie das mal dem Finanzamt. | Скажите это моей налоговой. | Tell that to my tax office.
#nein
So kann ich keine Fähnchen mehr kaufen. | Мне флажки дороже обошлись. | At that price I can’t even buy flags.
Geht nicht, da weint die Buchhaltung. | Нельзя, бухгалтер расплачется. Она уже плачет. | Can’t do it, the bookkeeper would cry.
Ich lege Ihnen einen Eiskratzer drauf, aber der Preis bleibt. | Дам скребок для стекла. Цена та же. | I’ll throw in an ice scraper, but the price stays.
#ja
Abgemacht. Der Platz ist dann ja auch mal frei. | Идёт. Хоть место освободится. | Done. At least that space is free now.
Gut, machen wir den Papierkram. Der dauert länger als das Auto. | Хорошо. Теперь бумаги, это надолго, садитесь. | Good, let’s do the paperwork. It takes longer than the car did.
Einverstanden, aber erzählen Sie es keinem auf dem Platz. | Договорились. Только никому, а то все захотят. | Agreed, but don’t tell anyone, or they’ll all want it.
#tschau
Gute Fahrt! Und wenn was ist: Montag bis Freitag. | Удачи! Если что, мы тут с понедельника по пятницу. | Drive safely! If anything comes up: Monday to Friday.
Die Rechnung liegt im Handschuhfach, der Kaffee ist leer. | Счёт в бардачке, автомат с кофе умер. | The bill’s in the glovebox, the coffee machine is dead.
Schönen Tag noch. Der Nächste steht schon am Zaun. | Всего доброго! О, вон и следующий идёт. | Have a nice day. The next one’s already at the fence.
#fa
Hier vorne wenden alle. Der Asphalt ist schon ganz glatt. | Здесь все разворачиваются. Видите, асфальт блестит. | Everybody turns round here. The tarmac’s gone all shiny.
Wenn der so weiterläuft, kaufe ich ihn selbst. Nein. | Будет так ехать, куплю её себе. Шучу. Я их видел[/а] изнутри. | If it keeps running like that, I’ll buy it myself. No, I won’t.`);

  for (const a of ['student', 'tuner', 'coach', 'influ', 'ritter', 'dichter']) A[a].du = 1; /* siezen nicht: Allgemeines mit „Sie“ passt bei ihnen nicht */

  /* ---------- Allgemeines: gilt für alle, je nach Ehrlichkeit ---------- */
  U.ALLG = teile(`
#fda
Hallo, ist der Wagen noch da? | Здравствуйте, машина ещё у вас? | Hi, is the car still available?
Guten Tag, ist der {wagen} noch zu haben? | Добрый день! {wagen} ещё продаётся? | Hello, is the {wagen} still for sale?
Hallo, ich schreibe wegen der Anzeige. Ist er noch da? | Здравствуйте, я по объявлению. Не продали? | Hi, I saw your ad. Still there?
Guten Tag, steht der Wagen noch zum Verkauf? | Добрый день, машину ещё можно купить? | Hello, can I still buy the car?
#fmangel
Gibt es Mängel, die nicht in der Anzeige stehen? | А что с ней не так, если честно? | Is there anything wrong with it that isn’t in the ad?
Gibt es etwas, das ich vorher wissen sollte? | Есть что-нибудь, о чём вы не написали? | What should I know before I come?
Muss ich über den Wagen noch etwas wissen? | О чём мне лучше узнать до поездки? | Honestly, what’s the matter with it?
#ftermin
Kann ich ihn mir ansehen? | Можно приехать посмотреть? | Can I come and see it?
Wann könnte ich vorbeikommen? | Когда вам удобно, если я подъеду? | When could I come round?
Ich würde ihn gern Probe fahren. Geht das? | Хочу взглянуть и прокатиться. Когда можно? | I’d like to look at it and take it for a drive. When suits you?
#noch
Ja. Immer noch. | Да, стоит. | Yes. Still.
Seit eben hat sich nichts geändert. | С того раза ничего не поменялось. | Nothing’s changed since you last asked.
Sie haben schon gefragt. Er hat sich nicht bewegt. | Вы уже спрашивали. Она не убежала. | You asked before. It hasn’t moved.
Ja. Soll ich ein Foto mit Tageszeitung schicken? | Да. Сфотографировать её со свежей газетой? | Yes. Shall I send a photo with today’s paper?
Immer noch ja. | Всё ещё да. | Still yes.
#wieder
Ach, Sie schon wieder. Er steht noch genauso da. | А, вы! Она вас ждёт. | Oh, you again. It’s right where you left it.
Zurück? Haben Sie es sich überlegt? | Вернулись? Решились? | Back? Made up your mind?
Da sind Sie ja noch mal. Was haben Sie vergessen? | Опять здравствуйте. Забыли что-нибудь? | There you are again. What did you forget?
Zweite Runde. Fragen Sie. | Второй раунд. Спрашивайте. | Round two. Ask away.
Hat er Ihnen gefehlt? | Соскучились? | Did you miss it?
Ein bekanntes Gesicht. Weiter geht's. | Знакомое лицо! На чём мы остановились? | A familiar face. Where were we?
Zurück? Hatte ich im Gefühl. | Уже здесь? Так и знал[/а]. | Back already? I had a feeling.
Noch eine Runde ums Auto? Bitte. | Ещё кружок вокруг неё? Прошу. | Once more round the car? Be my guest.
Ich habe gewettet, dass Sie wiederkommen. | Я [спорил/спорила], что вы вернётесь. | I had a bet on you coming back.
#m0
Mir ist nichts bekannt. | Не знаю ни одного. | None that I know of.
Nein. Was ich weiß, steht in der Anzeige. | Нет. Что знал[/а], то написал[/а]. | No. All I know is in the ad.
Keine, von denen ich wüsste. Prüfen Sie ihn gern selbst. | Вроде нет. Проверьте сами, я не обижусь. | I don’t think so. Check it yourself, I don’t mind.
Bei der letzten Durchsicht war alles in Ordnung. | На последнем осмотре ничего не нашли. | They found nothing at the last inspection.
Nichts. Nur Gebrauchsspuren, wie im Alter üblich. | Нет. Ну, пожила, это видно. | No. It’s been used, you can see that.
Da kann ich Sie beruhigen, nein. | Нет, можете ехать спокойно. | No, you can rest easy.
Nein, sonst hätte ich es hineingeschrieben. | Было бы, я бы написал[/а]. | No, or I’d have written it in there.
#ml
Ja: | Есть: | There is:
Ich will nichts verschweigen: | Врать не буду: | I’m not going to hide it:
Damit Sie nicht umsonst kommen: | Чтобы зря не ехали: | So you don’t come for nothing:
Folgendes sollten Sie wissen: | Знайте заранее: | You should know this:
Eine Sache, oder ein paar: | Кое-что имеется: | A thing or two:
Steht auch in der Anzeige: | Там и в объявлении написано: | It’s in the ad as well:
Offen gesagt: | Если честно: | To be honest:
#ma
Schauen Sie ihn sich lieber selbst an. | Лучше глазами посмотреть. | You’d better see for yourself.
Das bespricht man besser am Auto. | Это не для переписки. | That’s something to talk about at the car.
Kleinigkeiten hat jeder in dem Alter. | В её годы у всех что-нибудь болит. | At that age everything creaks a bit.
Kommt darauf an, was Sie Mangel nennen. | Смотря кто смотрит. | Depends who’s looking.
Müsste man mal gucken. | Ну… приезжайте, увидите. | Well... come and see.
Schreiben ist so eine Sache. Kommen Sie vorbei. | Долго писать. Приезжайте. | Too much to type. Come over.
Bisher ist er immer angekommen. | До дома всегда доезжала. | It’s always got me home.
#mg
Nichts Wildes. | Ничего такого. | Nothing wild.
Eigentlich nicht. | Да вроде нет. | Not really.
Mir fällt gerade nichts ein. | Так сразу не вспомню. | Nothing I can think of.
Nur das Übliche. | Мелочи, как у всех. | Just the usual.
Nein, passt alles so weit. | Нет, ездит себе. | No, it drives.
#mlug
Null Mängel. Steht da wie eine S-Klasse. | Ни одного! Хоть в музей! | Not one! Put it in a museum!
Mängel? In diesem Wagen? Sie machen Witze. | Недостатки? У неё? Обижаете. | Faults? This car? You’re joking.
Der Prüfer hat beim letzten Mal geklatscht. | На техосмотре ей хлопали. | The inspector applauded.
Absolut nichts. Sogar der Zigarettenanzünder geht. | Вообще ничего. Даже прикуриватель греет. | Nothing at all. Even the cigarette lighter works.
Technisch besser als am ersten Tag. | Лучше, чем в день покупки. | Better than the day I bought it.
Nein! Wer erzählt so etwas? | Нет! Кто вам наговорил? | No! Who told you that?
Einziger Mangel: dass er bald weg ist. | Один есть: её сегодня купят. | Just one: somebody’s going to buy it today.
Alles tippitoppi, Ehrenwort. | Идеальная, честное слово! | Perfect, word of honour!
#gut
Na gut: {neu}. Aber nur weil Sie höflich gefragt haben. Haben Sie nicht. | Ну хорошо, {neu}. Вы так вежливо спросили. То есть не очень, но ладно. | Fine, {neu}. Because you asked so nicely. You didn’t, but still.
{neu}. Und das bleibt unter uns. | {neu}. И никому. | {neu}. And that stays between us.
Weil heute die Sonne scheint: {neu}. Es regnet? Trotzdem. | Погода хорошая, пусть будет {neu}. Дождь? Ну, пусть всё равно. | The sun’s out, so {neu}. It’s raining? All right, anyway.
Ich komme Ihnen entgegen: {neu}. Näher komme ich nicht. | Двигаюсь: {neu}. Дальше стена. | I’ll come down to {neu}. Any lower and I’d be paying you.
{neu}, wenn Sie nie wieder so fragen. | {neu}, и больше так не спрашивайте. | {neu}, if you never ask like that again.
#scda
Ja mein Freund, Auto ist perfekt. 300 € Anzahlung, dann kommt Spedition. | Да друг, машина прекрасный. Отправить 300 €, перевозчик едет сразу. | Yes my friend, car is perfect. Send 300 € deposit, then shipping company come.
Guten Tag liebe Käufer! Wagen verfügbar, bin gerade im Ausland. Bitte 300 € reservieren. | Здравствуй уважаемый клиент! Машина есть, я сам другая страна. Просьба 300 € чтобы держать. | Hello dear buyer! Car available, I am at moment other country. Please 300 € for reserve.
Hallo Freund. Sehr viele Anfrage. Mit 300 € ist Ihre. | Привет друг. Много люди хочет. 300 € и машина твой. | Hello friend. Very many people ask. With 300 € is yours.
Ja ist da, meine Frau hat krank, darum billig. Zahlung zuerst. | Есть машина. Жена болеть, поэтому цена маленький. Сначала платить. | Yes is here, my wife have illness, so is cheap. Payment first.
Danke für Interesse. Transport ist kostenlos, nur 300 € Kaution, kommt zurück. | Спасибо за внимание. Привезти бесплатно, только залог 300 €, потом назад. | Thanks for interest. Transport is free, only 300 € security, come back after.
#sctermin
Besichtigung geht leider nicht. Erst Anzahlung, dann Lieferung. | Смотреть нельзя. Сначала деньги, потом машина сама приехать. | Visit is not possible sorry. First deposit, then delivery.
Ich bin auf Schiff, kein Besuch möglich. Spedition bringt morgen. | Я на корабль, гости нельзя. Перевозчик завтра будет. | I am on ship, no visitor. Company bring tomorrow.
Schlüssel ist in Bank. Nach Zahlung Bank schickt. | Ключ лежит банк. Вы платить, банк посылать. | Key is in bank. After payment bank send.
Warum ansehen? Bilder sind sehr gut. | Зачем ехать? На фото всё видно хорошо. | Why look? Pictures is very good.
#scletzt
Für Sie 100 € weniger, aber heute überweisen. | Для тебя минус 100 €, но деньги сегодня. | For you 100 € less, but transfer today.
Preis ist schon halb. Bitte jetzt zahlen, Konto schließt um 18 Uhr. | Это уже половина цена. Платить сейчас, банк закрыть в 18. | Price is already half. Please pay now, account close at 18.
Ja ja, letzte Preis gut, zuerst Anzahlung. | Хорошо, хорошо, цена хорошая. Только сначала залог. | Yes yes, last price good, deposit first.
#scmangel
Keine Mangel, Auto ist wie Brille im Etui. | Проблема нет. Машина как из коробка. | No problem have, car is like from the box.
Alles 100 % Original neu gebraucht. | Всё 100 % новый, мало использовать. | All 100 % original new, little used.
Mechaniker hat geprüft, Zertifikat kommt nach Zahlung. | Мастер смотреть, бумага будет после деньги. | Mechanic have checked, certificate come after payment.
#scdank
Danke! Spedition ist unterwegs. | Спасибо! Перевозчик уже в дорога. | Thank you! Shipping company is on way.
Geld gesehen, Gott segne Sie. Lieferung kommt bald bald. | Деньги видеть. Бог тебя любить. Ждать совсем скоро. | Money have seen, God bless you. Delivery come soon soon.
Perfekt mein Freund. Bitte Tür offen lassen. | Очень хорошо друг. Ворота не закрывать. | Perfect my friend. Please leave gate open.

#unfall
Unfallfrei. | Не битая. | Never been in one.
Nein, kein Unfall. Nur Parkrempler von anderen. | Нет. На стоянке пару раз задели, и всё. | No. A few knocks in car parks, all by other people.
Der hatte nie etwas Größeres. | Серьёзного ничего не было. | Nothing big, ever.
Kein Unfall, solange ich ihn habe. | Пока она моя, не было. | Not while I’ve had it.
Nein. Sie können die Spaltmaße nachmessen. | Нет. Посмотрите на щели между дверями, они ровные. | No. Look at the gaps between the doors, they’re even.
Der Lack ist noch der erste. | Краска заводская. | That’s still the factory paint.
Nie. Ich klopfe trotzdem auf Holz. | Ни разу. Тьфу-тьфу-тьфу, где тут дерево. | Never. Touch wood. Where’s some wood?
Nicht einmal eine Laterne. | Ни одной. Даже столбик не тронула. | Not so much as a bollard.
#technik
Läuft einwandfrei. | Всё работает. | Everything works.
Springt an, fährt, bremst. In dieser Reihenfolge. | Заводится, едет, тормозит. Прямо в таком порядке. | Starts, goes, stops. In that order.
Technisch ist mir nichts aufgefallen. | Ничего странного не замечал[/а]. | I haven’t noticed anything odd.
Der läuft wie ein Uhrwerk. | Как часы. | Like clockwork.
Alles, was gehen soll, geht. | Что должно крутиться, то крутится. | Whatever’s meant to turn, turns.
Auf der Autobahn läuft er so ruhig wie in der Stadt. | По трассе идёт тихо, как по двору. | It’s as quiet on the motorway as in the yard.
Ja. Kein Rucken, kein Rauch, keine Lampe. | Да. Не дёргает, не дымит, ничего не мигает. | Yes. No jerks, no smoke, no lights.
Da gibt es nichts zu beanstanden. | Жаловаться не на что. | Nothing to complain about.
#km
{kmst} Kilometer, stimmt. | {kmst} километров, всё честно. | {kmst} kilometres, that’s right.
Ja, {kmst}. Das passt zum Verschleiß. | Да, {kmst}. Гляньте на педали, они не врут. | Yes, {kmst}. Look at the pedals, they don’t lie.
Echte {kmst}. | Честный, {kmst}. | Genuine, {kmst}.
{kmst}, und seit der Anzeige ist er kaum gefahren. | {kmst}. После объявления только до магазина. | {kmst}. Since the ad, only to the shop and back.
Was auf dem Tacho steht, ist er gelaufen: {kmst}. | Сколько показывает, столько и прошла: {kmst}. | It’s done what it says: {kmst}.
Der Kilometerstand ist echt, {kmst}. | {kmst}. Никто его не трогал. | {kmst}. Nobody’s touched the clock.
#papiere
Alles da: Teil I, Teil II, HU-Bericht. | Всё есть: свидетельство, ПТС, отчёт техосмотра. | All here: registration, title, inspection report.
Fahrzeugschein, Fahrzeugbrief, HU-Bericht, liegt im Handschuhfach. | В бардачке: свидетельство (ZB I), ПТС (ZB II) и отчёт. | In the glovebox: registration (ZB I), title (ZB II) and the report.
Komplett. Beide Teile und der letzte Prüfbericht. | Обе бумаги и последний отчёт. Держите. | Both papers and the last report. There you go.
Ja, alles in dieser Hülle. Teil II habe ich extra herausgesucht. | Всё в папке. ПТС я вчера полдня [искал/искала]. | It’s all in this folder. It took me half a day to find the title.
Papiere sind vollständig, sehen Sie selbst. | В порядке, смотрите сами. | All in order, see for yourself.
Alle da. Bitte nicht mit dem Kaffee drüber. | Все здесь. Только кофе подальше. | All there. Keep the coffee away from them.
#li
Da gibt es etwas: | Есть кое-что: | There is something:
Ehrliche Antwort: | Отвечу честно: | Honest answer:
Das müssen Sie wissen: | Это вы должны знать: | You need to know this:
Ja, und zwar: | Да, вот: | Yes, look:
Ich zähle auf: | Смотрите: | Here’s the list:
Schreiben Sie mit: | Записывайте: | Write this down:
So sieht es aus: | Рассказываю всё: | This is how it is:
#zug
Na ja. Wenn Sie so direkt fragen: | Ну, раз спросили прямо… | Well. Since you ask so directly:
Hm. Eine Kleinigkeit vielleicht: | Хм. Разве что вот: | Hm. Maybe one little thing:
Das wollte ich noch erwähnen: | А, точно, забыл[/а] сказать: | I was meaning to mention:
Jetzt, wo Sie es sagen: | Вот вы сказали, и я вспомнил[/а]: | Now that you say it:
Hm, da war doch was: | Было там что-то… | Hm, there was something:
Nur der Ordnung halber: | Так, чтобы потом не обижались: | Just so nobody’s cross later:
#zug2
Gut, Sie geben ja doch keine Ruhe: | Ладно, вы же не отстанете: | Fine, you won’t let go, will you:
Sie haben mich erwischt: | Поймали: | You’ve got me:
Na schön, dann eben raus damit: | Ну хорошо, хорошо, скажу: | All right, all right, here it is:
Es lässt sich wohl nicht vermeiden: | Ну что тут поделаешь: | There’s no way round it, is there:
#schon
Wie gesagt: | Я же говорил[/а]: | As I said:
Das hatten wir schon: | Мы об этом уже говорили: | We’ve been through this:
Zum zweiten Mal: | Повторю: | Once more:
Die Antwort ist dieselbe geblieben: | Ничего не изменилось: | Nothing has changed:
Gern noch einmal: | Могу и ещё раз: | Happy to repeat it:
#aus
Da kann ich nichts Genaues sagen. | Точно не скажу. | I couldn’t say exactly.
Da bin ich überfragt. | Вот этого не знаю. | You’ve got me there.
Ist mir so nicht aufgefallen. | Внимания не обращал[/а]. | Never noticed.
Kann sein, kann nicht sein. | Может, да. А может, и нет. | Could be. Could be not.
Der Vorbesitzer hat nichts gesagt. | Прошлый хозяин ничего не говорил. | The last owner didn’t say anything.
Schwierige Frage. Schönes Wetter heute. | Интересный вопрос. А погода-то сегодня! | Tricky question. Lovely weather today.
#tell
Blickt dabei auf die eigenen Schuhe. | И смотрит себе под ноги. | Looks down at their own shoes.
Antwortet etwas zu schnell. | И ответ слишком уж быстрый. | The answer comes a bit too fast.
Stellt sich vor den Kotflügel. | И встаёт так, чтобы закрыть крыло. | Moves to stand in front of the wing.
Lacht ohne Grund. | И смеётся, хотя не смешно. | Laughs for no reason.
Prüft plötzlich das Telefon. | И достаёт телефон. | Suddenly checks their phone.
Räuspert sich zweimal. | И откашливается. Дважды. | Clears their throat. Twice.
Tätschelt nervös das Dach. | И похлопывает машину по крыше. | Pats the roof nervously.
Wechselt danach sofort das Thema. | И сразу о другом. | Quickly changes the subject.
#nach
Sonst noch etwas? | Ещё что-нибудь? | Anything else?
Fragen Sie ruhig weiter. | Спрашивайте. | Go on, ask.
Können Sie gern nachprüfen. | Можете проверить. | You’re welcome to check.
Das war alles dazu. | Вот, собственно, и всё. | That’s about it.
Reicht Ihnen das? | Хватит вам? | Will that do?
Mehr weiß ich nicht. | Больше ничего не знаю. | That’s all I know.
#fund0
Das? Das war vorhin noch nicht. | А это откуда? Только что не было. | That? That wasn’t there just now.
Oh. Das ist aber neu. | Ой. Новенькое. | Oh. That’s new.
Das gehört so. Serie. | Так задумано. На заводе. | It’s meant to be like that. Factory.
Da müssen Sie eben erst drangekommen sein. | Это вы сейчас, наверное. | You must have just done that.
Das sehe ich heute zum ersten Mal. | Первый раз вижу. | First time I’ve seen it.
Schmutz. Das ist nur Schmutz. | Это грязь. Обычная грязь. | Dirt. That’s only dirt.
#fund1
Ach das. Wollte ich gerade sagen. | А, это. Я как раз [хотел/хотела] сказать. | Oh, that. I was just going to say.
Stimmt, da war was. | Да, что-то такое было. | Right, there was something.
Gut, dass Sie es ansprechen. | Хорошо, что напомнили. | Good that you mention it.
Das hätte ich fast vergessen. | Чуть не [забыл/забыла]. | I almost forgot.
Darum ist der Preis ja so freundlich. | Поэтому и недорого. | That’s why it’s so cheap.
#fund2
Ja, genau das meinte ich. | Да, про это я и говорил[/а]. | Yes, that’s the one I meant.
Richtig, das ist im Preis berücksichtigt. | Верно, в цене это уже есть. | Right, that’s already in the price.
Gut gesehen. | Глаз у вас хороший. | Well spotted.
Davon habe ich auch ein Foto gemacht. | Я это и [сфотографировал/сфотографировала]. | I took a photo of that too.
Ja. Schön ist das nicht, aber ehrlich. | Да. Некрасиво, зато честно. | Yes. It isn’t pretty, but it’s honest.
#fahrt
Und? Na? Fährt doch! | Ну? Ну? Едет же! | Well? Well? It drives!
So, wieder heil zurück. Was sagen Sie? | Живы! Что скажете? | Back in one piece. What do you say?
Sehen Sie? Alle vier Räder noch dran. | Видите, колёс всё ещё четыре. | See? Still four wheels.
Und, wie hat er sich benommen? | Ну, как вела себя? | So, did it behave?
Lassen Sie den Schlüssel ruhig stecken, wenn Sie ihn nehmen. | Берёте? Тогда ключ можно не вынимать. | Leave the key in if you’re taking it.
Schön war es. Ich steige ungern aus. | Хорошо прокатились. Даже вылезать не хочется. | That was nice. I don’t want to get out.
Jetzt kennen Sie ihn. Also? | Вот и познакомились. Ну как? | Now you’ve met. And?
Ihr Gesicht sagt etwas. Ich weiß nur nicht, was. | У вас лицо что-то говорит. Не пойму что. | Your face says something. I just can’t tell what.
#kurz
Schon fertig? Das war ja nur einmal um die Mülltonne. | Уже? Вы же только мусорку объехали. | Done already? You only went round the bins.
Das war keine Probefahrt, das war Ausparken. | Это не поездка. Это выезд со стоянки. | That wasn’t a drive, that was leaving a parking space.
Der Motor hat noch gar nicht gemerkt, dass er läuft. | Мотор ещё не понял, что его завели. | The engine hasn’t noticed it’s running yet.
Schon zurück? Haben Sie etwas vergessen? | Так быстро? Забыли что-то? | Back already? Forgot something?
#tot
Komisch. Gestern ging er noch. | Странно, вчера заводилась. | Funny. It worked yesterday.
Das macht er sonst nie. | Она так никогда не делает. | It never does that.
Versuchen Sie es mal mit gut zureden. | Поговорите с ней ласково. | Try being nice to it.
Oh. Vielleicht ist er schüchtern. | Ой. Стесняется, наверное. | Oh. Maybe it’s shy.
Eben lief er noch, fragen Sie den Nachbarn. | Только что работала, спросите у соседа! | It was running a minute ago, ask the neighbour!
#kaputt
Sie haben meinen Wagen kaputt gemacht! | Вы её разбили! | You broke my car!
Der war vorhin noch ganz! | Она же целая была! | It was in one piece!
Mein schönes Auto! | Моя красавица! | My beautiful car!
Das wird jetzt aber teuer! | А вот это вам дорого выйдет! | This is going to cost you!
Das zahlen Sie, und zwar gleich! | Заплатите! И прямо сейчас! | You’re paying for that, and right now!
Ich gebe Ihnen zwanzig Minuten, und Sie geben mir das zurück? | На двадцать минут дал[/а] машину, и вот! | I lend it to you for twenty minutes, and this comes back?
#hau
Das war mein Auto! Noch! | Она ещё моя! МОЯ! | That’s still my car! MINE!
Das zahlen Sie! Alles! | Платить будете за всё! | You’re paying for all of it!
Ich habe Zeugen! Mich! | У меня свидетель есть! Я! | I’ve got a witness! Me!
Haben Sie den Führerschein gewonnen? | Где вы права взяли? | Did you win your licence in a raffle?
Das war kein Parkplatz! Das war ein Hindernis! | Там нельзя ставить! Вообще нельзя! | That wasn’t a parking space! That was an obstacle!
Anhalten! Ich will das Blech sehen! | Стойте! Дайте посмотрю, что с ней! | Stop! I want to see the damage!
Der stand da schon immer! | Этот столб всегда тут стоял! | That post has always been there!
#brems
Uff! Mein Frühstück! | Ой! Мой завтрак! | Oof! My breakfast!
Die Bremse geht. Meine Halswirbel nicht mehr. | Тормоза хорошие. Шея уже нет. | The brakes work. My neck doesn’t.
Sanft! Es ist kein Fahrstuhl! | Плавнее! Вы не лифт ведёте! | Gently! It isn’t a lift!
Danke, jetzt kenne ich das Armaturenbrett. | Спасибо, чуть не [поцеловал/поцеловала] стекло. | Thanks, now I know the dashboard.
Gut, der Gurt hält auch. | Зато ремень проверили. | Good, the belt works too.
War da eine Ameise? | Кого пропускали? Муравья? | Was there an ant?
#schnell
Langsam! Wir sind nicht auf der Flucht! | Помедленнее, за нами никто не гонится! | Slow down! Nobody’s chasing us!
Ich bete gerade. | Я уже молюсь. | I’m praying.
Der Blitzer da hinten kennt mich schon! | Меня эта камера в лицо знает! | That speed camera knows me by name!
Das Schild da eben war keine Empfehlung! | На знаке это не совет! | That sign wasn’t a suggestion!
Runter vom Gas, das Knöllchen kommt zu mir! | Сбросьте, штраф мне придёт! | Off the throttle, the fine comes to me!
Ich wollte heute noch zum Essen zu Hause sein! | Я бы ещё хотел[/а] поужинать! Дома! | I was hoping to be home for dinner!
#kurve
Mein Kopf klebt an der Scheibe! | Меня к двери прилепило! | My face is stuck to the window!
Das war mehr Kurve als Straße! | Мы повернули или взлетели? | Was that a turn or a take-off?
Ich sitze jetzt auf Ihrem Schoß, Entschuldigung! | Простите, я у вас на коленях! | Sorry, I’m in your lap now!
Links, rechts, mir ist schlecht! | Туда-сюда, меня сейчас укачает! | Left, right, I feel sick!
Der hat vier Räder. Bitte alle benutzen! | У неё четыре колеса, едьте на всех! | It’s got four wheels. Please use them all!`);

  /* ---------- Kundschaft der Werkstatt: Ergänzung zu service.js, nach Typ und nach Arbeit ---------- */
  /* @ nur am Tor, ~ nur am Telefon */
  const KT = { nett: `
#gr
~Hallo, Sie hören mich gut? Ich stehe extra am Fenster. | Здравствуйте, слышно меня? Я у окна стою, здесь ловит. | Hello, can you hear me? I’m standing by the window, that’s where it works.
~Guten Tag, Ihre Nummer stand auf dem Zettel an der Scheibe. | Добрый день. Ваш номер висит у нас в булочной. | Hello, your number was on a note at the bakery.
~Grüß Gott, ich halte Sie nicht lange auf. Höchstens ein bisschen. | Здравствуйте, я на минутку. Ну, на две. | Hello, I won’t keep you long. Well, a little.
Guten Tag. Man hat Sie mir empfohlen, der Mann vom Kiosk. | Добрый день. Про вас хорошо говорили в газетном киоске. | Hello. The man at the newsstand said you’re good.
@Hallo! Riecht es hier nach Kaffee oder nach Getriebeöl? Beides gut. | Здравствуйте! Кофе пахнет или маслом? Мне и так и так нравится. | Hello! Is that coffee or oil I smell? I like both.
@Einen schönen guten Tag. Lassen Sie sich Zeit, ich habe ein Buch dabei. | Добрый день. Не спешите, у меня книжка с собой. | Good day to you. Take your time, I’ve brought a book.
Hallo, ich glaube, mein Auto möchte zu Ihnen. | Здравствуйте. Кажется, моя машина сама к вам свернула. | Hello. I think my car wants to come to you.
@Guten Tag, ich war früher schon bei Ihrem Vater hier. | Добрый день. Мы ещё к вашему отцу ездили. | Hello, I used to come here when it was your dad’s.
@Hallo. Ich bringe Arbeit und zwei Äpfel mit. | Здравствуйте. [Принёс/Принесла] вам работу и два яблока. | Hello. I’ve brought you some work, and two apples.
#ja
Prima, ich verlasse mich auf Sie. | Вот и хорошо. Я вам доверяю. | Lovely, I’ll leave it to you.
@Sehr gern. Soll ich etwas unterschreiben? | С удовольствием. Где расписаться? | Gladly. Do I sign somewhere?
Das klingt gut. Danke, dass Sie es erklären. | Хорошо. И спасибо, что объяснили по-человечески. | That sounds good. Thanks for explaining it.
#nein
Oh, damit habe ich nicht gerechnet. Das geht leider nicht. | Ой, столько у меня нет. Простите. | Oh, I wasn’t expecting that. I’m afraid I can’t.
Da muss ich passen, aber nichts für ungut. | Придётся отказаться. Вы не обижайтесь. | I’ll have to pass. No hard feelings.
#tag
Schade, bis dahin brauche ich ihn schon. | Жаль, мне раньше надо. | Pity, I need it before that.
Das wird mir zu spät, tut mir leid. | Поздновато. Извините. | That’s too late for me, I’m sorry.`, eilig: `
#gr
~Endlich geht einer ran. Also: | Ну наконец-то! Значит, так: | Finally, somebody picks up. So:
~Ich bin im Zug, gleich kommt ein Tunnel. Schnell: | Я в поезде, сейчас туннель! Быстро: | I’m on a train, tunnel coming up. Quick:
~Hallo? Gut. Ich habe noch zwei Prozent Akku. | Алло! У меня два процента зарядки! | Hello? Good. I’m on two per cent battery.
@Morgen. Keine Zeit. Auto. Hier. | Утро. Времени нет. Машина. | Morning. No time. Car. Here.
@Ich habe in zwanzig Minuten einen Termin, also bitte gleich zum Punkt. | Через двадцать минут совещание, так что сразу: | I’ve got a meeting in twenty minutes, so straight to the point.
@Der Motor läuft noch, so eilig habe ich es. | Спешу, даже мотор не [заглушил/заглушила]! | The engine’s still running, that’s how rushed I am.
Sind Sie dran? Gut. Ich rede, Sie schreiben. | Пишите, я говорю: | Are you there? Good. I talk, you write.
@Mein Taxi wartet. Es geht um den Wagen. | Меня такси ждёт! Машина вот какая: | My taxi’s waiting. It’s about the car.
Ich rufe gleich zurück. Nein, Sie nicht, die andere Leitung. Also: | Перезвоню! Нет, не вам! Так вот: | I’ll call you back. No, not you, the other line. So:
#ja
@Machen Sie. Ich bin schon weg. | Делайте. Меня уже нет. | Do it. I’m already gone.
Passt. Rechnung per Mail. | Да. Счёт на почту. | Fine. Email me the bill.
@Gut, gut. Schlüssel liegt auf dem Tisch. | Хорошо, хорошо! Ключ на стойке! | Good, good. Key’s on the counter.
#nein
Zu teuer, und jetzt bin ich auch noch zu spät. | Дорого, и я опоздал[/а] из-за вас! | Too much, and now I’m late as well.
Nein. Nächster Anruf. | Нет! Следующий! | No. Next call.
#tag
Geht nicht. Ich brauche ihn gestern. | Нет! Мне её надо было вчера! | No good. I need it yesterday.
Da bin ich schon in Stuttgart. | Я в это время буду в Штутгарте! | I’ll be in Stuttgart by then.`, geizig: `
#gr
~Können Sie mich zurückrufen? Nein? Dann fasse ich mich kurz. | Перезвоните мне? Нет? Тогда буду [краток/кратка], это денег стоит. | Could you call me back? No? Then I’ll be brief.
~Guten Tag. Sie sind Nummer sieben auf meiner Liste. | Добрый день. Вы у меня седьмые по списку. Первые шесть не уступили. | Hello. You’re number seven on my list. The first six wouldn’t budge.
~Ich rufe an, weil Hinfahren Sprit kostet. | Звоню, потому что доехать до вас стоит бензина. | I’m calling because driving over costs petrol.
Guten Tag. Gibt es bei Ihnen Mengenrabatt für ein Auto? | Добрый день. А если оптом? Машина, правда, одна. | Hello. Do you do a bulk discount for one car?
Mein Schwager würde es für eine Kiste Bier machen. Er hat nur keine Zeit. | Свояк за ящик пива сделал бы. Но он на диете. | My brother-in-law would do it for a crate of beer. He’s on a diet.
@Hallo. Ist das Anschauen gratis? Dann schauen Sie mal. | Здравствуйте. Посмотреть бесплатно? Вот и смотрите. | Hello. Is looking free? Then have a look.
Ich habe die Teile schon mal im Netz verglichen, nur zur Information. | Цены на детали я уже знаю. Все. Просто говорю. | I’ve already compared the parts online. Just so you know.
@Parken kostet hier nichts, oder? Gut. Dann reden wir. | Стоянка у вас платная? Нет? Тогда поговорим. | Parking’s free here, isn’t it? Good. Then let’s talk.
Ich fange mal mit der Frage an, ob man das nicht auch lassen kann. | Сразу спрошу: а если ничего не делать, это сколько? | Let me start with this: can we not just leave it?
#ja
Einverstanden. Schweren Herzens und mit Quittung. | Ладно. Скрепя сердце. И чек, пожалуйста. | Agreed. With a heavy heart and a receipt.
@Gut, aber das Wischwasser füllen Sie mir umsonst auf. | Хорошо. Омыватель нальёте, раз уж я здесь? | Fine, but you’re filling up my washer fluid for free.
Meinetwegen. Dann gibt es diese Woche eben Nudeln. | Ладно. Неделю едим макароны. | All right. It’ll be pasta this week, then.
#nein
So viel hat ja das halbe Auto gekostet. | Я половину машины за столько купил[/а]. | Half the car cost me that much.
@Ich atme jetzt ruhig weiter und gehe. | Сейчас вдохну, выдохну и уйду. | I’m going to breathe calmly now, and leave.
#tag
Warten kostet mich Busfahrkarten. Nein. | А автобус всё это время кто оплатит? Нет. | Waiting costs me bus tickets. No.
Bis dahin steigt der Preis bestimmt. Lieber nicht. | К тому дню подорожает. Нет. | The price will only go up by then. Better not.`, miss: `
#gr
~Guten Tag. Wird dieses Gespräch aufgezeichnet? Von mir schon. Im Kopf. | Добрый день. Вы нас записываете? Я вас да. В уме. | Hello. Is this call being recorded? By me it is. In my head.
~Mit wem spreche ich? Bitte buchstabieren. | Кто у телефона? По буквам. | Who am I speaking to? Spell it, please.
~Ich habe gestern schon angerufen, um zu hören, ob Sie echt sind. | Я вчера звонил[/а] проверить, есть ли вы на самом деле. | I rang yesterday already, just to hear if you’re real.
@Guten Tag. Ich fotografiere das Auto kurz von allen Seiten, nur für mich. | Добрый день. Сниму машину со всех сторон. Для себя. | Hello. I’ll take photos of the car from all sides. For myself.
Sind Sie hier der Chef, oder sagen Sie das nur? | Вы здесь главный человек? Документ есть? | Are you in charge here, or do you just say that?
@Ich habe die Schrauben markiert. Ich sehe, wenn eine fehlt. | Я пометил[/а] каждый болт. Все двести сорок. | I’ve marked every screw. I’ll know if one’s missing.
Bevor Sie etwas sagen: Der Blinker braucht kein neues Öl. Das weiß ich inzwischen. | В поворотнике масло не меняют, я проверил[/а]. Так что без фокусов. | Before you say anything: indicators don’t need new fluid. I know that now.
Hallo. Mein Kilometerstand ist notiert, der Tankinhalt auch. | Здравствуйте. Пробег записан, бензин записан. Продолжайте. | Hello. I’ve noted the mileage. And the fuel.
Sie haben gute Bewertungen. Das macht mich stutzig. | Отзывы у вас хорошие. Слишком хорошие. | Your reviews are good. That worries me.
#ja
@Gut. Aber ich bleibe dabei stehen. | Ладно. Но я постою рядом. | Fine. But I’m going to stand here and watch.
Einverstanden, und die alten Teile zeigen Sie mir. | Хорошо. Старые детали верните, я их узнаю. | Agreed, and you show me the old parts.
In Ordnung. Ich habe das Gespräch im Kopf mitgeschrieben. | Соглас[ен/на]. Число и время я записал[/а]. | All right. I’ve memorised this conversation.
#nein
Aha. Genau die Summe, vor der ich gewarnt wurde. | Ага! Меня предупреждали именно об этой цифре. | Aha. That’s the very figure they warned me about.
Nein. Ich hole mir eine zweite Meinung. Und eine dritte. | Нет. Спрошу ещё одного. И того, кто проверит его. | No. I’m getting a second opinion. And a third.
#tag
Was machen Sie so lange damit? Nein danke. | И что вы с ней будете делать всё это время? Нет. | What would you be doing with it all that time? No thanks.
Damit Sie in Ruhe etwas finden? Nein. | Чтобы вы спокойно что-нибудь придумали? Нет уж. | So you can find something in peace? No.`, besser: `
#gr
~Hören Sie mal kurz hin, ich halte das Telefon an den Motor. Nein? Gut, dann mit Worten. | Послушайте мотор, я поднёс[/ла] телефон! Не слышно? Тогда расскажу. | Listen, I’m holding the phone to the engine. No? Then I’ll use words.
~Guten Tag, ich brauche jemanden, der ausführt, was ich weiß. | Мне нужны руки. Голова у меня своя. | Hello, I need someone to carry out what I already know.
~Ich könnte es Ihnen am Telefon erklären, dann geht es schneller. | Я вам всё продиктую, вы только крутите. | I could talk you through it on the phone, that’d be quicker.
Kollege! Darf ich Kollege sagen? Ich habe einen Schraubenschlüssel. | Коллега! Можно так? У меня тоже есть ключ на десять. | Hello, colleague! May I say colleague? I own a spanner.
Das ist ganz einfach, ich habe nur keine Hebebühne. Und kein Werkzeug. | Там ерунда. Просто у меня нет подъёмника. И инструмента. И времени. | It’s dead simple, I just haven’t got a lift. Or tools. Or time.
Guten Tag. Die Diagnose habe ich schon gestellt, mit dem Ohr. | Добрый день. Причину я уже нашёл[/ла], на слух. | Hello. I’ve already diagnosed it. By ear.
Achten Sie bitte auf das Drehmoment. Ich weiß, was das ist. | Момент затяжки проверьте. Видите, я слова знаю. | Please mind the torque. I know what that is.
Ich hätte es selbst gemacht, aber dann fehlt Ihnen die Übung. | Я бы и сам[/а], но надо же и вам что-то есть. | I’d have done it myself, but you people need the practice.
Früher konnte man das mit einem Löffel reparieren. | Раньше такое ложкой чинили. | In the old days you fixed that with a spoon.
#ja
Gut. Wenn Sie Fragen haben, rufen Sie mich an. | Хорошо. Застрянете, звоните мне. | Good. If you get stuck, call me.
In Ordnung. Ich sage Ihnen dann, ob es richtig war. | Ладно. Потом приду и проверю. | All right. I’ll tell you afterwards if you did it right.
Einverstanden. Aber links herum lösen, nicht wahr? | Идёт. Откручивается влево, если что. | Agreed. You know it’s anticlockwise to undo, yes?
#nein
Für den Preis lese ich die Anleitung lieber selbst. | За столько я лучше книжку почитаю. | At that price I’d rather read the manual.
Das ist reine Handarbeit, das darf doch nichts kosten. | Это же просто руками, за что тут платить? | It’s only labour, how can that cost anything?
#tag
In der Zeit baue ich Ihnen einen neuen. | Я за это время новую соберу. | I could build you a new one in that time.
So lange? Mit dem richtigen Bit geht das im Stehen. | Сколько?! Там с правильной головкой на минуту работы! | That long? With the right bit it takes a minute.`, unsicher: `
#gr
~Hallo? Bin ich mit einer Werkstatt verbunden oder mit der Warteschleife? | Алло? Это мастерская или автоответчик? | Hello? Is that a workshop or the waiting music?
~Guten Tag, ich habe dreimal aufgelegt, bevor es geklingelt hat. | Добрый день. Я три раза набирал[/а] и три раза бросал[/а]. | Hello, I hung up three times before it rang.
~Störe ich? Ich kann auch später. Oder gar nicht. | Не отвлекаю? Могу потом. Могу совсем не звонить. | Is this a bad time? I can call later. Or not at all.
@Hallo, bin ich hier richtig? Ich war gerade aus Versehen beim Bäcker. | Здравствуйте, я туда попал[/а]? До вас была пекарня. | Hello, am I in the right place? I was at the bakery just now, by mistake.
Guten Tag. Bitte nicht lachen, ja? | Только не смейтесь, ладно? | Hello. Please don’t laugh, okay?
Ich habe etwas gehört. Oder ich habe es mir eingebildet. Im Auto, meine ich. | Она как-то звучит. Или это я себе придумал[/а]. | I heard something. Or I imagined it. In the car, I mean.
@Entschuldigen Sie, ist es schlimm, wenn man einfach so herkommt? | Извините, я без записи. Так можно? | Sorry, is it bad if I just turn up like this?
Ich habe drei Leute gefragt und vier Antworten bekommen. | Я спросил[/а] троих, и у меня теперь четыре мнения. | I asked three people and now I have four opinions.
@Guten Tag. Ich bin ganz langsam hergefahren, mit Warnblinker. | Добрый день. Ехал[/а] к вам двадцать, с аварийкой. | Hello. I drove here very slowly, with the hazards on.
#ja
Gut, wenn Sie das sagen, dann machen wir das. | Хорошо. Если вы говорите, значит, надо. | Well, if you say so, let’s do that.
Danke. Jetzt schlafe ich heute besser. | Спасибо. Хоть высплюсь. | Thank you. I’ll sleep better tonight.
Ja. Muss ich mir etwas merken? Nein? Schön. | Да. Мне ничего не надо запоминать? Ох, хорошо. | Yes. Do I have to remember anything? No? Good.
#nein
Ich glaube, da rufe ich erst meinen Bruder an. | Я сначала брату позвоню, ладно? | I think I’d better call my brother first.
Das ist viel, oder? Ich weiß es ja nicht. Lieber nicht. | Это ведь много? Я просто не знаю. Наверное, нет. | That’s a lot, isn’t it? I wouldn’t know. Better not.
#tag
Oh, dann stehe ich ja so lange ohne da. Lieber nicht. | Ой, а как же я без неё? Нет, лучше не надо. | Oh, I’d be without it all that time. Better not.
Bis dahin mache ich mir zu viele Sorgen. | Я столько не выдержу, я изведусь. | I’d only worry until then.` };
  U.KUNDE = { typ: Object.fromEntries(Object.entries(KT).map(([k, v]) => [k, teile(v)])), werk: teile(`
#rad
Ich brauche einen Radwechsel. Der Kofferraum ist schon voll mit Reifen. | Колёса поменять. Те, другие, в багажнике, еле закрыл[/а]. | I need my wheels swapped. The boot’s already full of tyres.
Von O bis O, sagt man doch, oder? Heute ist irgendein O. | Говорят: с октября до Пасхи. Кажется, мы где-то там. | From October to Easter, they say. I think we’re somewhere in there.
Die anderen Räder sollen drauf, bitte. Die runden. | Поставьте другие. Круглые, если можно. | The other wheels, please. The round ones.
@Einmal umstecken, bitte. Ich trage auch die Räder. Eins davon. | Переобуть бы. Одно колесо я даже сам[/а] донесу. | Just swap them over. I’ll help carry. One.
#reifen
Mein Profil kann man nur noch mit Fantasie erkennen. | Рисунок на шинах остался только в памяти. | You need some imagination to see any tread.
Neue Reifen, bitte. Die alten sind so alt wie meine Nichte. Sie macht Abitur. | Новую резину. Старая ровесница моей племянницы, а та уже замуж выходит. | New tyres, please. The old ones are my niece’s age, and she’s getting married.
Die Reifen haben Risse, man kann darin lesen. | Шины потрескались, хоть судьбу по ним читай. | My tyres have so many cracks you can read them.
Vier Reifen, montiert und gewuchtet. Mehr will ich vom Leben nicht. | Четыре шины, поставить и отбалансировать. И буду счастлив[/а]. | Four tyres, fitted and balanced. That’s all I ask of life.
#bremsv
Beim Bremsen vorn gibt es ein Geräusch wie Besteck in der Schublade. | Торможу, а спереди будто вилки в ящике. | When I brake, the front sounds like a cutlery drawer.
Der Prüfer hat vorne in die Felge geguckt und geseufzt. | Эксперт посветил на передние диски и промолчал. | The inspector looked through my front wheel and sighed.
Vorne sind die Beläge fällig, das sagt jedenfalls die Lampe. | Лампочка говорит: спереди колодкам конец. | The light says the front pads are due.
Er bremst, aber er beschwert sich dabei. | Тормозит. Но ворчит. | It does brake. It just complains about it.
#bremsh
Von hinten kommt so ein Schaben. Der Hund schaut auch schon. | Сзади что-то скрежещет. Даже собака уши поднимает. | There’s a scraping from the back. Even the dog’s noticed.
Beim Räderwechsel hat man mir gesagt, hinten ist kein Belag mehr. | Меняли колёса и сказали: сзади колодок, считай, нет. | When they changed my wheels they said there’s no pad left at the back.
Hinten schleift es. Ich mache dann immer das Radio lauter. | Сзади скребёт. Пока спасаюсь радио, делаю погромче. | It grinds at the back. I just turn the radio up.
#oel
Einmal Ölwechsel, bitte. Mit Filter, ich will ja nicht geizig sein. | Масло поменять. И фильтр, гулять так гулять. | An oil change, please. With filter, let’s live a little.
Der Peilstab ist trocken, obwohl ich zweimal nachgesehen habe. | Щуп сухой. Я его [вытер/вытерла] и ещё раз [проверил/проверила]. Сухой. | The dipstick’s dry. I checked twice.
Am Türrahmen klebt ein Zettel, nach dem ich seit einem Jahr überfällig bin. | На стойке бирка с датой. Я опоздал[/а] на год. | There’s a sticker in the door frame. I’m a year late.
Er bekommt Geburtstag und soll frisches Öl haben. | У машины день рождения. Подарим ей свежее масло? | It’s the car’s birthday. I thought, fresh oil.
#batt
Nach zwei Tagen Stehen ist er tot. Nach dem Überbrücken lebt er wieder. | Два дня постоит, и мёртвая. Прикурю, и опять живая. | After two days it’s dead. Then I jump it and it lives.
Beim Starten gehen alle Lampen aus, sogar meine Laune. | Поворачиваю ключ, и гаснет всё. Включая настроение. | When I start it all the lights go out, and so does my smile.
Die Fernbedienung geht nicht, das Licht ist schwach, und ich habe Frühschicht. | Брелок не берёт, свет тусклый, а мне завтра в шесть на работу. | The remote’s dead, the lights are dim, and I’m on the early shift.
#wisch
Der Fahrerwischer malt mir einen Regenbogen. | Дворник рисует мне на стекле радугу. | The wiper on my side paints me a rainbow.
Bei Regen fahre ich nach Gehör. Neue Wischer, bitte. | В дождь еду на слух. | In the rain I drive by ear. New wipers, please.
Ein Stück Gummi hängt lose herunter und winkt. | От щётки оторвался хвостик и машет встречным. | There’s a bit of rubber hanging off, waving at people.
#lampe
Die Polizei war sehr freundlich, aber ich soll das Licht machen lassen. | Остановила полиция. Вежливо. Но лампочку велели поменять. | The police were very nice. But I have to get the light fixed.
Vorne ist eine Birne durch. Mein Finger passt da nicht rein. | Лампочка перегорела, а рука туда не пролезает. | A bulb’s gone at the front. My hand won’t fit in there.
Meine Garagenwand ist abends nur noch halb hell. | Заезжаю вечером в гараж, а видно только полгаража. | In the evening only half of my garage wall is lit.
#luft
Ich habe den Filter gesehen. Darin wohnt jemand. | Видел[/а] я этот фильтр. Там уже кто-то живёт. | I’ve seen that filter. Somebody lives in it.
Der Luftfilter war zuletzt dran, als ich noch Haare hatte. | Когда его меняли, у меня ещё были волосы. | Last time that filter was changed, I had hair.
Er schluckt mehr und atmet schwer. Wie mein Onkel. | Ест больше, дышит тяжело. Прямо как мой дядя. | It drinks more and breathes heavily. Like my uncle.
#kerz
Beim Kaltstart läuft er erst auf drei Beinen, dann auf vier. | С утра бежит на трёх ногах, потом вспоминает про четвёртую. | In the morning it runs on three legs, then it remembers the fourth.
Zündkerzen, bitte. Ich habe eine im Heft abgehakt, die gar nicht gemacht wurde. | Свечи бы. В книжке стоит, что меняли, а они об этом не знают. | Spark plugs, please. The book says they were done. The plugs don’t know about it.
Er stottert beim Gasgeben, ganz leicht. Ich auch, wenn ich nervös bin. | Газ нажму, а она заикается. Как я перед начальником. | It stutters when I put my foot down. So do I, when I’m nervous.`) };

  /* ---------- Inserate: erster Satz und Bausteine ---------- */
  U.TEXT = teile(`
#erst2
Verkaufe meinen {wagen} aus dem Jahr {bj}. | Продаю {wagen}, {bj} год. | Selling my {wagen} from {bj}.
Zum Verkauf steht ein {wagen} mit {kmst} km. | {wagen}, на одометре {kmst} км. | For sale: {wagen}, {kmst} km.
Nach vielen Jahren trennen sich unsere Wege. | Долго ездили вместе, пора расставаться. | After many years together, it’s time to part.
{wagen}, angemeldet oder abgemeldet siehe oben, ansonsten wie beschrieben. | {wagen}. Есть ли номера, написано выше, остальное ниже. | {wagen}. Registered or not, see above. The rest is below.
Biete einen ehrlichen Alltagswagen. | Обычная честная машина, чтобы ездить каждый день. | An honest car for every day.
Der Wagen wurde täglich gefahren und nie geschont, aber immer gepflegt. | Работала каждый день, но её берегли. | Used daily, never spared, always looked after.
Schweren Herzens abzugeben. | Продаю, а сердце не на месте. | I’m selling it with a heavy heart.
Hier kommt kein Schnäppchen, sondern ein ordentliches Auto. | Ничего сверхъестественного, просто хорошая машина. | Not a bargain. Just a decent car.
Kurz und knapp: {bj}, {kmst} km, fährt gut. | {bj} год, {kmst} км, едет хорошо. Вот и всё. | In short: {bj}, {kmst} km, drives well.
Unser {wagen} sucht neue Leute. | Наша {wagen} ищет новую семью. | Our {wagen} is looking for new people.
Aus zweiter Garage, erste Pflege. | Ночевала в гараже, на улице не мёрзла. | Second garage, first-class care.
Bitte erst lesen, dann schreiben. | Дочитайте до конца, потом пишите. | Please read first, then write.
#erst1
{wagen} abzugeben. | {wagen}. Продаю. | {wagen} for sale.
Verkaufe Auto. | Продаётся машина. | Selling a car.
Steht hier rum, muss weg. | Стоит без дела, место занимает. | It’s in the way, it has to go.
{bj}er {wagen}, wie auf den Bildern. | {wagen}, {bj} год, как на фото. | {bj} {wagen}, as in the pictures.
Fährt, bremst, hupt. | Едет, тормозит, гудит. | Drives, stops, honks.
Wer sucht, der findet, unter anderem diesen Wagen. | Искали? Нашли. | You were looking. You found it.
Ein Auto mit Geschichte. | Машина с прошлым. | A car with a past.
Vier Räder, ein Lenkrad, ein Preis. | Руль, четыре колеса, цена. | Four wheels, one steering wheel, one price.
Für den Preis ein faires Angebot. | Сколько стоит, столько и отдаю. | You get what you pay for.
Nicht schön, aber da. | Не красавица, зато есть. | Not pretty, but it’s there.
#klein
Etwas Zuwendung kann er gebrauchen. | Руки приложить не помешает. | It could do with some love.
Ein paar Sachen stehen demnächst an. | Кое-что скоро попросится в ремонт. | A few things will be due soon.
Bilder sagen mehr als ich. | На фото всё видно, даже больше. | The pictures say more than I do.
Hat halt gelebt. | Жизнь её потрепала. | It’s had a life.
Wer schrauben kann, ist klar im Vorteil. | Кто дружит с ключами, тому повезёт. | Handy people will have the edge.
Nichts für Leute mit weißen Handschuhen. | В белых перчатках не приезжать. | Not for people in white gloves.
#gut
Gefahren wurde er von einer Person, die bremsen konnte. | Ездил один человек, и он умел тормозить. | One driver, who knew how to brake.
Wer Fragen hat, bekommt Antworten. | Спрашивайте, отвечу. | Ask and you’ll get an answer.
Alle Fragen beantworte ich, auch unbequeme. | Отвечу и на неприятные вопросы. | I answer every question, awkward ones too.
Gern mit eigener Hebebühne oder Werkstatt prüfen. | Хотите поднять её у себя в сервисе? Пожалуйста. | Bring it to your own garage and look underneath, I don’t mind.
Letzte Rechnung vom Frühjahr liegt im Handschuhfach. | Последний чек, весенний, лежит в бардачке. | The last bill, from spring, is in the glovebox.
Innen sauber, außen ehrlich. | Внутри чисто, снаружи как есть. | Clean inside, honest outside.
Nichts verschwiegen, nichts beschönigt. | Ничего не прячу и не приукрашиваю. | Nothing hidden, nothing dressed up.
#prahl
ACHTUNG, bitte erst hinsetzen! | СЯДЬТЕ, а потом читайте!!! | WARNING, sit down first!!!
Traumwagen, Traumzustand, Traumpreis. Bitte kneifen. | Мечта! За мечтательную цену! Протрите глаза! | Dream car, dream condition, dream price. Pinch me!
Wer das liest, hat schon gewonnen!!! | Вы это читаете? Значит, уже выиграли!!! | If you’re reading this, you’ve already won!!!
{wagen} in Vollausstattung (Räder, Lenkrad, Türen). | {wagen}, полный фарш: руль, колёса, двери! | {wagen}, fully loaded (wheels, steering wheel, doors)!
Hat nie einen Regentropfen gesehen, nur Schauer. | Дождя не видела! Только ливни! | Never seen a drop of rain, only showers!
So einen {wagen} finden Sie kein zweites Mal. Hoffentlich. | Второй такой {wagen} нет. И слава богу. | You won’t find a second {wagen} like this. Hopefully.
Oma-Fahrzeug, Oma war Rallyefahrerin. | Ездила бабушка! Бабушка гоняла ралли! | Granny’s car! Granny did rallies!
Fünf Sterne von mir selbst. | Пять звёзд! Ставлю сам[/а] себе! | Five stars! From me!
Deutschlands wohl schönster {wagen}! | Самая красивая {wagen} в стране, я проверял[/а]! | Probably the most beautiful {wagen} in the country!
Bei dem Anblick bremsen sogar Busse. | Перед ней тормозят автобусы! И голуби! | Even buses stop to look!
#platz
{wagen}, {bj}, frisch eingetroffen. | {wagen}, {bj} год, только приехала. | {wagen}, {bj}, just in.
Aus Inzahlungnahme, Vorbesitz bekannt. | Сдали нам в счёт новой, хозяин известен. | Part exchange, previous owner known.
Mit Ankaufbericht zum Mitnehmen. | Отдаём вместе с отчётом, как принимали. | Comes with our intake report.
Öffnungszeiten beachten, Hupen zwecklos. | Часы работы на воротах. Гудеть бесполезно. | Mind the opening hours. Honking won’t help.
Jetzt mit gratis Fußmatten. | Сейчас в придачу коврики. | Now with free floor mats.
Bei uns ohne Termin, Kaffee vorhanden. | Без записи. Кофе есть. | No appointment needed. There is coffee.
#kies
{wagen}, wie gesehen, so gekauft. | {wagen}. Что видите, то и берёте. | {wagen}. What you see is what you buy.
Kein Telefonat, einfach kommen. | Не звонить. Приезжать. | Don’t call. Come.
Nur Bargeld. Keine Fragen. | Наличные. Вопросов не надо. | Cash only. No questions.
Letzte Fahrt oder neues Leben, Sie entscheiden. | На последний рейс или на вторую жизнь, решайте сами. | Last trip or second life, you decide.
#vork
Verkaufe wegen Hochzeit in Dubai. Auto ist schon in Container, Lieferung zwei Tage nach Anzahlung. | Свадьба в Дубае, уезжаю. Машина уже в контейнере, привезут через два дня после задатка. | Selling because of wedding in Dubai. Car is already in container, delivery two days after deposit.
Bin Arzt auf Missionsschiff. Treuhand-Firma regelt alles, bitte 300 € Reservierung. | Я врач, служу на корабле. Всем занимается посредник, бронь 300 €. | I am doctor on hospital ship. Trust company do everything, please 300 € for reservation.
Erbschaft, Notar in Übersee. Papiere kommen per Kurier nach Zahlung. | Досталась в наследство, нотариус за океаном. Бумаги привезёт курьер, когда заплатите. | Inheritance, lawyer is overseas. Papers come with courier after payment.
#titel0
KEIN SCHERZ, wirklich dieser Preis | НЕ ШУТКА, правда столько стоит | NOT A JOKE, that really is the price
absoluter Hingucker!!! | прохожие оборачиваются!!! | heads will turn!!!
einmalig, letzte Chance | одна такая, завтра не будет | one of a kind, last chance
SHOWROOM-ZUSTAND | КАК ИЗ САЛОНА | SHOWROOM CONDITION
Vollausstattung, sogar Aschenbecher | полный фарш, даже пепельница есть | fully loaded, even has an ashtray
#titel1
wie gesehen | как есть | as seen
muss weg | надо продать | must go
mit Patina | с характером | with patina
fahrbereit | доедет сама | drives
viel Auto für wenig Geld | машины много, денег мало | lots of car, little money`);
})(globalThis);
