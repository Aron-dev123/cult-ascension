# Übergabe

Für jemanden, der nur dieses Repo kennt. Zuerst diese Datei lesen, dann [AUFTRAG.md](AUFTRAG.md) Abschnitt 0 und 1.
Verlauf und Subagent-Liste stehen in [STATUS.md](STATUS.md).

## 1. Wo wir stehen
- **26.12.2026 · Branch `grosser-umbau`.** Nie auf `main` pushen: Das ist die Live-Seite mit dem alten Stand.
- **Letzter inhaltlicher Commit:** `8411986` (Überraschungen gezeichnet; davor `4b61b5d`: warme Nacht, Leistungsmessung).
- **Phase 4 von 6**, halb fertig. Abnahme: 5A bis 5D fertig, Szenarien grün, Funde aus `code-review` (high) behoben.
- Phasen 0 bis 2 fertig, Phase 3 bis auf Balancing. Phase 6 und Live-Gang offen.
- **Pflicht nach jedem Schritt:** Ein Sonnet-Subagent schreibt diese Datei neu, du prüfst sie, committest (Unfertiges als „WIP") und pushst mit
  `git push origin grosser-umbau`. Je Subagent eine Zeile in STATUS.md.

## 2. Genauer nächster Schritt
1. **Seit 26.12., 17:35 Uhr laufen vier Opus-Subagents: 5A, 5B, 5D und 5E** (Aufträge in Abschnitt 5). Sie committen und pushen selbst.
   Kennst du diese Sitzung nicht, laufen sie für dich nicht mehr: `git log --oneline -15` lesen, Fehlendes mit dem Auftrag aus Abschnitt 5 neu starten.
2. Danach **5C**, dann Skill `code-review` mit Stufe high und beheben, dann Phase 5.

Beispiel (Bash): `EPOCH=stamm node tools/shots.mjs proto mobil` (auch `mittel`, `neu`; Bilder in `shots/`).
In PowerShell: `$env:EPOCH='stamm'; node …`.

## 3. Fertig und geprüft
- **Logik `src/core`** mit 158 Tests: Lehren, Gebote, Weihe und Pilgernetz, Jünger, Erhebung als Finale (auch für Rivalen), Epochenregeln,
  8 Gebäude und Thron, 8 Wunder, 18 Ereignisse, 7 Persönlichkeiten, 14 Segen, Prüfungen, Omen, Spielstand v2.
- **Grafikkorrekturen** (in allen drei Epochen angesehen): warme Nacht, gedämpfte Lichtkegel, Jünger im Bogen hinter dem Anführer,
  Farben `STUFF` in `palette.js`.
- **Seltene Überraschungen** (`src/render/marvels.js`): alle zehn gezeichnet und angesehen (`EPOCH=… node tools/shots.mjs wunderlinge mobil`).
- **Werkzeuge** in `tools/`: `bot.mjs` (Balancing), `all.mjs` (alle Szenarien), `shots.mjs` (eines), `sheet.mjs` (Kontaktbogen).

## 4. Halb fertig
- **Grafik** (`src/render/`). Geht: Karte, Gebiete, Bauten, Ruinen, Figuren, Nacht. Fehlt (5D): Namensschild des Anführers liegt am Ort über dem
  Ortsschild (`drawLeaderTag`, `drawSettlementLabel` in `sprites.js`); Finsternis und neue Effekte nie im Bild geprüft.
- **Oberfläche** (`src/ui/`, `src/game/`). Geht: Start, Kopfzeile, Orts-, Gebots-, Jüngerkarte, Bauen, Wunder. Fehlt: 5A.
- **Balancing** (`src/core/`). Geht: KI nutzt alle Systeme, Bot misst. Fehlt: 5B.
- **Geschichten** (`src/core/{rumors,legend,surprises}.js`). Logik und Texte da, Anzeige fehlt (5C).
- **Klang** (`src/ui/{audio,music,ambience}.js`). Rechnerisch geprüft, nie gehört; Anbindung prüfen (5A).

## 5. Offene Aufgaben (Subagents)
Höchstens vier zugleich, nie zwei an derselben Datei. Jeder liest zuerst PLAN.md und STYLE.md.

**5A Oberfläche.** Dateien: `index.html`, `style.css`, `src/main.js`, `src/ui/`, `src/game/`, `tools/scenarios/` (außer `gallery`, `welt`, `licht`,
`objekte`, `proto`, `profil`, `fps`, `compare`, `wunderlinge`). Jeden Bildschirm ansehen und korrigieren: Gründung, Segen, Prüfungen, Buch der Götter, Optionen,
Sieg, Niederlage, Duell, Erhebungsband, Randfahnen, Jünger entsenden, Hinweis bei altem Spielstand, Pause, Tastatur; in 375×667, 390×844,
Querformat, Desktop. Tutorial fertigstellen. Rote Szenarien anpassen; neu: `kult`, `juenger`, `entscheidung`, `erhebung`, `epochenregeln`, `altstand`,
`einstellungen`; `tools/scenarios/_*.mjs` löschen. Im Bild prüfen: Duell-Hinweis richtig geschrieben, „Prophet ab …" lesbar, keine weiße Scrollleiste.
Wunsch an 5B: `incomeOf(state, cid)` in `src/core/info.js` (Einkommen je Sekunde für die Kopfzeile), gibt es noch nicht.
*Fertig:* `node tools/all.mjs` grün (`gallery` erst nach 5D).

**5B Balancing.** Dateien: `src/core/` (alles), `tools/bot*`, `tests/`. `incomeOf` liefern; Lehre `waage` stärken, `weg` schwächen, Rivalen auf Normal
bremsen (`think`, `riseFrom` in `data/personalities.js`), Tests für die KI-Erhebung, Leicht und Schwer messen.
`node tools/bot.mjs stamm,mittel,neu 48 normal aktiv` (`--ab=` erster Seed, am Ende frische Seeds).
*Fertig:* Ziele aus PLAN.md Abschnitt 6 gemessen: Sieg im Median nach 25–40 min, Rivalen gewinnen 15–35 %, Lehren höchstens Faktor 1,4 auseinander.

**5D Galerie und Grafikprüfung.** Dateien: `src/render/`, `gallery.html`, `objekte.html`, die in 5A ausgenommenen Szenarien.
Galerie (Szenario `gallery`, defekt) neu bauen: Gebäude mit Stufen, Figuren, Wunder, Spuren, Karte je Epoche. Offene Grafikpunkte aus Abschnitt 4.

**5C Geschichten anzeigen** (nach 5A): `src/game/fx.js` behandelt `rumor`, `say`, `epithet` aus `state.fx` noch nicht; die Wahrzeichen aus `landmarkOf`
zeichnen (`LANDMARKS` in `src/render/villages.js`); Legende bei Sieg und Niederlage; Textfassungen `geweiht`, `entweiht`, `geheilt`, `zwietracht`,
`rueckkehr` aus `stories.js` statt fester Sätze.

**5E Landschaft** (Phase 5, vorgezogen). Dateien: neu `src/render/{wildlife,scenery,weather}.js`, dazu `decor.js`, `birds.js`, `terrain.js`, Szenario `landschaft`.
Alle L-Einträge aus DETAILS.md umsetzen, einhängen wie `marvels.js`, höchstens 1,5 ms je Bild, erst nach Ansehen abhaken.

**Danach:** Phase 5 (≥ 60 Einträge aus DETAILS.md, `simplify`, `code-review`), Feinschliff Leistung, Phase 6 (≥ 2 Prüfrunden mit `code-review`), README,
Nachher-Bilder, Übernahme in `main`, Live-Prüfung, Abschlussbericht (AUFTRAG.md, „ABSCHLUSS").

## 6. Stil und Entscheidungen
- **„Leuchtkasten"** ([STYLE.md](STYLE.md)): Die Welt ist geschnittenes Papier, Glaube ist das Licht dahinter, jeder Kult stanzt sein Lochmuster. Nichts anderes einmischen.
- Regeln: [PLAN.md](PLAN.md) (Datenvertrag Abschnitt 4). Details: [DETAILS.md](DETAILS.md) (keines abgehakt). Gründe: [DECISIONS.md](DECISIONS.md).
- Ruhendes liegt in einem Standbild (`paint`, erneuert über `invalidate`), Bewegtes nur im Sichtfeld; Zusätze über `renderer.layers`.
- Tag und Nacht folgen `state.phase` (0,25 Mittag, 0,75 Mitternacht), nicht `state.time`.
- Feinschliff an der Leistung erst nach Phase 5, mit allen Details.

## 7. Messwerte, Fehler, Fehlversuche
- Läuft nebenher anderes, mit `KERNE=3` vor `all.mjs` und `bot.mjs` die Last begrenzen.
- **Tests** 26.12.: 158 von 158 grün. Unter Last scheitern `fuzz`-Läufe am Zeitlimit, dann allein wiederholen.
- **Szenarien** 23.12., seither kein Gesamtlauf: 8 von 20 Läufen grün (`basic`, `duel`, `epochs`, `rivals`). Rot: `menu`, `duelreload`, `tutorial`
  (alte Knopfnamen), `powers` (Karte liegt davor), `build` (Bauzeit), `longplay` (22–25 FPS unter Last, Ursache unklar), `gallery` (defekt).
  Nie im Gesamtlauf: `welt`, `licht`, `objekte`, `profil`, `klang`.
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
