# Übergabe

Für jemanden, der nur dieses Repo kennt. Zuerst diese Datei lesen, dann [AUFTRAG.md](AUFTRAG.md) Abschnitt 0 und 1.
Verlauf und Subagent-Liste stehen in [STATUS.md](STATUS.md).

## 1. Wo wir stehen
- **26.12.2026 · Branch `grosser-umbau`.** Nie auf `main` pushen: Das ist die Live-Seite mit dem alten Stand.
- **Letzter inhaltlicher Commit:** `c0de241` (Landschaft fertig; davor `de84726` und `c1aebf7`: Zwischenstände von 5A und 5B).
- **Phase 4 von 6**, halb fertig. Abnahme: 5A bis 5C fertig, Szenarien grün, Funde aus `code-review` (high) behoben.
- Phasen 0 bis 2 fertig, Phase 3 bis auf Balancing. Phase 6 und Live-Gang offen.
- **Pflicht nach jedem Schritt:** Ein Sonnet-Subagent schreibt diese Datei neu, du prüfst sie, committest (Unfertiges als „WIP") und pushst mit
  `git push origin grosser-umbau`. Je Subagent eine Zeile in STATUS.md.

## 2. Genauer nächster Schritt
1. **Seit 26.12., 17:35 Uhr laufen Opus-Subagents an 5A und 5B; 5D und 5E sind fertig** (Aufträge in Abschnitt 5). Sie committen und pushen selbst.
   Kennst du diese Sitzung nicht, laufen sie für dich nicht mehr: `git log --oneline -15` lesen, Fehlendes mit dem Auftrag aus Abschnitt 5 neu starten.
2. Danach **5C**, dann Skill `code-review` mit Stufe high und beheben, dann Phase 5.

Beispiel (Bash): `EPOCH=stamm node tools/shots.mjs proto mobil` (auch `mittel`, `neu`; Bilder in `shots/`).
In PowerShell: `$env:EPOCH='stamm'; node …`.

## 3. Fertig und geprüft
- **Logik `src/core`** mit 170 Tests: Lehren, Gebote, Weihe und Pilgernetz, Jünger, Erhebung als Finale (auch für Rivalen), Epochenregeln,
  8 Gebäude und Thron, 8 Wunder, 18 Ereignisse, 7 Persönlichkeiten, 14 Segen, Prüfungen, Omen, Spielstand v2.
- **Grafikkorrekturen** (in allen drei Epochen angesehen): warme Nacht, gedämpfte Lichtkegel, Jünger im Bogen hinter dem Anführer,
  Farben `STUFF` in `palette.js`.
- **Seltene Überraschungen** (`src/render/marvels.js`): alle zehn gezeichnet und angesehen (`EPOCH=… node tools/shots.mjs wunderlinge mobil`).
- **Galerie** (`gallery.html`, Szenario `gallery`): 540 Felder in drei Epochen, grün. Schilder weichen einander aus, Fundort hat ein Zeichen,
  jedes Wunder eigene Ankündigung, Höhepunkt, Nachwirkung (`labels.js`, `marks.js`, `props.js`, `effects.js` in `src/render/`).
- **Landschaft** (`scenery.js`, `wildlife.js`, `weather.js`): L1 bis L20 im Bild geprüft, `EPOCH=neu TEIL=wetter node tools/shots.mjs landschaft mobil`.
- **Werkzeuge** in `tools/`: `bot.mjs` (Balancing), `all.mjs` (alle Szenarien), `shots.mjs` (eines), `sheet.mjs` (Kontaktbogen).

## 4. Halb fertig
- **Grafik** (`src/render/`). Geht: Karte, Gebiete, Bauten, Ruinen, Figuren, Nacht. Schwach: Geschenk und Bekehrung blass auf Gold,
  Zorn und Wegbruch je Epoche fast gleich, Finsternisscheibe wuchtig, Wagen fahren über den Kraftort (`wildlife.js`).
- **Oberfläche** (`src/ui/`, `src/game/`). Geht: Start, Kopfzeile, Orts-, Gebots-, Jüngerkarte, Bauen, Wunder. Fehlt: 5A.
- **Balancing** (`src/core/`). Geht: KI nutzt alle Systeme, Bot misst. Fehlt: 5B.
- **Geschichten** (`src/core/{rumors,legend,surprises}.js`). Logik und Texte da, Anzeige fehlt (5C).
- **Klang** (`src/ui/{audio,music,ambience}.js`). Rechnerisch geprüft, nie gehört; Anbindung prüfen (5A).

## 5. Offene Aufgaben (Subagents)
Höchstens vier zugleich, nie zwei an derselben Datei. Jeder liest zuerst PLAN.md und STYLE.md.

**5A Oberfläche.** Dateien: `index.html`, `style.css`, `src/main.js`, `src/ui/`, `src/game/`, `tools/scenarios/` (außer `gallery`, `welt`, `proto`,
`profil`, `fps`, `compare`, `wunderlinge`, `landschaft`). Jeden Bildschirm ansehen und korrigieren: Gründung, Segen, Prüfungen, Buch der Götter, Optionen,
Sieg, Niederlage, Duell, Erhebungsband, Randfahnen, Jünger entsenden, Hinweis bei altem Spielstand, Pause, Tastatur; in 375×667, 390×844,
Querformat, Desktop. Tutorial fertigstellen. Rote Szenarien anpassen; neu: `kult`, `juenger`, `entscheidung`, `erhebung`, `epochenregeln`, `altstand`,
`einstellungen`; `tools/scenarios/_*.mjs` löschen. Im Bild prüfen: Duell-Hinweis richtig geschrieben, „Prophet ab …" lesbar, keine weiße Scrollleiste.
`incomeOf(state, cid)` in `src/core/info.js` liefert das Einkommen je Sekunde.
Kopfzeile: „noch 402 bis zum Anspruch" stößt bei 375 px an den Tag/Nacht-Knopf (`src/ui/hud.js:72`).
*Fertig:* `node tools/all.mjs` grün.

**5B Balancing.** Dateien: `src/core/` (alles), `tools/bot*`, `tests/`. Lehre `waage` stärken, `weg` schwächen, Rivalen auf Normal
bremsen (`think`, `riseFrom` in `data/personalities.js`), Tests für die KI-Erhebung, Leicht und Schwer messen.
`node tools/bot.mjs stamm,mittel,neu 48 normal aktiv` (`--ab=` erster Seed, am Ende frische Seeds).
*Fertig:* Ziele aus PLAN.md Abschnitt 6 gemessen: Sieg im Median nach 25–40 min, Rivalen gewinnen 15–35 %, Lehren höchstens Faktor 1,4 auseinander.

**5C Geschichten anzeigen** (nach 5A): `src/game/fx.js` behandelt `rumor`, `say`, `epithet` aus `state.fx` noch nicht; die Wahrzeichen aus `landmarkOf`
zeichnen (`LANDMARKS` in `src/render/villages.js`); Legende bei Sieg und Niederlage; Textfassungen `geweiht`, `entweiht`, `geheilt`, `zwietracht`,
`rueckkehr` aus `stories.js` statt fester Sätze.

**5F Orte** (`src/render/villages.js`, `marks.js`, O-Einträge) und **5G Menschen** (neu `src/render/people.js`, `figures.js`, M-Einträge aus DETAILS.md):
noch nicht gestartet, zwei Opus-Subagents gleichzeitig. Erst abhaken, was im Bild gesehen wurde.

**Danach:** Phase 5 (≥ 60 Einträge aus DETAILS.md, `simplify`, `code-review`), Feinschliff Leistung, Phase 6 (≥ 2 Prüfrunden mit `code-review`), README,
Nachher-Bilder, Übernahme in `main`, Live-Prüfung, Abschlussbericht (AUFTRAG.md, „ABSCHLUSS").

## 6. Stil und Entscheidungen
- **„Leuchtkasten"** ([STYLE.md](STYLE.md)): Die Welt ist geschnittenes Papier, Glaube ist das Licht dahinter, jeder Kult stanzt sein Lochmuster. Nichts anderes einmischen.
- Regeln: [PLAN.md](PLAN.md) (Datenvertrag Abschnitt 4). Details: [DETAILS.md](DETAILS.md) (20 abgehakt). Gründe: [DECISIONS.md](DECISIONS.md).
- Ruhendes liegt in einem Standbild (`paint`, erneuert über `invalidate`), Bewegtes nur im Sichtfeld; Zusätze über `renderer.layers`.
- Tag und Nacht folgen `state.phase` (0,25 Mittag, 0,75 Mitternacht), nicht `state.time`.
- Feinschliff an der Leistung erst nach Phase 5, mit allen Details.

## 7. Messwerte, Fehler, Fehlversuche
- Läuft nebenher anderes, mit `KERNE=3` vor `all.mjs` und `bot.mjs` die Last begrenzen.
- **Tests** 26.12.: 170 von 170 grün. Unter Last scheitern `fuzz`-Läufe am Zeitlimit, dann allein wiederholen.
- **Szenarien** 23.12., seither kein Gesamtlauf: 8 von 20 Läufen grün (`basic`, `duel`, `epochs`, `rivals`). Rot: `menu`, `duelreload`, `tutorial`
  (alte Knopfnamen), `powers` (Karte liegt davor), `build` (Bauzeit), `longplay` (22–25 FPS unter Last, Ursache unklar).
  Nie im Gesamtlauf: `welt`, `profil`, `klang`. `gallery` und `landschaft` sind neu.
- **FPS** 26.12., 4-fach gedrosselt, Handy (`EPOCH=stamm node tools/shots.mjs fps mobil`), ruhig, Ziel ≥ 45, Werte schwanken um etwa ±5:

  Reihenfolge: Tag/Tag nah/Tag weit/Abend/Nacht/Nacht nah/Nacht weit/Kamera nachts.
  Stamm 60/60/59/60/54/60/**44**/**41** · Mittel 60/60/49/54/58/60/45/58 · Neu 60/60/57/60/51/**43**/52/**41**
- „Aufbau" (erste Sekunde nach Zoom- oder Zeitsprung): 11–57 FPS, dauert 0,5–3 s. Teuer laut Szenario `profil`: Überblendung Tag/Nacht
  (`blend` der Klasse `Still`, `show` in `renderer.js`) und Ortsbilder (`drawSettlement`).
- **Balancing** (aktiver Bot, Normal, 144 Runden): Siege Stamm 60, Mittel 60, Neu 52 %, Median 28–30 min; Rivalen 41 %; Lehren 21 % (`waage`) bis 79 % (`weg`).
- **Verworfen:** Stile Ton, Gewebe, Kultur (zu langsam oder Besitz schlecht lesbar). FPS nur ohne andere Läufe messen.

## 8. Einrichtung auf einem neuen Account
1. Klonen, **`git switch grosser-umbau`**, `npm install`, `npx playwright install chromium`. Bisher Node 26 und Python 3 (`npm run serve`).
2. Bei GitHub meldet sich der Nutzer selbst an.
3. `.claude/settings.json` ist nicht im Git. Die Regeln stehen in AUFTRAG.md Abschnitt 2; vor dem Eintragen den Nutzer fragen.
4. Vorher-Bilder: `docs/vergleich/`. Nachher-Bilder: `EPOCH=… node tools/shots.mjs compare`.
5. Skills `run`, `code-review`, `simplify`; fehlt einer, ohne ihn arbeiten. **Ton nie abspielen.**
