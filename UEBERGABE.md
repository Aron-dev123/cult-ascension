# Übergabe

Für jemanden, der nur dieses Repo kennt. Zuerst diese Datei lesen, dann [AUFTRAG.md](AUFTRAG.md) Abschnitt 0 und 1.
Verlauf und Subagent-Liste stehen in [STATUS.md](STATUS.md).

## So arbeiten wir (gilt für jeden Chat und jeden Account)
Der Nutzer wechselt zwischen zwei Claude-Accounts. Läuft einer ins Limit, macht ein Chat auf dem anderen Account weiter, später umgekehrt.
Ein Limit kommt ohne Warnung. Deshalb ist die ganze Restarbeit unten in kleine, nummerierte Schritte geteilt:
**⬜ offen · 🔨 in Arbeit · ✅ fertig und geprüft.**

**Wenn du hier einsteigst** (der Nutzer sagt zum Beispiel „mach weiter"):
1. `git switch grosser-umbau`, dann `git status`. Offene Dateien sind Arbeit des vorigen Chats: ansehen, behalten, als „WIP" committen, nie verwerfen.
   Danach `git pull origin grosser-umbau`. Das gilt auch, wenn du hier schon einmal gearbeitet hast: Diese Datei ist neuer als deine Erinnerung.
2. Suche den Schritt mit 🔨. Dort hat das Limit den vorigen Chat gestoppt. Er kann **gar nicht, halb oder schon ganz** gemacht sein.
   Prüfe es mit `git log --oneline --grep "Schritt 12:"` (Nummer einsetzen), mit dem Code und daran, was der Schritt verlangt.
   Ist er ganz gemacht, setze ✅ und nimm den nächsten. Sonst mach genau dort weiter.
3. Gibt es kein 🔨, beginne mit dem ersten ⬜. Sag dem Nutzer in einem Satz, bei welchem Schritt du einsteigst.

**Bei jedem Schritt:**
1. **Vorher** 🔨 setzen, committen („Schritt 12: begonnen") und pushen.
2. **Währenddessen** jedes brauchbare Teilstück committen („WIP Schritt 12: …") und pushen. Was nur im Chat steht, ist beim Limit weg:
   Funde, Messwerte und Gründe sofort in die passende Datei schreiben, Wichtiges für den Nachfolger kurz hinter den Schritt.
3. **Nachher** prüfen, ✅ setzen, committen („Schritt 12: fertig, …") und pushen. Erst dann den nächsten beginnen.
4. Ist ein Schritt zu groß, vorher in 12a, 12b … teilen. Neue Arbeit bekommt eine eigene Zeile. Nummern nie neu vergeben.
5. Subagents: so viele gleichzeitig, wie es sinnvoll geht (Wunsch des Nutzers vom 30.12.), nie zwei an derselben Datei. Jeder bekommt
   immer nur **einen** Schritt auf einmal, dann stehen mehrere auf 🔨. Prüfer ändern nichts und schreiben Funde laufend nach `docs/funde/<Schritt>.md`.
   Es committet nur der Hauptchat. Je Einsatz eine Zeile in STATUS.md.
6. Der Nutzer will das Limit ausgeschöpft haben. Deshalb oft committen; ab etwa 90 % keine Subagents mehr beginnen, die Dateien ändern.
7. Am Ende jedes Blocks schreibt ein Sonnet-Subagent den Rest dieser Datei neu (Stand, Messwerte, Fehler), der Hauptchat prüft ihn.
   Dieser Abschnitt und die Schrittliste bleiben dabei erhalten.
8. Arbeitskopien (git worktree) gehören immer nur einem. Vor `git checkout -- .` oder `git clean` erst `git status` ansehen:
   Am 30.12. hat der Hauptchat so die ungesicherte Arbeit eines Subagents gelöscht (aus dem Protokoll wiederhergestellt).
9. Mehrere Größen oder Epochen gleichzeitig aufnehmen: `ORDNER=name` legt die Bilder nach `shots/name`.

Gepusht wird immer mit `git push origin grosser-umbau`. **Nie auf `main` pushen** (Live-Seite), außer in Schritt 45.

## 1. Wo wir stehen
- **30.12.2026 · Branch `grosser-umbau` · Phase 4 von 6**, dazu vorgezogene Teile aus Phase 5 (Schritte 22 bis 28).
- **PAUSE seit 30.12.2026, 13:16 Uhr** (Wunsch des Nutzers, Limit fast voll). Weiter geht es, sobald er „mach weiter" sagt. Es läuft kein Subagent mehr.
- **So steigst du ein, in dieser Reihenfolge:**
  1. **30a** übernehmen: `git apply --3way docs/wip/30a.patch`, durchsehen, `npm test`, Szenarien der Oberfläche. Danach den Patch löschen.
  2. **21a**: `git apply docs/wip/21a.patch`, im Bild ansehen (`TEIL=juenger node tools/shots.mjs gallery mobil`), Patch löschen, Rest der Liste.
  3. Gleichzeitig verteilen, je ein Subagent mit eigener Arbeitskopie: **21a**, **21b**, **21c**, **39a**, danach **39b**.
  4. Alles grün (`npm test`, `KERNE=4 node tools/all.mjs`), dann 30b bis 34 (FPS nur messen, wenn sonst nichts läuft), 38, zweite Runde (40), live stellen (42b bis 47).
- **Der Branch ist in Ordnung:** Auf `grosser-umbau` liegt nur Geprüftes. Letzter Gesamtlauf nach Schritt 18: 174 Tests grün, 88 von 89 Läufen grün, der rote Test ist seitdem berichtigt.
  Seitdem einzeln geprüft, aber **ohne neuen Gesamtlauf**: Schritt 19 und die Behebungen in [docs/FUNDE.md](docs/FUNDE.md).
  Einzige Ausnahme: Regen und Schnee (`weather.js`) sind berichtigt, aber noch nicht im Bild angesehen (`TEIL=wetter`, Szenario `landschaft`).
- **Die Bildrate ist noch nicht verlässlich gemessen** (Ziel 45).

## 2. Schrittliste
Befehle in Bash; in PowerShell `$env:EPOCH='neu'; node …`. Bilder landen in `shots/` und werden immer selbst angesehen.
„Alles grün" heißt: `npm test` (allein laufen lassen), danach `KERNE=2 node tools/all.mjs`.
O, M, G, A, W, K, S mit Zahl sind die Einträge in [DETAILS.md](DETAILS.md): bauen oder prüfen, **im Bild sehen**, erst dann dort abhaken.

**A · Oberfläche fertig ansehen** (`src/ui/`, `src/game/`, `style.css`). Fertig, wenn alles gesehen und Gefundenes behoben ist.
- ✅ **1** Bühne Neuzeit quer: `W=844 H=390 EPOCH=neu node tools/shots.mjs buehne mobil`. Dabei prüfen: Fahnen liegen nicht mehr unter Karten.
- ✅ **2** Bühne, übrige Größen: Mittelalter 390×844 und 844×390 · Stamm 390×844 (Name im Duell nicht abgeschnitten) und 844×390 · Neuzeit 375×667 und `desktop`.
- ✅ **3** Szenario `schirme`: Neuzeit 375×667, 390×844, 844×390 · Stamm 390×844 · Mittelalter 375×667.
- ✅ **4** Szenario `rahmen`: 390×844, dazu 375×667 mit `EPOCH=mittel` und `EPOCH=neu` · `altstand` (Hinweis zum alten Spielstand).
- ✅ **5** Neue Regeltexte (Lehren Glut, Waage, Schleier, Weg; zwei Gebote) bei 375 px auf Umbruch prüfen.
- ✅ **6** Erster Gesamtlauf seit den letzten Änderungen, auch `klang` (rechnet nur, spielt nichts ab). Fertig, wenn alles grün ist.

**B · Balancing zu Ende messen** ([docs/BALANCING.md](docs/BALANCING.md), Abschnitt „Offen").
- ✅ **7** `KERNE=5 node tools/bot.mjs stamm,mittel,neu 24 <Grad> <Profil> --ab=1001` für `normal passiv`, `normal normal`, `leicht aktiv`,
  `leicht normal`, `schwer aktiv`, `schwer normal` (zusammen etwa 5 min). Jedes Ergebnis sofort in die Tabelle „Offen" eintragen.
- ✅ **8** Bewerten (Prüfpunkte stehen dort). Ändern sich Zahlen in `src/core/`, auch Normal aktiv neu messen, Seeds ab 2001.

**C · Geschichten sichtbar machen.** Logik und Texte sind fertig (`src/core/{rumors,legend}.js`, `data/stories.js`), es fehlt die Anzeige.
- ✅ **9** Gerüchte und Kommentare der Rivalen: `rumor` und `say` aus `state.fx` in `src/game/fx.js` behandeln (S2, S4).
- ✅ **10** Beinamen (`epithet`) anzeigen; Fassungen `geweiht`, `entweiht`, `geheilt`, `zwietracht`, `rueckkehr` über `variants` statt fester Sätze (S3, S7).
- ✅ **11** Ortsgeschichte (`townStory`) in der Ortskarte, Legende (`legendLines`) bei Sieg und Niederlage, Überraschungen mit `wunderlinge` prüfen (S1, S5, S6).

**D · Orte** (`src/render/villages.js`, `marks.js`), jeder Schritt in allen drei Epochen.
- ✅ **12** Grundriss, Wahrzeichen (`landmarkOf` und `LANDMARKS` verbinden, auch auf dem Ortsschild), Wachstum (O1, O2, O3).
- ✅ **13** Felder, Vorräte, Kleinkram (O4, O5, O12).
- ✅ **14** Seuche, Fest, wenig Glaube, Aufstand (O6, O7, O10, O11).
- ✅ **15** Kultzeichen, umkämpft, Fenster, Sitz der Herrin, Herzort (O8, O9, O13, O14, O15).

**E · Menschen** (neu `src/render/people.js`, dazu `figures.js`). Darf gleichzeitig mit D laufen; `drawPeople` liegt noch in `sprites.js` und nutzt `layoutOf` aus `villages.js`.
- ✅ **16** `people.js` anlegen, `drawPeople` umziehen, Gehen, Arbeiten, Kinder (M1, M8, M9).
- ✅ **17** Predigt, Wunder, Verneigen, Winken (M2, M3, M4, M13).
- ✅ **18** Pilgerzüge, Streit, Flucht, Gepäck (M5, M6, M7, M10).
- ✅ **19** Bekehrte, Nachtruhe (M11, M12). Danach alles grün.
  Zwischenstand nach Schritt 18: 174 von 174 Tests, 88 von 89 Läufen grün. Rot nur `menschen` Teil `taten`: Der Test wartet die Haltung „raise" nicht ab, wird in 19 berichtigt.

**F · Abnahme Phase 4**
- ✅ **20a** Skill `code-review` (high) über `src/core`, `src/game`, `src/ui`, `src/main.js`. Bestätigte Funde sofort als Liste in `docs/FUNDE.md` schreiben.
- ✅ **20b1** Dasselbe über `src/render`, Grundlagen und Boden (renderer, sprites, view, paper, patterns, terrain, territory, roads, scars, decor, rise, effects, marks, labels).
- ✅ **20b2** Orte und Bauten (villages, landmarks, props, works, structures).
- ✅ **20b3** Anführer, Landschaft, Tiere, Wetter, Teilchen (leaders, gait, birds, wildlife, scenery, weather, particles, marvels). `people.js` und `figures.js` folgen in 31.
- ⬜ **21** Funde dort einzeln beheben und abhaken, geteilt in 21a und 21b. Danach alles grün.
- 🔨 **21a** Landschaft, Tiere, Wetter, Anführer, Teilchen: `docs/funde/20b3.md`, dazu die Stilfunde zu Jüngern, Thron und Wasser aus `35.md`.
  Angefangen: `docs/wip/21a.patch` ersetzt den heiklen Zollstock durch ein Winkelmaß und berichtigt Spiegel und Feder. Ungeprüft, noch nicht im Bild angesehen. Alles Weitere offen.
  **Das Winkelmaß muss vor dem Live-Gang drin sein** (der Zollstock hat die Form einer verbotenen Rune).
- ⬜ **21b** Orte, Bauten, Grundlagen: `docs/funde/20b1.md`, `20b2.md`, dazu die Stilfunde zu Orten, Nacht und Schildern aus `35.md`.
  Noch nichts geändert. Zuerst die offenen wichtigen Funde: `territory.js:247` (Gebiete werden zwölffach neu gemalt), `terrain.js:244` (Wälder werden schwarz), dann `paint` in `renderer.js` mit `try/finally` absichern.
- ⬜ **21c** Menschen (`people.js`, `figures.js`): Papierkante statt Comic-Umriss, niemand auf Dächern oder auf dem Zählring (`35.md`).
  Noch nichts geändert.

**G · Übrige Details.** Vieles ist schon gebaut und nur zu prüfen; Fehlendes nachbauen.
- ✅ **22** Gebäude G1 bis G11 (`structures.js`, `works.js`).
- ✅ **23** Anführer und Jünger A1 bis A10 (`leaders.js`).
- ✅ **24** Wunder und Duelle W1 bis W9 (`effects.js`, `src/ui/duelui.js`).
- ✅ **25** Oberfläche und Klang K1 bis K10 (`src/ui/`). **Ton nie abspielen.**
- ✅ **26** Grafikschwächen: Geschenk und Bekehrung blass auf Gold; Zorn und Wegbruch je Epoche fast gleich; Finsternisscheibe wuchtig; Wagen fahren über den Kraftort.
- ✅ **27** Dürre und Regen als Zustand: `state.drought` in `src/core/events.js` (jetzt nach Neuladen weg), Regen für den Klang (`rain: 0` in `src/game/fx.js`). Mit Test und altem Spielstand.
- ✅ **28** Landschaft in `gallery.html` aufnehmen, Szenario `gallery` grün.
- ⬜ **29** Zählen: mindestens 60 Details abgehakt (jetzt 20), mindestens die Hälfte mit „Z". Alle Epochen und Zoomstufen bei 375 px auf Lesbarkeit ansehen.

**H · Abschluss Phase 5**
- 🔨 **30a** Aufräumen wie im Skill `simplify` über `src/core`, `src/game`, `src/ui`, `src/main.js`, danach alles grün.
  Fast fertig: `docs/wip/30a.patch` (35 Dateien, Stand 9234cd2). Laut Subagent ist das Verhalten gleich geblieben (Fingerabdrücke). Es fehlen: Durchsicht, `npm test`, Szenarien der Oberfläche.
  Der Patch fing gerade an, den Zettel zu berichtigen, der nicht von selbst verschwindet (`hud.js`), das bitte nachprüfen.
- ⬜ **30b** Dasselbe über `src/render` nach den Listen „Vereinfachen" aus 20b1 bis 20b3, zusammen mit Schritt 21.
- ⬜ **31** Skill `code-review` (high), Funde in `docs/FUNDE.md`.
- ⬜ **32** Funde beheben. Danach alles grün.
- ⬜ **33** FPS messen, wenn sonst nichts läuft: `EPOCH=stamm|mittel|neu node tools/shots.mjs fps mobil`. Werte in Abschnitt 5 eintragen.
- ⬜ **34** Leistung verbessern, bis auch nachts mindestens 45 erreicht sind, oder ehrlich Grund und Messwert notieren.

**I · Phase 6, Runde 1.** Frische Subagents, die den Chat nicht kennen; Funde in `docs/FUNDE.md`.
- ✅ **35** Stil: Ein Subagent sieht nur Bilder und beschreibt ihn. Klingt es beliebig oder uneinheitlich, überarbeiten.
- ✅ **36a** Fehler, Handybedienung und Lesbarkeit (auch für 29): Stammeszeit.
- 🔨 **36b** Dasselbe: Mittelalter.
  Fast fertig, Rest steht in `docs/funde/36b.md` unter „Nicht geprüft“.
- ✅ **36c** Dasselbe: Neuzeit.
- ✅ **37** Verständlichkeit für neue Spieler und Balancing, alle drei Epochen.
- ⬜ **38** Skill `code-review` (high).
- ⬜ **39** Alle Funde beheben, geteilt in 39a und 39b. Danach alles grün.
- ⬜ **39a** Texte und Anleitung nach `docs/funde/37.md`.
  Noch nichts geändert. Erst 30a übernehmen, weil beide dieselben Dateien ändern.
- ⬜ **39b** Duellbühne, Kulissen, Rahmen aus `docs/funde/35.md` und alles aus `36a` bis `36c`, erst nach 30a.

**J · Phase 6, Runde 2**
- ⬜ **40** Prüfungen aus 35 bis 38 (36a bis 36c) mit neuen Subagents wiederholen.
- ⬜ **41** Funde beheben. Danach alles grün. Bleibt Ernstes offen, eine dritte Runde anhängen.

**K · Live stellen**
- ✅ **42a** README, PLAN, STYLE und DECISIONS an den Code angleichen.
- ⬜ **42b** Dokumente und `gallery.html` ein letztes Mal; „FERTIG, WENN" aus AUFTRAG.md Punkt für Punkt prüfen (Mindestmengen, nichts vom alten Stil übrig).
- ⬜ **43** Nachher-Bilder: `EPOCH=… node tools/shots.mjs compare`, verkleinert neben die Vorher-Bilder in `docs/vergleich/`.
- ⬜ **44** Schlussmessung nach der letzten Änderung: alles grün, FPS, Balancing (neu, falls seit Schritt 8 Regeln geändert wurden).
- ⬜ **45** `grosser-umbau` in `main` übernehmen und pushen. **Nur wenn Tests und alle Szenarien fehlerfrei sind.** Verfehlt nur ein Messwert sein Ziel, trotzdem live stellen und es sagen.
- ⬜ **46** Live-Seite prüfen (Adresse in README.md), Handy und Desktop, alle drei Epochen.
- ⬜ **47** Abschlussbericht an den Nutzer (AUFTRAG.md, „ABSCHLUSS").

## 3. Fertig und geprüft
- **Logik `src/core`** mit 170 Tests: Lehren, Gebote, Weihe und Pilgernetz, Jünger, Erhebung als Finale (auch für Rivalen), Epochenregeln,
  8 Gebäude und Thron, 8 Wunder, 18 Ereignisse, 7 Persönlichkeiten, 14 Segen, Prüfungen, Omen, Spielstand v2.
- **Grafik `src/render`:** Karte, Gebiete, Bauten mit Bauphase und Ruine, Figuren, Jünger, warme Nacht, Schilder, Fundort, Wunder und Effekte.
- **Galerie** (`gallery.html`): 540 Felder in drei Epochen. **Landschaft** (`scenery.js`, `wildlife.js`, `weather.js`): L1 bis L20.
- **Seltene Überraschungen** (`marvels.js`): alle zehn, Szenario `wunderlinge`.
- **Oberfläche:** Tutorial (einzeln, abschaltbar, übersteht Neuladen), Klangschalter, Übergänge, Lochwelle am Finger (`touch.js`), Titelbild nach Tageszeit
  (`?stunde=22`), Szenen der göttlichen Züge (`divine.js`), Szenarien für alle Systeme. Alles in fünf Handygrößen und am Desktop angesehen.
- **Geschichten:** Sprechblasen und Gerüchte (`bubbles.js`), Beinamen, Ortsgeschichten, Legende am Ende und im Buch der Götter.
- **Anführer** (`gait.js`): Lochtritte, Papierboot, Absichtszeichen, Erschöpfung, Tod mit Laterne. **Gebäude:** Besucher, Füllstand, Schulplätze, Suchlicht.
- **Klang** (`src/ui/{audio,music,ambience}.js`): nur rechnerisch geprüft, nie gehört. Das gehört in den Abschlussbericht.

## 4. Stil und Entscheidungen
- **„Leuchtkasten"** ([STYLE.md](STYLE.md)): Die Welt ist geschnittenes Papier, Glaube ist das Licht dahinter, jeder Kult stanzt sein Lochmuster. Nichts anderes einmischen.
- Regeln: [PLAN.md](PLAN.md) (Datenvertrag Abschnitt 4). Gründe: [DECISIONS.md](DECISIONS.md). Vor dem Bauen PLAN.md und STYLE.md lesen.
- Ruhendes liegt in einem Standbild (`paint`, erneuert über `invalidate`), Bewegtes nur im Sichtfeld; Zusätze über `renderer.layers`.
- Tag und Nacht folgen `state.phase` (0,25 Mittag, 0,75 Mitternacht), nicht `state.time`.

## 5. Messwerte, Fehler, Fehlversuche
- **Tests** 30.12.: 170 von 170 grün. Unter Last scheitern `fuzz`-Läufe am Zeitlimit, dann allein wiederholen.
- **Szenarien** 30.12.: Gesamtlauf nach Block A komplett grün (59 Läufe, etwa 6 min mit `KERNE=5`), danach neu dazu: `geschichten`, grün.
  Nicht gelaufen: `perf`. `duel` und `rivals` prüfen nur schwach. `longplay` misst Rechenzeit statt FPS.
- **FPS** 26.12., vor Landschaft und Schildern, 4-fach gedrosselt, Ziel ≥ 45, Schwankung etwa ±5.
  Tag/Tag nah/Tag weit/Abend/Nacht/Nacht nah/Nacht weit/Kamera nachts: Stamm 60/60/59/60/54/60/**44**/**41** · Mittel 60/60/49/54/58/60/45/58 ·
  Neu 60/60/57/60/51/**43**/52/**41**. Direkt nach Zoomsprüngen 11–57.
- **Balancing** Normal, aktiver Bot, 864 Runden, Stamm / Mittel / Neu: Bot siegt in 79 / 70 / 74 %, Median 28,7 / 29,1 / 29,6 min; Rivalen siegen in 20 / 27 / 26 %;
  Lehren höchstens Faktor 1,08 auseinander. Durchschnittlicher Spieler 50 %, passiv 0 %; Leicht aktiv 97 %, Schwer aktiv 36 %. Erfolglose Versuche: docs/BALANCING.md.
- **Verworfen:** Stile Ton, Gewebe, Kultur (zu langsam oder Besitz schlecht lesbar). Szenarien laufen lassen, während andere `src/render` umbauen
  (Importfehler): lieber in einer sauberen Kopie testen (`git worktree add`, `node_modules` verknüpfen).

## 6. Einrichtung auf einem neuen Account
1. Klonen, **`git switch grosser-umbau`**, `npm install`, `npx playwright install chromium`. Bisher Node 26 und Python 3 (`npm run serve`).
2. Bei GitHub meldet sich der Nutzer selbst an.
3. `.claude/settings.json` ist nicht im Git. Die Regeln stehen in AUFTRAG.md Abschnitt 2; vor dem Eintragen den Nutzer fragen.
4. Skills `run`, `code-review`, `simplify`; fehlt einer, ohne ihn arbeiten. **Ton nie abspielen.**
