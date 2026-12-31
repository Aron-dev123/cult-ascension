# Funde aus den Prüfungen

## 20a · `code-review` (high) über Logik und Oberfläche, 30.12.2026
- [x] Enter löste in einer offenen Karte zwei Knöpfe zugleich aus (`src/game/commands.js`).
- [x] Die Thronwache blieb nach einem Neubau an der Ruine des alten Throns (`src/core/rise.js`), mit Test.
- [x] Bauten mit Nachlass waren erst ab dem vollen Listenpreis wählbar (`src/ui/build.js`, `dealFor` in `buildings.js`), mit Test.

## 42a · Dokumente gegen den Code, 30.12.2026
- [x] „Ahnenschädel" und „der Gehörnte Hügel" widersprachen den eigenen Stilregeln (keine Schädel, keine Hörner). Heißen jetzt „Ahnensteine" und „der Schlafende Hügel" (`src/core/data/epochs.js`).

## 20b, 35, 36, 37 · Prüfungen vom 30.12.2026 (Einzelheiten in [funde/](funde/))
Behoben, das Szenario `funde` bewacht die ersten vier und das Antippen:
- [x] Die Ortskarte klappte über dem angetippten Ort auf, der zweite Tipp zum Predigen ging daneben (`hud.js` freeArea, auch das Hinweisband zählt jetzt mit).
- [x] Auf großen Schirmen entstanden bei stehender Kamera endlos neue Bodenkacheln (`renderer.js` fitTiles).
- [x] Im Baumenü fehlte das Bild von Ausguck, Glockenturm und Sendemast (`structures.js`).
- [x] Absturz beim Malen der Felder: Mittelalter, Dürre angekündigt, morgens (`props.js`).
- [x] Regen, Schnee, Schnipsel und Schaum sprangen bei Windwechsel wild (`weather.js`, `scenery.js`: Wege aufsummiert). Noch nicht im Bild geprüft.
- [x] Weit herausgezoomt traf der Tipp auf einen Ort das Heiligtum oder den Rivalen daneben (`main.js` onTap, 15 Tipps in fünf Zoomstufen geprüft).
- [x] Ein Ort wurde nach einer kurzen Schwankung in jedem Bild neu gemalt (`sprites.js`).

Aufteilung der übrigen Funde (Schritte 21 und 39): **21a** Landschaft, Tiere, Anführer, Effekte · **21b** Orte, Bauten, Zeichen am Ort · **39a** Texte und Anleitung · **39b** Duellbühne, Kulissen und Rahmen, nach 30a.

## 31a, 31b, 48E2 · Frische Code-Prüfung vom 31.12.2026 (Einzelheiten in [funde/](funde/))
- **31a Spiellogik:** 4 wichtige, 17 geringe. Die wichtigen: Störer gehen bei zwei Erhebungen nur gegen den Spieler, der Redner ermüdet seinen Ort endlos, der Segen „Unscheinbar" wirkt kaum, ein angekündigter Aufstand lässt sich nicht abwenden.
- **31b Oberfläche:** 10 wichtige, 19 geringe. Die wichtigsten: Bei gesperrtem Browserspeicher startet das Spiel nicht, und ein Tipp kann eine eben erst aufgeklappte Karte ungelesen entscheiden.
- **48E2 Menschen:** 12 Funde, im Patch behoben, noch nicht übernommen.
