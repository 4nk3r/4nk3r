# Kfz-Diagnosesimulator

Lernsimulator für die Ausbildung Kfz-Mechatroniker/in. Ausgangssprache Russisch, umschaltbar auf Englisch und Deutsch.
Симулятор диагностики для обучения по профессии Kfz-Mechatroniker, интерфейс на русском и немецком.

## Start

`index.html` im Browser öffnen. Kein Server, keine Installation, kein Build.

## Inhalt

- 17 Fahrzeuge in der Werkstatt von 1971 bis 2022 (Vier-, Sechs- und Achtzylinder), 34 weitere nur zum Fahren: Vergaser, KE-Jetronic, Mono-Motronic, Saugrohreinspritzung (4 und 6 Zylinder), Direkteinspritzung bis 350 bar, Common-Rail-Diesel; Front-, Heck- und Allradantrieb; ohne Kat bis Euro 6d. Dazu ein 400-V-Elektrofahrzeug
- 21 Werkstattaufträge mit 56 Fehlerursachen; die Ursache wechselt bei jedem Start
- 17 Prüfmittel: Stroboskop, Endoskop, Injektor-Rücklaufmenge, Multimeter, Stromzange, 2-Kanal-Oszilloskop, Diagnosetester, Batterietester, Kraftstoffmanometer, Kompressionsprüfer, Druckverlusttester, Abgastester, Nebelmaschine, Infrarotthermometer, Rollenbremsprüfstand, Bremsenmaße, Bremsflüssigkeitstester
- Messen am Bauteil: 32 Nahaufnahmen, gesteckt und getrennt. Prüfspitzen, Stromzange, Manometer, Sonden und Klemmen werden auf den tatsächlichen Kontakt gesetzt. Multimeter mit Drehschalter, Buchsen und Gerätesicherungen, Oszilloskop mit BNC-Anschluss und Teiler 1:1/10:1. Falsche Buchse, falscher Teiler, vertauschte Klemmen oder Zange um das ganze Bündel wirken sich aus wie am echten Gerät
- Diagnosetablet mit Gesamtabfrage aller Steuergeräte, Fehlercodes nach SAE J2012 in der Schreibweise der Hersteller (VAG-Nummern, BMW-Fehlercodes, Fehlerartbyte), Umgebungsdaten, Messwertverläufen, Stellgliedtest, EOBD-Diensten 01, 02, 03, 04, 07 und 09, Prüfbereitschaft und Rohdaten (ISO 15765-4, ISO 9141-2)
- Auftragsannahme mit Kundengespräch, Fahrzeugrundgang und Kostenrahmen (§ 649 BGB)
- Reparatur nach der Diagnose von Hand in 3D: rund 50 Arbeiten vom Relais bis zum Radlager, mit Werkzeugwahl, Dichtflächen, Drehmoment und Kontrolle; Einstellungen und Überholungen nach Arbeitskarte. Die Ausführung fließt in die Bewertung ein
- Fachprüfung für Lehrkräfte (`#pruefung`): Messwerte, Schaltpläne mit Spannungen, Signale, Kennlinien, Fehlerbilder, Reparaturfolgen und Fragen ohne Spielablauf, mit Urteil je Zeile und Bericht
- Probefahrt über 4,7 km mit Fahrdynamik: Automatikschaltung, Elastizität 60–100 km/h, Vollbremsung nach § 41 StVZO, spürbare Fehler, Fahrtschrieb
- 60 Messanleitungen mit Selbstprüfung jedes Schritts, Sollwert und Deutung
- Hochvolt-Arbeitsplatz: Freischalten, Spannungsprüfer, Isolationsmessung
- Fehlerlabor, Prüfungsmodus, Bewertung mit Messprotokoll und Übungsrechnung
- 22 Lernthemen mit je einem vertonten Lehrfilm (Russisch, Englisch und Deutsch), 110 Übungsfragen, Glossar
- Laufende Aufträge bleiben nach dem Neuladen der Seite erhalten

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `js/circuit.js` | Netzwerklöser (Knotenpotentialverfahren) |
| `js/vehicles.js` | Fahrzeugdaten und Bauart |
| `js/car.js` | Bordnetz, Motor, Kühlung, Abgas, Bremse, Eigendiagnose |
| `js/signals.js` | Zeitsignale für das Oszilloskop |
| `js/ev.js` | Hochvoltfahrzeug |
| `js/faults.js` | Fehler, Bauteile, Aufträge, Fehlercodes |
| `js/protokoll.js` | Protokoll für die Fehlersuche: Fehler, Bildrate, Kamerasprünge, Spielverlauf. Liegt auf dem Gerät und mit Konto im privaten Lager unter `debug/` |
| `js/klagen.js` | Beanstandung und Hinweise je Ursache; Sollwerte und Prüfmittel richten sich nach dem Fahrzeug |
| `js/tools.js` | Prüfmittel |
| `js/bench.js` | Nahaufnahmen: Zuordnung Netzknoten, Kontakt, Prüfmittel; Anschlussstellen |
| `js/sites.js`, `img/s/` | erzeugte Messpunkte und Bilder der Nahaufnahmen und Prüfmittel |
| `js/obd.js` | Diagnosetablet: Codes, Dienste, Parameter, Rohdaten |
| `js/road.js`, `img/r/` | Probefahrt: Strecke, Bild, Wahrnehmungen; Fahrdynamik in `js/car.js` (`drive`) |
| `js/intake.js`, `js/repair.js` | Annahme und Kundenaussagen, Arbeitskarten mit Drehmomenten |
| `js/guides.js` | Messanleitungen |
| `js/schematic.js`, `js/scene.js` | Stromlaufpläne, Fahrzeugansichten |
| `js/hotspots.js`, `img/` | erzeugte Trefferflächen und Renderbilder |
| `render/` | Blender-Skripte für die Renderbilder, `build_photos.py` für die Fotos |
| `js/photos.js`, `img/p_*` | Fotos (CC BY 2.0) mit Urheber, Lizenz und Trefferflächen |
| `js/lessons.js`, `js/lessons2.js`, `js/films.js` | Lernmaterial |
| `js/app.js` | Ablauf, Bewertung, Ansichten |

Neuer Fehler: Eintrag in `K.FAULTS` (Parameteränderung in `apply`) und im Auftrag unter `faults` ergänzen. Messwerte ergeben sich aus der Rechnung.

## Sprache

Russisch ist das Original, Englisch und Deutsch sind eigenständig geschrieben (`K.L(de, ru, en)`, `t(de, ru, en)`, `K.T(x)`; Vorgabe ist `ru`, fehlt eine englische Fassung, gilt die deutsche). Jeder Bildschirm zeigt nur eine Sprache, Übersetzungen nebeneinander gibt es nicht. Russische Texte werden frei geschrieben und folgen nicht dem deutschen Wortlaut: kurze Sätze, Werkstattsprache, Anrede „вы“, der Vater sagt „ты“. Neutrale Formen, wo das Geschlecht der Person offen ist, sonst `[/а]` und `[m/w]` in den Reden. Deutsch bleiben nur Eigennamen, Schilder, Paragraphen und Namen amtlicher Dokumente. Prüfungsantworten stehen als `{ de: [...], ru: [...], en: [...] }` in gleicher Reihenfolge, das Glossar als Paar `[Wort, Erklärung]` je Sprache. Englisch ist britisch (bonnet, tyre, earth) und erklärt deutsche Eigenheiten knapp mit: „crafts register“, „title (ZB II)“, „inspection (HU)“. Zahlen, Einheiten und Währung folgen der Sprache (`K.ORT`, `K.fmt`, `K.eur`, `кВт`, `Нм`, `км`). Zeilenblöcke in `leute.js`, `reden.js`, `markt.js` und `service.js`: `deutsch | russisch | englisch`. Kurze Knopfnamen in `js/menu.js` hängen am vollen Knopftext der jeweiligen Sprache: wird er geändert, dort mitziehen.

## Tests

```bash
node --test kfz-simulator/test/*.test.js
```

## Bilder neu erzeugen

Benötigt Python 3.13 mit `bpy`, `numpy`, `pillow`, `opencv-python-headless`. Beispiel für ein Fahrzeug:

```bash
python render/engine.py golf2 ausgabe
```

```bash
python render/build_assets.py ausgabe .
```

Nahaufnahmen und Prüfmittel (`SPP`, `W`, `H` steuern Qualität und Größe, `NUR_ANKER=1` berechnet nur die Messpunkte):

```bash
python render/parts.py szenen alle
```

```bash
python render/gear.py geraete
```

```bash
python render/build_sites.py szenen geraete .
```

Probefahrt (Blick des Fahrers, Bäume, Häuser, Drehmomentschlüssel):

```bash
python render/drive.py fahrt
```

```bash
python render/build_drive.py fahrt .
```

## Grenzen

Hubraum, Leistung, Drehmoment, Antrieb und Abgasnorm der Fahrzeuge folgen veröffentlichten Daten. Prüf- und Sollwerte, Schaltpläne und Preise sind Übungswerte. Der Motor ist ein Mittelwertmodell. Die Motorräume sind didaktisch angeordnet und keine maßstäbliche Wiedergabe. Drehmomente und Fahrleistungen sind Übungswerte in üblicher Größenordnung. Fahrgestellnummern sind Übungsnummern mit laufender Nummer 000000. Fehlercodes sind echte Codes; wo der herstellereigene Code nicht belegt werden konnte (Raddrehzahlsensoren bei BMW E46, Octavia und Golf 8), steht der Code nach SAE J2012. Kein Hersteller ist beteiligt. Die Simulation ersetzt keine Unterweisung und keine Hochvolt-Qualifikation nach DGUV Information 209-093.

## Fotos

Quelle: Google Open Images (Originale auf Flickr), Lizenz CC BY 2.0. Urheber und Links stehen in `js/photos.js` und in der Anwendung unter Lernstand. Zuschnitt und unkenntlich gemachte Kennzeichen sind in `render/photos/conf.json` festgelegt. Motorräume, Unterböden, der Golf 8 und die übrigen Innenräume sind Renderbilder.

## Ton

`js/karriere.js` rechnet die Karriere (Geld, Ränge, Prüfungen, Räume, Ausrüstung, Personal, Nachfrage, Ereignisse) ohne Oberfläche, `js/werk.js` zeigt sie unter `#karriere`. Aufträge laufen über denselben Arbeitsplatz wie sonst, aber nur mit eigenen Geräten. Rechtsrahmen: HwO Anlage A Nr. 20 und § 7b, Hessischer Erlass zu einfachen Arbeiten (IHK Darmstadt), DGUV Information 209-093, StVZO Anlage VIIIc, Tarif Kfz-Handwerk Hessen ab 08/2026 (IG Metall). Preise und Umsätze sind Spielwerte. Werkstattbilder: `python render/garage.py <Ausgabe>`, danach `python render/build_garage.py <Ausgabe> .` (Parallelprojektion, Einzelbilder an beliebiger Stelle kombinierbar).

`#stadt` ist eine 3D-Stadt in Echtzeit. `js/stadt_plan.js` enthält Straßennetz, Bebauung, Ampeln, Vorfahrt, Verkehrsmodell und Routen ohne Grafik (in node prüfbar), `js/stadt.js` baut daraus mit three.js (`js/lib/`, MIT-Lizenz, unverändert) die Szene, `js/stadt_fahrt.js` steuert Fahrt, Kameras, Navigation, Aufträge und Regeln. Gefahren wird mit demselben Fahrzeugmodell wie im Auftrag, Fehler wirken also auch hier. Module werden erst beim Öffnen geladen. Fahrzeugnetze: `python render/stadt_autos.py .` (Blender). Verwarnungs- und Bußgelder innerorts und bei Rotlicht nach ADAC, Stand 30.06.2026; Fahrverbote werden nicht umgesetzt.

`js/menu.js` macht aus Schaltflächen Symbole (Zuordnung in `RULES`, Zeichen in `js/icons.js`, erzeugt mit `render/build_icons.py` aus Material Design Icons, Apache 2.0). Der Text bleibt als `aria-label` und als Hinweis beim Überfahren, bei Tastaturfokus und bei langem Druck erhalten; darunter steht klein eine Kurzform (`KURZ`), der Knopf „Text“ schaltet sie ab. Antworten, Kundenfragen, Reparaturen und Freischaltschritte behalten ihren Text, weil er dort der Inhalt ist.

`js/sound.js` mischt Motor, Anlasser und Nebengeräusche starr zur Kurbelwelle des Fahrzeugmodells: Drehzahl, Last, Zylinderzahl, Aussetzer und Kompression kommen aus dem Modell, dazu Falschluft, Ladeluftverlust und Kraftstoffpumpe. Der Hörort folgt der Ansicht. Quellen: Freesound über FSD50K, nur CC0 und CC BY, Nachweis in der Anwendung unter Lernstand und in `sound/quellen.json`. Aufbereitung: `sound/bank.py`, danach `sound/pack.py` (Aufnahmen als `sound/w/<Nummer>.wav` ablegen). Prüfung: `test/sound.test.js`.

`js/sfx.js` vertont alles Übrige mit 51 Aufnahmen: Schlüssel, Relais, Stecker, Sicherungen, Türen, Hebebühne, Drehschalter und Prüfton des Multimeters, Druckluft, Nebelmaschine, Ratsche, Drehmomentschlüssel, Schlagschrauber, Gebläse, Lüfter, Abrollen, Kies, Reifen, Bremse und Werkstattumgebung. Einzeltöne hängen an Zustandswechseln des Fahrzeugmodells, Dauergeräusche werden je Takt angefordert. `js/sfx_daten.js` wird erst beim ersten Ton geladen. Erzeugen: `python3 sound/sfx.py <Ordner mit WAV> sound/sfx_quellen.json <Zwischenordner> .`; Titel, Urheber und Lizenz je Aufnahme stehen in `sound/sfx_quellen.json` und im Lernstand. Berechnet bleibt: Abrollgeräusch aus dem gemessenen Spektrum zweier Innenraumaufnahmen, damit der Motor der Aufnahme nicht mitläuft.

Die Sprechertexte der Lehrfilme stehen in `voice/texte.json`. Vertont mit Qwen3-TTS (Apache 2.0), die Stimmen sind frei entworfen und gehören keiner realen Person. `voice/build_voice.py` verpackt die Aufnahmen nach `js/voice/`.

`js/stimme.js` lässt die Figuren in Kauderwelsch reden: Verkäufer, Kunden am Tor und am Telefon, Vater und Tante. Acht Stimmen aus Silben ohne Bedeutung liegen als kurze Stücke in `js/voice/brabbel.js`; `plan()` reiht sie nach Länge und Satzzeichen des Textes, `von()` gibt jeder Person feste Stimme und Tonlage, `HOCH` hebt die tiefen Aufnahmen an (keine Figur im Mittel unter 150 Hz). Erzeugen: `voice/brabbel.py <Ordner>` (Qwen3-TTS VoiceDesign, Apache 2.0, frei entworfene Stimmen), dann `voice/brabbel_pack.py <Ordner>`. Abschalten in den Einstellungen.

## Bilder mit Gemini

`gemini/PROMPT.md` enthält die Bildaufträge. Neu erzeugen und Vorlagen schreiben: `python3 render/gemini_prompt.py <Ordner>`. Fertige Bilder übernehmen: `python3 render/import_gemini.py <Ordner>`. Bilder mit über 2 % Versatz werden abgelehnt. Eingebundene Bilder tragen in der Anwendung den Hinweis auf KI-Erzeugung.

`js/fahrwerk.js` rechnet die Fahrdynamik der Stadt mit 240 Schritten je Sekunde. Jedes Rad hat eine eigene Drehzahl; Längs- und Seitenkraft teilen sich den Kraftschluss (Magic Formula mit kombiniertem Schlupf), Räder können durchdrehen oder blockieren. Dazu Radlastverlagerung über Schwerpunkthöhe und Federung, Differenzial offen oder mit Sperre (`sperr`), Front-, Heck- und Allradantrieb, ABS, ASR und ESP je nach Baujahr, Stöße mit Drehimpuls. `abstimmung()` liefert je Klasse Kraftschluss `mu`, Schräglaufwinkel `ap`, Schwerpunkthöhe `hs`, Wanken und Nicken je g, Eigenfrequenz `hz`, Dämpfungsgrad `lehr` und Lenkübersetzung `lenk`; `fw` in `js/flotte.js` überschreibt einzelne Werte. Die Werte stehen im Dialog Ziele unter dem Fahrzeug, dort lassen sich ESP und ASR abschalten. Die Anzeige links zeigt Beschleunigung in g, Radlast (Höhe) und Ausnutzung der Haftung (Farbe). Antriebs- und Bremskräfte liefert `js/car.js`, Fehler am Fahrzeug wirken daher auch hier. Reifen- und Aufbauwerte sind Näherungen je Baujahr und Antriebsart, keine Herstellerdaten.

`js/motorklang.js` spielt den Motor aus echten Aufnahmen. Jede Klangfamilie (V8, V12, VR6, Reihensechser, Dreizylinder, Vierzylinder nach Baujahr und Gemischbildung, Diesel, Lkw) besteht aus Schichten: 0,6 bis 9 Sekunden lange, ununterbrochene Abschnitte bei fast gleicher Drehzahl (`js/ton/*.js`, 2,8 MB, je Fahrzeug nachgeladen). Eine Schicht läuft am Stück und springt dann an die ähnlichste Stelle zurück, zwischen Schichten wird nach der Zündfrequenz übergeblendet. Verworfen wurden berechnete Motoren (Arbeitsspiele gleichen sich zu sehr, klingt wie ein Tongenerator) und das Mischen kurzer Stücke (Ton schwankt um 2 bis 5 dB statt 0,3 bis 1,4 dB am echten Motor). Aufbereitung in `sound/motor`: `schnitt.py` (Drehzahlspur, Kurbelphase; Aufnahmen als `w/<Nummer>.wav`, Metadaten von FSD50K in `meta/`), `katalog.py` (stabile Abschnitte), `familien.py` (Auswahl), `packen.py ../../js/ton`. Urheber und Lizenzen: `sound/ton_quellen.json` und in der Anwendung unter Lernstand.

Karosserie und Lack: `js/blech.js` teilt jedes Fahrzeug in Bauteile (`FUGEN`: an den Modellen abgelesene Türfugen), trägt Stöße als Liste von Schäden ein und rechnet Kalkulation, Teilepreise und Lagerbestand. `js/blech3d.js` zeigt Schäden und Lackzustand im Shader auf allen Modellen; das Schadenfeld `tiefe()` steht dort noch einmal gleichlautend. `js/blechsim.js` (`Tafel`) ist ein Bauteil als Höhenfeld mit Blech, Altlack, Spachtel, Füller, Basislack und Klarlack: Wulst und Spannung, Dehnung, Abtrag je Körnung, Topfzeit, nasser Film mit Läufern, Orangenhaut, Staub, Durchpolieren. `js/tafel3d.js` zeichnet es mit Streifenlampe, `js/karosserie.js` ist die Oberfläche. Schichtdicken nach dem DeKoLaKa-Merkblatt „Gesamtschichtdicke“ (Serie 80 bis 130 µm), Rechtsstellen: HwO Anlage A Nr. 10, 15 und § 7a, REACH Anhang XVII Nr. 74, § 249 BGB mit 130-Prozent-Grenze, § 15 FZV, BGH VIII ZR 330/06. Zeiten, Preise und Bewertungsgrenzen sind Spielwerte. Frontlenker haben Frontklappe und Eckbleche statt Haube und Kotflügel, Sattelzugmaschinen nur die Kabine als Bauteile. Flächen über 1,7 m kommen als Ausschnitt um die tiefste Stelle auf die Werkbank (`ausschnitt()`), der Radausschnitt wird weder bearbeitet noch gewertet. Die HU in der Stadt beanstandet zerstörte Leuchten und aufgerissene Karosserieteile.

Technischer Zustand: `js/zustand.js` rechnet Betriebsstoffe, Verschleiß, Stoßfolgen, Hitze und Instandsetzung ohne Oberfläche, `car.Z` und `Schaltung.z` zeigen auf dasselbe Objekt, `Fahrwerk.achs` bekommt Spur, Haftung und Dämpfung daraus. `js/stadt_technik.js` verbindet das mit der Fahrt (Lampen, Dampf, geschobene Parker). Strecken zählen mit `Zustand.ZR` (Einstellung, Vorgabe 20), Lecks und Hitze laufen in Echtzeit.

Spielmodus: `js/hauptmenu.js`, `K.modus` ist `menue`, `frei` oder `karriere`. In der Karriere öffnet `K.seite()` Seiten nur am passenden Ort (`K.Werk.ort`), die Stadt ist der Hauptbildschirm. Eigene Fahrzeuge, Zulassung, HU, Steuer und Tankstelle rechnet `js/fuhrpark.js`; der gefahrene Wagen ist `k.wagen` und hängt als `c.wag` am Motormodell.

Vorgeschichte: Eine neue Karriere beginnt mit Papas Auftrag (Motor mit dem Sprinter holen), am nächsten Tag folgt die Nachricht vom Unfall, drei Monate später der Abschied mit Garage, Werkzeug und 1000 €. `js/geschichte.js` enthält Texte, Zettel mit Zielen und Vaters Anrufe, `js/stadt_szene.js` die Szenen in der Stadt. Der Abschnitt steht in `s.vor` und wird nach dem Neuladen fortgesetzt; die Vorgeschichte ist im Startbildschirm und in der Pause überspringbar. Rechtsrahmen: § 152 und § 229 Abs. 3 SGB IX, § 37 SGB VI, § 7 HwO.

Kleinmarkt: Alle Fahrzeuge der Karriere kommen aus Inseraten unter `#markt`, auch das erste. `js/leute.js` erzeugt aus einer Nummer eine erfundene Person (Name, Alter, Beruf, Verkaufsgrund, Marotte, einer von 22 Charakteren mit eigenen Sprüchen, Ehrlichkeit). Kein Name wiederholt sich in den ersten 5000 Nummern, nur das Personal der drei Plätze (`K.Leute.PLATZ`) taucht mehrfach auf. `js/markt.js` rechnet Inserat, wahren Zustand, Preis, Chat, Besichtigung, Handel, Kauf, Gewährleistung und Anfechtung ohne Oberfläche; ein Inserat speichert nur Nummern, `detail(l)` leitet den Rest immer gleich ab. `js/markt_ui.js` zeigt Liste und Chat, `js/stadt_treff.js` die Besichtigung in der Stadt mit Probefahrt. Die Fotos sind im Spiel aufgenommen und liegen als Bogen in `img/m/b0.webp` bis `b10.webp` (vier Modelle untereinander, drei Ansichten nebeneinander, Reihenfolge in `BOGEN`). Rechtsrahmen: §§ 433, 434, 439, 442, 444, 476, 477, 123 BGB, §§ 15, 41, 42 FZV. Preise, Prozentsätze und Erfolgsaussichten sind Spielwerte.

Reden: `js/reden.js` hält die Sätze der Verkäufer und der Kundschaft (rund 1.200 zweisprachige Zeilen: je Charakter eigene Begrüßungen, erste Antworten, Einladungen, dazu allgemeine Vorräte für jede Frage). `rede()` und `stapel()` in `js/markt.js` ziehen daraus wie aus einem gemischten Kartenstapel je Karriere: Ein Satz kommt erst wieder, wenn alle anderen dran waren. Platzhalter wie `{wagen}` stammen aus dem Inserat, `[m/w]` wählt die russische Form. Sätze mit `@` gelten nur am Tor, mit `~` nur am Telefon. Wer duzt, sagt keine Sätze mit „Sie“.

Der Markt richtet sich nicht nach dem Spieler: `inserat()` kennt weder Kontostand noch Ausrüstung. Es gibt Tage ohne bezahlbaren Wagen.

Annahme: `js/service.js` erzeugt je Tag Kontakte (Anruf oder Wagen am Tor) nach Jahreszeit und Ruf, unabhängig davon, was der Betrieb darf und kann. `gespraech()`, `frageK()`, `angebotK()` und `absage()` führen das Gespräch, `huerden()` nennt fehlende Eintragung oder fehlendes Gerät. Zusagen trotz Hürde ist möglich und hat Folgen (Bußgeld nach § 117 HwO, verärgerte Kundschaft). `js/annahme_ui.js` zeigt Telefon, Tor und Gespräch, `empfang()` in `js/stadt_szene.js` dasselbe auf dem Hof. Anfragen und Zusagen stehen in `s.an`.

Einfache Arbeiten: `js/handgriff.js` enthält die Regeln für Räder, Bremsen, Öl, Batterie, Wischer, Lampe, Luftfilter und Zündkerzen ohne Oberfläche (`new K.Platz(art, V, …)`, `tu(teil, werkzeug, wert)`, `bilanz()`), `js/platz.js` den Arbeitsplatz in 3D unter `#platz`. Räder und Bremsen sitzen am Fahrzeugmodell, die übrigen Baugruppen (Motorraum, Unterseite, Scheibe) baut `js/bauteile.js` im Code: Werkstoffe mit Oberflächenstruktur, Formen mit gerundeten Kanten, `backe()` fasst ruhende Teile zusammen. Mehrkosten für Bremsscheiben zahlt die Kundschaft nur nach Anruf (`zusage`). Drehmomente, Füllmengen und Preise sind Übungswerte. Rechtsrahmen: § 1 und § 117 HwO, §§ 633, 634, 649 BGB, § 8 AltölV, Merkblatt der IHK Darmstadt für Hessen.

Eigene Wagen instand setzen: `js/instand.js` gibt jedem Punkt aus dem Befund (`js/zustand.js`) eine Arbeit von Hand und ergänzt die Regeln in `handgriff.js` um Betriebsstoffe, Ölwanne, Kühler, Zylinderkopfdichtung, Kupplung, Motortausch, Vorbau, Stoßdämpfer, Lenker mit Spurstange und Trommelbremse. `js/werkbau.js` baut die 3D-Szenen dazu. `K.Instand.wirkung()` überträgt das Ergebnis: Ein gefährlicher Fehler lässt den Mangel bestehen, ein Mangel hinterlässt Reste. Fehlt das Gerät, steht der Wagen ein bis vier Arbeitstage beim Partnerbetrieb (`c.fw`). In der freien Fahrt gibt es dieselben Arbeiten auf dem Hof der Werkstatt ohne Kosten. Angefangene Arbeiten behalten ihren Stand (`K.Instand.stand`); ist der Wagen dabei zerlegt (`c.zl`), fährt er nicht und lässt sich nicht verkaufen. Bei Fahrwerksarbeiten schneidet `freischnitt()` in `js/platz.js` das Radhaus des Modells von innen frei.

Vorfahrt im Verkehr: `Verkehr.free()` in `js/stadt_plan.js` prüft bis zum letzten möglichen Bremspunkt, ob die Ampel frei ist, wer schon auf der Kreuzung ist und ob jemand mit Vorrang ins Bremsen käme (`x.vor`: Ampel mit Gegenverkehr beim Linksabbiegen, Zeichen 205 gegen 306, sonst rechts vor links, Kreisel). Das gilt auch gegenüber dem Spieler. Wartende verständigen sich nur, wenn der Vorfahrtberechtigte selbst steht (§ 11 StVO). Außerorts fahren Lastwagen 60 oder 80 km/h (§ 3 StVO). `test/stadt.test.js` beurteilt Rot, Vorfahrt und Tempo unabhängig vom Modell.

Kalender der Karriere: Tag 0 ist das Datum des Geräts, danach zählt jeder Arbeitstag ohne Wochenenden und gesetzliche Feiertage in Hessen (§ 1 HFeiertagsG). Der Monatsabschluss kommt mit dem Monatswechsel, der erste angebrochene Monat zählt anteilig. Alte Spielstände werden auf das heutige Datum gesetzt (`s.kal`).

Räder der Fahrzeugmodelle: `node render/raeder.js js` misst Versatz, Schräglage und Rundheit aller Radnetze, mit `richten` stellt es eingeschlagene, gestürzte, platt gestandene oder unvollständige Räder der Vorlagen gerade. Bremssättel liegen getrennt (`b0`, `b1`) und drehen sich nicht mit. `test/raeder.test.js` hält das fest. Nach jedem neuen Modell ausführen.

Navigation: `rechne()` in `js/stadt_fahrt.js` führt auf und von Grundstücken immer über die Überfahrt (`C.blocks[].zuf`), Orte können Zwischenpunkte haben (`an` zwischen die Zapfsäulen, `aus` durch das hintere Tor der Prüfgasse). `C.lichter` sind beleuchtete Flächen in der Lichtkarte.

Höfe: `hof()`, `ueber()`, `buchten()` und `hohl()` in `js/stadt_plan.js` legen Zufahrt mit abgesenktem Bordstein, Stellplätze und Hallen mit offenem Tor an, `C.rampe()` liefert die Höhe der Überfahrt.

Unfälle im Verkehr: `Fahrwerk.stoss()` rechnet den Stoß zweier Massen, `Verkehr.unfall()` lässt das andere Fahrzeug auf seiner Spur ausbremsen, wegrutschen und 16 s mit Warnblinker stehen. Beulen an fremden und geparkten Wagen stehen am Objekt (`o.B`), höchstens acht zugleich; `beule()` in `js/stadt.js` gibt ihnen ein eigenes Netz mit dem Schadenshader, alle anderen bleiben im Paket. Leuchten des Verkehrs liegen als Attribut `aLi` je Stück am Netz. `render/verkehr_neu.py` bildet Verkehrsnetze und Räder ohne Löcher neu.

Licht in der Stadt: `scheinwerfer()` in `js/stadt_fahrt.js` setzt zwei Lichtquellen an die Lampen des Modells, sie nicken und wanken mit dem Aufbau. Die Verteilung (`strahl()` in `js/stadt.js`, gleichlautend im Shader) folgt dem europäischen Abblendlicht: Hell-Dunkel-Grenze links 1 % unter der Waagerechten, rechts mit 15 Grad ansteigend, dazu Fernlicht. Stärke und Lichtfarbe nach Baujahr (Näherung). Verkehrsfahrzeuge bekommen denselben Lichtteppich als gerechnete Textur. Schalter: Knopf Licht, Tasten L und F; ohne Eingriff schaltet das Licht bei Dunkelheit und Regen ein. Seitenleiste und selten gebrauchte Knöpfe liegen in der Pause (`pause()`, Esc oder P), die Fahrt, Verkehr und Ton anhält.

Lampenlagen für Verkehr und eigenes Fahrzeug stehen als `lp` in `js/f/liste.js`, erzeugt von `render/fremd_liste.py` (Schwerpunkt der Leuchtenstoffe oder abgelesene Werte, Tiefe per Strahl auf die Karosserie).

Zugkraft: Volllastmoment (`K.vollast` in `js/vehicles.js`, Parabel durch Höchstmoment und Nennleistung beim Sauger, Anstieg, Plateau und fallender Ast beim Lader) mal Füllung mal Gesamtübersetzung mal Wirkungsgrad durch Radhalbmesser. Dagegen stehen Rollwiderstand (0,012), Luftwiderstand (halbe Luftdichte mal cw·A) und Steigung; drehende Massen erhöhen die träge Masse mit dem Quadrat der Übersetzung. Ein Test vergleicht 0 bis 100 km/h mit der Werksangabe (`t100`), zulässig sind 12 % Abweichung. Gangstufen und cw·A sind zum Teil typische Werte der Baureihe. Bei niedriger Bildrate rechnet die Stadt mehrere Schritte je Bild, die Fahrt bleibt in Echtzeit.

Laternenlicht liegt als Karte im Bodenmaterial (`beleuchtet` in `js/stadt.js`), nicht als eigene Fläche. Bäume halten den Lichtraum über der Fahrbahn frei (`frei` in `js/stadt_plan.js`, Maße nach RASt 06).

`render/auto_hd.py` erzeugt die Fahrzeuge der Stadt als Geometrie: Die Umrisse aus `render/body.py` (Scheiben, Fugen, Leuchten, Grill, Leisten) werden in die Hülle geschnitten und bekommen eigene Tiefe und eigenes Material, dazu Innenraum, Räder, Bremsen, Spiegel und Griffe. `js/m/<id>.js` ist die volle Auflösung (rund 190.000 Dreiecke mit Rädern, wird bei Bedarf geladen), `js/modelle.js` enthält die mittlere und die ferne Stufe für den Verkehr, `js/auto3d.js` entpackt die Netze und liefert Lack, Glas und Leuchten. Formen und Details sind an die Vorbilder angelehnt, ohne Markenzeichen; das Kennzeichenkürzel MBR gehört zur erfundenen Stadt.

Die Seitenmaße (Dach, Scheiben, Säulen, Türen, Falze, Leuchten) sind an Fotos der Vorbilder gemessen: Seitenfotos aus Google Open Images (CC BY 2.0) wurden über Radmitten und Radgrößen entzerrt und mit den veröffentlichten Außenmaßen skaliert, die Werte stehen in `render/body.py`. Für `golf8` und `ev` lag kein passendes Seitenfoto vor, dort gelten Außenmaße und Augenmaß. Die Fotos selbst sind nicht enthalten. Bug und Heck stehen je Fahrzeug in `render/formen.py`: Grundriss, Längsprofil, Leuchten, Grill und Stoßfänger, gezeichnet auf der Abwicklung um die Ecke, ohne Markenzeichen. Für acht Fahrzeuge sind diese Umrisse gemessen: Aus Radmitten, Kennzeichenmaß (520 mm) und symmetrischen Punktpaaren wurde zu je einem Foto von vorn und von hinten (Open Images, CC BY 2.0) die Kamera zurückgerechnet, die Umrisse von Leuchten, Grill, Scheiben und Stoßfängern wurden als Strahlen auf die Hülle übertragen; Heck `w124` sowie `golf8` und `ev` ohne Foto. Die Spurweiten entsprechen den Werksangaben. Der Grundriss des Bugs ist nachträglich breiter und flacher als vermessen (`la`, `pa` gegen `lf`, `pf`); `abb` in `render/auto_hd.py` rechnet die Zeichnungen um. Die Haube fällt gleichmäßig bis kurz vor die Leuchten, dort steht die Front mit 80 bis 85 Grad (`xf`, `zf`, `nf`). Das Kühlergitter des `w124` ist ein eigener gewölbter Körper. Netzlinien liegen auf den Pressfalzen, die Farbschicht ist matt, der Glanz kommt nur vom Klarlack.

Bremsen in der Stadt ohne Fahrhilfe: S oder Pfeil ab baut die Pedalkraft über knapp eine Sekunde auf und lässt sich durch Loslassen dosieren, Leertaste und Bildschirmpedal treten sofort. Golf II und Golf III haben kein ABS (beim Golf III serienmäßig erst ab September 1996), bei zu viel Pedalkraft blockieren sie, wegen des Bremskraftreglers die Vorderachse zuerst. Das ABS regelt je nach Bauart (`ABS` in `js/fahrwerk.js`): das frühe im W124 mit rund 5 groben Regelspielen je Sekunde und unter etwa 8 km/h gar nicht, die späteren mit rund 11 feinen, hinten jeweils Select-low. Frequenzen und Druckhub sind Näherungen.

Fahrersicht: `js/innenraum.js` baut den Fahrerplatz als Geometrie. `RAUM` beschreibt je Fahrzeug Auge, Breiten, Tiefe und Bauzeit (1960er bis 2020er, Lkw, Bus); daraus entstehen Armaturenbrett, Lenkrad, Kombiinstrument, Radio oder Bildschirm, Sitze, Türtafeln, Mittelkonsole, Pedale und Schalthebel. `FELD` legt für Modelle, die einen eigenen Innenraum mitbringen, laufende Anzeigen auf die gemalten (und ein Lenkrad, wo es fehlt). `takt()` bekommt die Werte aus der Fahrphysik: Tempo, Drehzahl, Gang, Tank, Temperatur, Kilometer, Vorratsdruck, Kontrollleuchten, Pedalwege. Enthält `js/m/<id>.js` selbst `s` und `cab`, gilt dessen Innenraum. `test/innenraum.test.js` prüft, dass jedes fahrbare Modell Anzeigen und ein drehbares Lenkrad hat und nichts aus dem Wagen ragt.

Automatik: `js/automatik.js` enthält Übersetzungen der Seriengetriebe, Wandler mit Überbrückungskupplung, Doppelkupplung, automatisiertes Schaltgetriebe und das Schaltprogramm (Last- und Tempokennlinien, Kickdown über mehrere Gänge, Halten bei gelupftem Gas, in Kurven und im Gefälle, Rückschalten am Berg, Wählhebel P R N D S mit Handstufen und Sperren). Fahrzeuge ohne Eintrag in `K.AUT` gab es ab Werk nicht mit Automatik; sie fahren auch bei gewählter Automatik mit Schaltgetriebe. Achsübersetzungen mit `~` sind typische Werte der Baureihe. Prüfung: `test/automatik.test.js`.

Drift: bricht das Heck aus (`drift()` in `js/fahrwerk.js`), stellen sich die Vorderräder durch den Nachlauf in Fahrtrichtung, eine Gierdämpfung und ein von der Zugkraft abhängiges Rückstellmoment lassen den Winkel mit dem Gas führen. Gas weg richtet den Wagen auf. Prüfung: `test/drift.test.js`.

Stadtbild: `js/stadt_schmuck.js` erzeugt Laub, Straßenmöbel, Balkone, Markisen, Waldrand, Hügel und die Normalenkarten der Fassaden. Feste Teile liegen in Quadern zu 160 m und werden nach Entfernung abgeschaltet. Die Schattenabfrage in `js/stadt.js` prüft erst sechs Proben und rechnet nur an Schattenkanten voll. Anzeige beim Fahren: `css/fahrt.css`; Bußgelder erscheinen klein unter der Karte (`rand()` in `js/stadt_fahrt.js`).

Nur Querformat: `screenOrientation` im Manifest der App; im Browser zeigt `#dreh` auf Geräten mit Fingerbedienung hochkant die Bitte zu drehen. Reparaturplatz: Bild, darunter die Werkzeugleiste, daneben Handgriffe und Arbeitskarte (`css/platz.css`). Telefon quer: `css/telefon.css`, zuletzt geladen, setzt Schriftgrad, Köpfe und Dialoge flacher; am Diagnoseplatz stellt `ordne()` in `js/app.js` Cockpit, Prüfmittel und Protokoll in eine rollende Tafel neben das Bild.

Räume der Karriere: `im` in `js/karriere.js` führt alle Objekte (gemietet, Eigentum, vermietet) mit Kaution, angerechneter Miete und Darlehen; `beziehe`, `erwirb` und `weg` mieten, kaufen und geben zurück. Karosserieaufträge, Spritzpistole und Kabine brauchen die Karosseriehalle `kh`, bis dahin wird in Papas Garage gearbeitet (`js/raum3d.js`). Der Name des Betriebs wird erst nach der Vorgeschichte gefragt (`taufe` in `js/werk.js`). Eigene Gebäude, die nicht mehr genutzt werden, stehen leer, sind vermietet oder laufen als Filiale mit eigenem Team und eigenen Geräten (`filiale` rechnet Auslastung und Überschuss, Buchung am Monatsende). Das gilt auch für die gekaufte Karosseriehalle; `halleK` ist nur bei eigener Nutzung wahr. Prüfung: `test/raum.test.js`.

Laden und Bildrate: `js/lade.js` ist der Ladebildschirm. `page()` in `js/stadt_fahrt.js` holt davor alle Verkehrsmodelle und das eigene Fahrzeug, übersetzt die Shader und lädt die Bilder in den Grafikspeicher; unterwegs wird nichts nachgeladen, und ein einmal zugeteiltes Verkehrsmodell bleibt. `aufloesung()` begrenzt die Bildpunkte je Grafikstufe, `regler()` senkt bei zu langer Bildzeit erst die Auflösung, dann die Stufe. Anzeigen über 95 Hz bekommen jedes zweite Bild. Laterne und Scheinwerfer sind am Tag aus der Szene genommen (`W.neu` löst beim Wechsel eine kurze Übersetzung hinter dem Ladebildschirm aus).

`js/nachweis.js` entscheidet, ob eine Messung die Ursache wirklich belegt (20 Punkte im Bericht). Elektrische Werte werden mit demselben Fahrzeug im selben Zustand, aber ohne Fehler verglichen; bei den übrigen Prüfmitteln gilt der Sollwert am Gerät. 0,0 Ω am Masseband ist deshalb kein Nachweis, der Spannungsfall beim Starten schon. `test/nachweis.test.js` prüft, dass sich jede Ursache mit jedem in `ev` genannten elektrischen Prüfmittel zeigen lässt.

`js/getriebe.js` ist das Schaltgetriebe der Stadt: Schwungmasse, Reibkupplung mit Schleifpunkt, Leerlaufregler, Begrenzer, Abwürgen, Sperren gegen Überdrehen. In der Stadt gibt es Automatik oder Schaltung mit Kupplungspedal. Das Getriebe gehört zum Fahrzeug: gewählt wird es beim Umsteigen im Stand (Karte, Abschnitt Fahrzeug), nicht während der Fahrt. Übersetzungen kommen aus `Car.gears`.

## Konto und Spielstand in der Wolke

`js/wolke.js` sichert den Fortschritt als `kfz-simulator.json` in einem privaten GitHub-Lager des Spielers (Vorgabe `kfz-spielstand`). Angemeldet wird im Hauptmenü unter „Konto“ mit einem feinkörnigen Schlüssel (`github_pat_…`, Contents: Read and write, nur dieses Lager). Andere Schlüsselarten und öffentliche Lager lehnt das Spiel ab. Ohne Konto bleibt alles auf dem Gerät.

`KEYS` legt fest, was zum Fortschritt zählt; Grafik, Ton, Steuerung und Sprache bleiben beim Gerät. `K.store.set` meldet Änderungen, gesichert wird höchstens alle zwei Minuten und beim Verlassen. `C.sha` merkt sich die Fassung, auf der ein Gerät aufbaut: Liegt im Lager eine andere, wird sie ohne eigene Änderungen übernommen, sonst wählt der Spieler. Der ersetzte Stand bleibt als Kopie auf dem Gerät (`wolke.alt`) oder im Verlauf des Lagers. Eigene Kopfzeilen wie `X-GitHub-Api-Version` erlaubt GitHub im Browser nicht. `test/wolke.test.js` spielt zwei Geräte gegen ein nachgebautes GitHub durch.

## Android

`android/` verpackt die Anwendung in eine APK (eine Java-Klasse mit WebView, kein Gradle). Alle Dateien samt Schrift Barlow (OFL) liegen im Paket; die Internetberechtigung dient nur dem Spielstand in der Wolke. Bauen: `android/build.sh <SDK> <Schlüsselspeicher> <Ziel.apk>`, nötig sind `build-tools 35.0.0`, `platforms/android-35` und ein JDK. Der Schlüsselspeicher wird bei Bedarf erzeugt und gehört nicht ins Repository; mit einem anderen Schlüssel lässt sich eine installierte App nicht aktualisieren.

Audi A4 Avant (B5), BMW 320Ci (E46), Mercedes 230 CE und 300 CE (C 124) und Škoda Felicia sind Modelle anderer Urheber und ersetzen die eigenen Aufbauten. `render/umbau.py` ergänzt, was den Vorlagen fehlt: Türfugen und Griffe (`fugen`), geschlossene Öffnungen (`deckel`), rundere Flächen (`glaetten`) und Kennzeichen (`schilder`).

`js/f/` enthält Fahrzeugmodelle anderer Urheber (CC BY 4.0, Verzeichnis in `QUELLEN_MODELLE.md`), umgerechnet mit `render/fremd.py` aus GLB-Dateien: `<id>.js` für das eigene Fahrzeug (Texturen, Innenraum, Lenkrad, öffnende Haube, bis zu drei Achsen), `v_<id>.js` für den Verkehr (Bildtafel, Nah- und Fernnetz). Nach jedem Lauf von `fremd.py` gehören `node render/raeder.js js richten` (Räder mittig und gerade) und `render/verkehr_neu.py <id> rad` (Räder im Verkehr) dazu, bei `astra` vorher `verkehr_neu.py astra` für die ferne Stufe. `render/kennzeichen.py setzen <Quelle> <Ziel> [id]` hängt deutsche Kennzeichen an fertige Modelle und entfernt die alten (Tabelle `KZ`: Kürzel, Lage, Größe nach Anlage 4 FZV), ohne sie neu umzurechnen; Quelle muss ein Stand ohne diese Kennzeichen sein. `render/fremd_liste.py` schreibt danach `js/f/liste.js` und das Verzeichnis neu. `render/umbau.py` überarbeitet die Vorlagen davor: alte Innenräume entfernen, verdrehte Flächen richten, das Lenkrad heraustrennen, Leuchten in Kammern mit klarem Glas, Reflektor und Lampe teilen, aufgemalte Scheiben zu Glas machen, Felgen als Aluminium. `js/fremd3d.js` lädt beides ohne weiteren Netzwerkzugriff. `js/flotte.js` enthält die Fahrdaten der dazugehörigen Fahrzeuge (Personenwagen, Muscle-Cars, Transporter, Lastwagen); sie stehen nur in der Stadt zur Wahl, weil ihnen der Werkstattdatensatz fehlt. Lastwagen haben eine Druckluftbremse mit Kompressor, Druckregler und Federspeicher und einen Geschwindigkeitsbegrenzer nach § 57c StVZO.

`#grube` ist die Nfz-Halle: `js/nfz.js` rechnet eine Sattelzugmaschine mit Zweikreis-Druckluftbremse (Luftpresser, Druckregler, Vierkreisschutzventil, drei Kreise, Federspeicher), Radbremsen, 24-V-Netz und Fahrgestell und kennt 16 Fehler, `js/grube.js` zeigt sie in 3D über einer Arbeitsgrube. Eine Reparatur wird erst frei, wenn eine Messung sie belegt. Die Prüfkriterien (Dichtheit 0,4 bar in 3 min bei 3 bar Bremsdruck, höchstens 2,1 bar Abfall nach drei Vollbremsungen) stammen aus dem DGUV Grundsatz 314-003, die Anforderungen an die Grube aus der DGUV Regel 109-009, Abschnitt 13.5. `test/nfz.test.js` prüft jeden Fehler von der Messung bis zur Nachprüfung.

Stadt: 1,7 km Ausdehnung mit Altstadt, Landschaft (Bundesstraßen 100 km/h, Leitpfosten, Schutzplanken, Windräder, Wald) und Oststadt. `js/stadt_dienst.js` enthält Pannenhilfe, Bergung, Warentransport (Gurtzahl nach VDI 2700, die Ladung rutscht bei zu hoher Verzögerung) und die Messung von Beschleunigung und Bremsweg, die während der Fahrt von selbst läuft. `js/fahrwerk.js` rechnet zusätzlich Bremstemperatur mit Fading und Aufschwimmen bei Regen; die Lenkbegrenzung ist abschaltbar. Außerorts gelten eigene Bußgelder und für Lastwagen 80 oder 60 km/h.

Controller: `js/pult.js` fragt die Gamepad-Schnittstelle je Bild ab. Beim Fahren gehen Knüppel und Trigger über `K.FahrPult.ein()` (`stadt_fahrt.js`) analog in Lenkung, Gas, Bremse und Kupplung, sonst bewegt er den Fokus räumlich über alle bedienbaren Elemente (Rahmen `#pu-r`); Drücken und Loslassen wirken wie die Leertaste, danach als Klick. Für Flächen ohne Knöpfe (Karosserie) gibt es einen Zeiger mit gerechneten Pointer-Ereignissen. Maus, Finger oder Tastatur übernehmen sofort wieder. In der Android-Hülle nimmt `MainActivity` die Ereignisse entgegen und ruft `K.Pult.nativ(achsen, vorhandene, tasten, name, alle Achsen, Kennung)` (Geräte gleicher Kennung zählen als ein Controller; „Trigger anlernen“ in den Einstellungen speichert Kanal, Ruhewert und Anschlag je Gerät unter `pulttr`); welche Achsen Trigger sind, entscheidet `pult.js` (Nachbauten: Ruhewert -1 auf Z/RZ oder RX/RY, oder nur Tasten, dann mit Zeitrampe); Vibration und Bildschirmtastatur gehen über `KfzApp.ruettel` und `KfzApp.tastatur`.

Radaufhängung: `achse()` in `js/bauteile.js` setzt Achsschenkel, Spritzblech, Federbein, Querlenker, Spurstange, Antriebswelle und Träger zusammen; Optionen `ohne…` lassen Teile weg, die eine Szene selbst als Einzelteil führt. Alle Teile beziehen sich auf die Nabenmitte, Schraubpunkte der Szenen in `werkbau.js` müssen dazu passen. `freischnitt(c, g, f)` öffnet mit `f` ein Fenster im Kotflügel, damit Feder und Domlager zu sehen sind.

Ausbildung (`js/karriere.js`): Das Lehrjahr vergeht mit Arbeitstagen (`LEHRE`, gerafft auf 50 je Jahr), nie durch Aufträge. `termine()` liefert Berufsschulblöcke und überbetriebliche Lehrgänge, Fehlen verlängert das Jahr (`lehre.mehr`). `heft()` führt das Berichtsheft, `zulassung()` prüft die Voraussetzungen nach §§ 36, 36a und 37 HwO. Teil 1 der Gesellenprüfung zählt 35 Prozent und hält nichts auf. Die Meisterprüfung besteht aus vier selbständigen Teilen (`MP`), der Servicetechniker ist freiwillig.

Stadtbild (`js/stadt_schmuck.js`, `js/stadt.js`): Der Nebel ist `FogExp2` mit eigener Kurve; `nebel()` setzt die Sichtweite `W.sicht` je Grafikstufe und Wetter. Verkehr, Bäume und Laternen enden genau dort. Ab 170 m fahren Wagen als grobes Netz (`grob()`). `moebel()` verteilt Straßendeko, Gärten und Felder, `Gras` setzt Büschel kachelweise um den Spieler, `Wolken` zeichnet Reifenqualm, Staub und Gischt mit einem Aufruf.

Orte (`orte()` und `Punkte` in `js/stadt_schmuck.js`, `halle()` in `js/stadt.js`): Autohaus, Plätze, Tankstellen, Prüfstelle und Ämter haben eigene Baukörper; Einträge in `C.B` mit `selbst` zeichnet `houses()` nicht. Zwei sichtbare Flächen dürfen nie in einer Ebene liegen: Bodenlagen kommen über `stufe()` je 12 mm auseinander, der Bordstein liegt 13 mm über dem Gehweg. `Punkte` markiert jeden Ort mit einer Handlung (`handlungen()` in `js/stadt_fahrt.js`) dauerhaft.

Bildtafeln (`HD`, `hv()`, `satz()`, `feinheit()` in `js/stadt_schmuck.js`): Straßen, Fassaden, Schilder und Laub zeichnet das Spiel selbst. `satz()` merkt sich den Zeichner, auf der hohen Grafikstufe entstehen die Tafeln zwei- bis viermal so groß. Zeichner müssen in Entwurfsmaßen arbeiten und bei jedem Aufruf dasselbe Bild liefern. Neue Grundrisse ohne Bewuchs kommen in `C.belegt`.

Start und Auslieferung: `index.html` lädt die einzelnen Quelldateien, `node bau/buendel.js <Quelle> <Ziel>` (braucht esbuild) verbindet sie zu `js/start.js` und `css/start.css`, verkleinert die 3D-Module und legt die Schrift bei; daraus entstehen Artefakt und APK. Beim Start zählt jede Millisekunde: Große Daten und teure Rechnungen gehören nicht auf die oberste Ebene eines Skripts. Der Stadtplan (`K.CITY`) entsteht deshalb erst beim ersten Zugriff, die Bausteine der Motorrechnung (`js/sounds.js`) lädt `K.Sound.laden()`. `K.Lade.seite()` fordert alle Module einer 3D-Seite gleichzeitig an; die Liste `TEILE` in `js/lade.js` muss zu den import-Zeilen passen. Geprüft in `test/start.test.js`.

Windows (`windows/`): `QUELLE=<Ziel von bau/buendel.js> NAME=8.0 sh windows/build.sh <Ziel.exe>` baut eine EXE mit WebView2-Fenster. `windows/mod.js` ist das Menü für Modder (F9 oder Einfg) und kommt nur in diese Fassung; `MOD=0` lässt es weg. Das Spiel kennt davon nur vier Anschlüsse in `js/stadt_fahrt.js`: `K.Mod.zeit`, `K.Mod.takt`, `K.Mod.kamera` und `K.Stadt.dbg`. `windows/mods.go` stellt den Ordner `%LOCALAPPDATA%\\Kfz-Diagnosesimulator\\mods` bereit und lässt keine anderen Pfade zu (`mods_test.go`). Vor dem ersten Eingriff in die Karriere wird der Spielstand unter `mod.sicherung` abgelegt.

Flüssigkeit: In der Stadt gehen nur belegte Plätze eines Pakets an die Grafikkarte (`fertig()` in `js/stadt.js`), leere Pakete sind unsichtbar. Ein Werkstoff darf nicht zugleich an Paketen und Einzelnetzen oder an gefärbten und ungefärbten Paketen hängen (`einheit()`, `weiss()`), sonst bestimmt three.js in jedem Bild das Programm neu; durchsichtige zweiseitige Flächen brauchen aus demselben Grund `forceSinglePass`. Der Motorton entsteht in 20-ms-Stücken je Bild. Gerechnete Spiegelungen gehen verloren, wenn Android der App im Hintergrund die Grafikausgabe entzieht; `umgebung()` in `js/fremd3d.js` und `W.wetter` in `js/stadt.js` stellen sie wieder her. Lange Aufbauarbeit ruft `atem()`, `hochladen()` schickt Netze portionsweise zur Grafikkarte.

Finanzamt (`js/finanzamt.js`): `steuermonat()` bucht jeden Monat Einkommensteuer (§ 32a EStG, Tarif 2026, neben dem Lohn) und Gewerbesteuer auf den Gewinn nach Abschreibung ins Steuerkonto `s.fa`; Selbständige zahlen per Lastschrift, Angestellte von Hand unter Kasse. `inventar()` gibt jedem Gerät Anschaffungstag, Preis und Buchwert. Nach jedem Umzug in eine größere Werkstatt plant `faPlan()` den Besuch des Betriebsprüfers Herr Korinthenberg: Brief nach drei, Besuch nach dreizehn Arbeitstagen, einmal verlegbar, höchstens vier Besuche; in der größten Halle ist es immer der Abschied (`faKap()`). Ablauf `faStart()`, `faAntwort()`, `faRechnung()`, `faSchluss()`, Oberfläche `K.Amt.seite()`, Szene am Tor `finanz()` in `js/stadt_szene.js`. Beträge der Feststellungen, Hebesatz 410 % und die monatliche Abrechnung sind Spielwerte. Geprüft in `test/finanzamt.test.js`.

Fahrverhalten (`js/fahrwerk.js`): `hr` gibt der Hinterachse Haftreserve je Antrieb, damit Serienwagen untersteuern. `dmax` rechnet mit der Haftung, die nach Bremsen, Gas und Reifenzustand übrig ist. `lenke` stellt losgelassene Räder in die Rutschrichtung (Nachlauf) und verhindert das Aufschaukeln beim Gegenlenken. Geprüft in `test/drift.test.js`.

Fehler am Arbeitsplatz ausbessern (`js/handgriff.js`): `P.pruef(gut, id, …)` trägt einen Fehler ein oder nimmt ihn zurück, sobald der Schritt richtig wiederholt ist; `P.rat()` und `rat` je Arbeit nennen den Weg dahin. Beschädigte Gewinde schneidet `gbohr` nach. Beim Lenker sind Federentlastung (`halt`) und Fahrhöhe (`last`) umschaltbar, `z.x.gum` merkt sich hängend angezogene Lagerbolzen.

Teilweise Karosseriearbeit (`js/blech.js`): `D.k[i]` zählt Sechzehntel der Tiefe, die im Bauteil i schon heraus sind. Fehlt der Lack nur stellenweise, steht in `Z[zone].s` der Fleck `[x, y, z, r, Dichte]`, `s: 0` heißt ganz blank; `blech3d.js` zeichnet beides im Shader. `verlust` rechnet den Abzug vom Marktwert so, dass jeder Arbeitsschritt den Preis hebt, `sanft` flacht ihn bei Wracks ab.

Wagen weggeben (`js/instand.js`, Oberfläche `abgeben` und `weiter` in `js/werk.js`): `fremdAngebot(c, wo, ids)` und `fremdGeben` für eigene Wagen, `weiterAngebot(art, o, wo)` und `weiterGeben` für Kundenaufträge. `wo` ist `partner` oder die Kennung einer Filiale. Die Filiale braucht Leitung und Gerät, kostet nur Teile und gibt höchstens 60 Prozent ihrer Zeit her (`im[id].eigaw`), der Umsatz sinkt entsprechend. Steht sie still, verschiebt sich der Termin. In der freien Fahrt setzt `K.Instand.alles(veh, Z)` alles auf einmal instand.

Radbefestigung: `K.Zustand.radflansch(V)` liefert Lochzahl `n` und `bolzen`. Ohne Stehbolzen sitzt das Gewinde in der Radnabe, Radschrauben gehen durch die Bremsscheibe hinein, und eine Zentrierschraube (`zs`, 8 Nm) hält die Scheibe. Mit Stehbolzen gibt es Radmuttern und keine Zentrierschraube. `radnabe()`, `topf()`, `zentrierschraube()`, `trommel()` in `js/bauteile.js` haben ihren Ursprung an der Anlagefläche zwischen Nabe und Scheibe; der Hals der Nabe läuft im `lagersitz()` des Achsschenkels. Drehteile entlang x mit `aussen()` anlegen, es richtet die Flächen nach außen.

Bauarten der Achse: `K.Zustand.achsart(V, hinten)` (Tabelle `BAUART` in `js/zustand.js`) liefert `art`, `bein` (Feder und Dämpfer als Federbein), `spst` (Spurstange oder Spurlenker) und `halt` (was vor dem Lösen unter Spannung steht: Tragfeder, Drehstab, Gummifeder, Achse). Danach richten sich die Arbeitsschritte in `js/instand.js` (`BAU.daempf`, `BAU.lenker`), die Namen im Befund und die Szenen. In `js/bauteile.js` geben `achsteile(art, h, r, q)` den tragenden Lenker mit Schraubpunkten und ruhenden Teilen, `daempferlage(art, r)` den Dämpfer und `tragfeder(art, r)` die getrennte Feder. Vorn: `mcp`, `dbein`, `quer`, `doppel`, `doppelo`, `doppelb`, `dreh`, `gummi`, `blatt`. Hinten: `mehr`, `verbund`, `verbundb`, `blatt`, `starr`, `dion`, `schraeg`, `laengs`, `mcp`. Bei erfundenen Fahrzeugen ist die Bauart nach Baujahr und Klasse gewählt; Maße, Drehmomente und Anordnung sind vereinfacht und keine Herstellerangaben. Neue Fahrzeuge ohne Eintrag bekommen eine Vorgabe nach Antrieb und Klasse.

Motoren: `js/motoren.js` baut den Motor je Fahrzeug aus `cyl`, `bau`, `drive`, `mix`, `ign`, `asp`, `fuel`. `bauart(V)` liefert Bauform (R, VR, V) und Einbaulage; bei Längseinbau bleibt der Motor in Motorkoordinaten und der Raum dreht sich (`raum`), bei Arbeiten im Raum ist es umgekehrt (`motorgruppe`). Am V-Motor liegen Teile der Auslassbank in `bankgruppe`. `js/heckmotor.js`: Boxermotor des VW T3 (`bau: 'B'`, Bank in `bankgruppeB`) und Heckraum unter der Ladefläche für Fahrzeuge mit `heck: 1`. Bei ihnen zeigen Arbeiten am Vorderwagen einen leeren Bug mit Kühlerleitungen, die Batterie sitzt unter dem Beifahrersitz, der Motor kommt auf dem Hubtisch nach unten heraus, und nach einem Frontaufprall entfallen Motorlager und Riementrieb (`instand.js`). Vereinfacht: Der Boxer hat hier eine verschraubte Ölwanne wie die anderen Motoren, und beim Kühlertausch steht der Ausgleichsbehälter vorn.

Teiletausch: `js/tausch.js` beschreibt jede Arbeit als Daten (Teile mit `unter`, Moment, Flächen, Vor- und Nacharbeiten) und leitet daraus Einbaufolge, Arbeitskarte, Sperren und Bewertung ab; `js/tauschbau.js` baut die Szenen. `K.Tausch.arbeit(bauteil, tätigkeit, V)` liefert die Arbeit oder null (dann Arbeitskarte aus `repair.js`). Quelle am Arbeitsplatz: `{ art: 'diag', id, teil, veh, s }`, Rückgabe über `app.tauschFertig`.

Fachprüfung: `js/pruefung.js` rechnet Messwerte in sieben Betriebszuständen, prüft Knotenregel, Ohmsches Gesetz, Leistungs- und Massenbilanz und vergleicht Fahrleistungen mit der Werksangabe; `test/pruefung.test.js` hält alle Fahrzeuge im Sollbereich. Urteile liegen in `kfz.pruefung` im Browser.

Gebogene Welt (`js/stadt_form.js`, `js/biegen3d.js`): Der Plan in `stadt_plan.js` bleibt ein Raster, `K.Form.welt(x, z)` biegt ihn zu Gassen, Landstraßen und Hügeln (`hoehe`). Verkehr, Ampeln, Höfe und Kollisionen rechnen im Plan. Feste Netze werden nach dem Bau einmal umgerechnet (`biegen`) und in Felder von 360 m geteilt, die außer Sicht wegfallen. Bewegliches bekommt je Bild einen starren Rahmen (`rahmenM`): fremde Wagen in `pose()`, alles rund um den Spieler in der Gruppe `W.nah`. Der Fahrschritt läuft in der Welt (`ortWelt`, `ortPlan`), die Kamera wird erst für die Aufnahme umgesetzt (`aufnehmen`). Kurventempo des Verkehrs: `l.kv` aus der wirklichen Krümmung.

Außerhalb von Mainbrück: Autobahn 661 mit zwei Streifen je Richtung und Parkplatz, Kreisstraße 12 mit Niederau und Kaltenbach, Bahnstrecke mit zwei Übergängen (`GLEIS`, `zugTakt`, `bahn`), zweite Stadt Falkenrode mit Teilehandel, Tankstelle und Verkaufsplatz. Wege dorthin werden höher bezahlt (`fern`).

Zu Fuß (`js/fuss3d.js`): Taste G oder Knopf. Aussehen in `s.ich`, gewählt beim Karrierestart. Verkaufsplätze (`js/hof3d.js`): `C.stell` nennt die Stellplätze, darauf stehen genau die Wagen aus dem Kleinmarkt mit Preisschild, Schäden und Ölflecken; `C.verk` nennt Tür und Platz des Verkaufs. Vor der Werkstatt stehen eigene Wagen zum Verkauf.

Kennzeichen (`js/kennz.js`, `js/kennz3d.js`): Jedes Fahrzeug bekommt sein Schild aus seiner Kennung, gespeichert wird nichts.

Kundschaft (`js/kundschaft.js`, Sätze in `js/kunden_text.js`): Verständnis, Laune, Geld und Geiz je Person; Gegenangebot, eine Nachbesserung (§ 635 BGB), unbemerkte Fehler kommen später zurück, offene Rechnungen mit Pfandrecht, Raten, Mahnung und Mahnbescheid.
