# Übergabe

Für jemanden, der nur dieses Repo kennt. Zuerst diese Datei, dann [AUFTRAG.md](AUFTRAG.md) Abschnitt 0 und 1. Hier steht nur der **aktuelle** Stand;
Verlauf, Ausgangswerte und Subagent-Liste stehen in [STATUS.md](STATUS.md).

## 1. Wo wir stehen
- **26.12.2026 · Branch `grosser-umbau`.** Nie auf `main` pushen: Das ist die Live-Seite und zeigt noch den alten Stand.
- **Letzter inhaltlicher Commit:** `716d439` (Jünger, Ruinen, Bauphase und Uhr der Logik an die Grafik angeschlossen).
- **Phase 4 von 6**, halb fertig. Abgenommen ist sie, wenn 5A bis 5D fertig, alle Szenarien grün und die Funde aus `code-review` (high) behoben sind.
- Phasen 0 bis 2 fertig. Phase 3: nur Balancing offen. Phase 5: Liste und Geschichten-Logik da. Phase 6 und Live-Gang offen.
- **Pflicht nach jedem Schritt:** Ein Sonnet-Subagent schreibt diese Datei neu, du prüfst sie, committest (Unfertiges als „WIP") und pushst mit
  `git push origin grosser-umbau`. Jeder Subagent bekommt eine Zeile in STATUS.md.

## 2. Genauer nächster Schritt
Befehle in Bash; in PowerShell `$env:EPOCH='stamm'; node …`.
1. **Bildkorrekturen, selbst machen:** Häuser und Bauten nachts zu grau (`nightTone` in `figures.js`, `dim` in `villages.js:93` und in `kit` in `works.js`);
   Lichtkegel nachts zu weiß (`beam`, `drawBeam` in `structures.js`); Jünger verdecken sich am Anführer (`drawDisciples` in `renderer.js`);
   Farben `STUFF` aus `works.js` nach `palette.js`.
2. **Ansehen:** `EPOCH=stamm node tools/shots.mjs proto mobil`, ebenso `mittel` und `neu`. Bilder in `shots/`.
3. **Leistung messen, wenn sonst nichts läuft:** `EPOCH=stamm node tools/shots.mjs fps mobil`, je Epoche. Ziel ≥ 45 FPS, auch nachts.
4. **5A, 5B, 5D** parallel an drei Opus-Subagents, **5C** nach 5A. Dann `code-review` (high), dann Phase 5.

## 3. Fertig und geprüft
- **Logik `src/core`** mit 158 Tests: Lehren, Gebote, Weihe und Pilgernetz, Jünger, Erhebung als Finale (auch für Rivalen), Epochenregeln,
  8 Gebäude und Thron, 8 Wunder, 18 Ereignisse, 7 Persönlichkeiten, 14 Segen, Prüfungen, Omen, Spielstand v2.
- **Dokumente** PLAN, STYLE, DETAILS, `docs/`; zwei freie Schriften in `fonts/`.
- **Werkzeuge:** `tools/bot.mjs` (Balancing), `all.mjs` (alle Szenarien), `shots.mjs` (eines), `sheet.mjs` (Kontaktbogen).

## 4. Halb fertig
| Teil | Funktioniert | Fehlt | Dateien |
|---|---|---|---|
| Grafik | Karte, Gebiete, Bauten, Ruinen, Anführer, Jünger, Menschen, Nacht | Abschnitt 2; Finsternis und neue Effekte nie im Bild geprüft | `src/render/` |
| Oberfläche | Startet; Kopfzeile, Orts-, Gebots-, Jüngerkarte, Bauen, Wunder angesehen | 5A | `src/ui/`, `src/game/`, `src/main.js`, `style.css` |
| Balancing | KI nutzt alle Systeme, Bot misst | 5B | `src/core/ai*`, `config.js`, `data/personalities.js` |
| Geschichten | Logik und Texte | Anzeige, 5C | `src/core/{rumors,legend,surprises}.js`, `data/{stories,rumors}.js` |
| Klang | rechnerisch geprüft, von niemandem gehört | Anbindung prüfen (5A) | `src/ui/{audio,music,ambience}.js` |

## 5. Offene Aufgaben (zurzeit läuft kein Subagent)
Höchstens vier zugleich, nie zwei an derselben Datei. Jeder liest zuerst PLAN.md, STYLE.md und diese Datei.

**5A Oberfläche** (Dateien siehe oben, `tools/scenarios`): Jeden Bildschirm ansehen und korrigieren: Gründung, Segen, Prüfungen, Buch der Götter, Optionen,
Sieg, Niederlage, Duell, Erhebungsband, Randfahnen, Jünger entsenden, Hinweis bei altem Spielstand, Pause, Tastatur; in 375×667, 390×844, Querformat, Desktop.
Tutorial fertigstellen. Rote Szenarien anpassen, neu: `kult`, `juenger`, `entscheidung`, `erhebung`, `epochenregeln`, `altstand`, `einstellungen`;
`tools/scenarios/_*.mjs` löschen. Im Bild prüfen: Duell-Hinweis richtig geschrieben, „Prophet ab …" lesbar, keine weiße Scrollleiste.
*Fertig:* `node tools/all.mjs` grün (`gallery` erst nach 5D).

**5B Balancing** (Dateien siehe oben, `tools/bot*`, `tests/ai.test.mjs`): Lehre `waage` stärken, `weg` schwächen, Rivalen auf Normal bremsen (`think`, `riseFrom`),
Tests für die KI-Erhebung, Leicht und Schwer messen. `node tools/bot.mjs stamm,mittel,neu 48 normal aktiv` (`--ab=` erster Seed, am Ende frische Seeds).
*Fertig:* Ziele aus PLAN.md Abschnitt 6 gemessen: Sieg im Median nach 25–40 min, Rivalen gewinnen 15–35 %, Lehren höchstens Faktor 1,4 auseinander.

**5C Geschichten anzeigen:** `src/game/fx.js` behandelt `rumor`, `say`, `epithet` aus `state.fx` noch nicht; `state.wonder` und `landmarkOf` als neues Modul
über `renderer.layers` zeichnen; Legende bei Sieg und Niederlage; Textfassungen `geweiht`, `entweiht`, `geheilt`, `zwietracht`, `rueckkehr` aus `stories.js`
statt fester Sätze (z. B. `src/core/network.js:28,35`).

**5D Galerie** (`gallery.html`, `objekte.html`, Szenario `gallery`): defekt, neu bauen: Gebäude mit Stufen, Figuren, Wunder, Spuren, Karte je Epoche.

**Danach:** Phase 5 (≥ 60 Einträge aus DETAILS.md, `simplify`, `code-review`), Phase 6 (≥ 2 Prüfrunden mit `code-review`), README, Nachher-Bilder,
Übernahme in `main`, Live-Prüfung, Abschlussbericht (AUFTRAG.md, „ABSCHLUSS").

## 6. Stil und Entscheidungen
- **„Leuchtkasten"** ([STYLE.md](STYLE.md)): Die Welt ist geschnittenes Papier, Glaube ist das Licht dahinter, jeder Kult stanzt sein Lochmuster. Nichts anderes einmischen.
- Regeln: [PLAN.md](PLAN.md) (Datenvertrag Abschnitt 4). Details: [DETAILS.md](DETAILS.md) (91, keines abgehakt). Gründe: [DECISIONS.md](DECISIONS.md).
- Ruhendes liegt in einem Standbild (`paint`, erneuert über `invalidate`), Bewegtes nur im Sichtfeld; Zusätze über `renderer.layers`.
- Tag und Nacht folgen `state.phase` (0,25 Mittag, 0,75 Mitternacht), nicht `state.time`.

## 7. Messwerte, Fehler, Fehlversuche
- **Tests** 26.12.: 158 von 158 grün. Unter Last scheitern `fuzz`-Läufe am Zeitlimit, dann allein wiederholen.
- **Szenarien** 23.12.: 8 von 20 Läufen grün (`basic`, `duel`, `epochs`, `rivals`). Rot: `menu`, `duelreload`, `tutorial` (alte Knopfnamen), `powers` (Karte liegt davor),
  `build` (Bauzeit), `longplay` (22–25 FPS unter Last, Ursache unklar), `gallery` (defekt). Nie im Gesamtlauf: `welt`, `licht`, `objekte`, `profil`, `klang`.
- **FPS** seit dem Zusammenführen nicht gemessen. Davor bestenfalls Tag 50, Nacht 55, Nacht weit 42, Kamera 38. Spiel vor dem Umbau: Nacht 27.
- **Balancing** (aktiver Bot, Normal, 144 Runden): Siege Stamm 60, Mittel 60, Neu 52 %, Median 28–30 min; Rivalen 41 %; Lehren 21 % (`waage`) bis 79 % (`weg`).
- **Verworfen:** Stile Ton, Gewebe, Kultur (zu langsam oder Besitz schlecht lesbar). FPS neben anderen Läufen zu messen ist wertlos.

## 8. Einrichtung auf einem neuen Account
1. Klonen, **`git switch grosser-umbau`**, `npm install`, `npx playwright install chromium`. Bisher Node 26 und Python 3 (`npm run serve`).
2. GitHub-Schreibrecht meldet der Nutzer selbst an.
3. `.claude/settings.json` ist nicht im Git. Die 17 Regeln stehen in AUFTRAG.md Abschnitt 2; vor dem Eintragen den Nutzer fragen.
4. Vorher-Bilder: `docs/vergleich/`. Nachher-Bilder: `EPOCH=… node tools/shots.mjs compare`. `shots/` und `proto/` sind lokal und entbehrlich.
5. Skills `run`, `code-review`, `simplify`; fehlt einer, ohne ihn arbeiten. **Ton nie abspielen.**
