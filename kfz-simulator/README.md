# Kfz-Diagnosesimulator

Lernsimulator für die Ausbildung Kfz-Mechatroniker/in. Oberfläche in Russisch und Deutsch.
Симулятор диагностики для обучения по профессии Kfz-Mechatroniker, интерфейс на русском и немецком.

## Start

`index.html` im Browser öffnen. Kein Server, keine Installation, kein Build.

## Inhalt

- 14 Werkstattaufträge mit 37 Fehlerursachen; die Ursache wechselt bei jedem Start
- 14 Prüfmittel: Multimeter, Stromzange, 2-Kanal-Oszilloskop, Diagnosetester, Batterietester, Kraftstoffmanometer, Kompressionsprüfer, Druckverlusttester, Abgastester, Nebelmaschine, Infrarotthermometer, Rollenbremsprüfstand, Bremsenmaße, Bremsflüssigkeitstester
- Hochvolt-Arbeitsplatz: Freischalten, Spannungsprüfer, Isolationsmessung
- Fehlerlabor, Prüfungsmodus, Bewertung mit Messprotokoll und Übungsrechnung
- 15 Lernthemen, 10 animierte Lehrfilme, 37 Übungsfragen, Glossar

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `js/circuit.js` | Netzwerklöser (Knotenpotentialverfahren) |
| `js/car.js` | Bordnetz, Motor, Kühlung, Abgas, Bremse, Eigendiagnose |
| `js/signals.js` | Zeitsignale für das Oszilloskop |
| `js/ev.js` | Hochvoltfahrzeug |
| `js/faults.js` | Fehler, Bauteile, Aufträge, Fehlercodes |
| `js/tools.js` | Prüfmittel |
| `js/schematic.js`, `js/scene.js` | Stromlaufpläne, Fahrzeugansichten |
| `js/lessons.js`, `js/films.js` | Lernmaterial |
| `js/app.js` | Ablauf, Bewertung, Ansichten |

Neuer Fehler: Eintrag in `K.FAULTS` (Parameteränderung in `apply`) und im Auftrag unter `faults` ergänzen. Messwerte ergeben sich aus der Rechnung.

## Tests

```bash
node --test kfz-simulator/test/physics.test.js
```

## Grenzen

Fahrzeug, Sollwerte und Preise sind fiktiv. Der Motor ist ein Mittelwertmodell. Die AU-Orientierungswerte für Ottomotoren stammen aus Sekundärquellen. Die Simulation ersetzt keine Unterweisung und keine Hochvolt-Qualifikation nach DGUV Information 209-093.
