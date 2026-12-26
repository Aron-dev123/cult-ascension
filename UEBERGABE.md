# Übergabe

Für jemanden, der nur dieses Repo kennt. Zuerst diese Datei lesen, dann [AUFTRAG.md](AUFTRAG.md) Abschnitt 0 und 1.
Verlauf und Subagent-Liste stehen in [STATUS.md](STATUS.md).

## 1. Wo wir stehen
- **26.12.2026, abends · Branch `grosser-umbau`.** Nie auf `main` pushen: Das ist die Live-Seite mit dem alten Stand.
- **PAUSIERT auf Wunsch des Nutzers.** Es läuft kein Subagent. Weiter geht es, sobald der Nutzer es sagt.
- **Letzter inhaltlicher Commit:** `3a8a9fa` (Balancing: Schlussmessung Normal); davor `c0de241` (Landschaft) und `de84726` (Oberfläche).
- **Phase 4 von 6**, fast fertig. Abnahme: 5A bis 5C fertig, alle Szenarien grün, Funde aus `code-review` (high) behoben.
- Phasen 0 bis 2 fertig, Phase 3 bis auf Restmessungen im Balancing. Phase 5: Landschaft fertig, Rest offen. Phase 6 und Live-Gang offen.
- **Pflicht nach jedem Schritt:** Ein Sonnet-Subagent schreibt diese Datei neu, du prüfst sie, committest (Unfertiges als „WIP") und pushst mit
  `git push origin grosser-umbau`. Je Subagent eine Zeile in STATUS.md.

## 2. Genauer nächster Schritt
Befehle in Bash; in PowerShell `$env:EPOCH='neu'; node …`. Bilder landen in `shots/`.
1. **5A abschließen:** `W=844 H=390 EPOCH=neu node tools/shots.mjs buehne mobil`, dann die übrigen Lücken aus 5A ansehen und beheben.
   Danach `KERNE=2 node tools/all.mjs` mit allen Szenarien.
2. **5B abschließen** (siehe dort).
3. **Drei Opus-Subagents gleichzeitig: 5C, 5F, 5G.** Danach Skill `code-review` (high), dann der Rest von Phase 5.

## 3. Fertig und geprüft
- **Logik `src/core`** mit 170 Tests: Lehren, Gebote, Weihe und Pilgernetz, Jünger, Erhebung als Finale (auch für Rivalen), Epochenregeln,
  8 Gebäude und Thron, 8 Wunder, 18 Ereignisse, 7 Persönlichkeiten, 14 Segen, Prüfungen, Omen, Spielstand v2.
- **Grafik `src/render`:** Karte, Gebiete, Bauten mit Bauphase und Ruine, Figuren, Jünger, warme Nacht, Schilder, Fundort, Wunder und Effekte.
- **Galerie** (`gallery.html`): 540 Felder in drei Epochen, Szenario `gallery` grün. Die Landschaft fehlt darin noch.
- **Landschaft** (`scenery.js`, `wildlife.js`, `weather.js`): L1 bis L20, `EPOCH=neu TEIL=wetter node tools/shots.mjs landschaft mobil`.
- **Seltene Überraschungen** (`marvels.js`): alle zehn, Szenario `wunderlinge`.
- **Oberfläche:** Tutorial (einzeln, abschaltbar, übersteht Neuladen), Klangschalter, Übergänge, neue Szenarien für alle Systeme.

## 4. Halb fertig
| Teil | Fehlt | Dateien |
|---|---|---|
| Oberfläche | ungesehene Bildschirme, letzter Gesamtlauf (5A) | `src/ui/`, `src/game/`, `src/main.js`, `style.css` |
| Balancing | Messung für passiv, Durchschnitt, Leicht, Schwer (5B) | `src/core/`, `tools/bot*` |
| Geschichten | Logik und Texte da, Anzeige fehlt (5C) | `src/core/{rumors,legend}.js`, `src/game/fx.js` |
| Klang | nur stumm geprüft, nie gehört; Szenario `klang` zuletzt nicht gelaufen | `src/ui/{audio,music,ambience}.js` |
| Grafik, Schwächen | Geschenk und Bekehrung blass auf Gold; Zorn und Wegbruch je Epoche fast gleich; Wagen fahren über den Kraftort; Dürre verschwindet nach Neuladen (Wunsch: `state.drought` in `events.js`); Regen fehlt als Zustand für den Klang (`rain: 0` in `src/game/fx.js`) | `src/render/` |

## 5. Offene Aufgaben zum Neustarten
Höchstens vier Subagents zugleich, nie zwei an derselben Datei. Jeder liest zuerst PLAN.md und STYLE.md.

**5A Oberfläche.** Die Szenarien `rahmen`, `schirme`, `buehne` knipsen und vermessen jeden Bildschirm (Umgebungsvariablen `W`, `H`, `EPOCH`, `LEHRE`, `NUR`).
Noch nicht gesehen: `schirme` Neuzeit in 375×667, 390×844 und quer, Stamm 390×844, Mittelalter 375×667 · `buehne` Mittelalter am Handy hoch und quer,
Stamm 390×844 und quer, Neuzeit 375×667 und Desktop · `rahmen` 390×844, 375×667 nur Stamm · Hinweis zum alten Spielstand.
Behoben, aber nicht nachgemessen: Fahnen unter Karten (quer), abgeschnittener Name im Duell (390×844).
*Fertig:* alles gesehen, `node tools/all.mjs` grün.

**5B Balancing.** Normal ist mit frischen Seeds gemessen, alle Ziele erreicht ([docs/BALANCING.md](docs/BALANCING.md)). Offen, etwa 5 min:
`KERNE=5 node tools/bot.mjs stamm,mittel,neu 24 <Grad> <Profil> --ab=1001` für `normal passiv`, `normal normal`, `leicht aktiv`, `schwer aktiv`,
`leicht normal`, `schwer normal`, dann dort die Tabelle „Offen" ersetzen. Ändern sich dabei Zahlen, auch Normal neu messen (Seeds ab 2001).
Neue Regeltexte (Lehren Glut, Waage, Schleier, Weg, zwei Gebote) in der Oberfläche auf Umbruch prüfen.

**5C Geschichten anzeigen.** `src/game/fx.js` behandelt `rumor`, `say`, `epithet` aus `state.fx` noch nicht; Wahrzeichen aus `landmarkOf` zeichnen
(`LANDMARKS` in `src/render/villages.js`, mit 5F absprechen); Legende bei Sieg und Niederlage; Textfassungen `geweiht`, `entweiht`, `geheilt`, `zwietracht`,
`rueckkehr` aus `src/core/data/stories.js` statt fester Sätze.

**5F Orte** (`src/render/villages.js`, `marks.js`; O1 bis O15 aus DETAILS.md) und **5G Menschen** (neu `src/render/people.js`, `figures.js`; M1 bis M13):
Erst abhaken, was im Bild gesehen wurde. `drawPeople` liegt noch in `sprites.js` und nutzt `layoutOf` aus `villages.js`.

**Danach:** übrige Details (G, A, W, K, S; vieles ist schon gebaut und nur zu prüfen und abzuhaken, Ziel ≥ 60), `simplify`, `code-review`,
Feinschliff Leistung, Phase 6 (≥ 2 Prüfrunden mit `code-review`), README, Nachher-Bilder, Übernahme in `main`, Live-Prüfung,
Abschlussbericht (AUFTRAG.md, „ABSCHLUSS").

## 6. Stil und Entscheidungen
- **„Leuchtkasten"** ([STYLE.md](STYLE.md)): Die Welt ist geschnittenes Papier, Glaube ist das Licht dahinter, jeder Kult stanzt sein Lochmuster. Nichts anderes einmischen.
- Regeln: [PLAN.md](PLAN.md) (Datenvertrag Abschnitt 4). Details: [DETAILS.md](DETAILS.md) (20 abgehakt). Gründe: [DECISIONS.md](DECISIONS.md).
- Ruhendes liegt in einem Standbild (`paint`, erneuert über `invalidate`), Bewegtes nur im Sichtfeld; Zusätze über `renderer.layers`.
- Tag und Nacht folgen `state.phase` (0,25 Mittag, 0,75 Mitternacht), nicht `state.time`. Feinschliff der Leistung erst nach Phase 5.

## 7. Messwerte, Fehler, Fehlversuche
- **Tests** 26.12.: 170 von 170 grün. Unter Last scheitern `fuzz`-Läufe am Zeitlimit, dann allein wiederholen.
- **Szenarien** 26.12.: einzeln grün waren alle Spielszenarien, `gallery` und `landschaft`. Danach wurden Startkamera, Fahnen und Meldungen noch geändert;
  **ein Gesamtlauf fehlt**. Nicht gelaufen: `klang`, `perf`. `duel` und `rivals` prüfen nur schwach. `longplay` misst Rechenzeit statt FPS.
- **FPS** 26.12., vor Landschaft und Schildern, 4-fach gedrosselt (`EPOCH=stamm node tools/shots.mjs fps mobil`), Ziel ≥ 45, Schwankung etwa ±5.
  Tag/Tag nah/Tag weit/Abend/Nacht/Nacht nah/Nacht weit/Kamera nachts: Stamm 60/60/59/60/54/60/**44**/**41** · Mittel 60/60/49/54/58/60/45/58 ·
  Neu 60/60/57/60/51/**43**/52/**41**. Direkt nach Zoomsprüngen 11–57. Neu messen, wenn sonst nichts läuft.
- **Balancing:** Normal, aktiver Bot, 864 Runden (Seeds 1001–1048), Stamm / Mittel / Neu: Bot siegt in 79 / 70 / 74 %, Median 28,7 / 29,1 / 29,6 min;
  Rivalen siegen in 20 / 27 / 26 %; Lehren höchstens Faktor 1,08 auseinander. Nur ältere Vorab-Werte: passiv verliert 46 von 48; Durchschnittsspieler 24 von 48 Siege;
  Leicht aktiv 46 von 48; Schwer aktiv 23 von 72. Erfolglos: Mindestzeit der Erhebung auf 30 min oder nur ein Störer änderte an den Siegen nichts.
- **Verworfen:** Stile Ton, Gewebe, Kultur (zu langsam oder Besitz schlecht lesbar). Szenarien laufen lassen, während andere `src/render` umbauen
  (Importfehler): lieber in einer sauberen Kopie testen.

## 8. Einrichtung auf einem neuen Account
1. Klonen, **`git switch grosser-umbau`**, `npm install`, `npx playwright install chromium`. Bisher Node 26 und Python 3 (`npm run serve`).
2. Bei GitHub meldet sich der Nutzer selbst an.
3. `.claude/settings.json` ist nicht im Git. Die Regeln stehen in AUFTRAG.md Abschnitt 2; vor dem Eintragen den Nutzer fragen.
4. Vorher-Bilder: `docs/vergleich/`. Nachher-Bilder: `EPOCH=… node tools/shots.mjs compare`.
5. Skills `run`, `code-review`, `simplify`; fehlt einer, ohne ihn arbeiten. **Ton nie abspielen.**
