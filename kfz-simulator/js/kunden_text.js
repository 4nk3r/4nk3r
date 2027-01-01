/* Sätze der Werkstattkundschaft nach technischem Verständnis: 0 ahnungslos, 1 hat etwas gehört, 2 kennt sich aus, 3 Profi, der sich nicht die Hände schmutzig machen will.
   Deutsch | Russisch | Englisch, in jeder Sprache eigenständig geschrieben. [m/w] je nach Person. */
(function (G) {
  const K = (G.KFZ = G.KFZ || {}), Z = (s) => s.trim().split('\n').map((l) => { const [de, ru, en] = l.split('|').map((x) => x.trim()); return { de, ru, en }; });
  K.KTEXT = {
    /* nach der Beanstandung: was die Person sich selbst dazu denkt */
    denkt: [Z(`
Ich habe die Musik lauter gedreht, aber es ging nicht weg. | Я музыку погромче сделал[/а], не помогло. | I turned the music up, but it didn’t go away.
Ist das schlimm? Ich muss am Wochenende zu meiner Schwester. | Это серьёзно? Мне в субботу к сестре ехать. | Is that bad? I’m driving to my sister’s at the weekend.
Vielleicht hat er Hunger. Also Öl. Oder Wasser. Was trinkt so ein Auto? | Может, она пить хочет? Масло там, воду. Что они вообще пьют? | Maybe it’s thirsty. Oil, or water. What do cars drink?
Mein Nachbar sagt, das ist der Motor. Ich wollte fragen, wo der ist. | Сосед говорит, это мотор. А он у неё где? | My neighbour says it’s the engine. Which end is that?
Ich drücke auf nichts, ehrlich. Ich lenke nur. | Я ничего не трогал[/а], честно. Только руль. | I haven’t touched anything, I promise. I only steer.
Gestern ging es noch. Vorgestern auch, glaube ich. | Вчера же ехала! И позавчера вроде тоже. | It was fine yesterday. And the day before, I think.
Im Handbuch steht etwas darüber, aber auf Seite 300. | В инструкции про это есть. Страница триста, я не дочитал[/а]. | There’s something about it in the handbook, but it’s on page 300.
Können Sie da mal reinschauen? Ich traue mich nicht an die Klappe. | Загляните, а? Я капот открывать боюсь. | Could you have a look inside? I’m scared of the bonnet.
Ich habe es fotografiert. Es ist leider nur mein Daumen drauf. | Я сфотографировал[/а]! Правда, вышел один палец. | I took a photo. It’s mostly my thumb.
Brauche ich dafür eine neue Batterie? Die Fernbedienung brauchte auch eine. | Может, батарейку поменять? В пульте вот помогло. | Does it need new batteries? The remote control did.`), Z(`
Im Forum steht, das ist fast immer die Lambdasonde. | На форуме пишут, что это почти всегда лямбда-зонд. | The forum says it’s nearly always the lambda sensor.
Mein Schwager hatte das auch, bei ihm war es ein Kabel. | У шурина было то же самое, там оказался провод. | My brother-in-law had that, and it turned out to be a wire.
Ich habe ein Video gesehen. Der Mann hat nur einmal dagegen geklopft. | Я видел[/а] ролик, мужик просто стукнул разок, и всё. | I watched a video. The guy just tapped it once.
Ich tippe auf einen Sensor. Es ist doch heute immer ein Sensor. | Думаю, датчик. Сейчас всегда датчик. | I’m guessing a sensor. It’s always a sensor these days.
Den Ölstand habe ich geprüft. Der Stab war jedenfalls nass. | Масло я проверил[/а]. Щуп мокрый, значит, есть. | I checked the oil. The stick was wet, anyway.
Kann man da nicht einfach die Software neu aufspielen? | А просто перепрошить нельзя? | Can’t you just reinstall the software?
In der letzten Werkstatt hieß es, das sei normal. Ist das normal? | В прошлом сервисе сказали, так и должно быть. Должно? | The last garage said that’s normal. Is that normal?
Ich habe schon einen Zusatz in den Tank gekippt. Aus der Werbung. | Я уже залил[/а] присадку в бак. Ту, из рекламы. | I’ve already put an additive in the tank. The one from the advert.
Zündkerzen habe ich bestellt. Passt das zu dem Problem? | Я на всякий случай свечи заказал[/а]. Подойдут к такому? | I’ve ordered spark plugs, just in case. Would those help?
Hat das etwas mit dem Wetter zu tun? Im Radio sagten sie Tiefdruck. | Это не из-за погоды? По радио говорили, давление упало. | Could it be the weather? They said low pressure on the radio.`), Z(`
Ich habe zwei Wochen darauf geachtet. Es ist keine Einbildung. | Две недели следил[/а]. Мне не кажется. | I’ve been watching it for two weeks. I’m not imagining it.
Ich habe aufgeschrieben, wann es auftritt. Der Zettel liegt auf dem Sitz. | Я записал[/а], когда это бывает. Листок на сиденье. | I’ve written down when it happens. The note’s on the seat.
Geraten habe ich lange genug. Jetzt soll jemand messen. | Гадать мне надоело. Пусть теперь кто-нибудь померит. | I’ve done enough guessing. Time somebody measured something.
Ich hätte es selbst gemacht, aber mir fehlt die Bühne. | Сделал[/а] бы сам[/а], только подъёмника нет. | I’d have done it myself, but I don’t have a lift.
Bitte nicht auf Verdacht tauschen. Erst messen, dann reden wir. | Только не меняйте наугад. Сначала померить, потом поговорим. | Please don’t swap parts on a hunch. Measure first, then we’ll talk.
Bis hierher bin ich selbst gekommen. Für den Rest fehlt mir das Werkzeug. | До этого места дош[ёл/ла] сам[/а]. Дальше нужен ваш инструмент. | I got this far on my own. The rest needs your tools.
Den Wartungsplan habe ich dabei, alles eingetragen. | Сервисная книжка со мной, там всё записано. | I’ve brought the service book, it’s all filled in.
Ein Bekannter hat den Fehler ausgelesen, der Zettel liegt im Handschuhfach. | Знакомый считал коды, бумажка в бардачке. | A friend read the codes, the note’s in the glovebox.`), Z(`
Ich habe zwanzig Jahre geschraubt. Mein Rücken hat gekündigt, ich nicht. | Двадцать лет сам[/а] крутил[/а] гайки. Спина уволилась, а я ещё держусь. | I did this for twenty years. My back handed in its notice, I didn’t.
Ich ahne, was es ist. Ich sage nichts, sonst suchen Sie nur dort. | Догадываюсь, что это. Но не скажу, а то искать будете только там. | I’ve a fair idea what it is. I won’t say, or you’ll only look there.
Sie machen das bitte mit Drehmoment, nicht nach Gefühl. | Затягивать динамометрическим, пожалуйста, а не «на глазок». | Torque wrench, please, not by feel.
Zeigen Sie mir hinterher die Messwerte. Nicht die Rechnung, die Messwerte. | Потом покажете мне замеры. Не счёт, а именно замеры. | Show me the readings afterwards. Not the bill, the readings.
Ich könnte es selbst. Aber ich habe ein weißes Hemd an und heute Karten fürs Theater. | Я бы и сам[/а] сделал[/а]. Но на мне белая рубашка, а вечером театр. | I could do it myself. But this is a white shirt, and I’ve got theatre tickets.
Erst die einfachen Sachen, dann die teuren. Sie wissen schon. | Сначала простое, потом дорогое. Ну, вы в курсе. | Simple things first, expensive things second. But you knew that.
Die Kiste hat mich nie interessiert. Die Autos anderer Leute schon. | Чужие машины чинил[/а] всю жизнь, на свою рука не поднимается. | I’ve fixed other people’s cars all my life. Never my own.
Wenn Sie dort eine Schelle sehen, die nicht ab Werk ist: Die war ich. 2014. | Увидите там незаводской хомут, это мой. Две тысячи четырнадцатый год. | If you find a hose clip that isn’t original, that was me. 2014.`)],
    /* dasselbe bei einfachen Arbeiten: Öl, Räder, Lampen */
    dienst: [Z(`
Ich dachte, das hält alles für immer. Wie ein Kühlschrank. | Я думал[/а], это всё навсегда. Как холодильник. | I thought these things lasted forever. Like a fridge.
Tut das weh? Also mir, auf der Rechnung? | Это больно? В смысле, моему кошельку? | Will it hurt? My wallet, I mean.
Mein Auto heißt übrigens Horst. Falls Sie mit ihm reden. | Её зовут Ласточка, если вдруг захотите поговорить. | The car’s called Horst, by the way. In case you talk to it.
Brauchen Sie dafür den Schlüssel oder geht das von außen? | Вам для этого ключ нужен или так справитесь? | Do you need the key for that, or can you do it from outside?
Ich kann gern eine Lampe halten. Mehr kann ich nicht. | Могу фонарик подержать. Больше ничего не умею. | I can hold a torch. That’s the extent of it.`), Z(`
Im Netz steht, das dauert zehn Minuten. Stimmt das? | В интернете пишут, что это на десять минут. Правда? | Online it says ten minutes. Is that right?
Ich wollte es selbst machen, dann kam das dritte Video und ein anderer Rat. | Хотел[/а] сам[/а], но в третьем ролике посоветовали совсем другое. | I was going to do it myself, then the third video said something else.
Nehmen Sie bitte Markenware. Oder ist das auch nur Werbung? | Только поставьте фирменное. Или это всё реклама? | Use a proper brand, please. Or is that just advertising?
Bei meinem Kollegen wurde da gleich noch fünferlei gefunden. | У коллеги вот так же приехали, и нашли ещё пять поломок. | My colleague went in for the same and they found five other things.`), Z(`
Ich habe mir die Freigabe des Herstellers notiert, hier. | Допуск от завода я выписал[/а], держите. | I’ve written down the manufacturer’s spec, here.
Die Rechnung hebe ich auf, das hilft beim Verkauf. | Счёт сохраню, при продаже пригодится. | I’ll keep the bill, it helps when I sell.
Die Arbeit ist einfach, aber auf dem Parkplatz ist es verboten. | Работа простая, но во дворе это делать запрещено. | It’s an easy job, just not allowed in a car park.
Schreiben Sie es bitte ins Serviceheft, mit Stempel. | Отметьте в сервисной книжке, пожалуйста, с печатью. | Please put it in the service book, with a stamp.`), Z(`
Davon habe ich Tausende gemacht. Diesen macht bitte jemand anders. | Я таких тысячи сделал[/а]. Эту пусть сделает кто-нибудь другой. | I’ve done thousands of these. Somebody else can do this one.
Ich gucke nicht hin. Gut, einmal. | Я не смотрю. Ну ладно, одним глазком. | I’m not looking. All right, one peek.
Zu Hause habe ich alles dafür, außer Lust. | Дома для этого есть всё, кроме желания. | I’ve got everything for it at home except the will.
Neue Dichtung, richtiges Drehmoment, und ich bin still. | Новая прокладка, верная затяжка, и я молчу. | New seal, right torque, and you won’t hear a word from me.`)],
    /* Zusage */
    ja: [Z(`
Ja, bitte. Ich verstehe davon nichts, aber Sie sehen vertrauenswürdig aus. | Давайте. Я в этом ни бум-бум, но вы внушаете доверие. | Yes, please. I don’t understand a word, but you look trustworthy.
Gut. Muss ich dabei sein oder tut ihm das nicht weh? | Хорошо. Мне рядом постоять? Ей не больно? | All right. Should I stay, or doesn’t it hurt?
Machen Sie ihn einfach wieder heil. | Просто сделайте, чтобы ездила. | Just make it better.
Einverstanden. Der Schlüssel ist der mit dem Plüschhasen. | Договорились. Ключ вон тот, с плюшевым зайцем. | Deal. The key’s the one with the fluffy rabbit.
Super. Und machen Sie bitte auch das Lämpchen aus. | Отлично. И лампочку эту погасите, пожалуйста. | Great. And please make the little light go away.`), Z(`
Klingt vernünftig. Ich lese mich bis dahin ein. | Звучит разумно. Я пока ещё почитаю. | Sounds sensible. I’ll read up in the meantime.
In Ordnung. Und wenn es doch der Sensor war, sagen Sie Bescheid. | Ладно. А если всё-таки датчик, скажите. | Fine. And if it was the sensor after all, let me know.
Passt. Das Internet meinte mehr. | Годится. В интернете пугали сильнее. | Works for me. The internet said more.
Machen wir. Darf ich zusehen? Ich fasse nichts an. | По рукам. А посмотреть можно? Руками не трогаю. | Let’s do it. Can I watch? I won’t touch anything.`), Z(`
Fairer Kurs. Heben Sie mir die Altteile auf. | Честная цена. Старые детали оставьте мне. | Fair price. Keep the old parts for me.
Einverstanden. Rufen Sie an, bevor Sie etwas zusätzlich tauschen. | Соглас[ен/на]. Если найдёте что-то ещё, сначала позвоните. | Agreed. Call me before you replace anything extra.
Ja. Schreiben Sie bitte den Kilometerstand mit auf. | Да. И пробег в бумагу впишите, пожалуйста. | Yes. Put the mileage on the paperwork, please.
So machen wir es. Ich bin pünktlich wieder da. | Так и сделаем. Вернусь минута в минуту. | Let’s do that. I’ll be back on the dot.`), Z(`
In Ordnung. Ich schaue Ihnen nicht auf die Finger. Nur aus Gewohnheit ein bisschen. | Ладно. Стоять над душой не буду. Разве что чуть-чуть, по привычке. | Fine. I won’t breathe down your neck. Well, a bit. Old habit.
Der Preis stimmt. Das hätte ich auch genommen. | Цена правильная. Я бы столько же взял[/а]. | That price is right. I’d have charged the same.
Gut. Und wenn eine Schraube abreißt, rufen Sie mich an, ich kenne den Trick. | Хорошо. Сорвёте болт, звоните, я знаю, как его достать. | Good. If a bolt shears, call me, I know the trick.
Machen Sie. Ich setze mich hin und genieße, dass es nicht mein Rücken ist. | Приступайте. А я посижу и порадуюсь, что спина не моя. | Go ahead. I’ll sit here and enjoy it not being my back.`)],
    /* zu teuer, mit Gegenangebot {p} */
    gegen: [Z(`
Oh. So viel habe ich für mein Fahrrad bezahlt. Geht es auch für {p}? | Ой. У меня велосипед столько стоил. А за {p} можно? | Oh. That’s what my bike cost. Could you do {p}?
Ich weiß nicht, ob das viel ist. Meine Mutter sagt, ich soll {p} sagen. | Я не знаю, много это или мало. Мама велела сказать {p}. | I don’t know if that’s a lot. My mum told me to say {p}.
Hm. Und ohne das mit dem Motor? {p}? | Хм. А если мотор не трогать? За {p}? | Hm. And if we leave out the engine bit? {p}?
Ich hatte an {p} gedacht. Einfach so, aus dem Bauch. | Я рассчитывал[/а] на {p}. Просто так показалось. | I was thinking {p}. Just a feeling.`), Z(`
Im Internet kostet das {p}. Mit Versand. | В интернете это {p}. С доставкой. | Online it’s {p}. Including delivery.
Mein Schwager zahlt dafür {p}. Er kennt aber jemanden. | Шурин за такое отдаёт {p}. Но у него там знакомый. | My brother-in-law pays {p}. Mind you, he knows a guy.
Sagen wir {p}, und ich schreibe eine gute Bewertung. | Давайте {p}, а я напишу хороший отзыв. | Call it {p} and I’ll leave a nice review.
Das ist über dem Durchschnitt. {p} wäre die Mitte. | Это выше средней. Средняя {p}, я смотрел[/а]. | That’s above average. Average would be {p}.`), Z(`
Das Teil kostet im Laden die Hälfte. {p}, und wir sind uns einig. | Деталь в магазине вдвое дешевле. Давайте {p}, и договорились. | That part’s half the price in the shop. {p} and we have a deal.
So viel Arbeitszeit steckt da nicht drin. {p}. | Столько часов там нет. {p}. | There aren’t that many hours in it. {p}.
Ich bringe ihn seit Jahren irgendwohin, ich kenne die Preise. {p}. | Я не первый год по сервисам езжу, цены знаю. {p}. | I’ve been taking cars to garages for years. {p}.`), Z(`
Kollege, bitte. Das sind sechs Arbeitswerte, keine zehn. {p}. | Коллега, ну. Там шесть единиц работы, а не десять. {p}. | Come on, colleague. That’s six units, not ten. {p}.
Ihren Einkaufspreis kenne ich. {p} lässt Ihnen noch genug übrig. | Закупочную цену я знаю. При {p} вам ещё хватит. | I know your trade price. {p} still leaves you enough.
Netter Versuch. {p}. | Хорошая попытка. {p}. | Nice try. {p}.`)],
    nein: [Z(`
Dann fahre ich lieber Bus. Der geht nie kaputt. | Тогда я лучше на автобусе. Он не ломается. | I’ll take the bus, then. That never breaks.
Nein, das traue ich mich nicht auszugeben. | Нет, столько тратить страшно. | No, I daren’t spend that.
Ich frage erst meinen Mann. Oder Ihren Kollegen. | Я сперва дома спрошу. Или у другого мастера. | I’ll ask at home first. Or another garage.`), Z(`
Dann warte ich auf ein Angebot im Internet. | Тогда подожду скидок в интернете. | I’ll wait for an offer online, then.
Ich hole mir noch eine zweite Meinung. Und eine dritte. | Схожу за вторым мнением. И за третьим. | I’ll get a second opinion. And a third.
Nein danke. Das Video sagte etwas anderes. | Нет, спасибо. В ролике говорили другое. | No thanks. The video said otherwise.`), Z(`
Dann mache ich es auf der Mietbühne. | Тогда арендую подъёмник и сделаю сам[/а]. | Then I’ll rent a lift and do it myself.
Zu dem Preis kaufe ich lieber das Werkzeug. | За такие деньги я лучше инструмент куплю. | For that money I’ll buy the tools.
Schade, der Hof sieht ordentlich aus. | Жаль, у вас тут порядок. | Pity, it’s a tidy place.`), Z(`
Dann ziehe ich doch das alte Hemd an. | Что ж, придётся надеть старую рубашку. | Right, old shirt it is.
So habe ich auch kalkuliert. Dann war ich pleite. | Я тоже так считал[/а]. А потом закрылся сервис. | I used to price like that. Then I went bust.
Nein. Aber ehrlich gemeint: schöner Werkstattwagen. | Нет. Но тележка у вас хорошая, это я честно. | No. But I mean it: nice tool trolley.`)],
    /* bemerkt: Der Fehler ist noch da, zweite Chance */
    merkt: [Z(`
Er macht es immer noch! Ich bin nur einmal um den Block gefahren. | Она опять! Я только вокруг дома объехал[/а]. | It’s still doing it! I only went round the block.
Das Lämpchen ist wieder da. Hat es Sie nicht gemocht? | Лампочка снова горит. Вы ей не понравились? | The little light’s back. Didn’t it like you?`), Z(`
Im Forum steht, das müsste jetzt weg sein. Ist es aber nicht. | На форуме пишут, что после этого проходит. А не прошло. | The forum says it should be gone now. It isn’t.
Ich will nicht drängeln, aber das Geräusch ist genau dasselbe. | Не хочу придираться, но звук тот же самый. | I don’t want to be difficult, but it’s exactly the same noise.`), Z(`
Ich bin Probe gefahren. Derselbe Fehler, dieselbe Drehzahl. | Я проехал[/а]. Та же поломка на тех же оборотах. | I took it for a drive. Same fault, same revs.
Das war es nicht. Messen Sie bitte noch einmal. | Дело было не в этом. Померьте ещё раз, пожалуйста. | That wasn’t it. Measure again, please.`), Z(`
Noch auf Ihrem Hof habe ich es gehört. Zweiter Versuch, Kollege. | Я услышал[/а] это ещё у вас во дворе. Вторая попытка, коллега. | I heard it before I left your yard. Second try, colleague.
Sie haben ein gutes Teil gegen ein gutes Teil getauscht. Weiter suchen. | Вы поменяли хорошую деталь на хорошую. Ищите дальше. | You swapped a good part for a good part. Keep looking.`)],
    /* Bewertung im Netz: gut */
    gut: [Z(`
Er fährt wieder! Ich weiß nicht, was sie gemacht haben, aber es roch nach Arbeit. | Ездит! Не знаю, что там сделали, но пахло работой. | It drives again! No idea what they did, but it smelled of hard work.
Sehr freundlich, und das Lämpchen ist aus. | Очень вежливо, и лампочка погасла. | Very friendly, and the little light is off.
Ich habe Kuchen vorbeigebracht. Wurde angenommen. | Прив[ёз/езла] им пирог. Взяли. | I brought them a cake. They accepted it.`), Z(`
Es war etwas anderes als im Forum. Aber jetzt ist es gut. | Оказалось не то, что на форуме. Зато починили. | It wasn’t what the forum said. But it’s fixed.
Alles erklärt, sogar zweimal. Danke. | Всё объяснили, и даже два раза. Спасибо. | Explained everything, twice even. Thank you.
Schneller fertig, als mein Video dauerte. | Сделали быстрее, чем шёл мой ролик. | Done quicker than my video took to play.`), Z(`
Erst gemessen, dann getauscht. So muss das. | Сначала померили, потом поменяли. Так и надо. | Measured first, replaced second. As it should be.
Altteile lagen im Kofferraum, Rechnung nachvollziehbar. | Старые детали в багажнике, счёт понятный. | Old parts in the boot, bill makes sense.
Saubere Arbeit, auch da, wo man nicht hinsieht. | Чисто сделано, даже там, куда никто не смотрит. | Tidy work, even where nobody looks.`), Z(`
Ich habe nachgezogen, aus Gewohnheit. Es gab nichts nachzuziehen. | Проверил[/а] затяжку, по привычке. Подтягивать нечего. | I went round with a torque wrench, out of habit. Nothing to tighten.
Hätte ich nicht besser gemacht. Höchstens lauter geflucht. | Лучше я бы не сделал[/а]. Только ругался бы громче. | I couldn’t have done better. Louder, maybe.
Den Laden merke ich mir. | Запомню эту мастерскую. | I’ll remember this place.`)],
    /* mittelmäßig */
    mittel: [Z(`
Er fährt. Warum es so lange dauerte, habe ich nicht verstanden. | Едет. Почему так долго, не понял[/а]. | It drives. I didn’t understand why it took so long.
Ganz nett. Im Auto lag danach ein Schraubenzieher. | Неплохо. Только в салоне осталась отвёртка. | Quite nice. There was a screwdriver left in the car.`), Z(`
Läuft wieder, aber ich habe mehr erwartet. | Работает, но ждал[/а] большего. | It runs again, but I expected more.
In Ordnung. Das nächste Mal vergleiche ich vorher. | Нормально. В следующий раз сравню цены заранее. | All right. Next time I’ll compare first.`), Z(`
Fehler weg, Handabdrücke auf dem Lack da. | Поломки нет, зато есть отпечатки на краске. | Fault gone, fingerprints on the paint arrived.
Brauchbar. Die Diagnose hätte schneller gehen können. | Сойдёт. Искали долговато. | Decent. They could have found it faster.`), Z(`
Ergebnis stimmt, Weg dahin nicht. | Итог верный, путь к нему нет. | Right answer, wrong working.
Für den Anfang in Ordnung. | Для начала неплохо. | Not bad for a beginner.`)],
    schlecht: [Z(`
Jetzt macht er zwei Geräusche. | Теперь она издаёт два звука. | Now it makes two noises.
Ich habe geweint. Er auch, hinten tropft es. | Я плакал[/а]. Машина тоже, сзади капает. | I cried. So did the car, it’s dripping at the back.`), Z(`
Hätte ich mal auf das Forum gehört. | Надо было слушать форум. | I should have listened to the forum.
Zweimal da, zweimal nichts. | Два раза приезжал[/а], два раза без толку. | Went twice. Twice for nothing.`), Z(`
Teiletauscher. Gemessen hat hier keiner. | Меняют наугад. Мерить никто не стал. | Parts swappers. Nobody measured a thing.
Der Fehler ist noch da, mein Nachmittag nicht. | Поломка на месте, а полдня нет. | The fault’s still there. My afternoon isn’t.`), Z(`
Ich habe es dann doch selbst gemacht. Hemd ist hin. | В итоге сделал[/а] сам[/а]. Рубашке конец. | I did it myself in the end. The shirt’s ruined.
Lehrgeld ist in Ordnung, aber bitte nicht meines. | Учиться надо, но не на моей машине. | We all have to learn. Just not on my car.`)],
    /* kommt später zurück, weil etwas nicht stimmte */
    spaet: [Z(`
Meine Schwester hat es gemerkt. Sie sagt, das war nie repariert! | Сестра заметила! Говорит, вы ничего не починили! | My sister noticed. She says you never fixed it!`), Z(`
Jetzt habe ich nachgelesen. Da wurde gar nichts behoben. | Я всё прочитал[/а]. Вы же ничего не исправили. | I’ve read up on it now. You didn’t fix a thing.`), Z(`
Auf der Autobahn war der Fehler wieder da. Genau derselbe. | На трассе всё вернулось. Та же самая поломка. | It came back on the motorway. Exactly the same fault.`), Z(`
Ich hatte so ein Gefühl. Heute hatte ich Zeit nachzusehen. | Чутьё подсказывало. Сегодня дошли руки проверить. | I had a feeling. Today I had time to check.`)],
    /* Stammkundschaft */
    wieder: Z(`
Ich bin es wieder. Beim letzten Mal hat es ja geklappt. | Это снова я. В прошлый раз же получилось. | It’s me again. It worked out last time.
Erinnern Sie sich? Ich war das mit den vielen Fragen. | Помните меня? Я ещё всё спрашивал[/а]. | Remember me? The one with all the questions.
Ich habe Sie weiterempfohlen. Jetzt brauche ich selbst etwas. | Я вас всем советую. А теперь и сам[ому/ой] понадобилось. | I’ve been recommending you. Now I need something myself.
Kaffee wie letztes Mal? Nein, im Ernst, es geht um das Auto. | Кофе, как в прошлый раз? Шучу, я опять с машиной. | Coffee like last time? Just kidding, it’s the car again.
Guten Tag, Ihr treuester Fall ist zurück. | Здравствуйте, ваш самый верный клиент вернулся. | Hello, your most loyal case is back.
Seit dem letzten Mal läuft er. Also bis heute. | С прошлого раза ездила. До сегодняшнего дня. | It’s been running since last time. Until today.`),
    /* Stimmung: schlecht, gut */
    laune: [Z(`
Entschuldigung, heute ist nicht mein Tag. | Простите, день сегодня не задался. | Sorry, it’s not my day.
Erst die Bahn, dann der Regen, jetzt das Auto. | Сначала электричка, потом дождь, теперь ещё и машина. | First the train, then the rain, now the car.
Bitte keine Scherze, ich hatte noch keinen Kaffee. | Только без шуток, я ещё кофе не пил[/а]. | No jokes, please, I haven’t had my coffee.
Mein Chef hat schon dreimal angerufen. | Начальник уже трижды звонил. | My boss has rung three times already.`), Z(`
Heute ist so ein Tag, da kann selbst das hier nichts verderben. | Сегодня такой день, что даже это его не испортит. | It’s one of those days that even this can’t spoil.
Ich habe beim Bäcker das letzte Franzbrötchen bekommen. Es läuft. | Мне в булочной достался последний кекс. День удался. | I got the last cinnamon roll at the bakery. I’m on a streak.
Meine Tochter hat die Prüfung bestanden! Und jetzt zum Auto. | Дочка экзамен сдала! А теперь про машину. | My daughter passed her exam! Now, the car.
Schönes Wetter, schöne Werkstatt, blödes Auto. | Погода чудесная, мастерская чудесная, машина дурацкая. | Lovely weather, lovely garage, stupid car.`)],
    /* Vorzeichen, dass das Geld knapp wird. Nicht jedes stimmt */
    klamm: Z(`
Muss ich das gleich bezahlen oder reicht Ende des Monats? | А платить сразу? Или можно в конце месяца? | Do I pay right away, or is the end of the month all right?
Nehmen Sie auch Raten? Ich frage nur so. | А частями можно? Это я просто так спрашиваю. | Do you take instalments? Just asking.
Die letzte Werkstatt wollte Vorkasse. Unverschämt, oder? | В прошлом сервисе просили деньги вперёд. Наглость, правда? | The last garage wanted money up front. Cheek, isn’t it?
Meine Karte spinnt seit gestern. Das wird schon wieder. | У меня со вчерашнего дня карта барахлит. Ничего, наладится. | My card’s been playing up since yesterday. It’ll sort itself out.
Nächste Woche kommt bei mir Geld rein. Ziemlich sicher. | На той неделе мне деньги придут. Почти наверняка. | I’ve got money coming in next week. Pretty sure.
Kostet es weniger, wenn Sie nur das Nötigste machen? Wirklich nur das. | А если сделать только самое нужное? Вот прямо самое-самое? | Is it cheaper if you only do the bare minimum? And I mean bare.
Schicken Sie die Rechnung bitte nicht nach Hause. | Счёт домой не присылайте, пожалуйста. | Please don’t send the bill to my home.
Ich bin gerade zwischen zwei Jobs. Aber das wird. | Я сейчас как раз между двумя работами. Но всё будет. | I’m between jobs right now. But it’ll be fine.
Im Handschuhfach sind ein paar Briefe, die können liegen bleiben. | В бардачке письма, вы их не трогайте, пусть лежат. | There are a few letters in the glovebox. Just leave those.
Mein Telefon ist manchmal abgestellt, versuchen Sie es dann einfach öfter. | Телефон у меня иногда отключают, вы тогда просто ещё раз наберите. | My phone gets cut off now and then. Just keep trying.`),
    /* beim Bezahlen */
    zahltnicht: Z(`
Das ist mir jetzt unangenehm. Ich habe das Geld gerade nicht zusammen. | Мне очень неловко. Денег прямо сейчас не хватает. | This is embarrassing. I don’t have the money together right now.
Könnten wir das später klären? Ich brauche das Auto für die Arbeit. | Может, потом рассчитаемся? Машина для работы нужна. | Could we sort this out later? I need the car for work.
Die Karte wurde abgelehnt. Die andere auch. | Карта не прошла. И вторая тоже. | The card was declined. So was the other one.
Ich dachte, es wird weniger. Ich zahle, versprochen, nur nicht heute. | Я думал[/а], выйдет меньше. Заплачу, честно, только не сегодня. | I thought it’d be less. I’ll pay, I promise, just not today.`),
  };
})(globalThis);
