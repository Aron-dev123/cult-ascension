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
- **31.12.2026, 14:45 Uhr · Branch `grosser-umbau` · Phase 5 und 6 von 6** (Funde beheben, Code-Prüfung). Live ist noch nichts davon.
- **ANGEHALTEN am 31.12.2026, etwa 14:50 Uhr** (Wunsch des Nutzers, Limit fast voll). Es läuft nichts mehr, kein Subagent und keine Sicherung. Weiter geht es, sobald der Nutzer „mach weiter" sagt.
  Der letzte Stand der neun Subagents liegt als Patch in `docs/wip/`. Er kann mitten in einer Änderung liegen.
- **Fertig, geprüft und gepusht:** 21a, 30a, 31a, 31b (beide nur Fundlisten), 36b, 48A1, 48A2, 48B1, 48B2, 48C1, 48D1, 48D2, 48E1, 48G1, 48G2, 48H1, 48H2.
- **In Arbeit, nichts davon übernommen, kein Bericht, kein Bild gesehen:**

  | Patch | Inhalt | Stand laut Arbeitskopie | erlaubte Dateien |
  |---|---|---|---|
  | `48A3.patch` | 48A3 und 48A4: Karte, „Weniger Bewegung", Gebiet über Wasser, Jahreszeiten | mittendrin, noch nichts abgehakt | Bereich A |
  | `48B3.patch` | 48B3, danach Code-Prüfung nach `docs/funde/48B4.md` | mittendrin, noch nichts abgehakt | Bereich B |
  | `48C2.patch` | 48C2 und 48C3: Blütenteppich, Wagen, Effekte, Vereinfachen | viel geändert, noch nichts abgehakt | Bereich C |
  | `48D3.patch` | Code-Prüfung Anführer, Jünger nach `src/render/disciples.js` ausgelagert | mittendrin, Fundliste fehlt noch | leaders, gait, disciples |
  | `48E2.patch` | Menschen: Funde beheben | **fast fertig**, alle Funde in `docs/funde/48E2.md` abgehakt bis auf einen für Bereich A und einen zum Vorrat. **Bekannter Fehler darin:** Zuletzt fiel in der Neuzeit eine Prüfung durch, die der alte Stand besteht (vermutlich Szenario `menschen`), alle TEIL-Gruppen mit `EPOCH=neu` laufen lassen | people, figures |
  | `48G3.patch` | 48G3 und 48G4: Warnungen, Wörter, Führung | **fast fertig**, alle Funde in `37.md` abgehakt | src/core, src/game, Karten in src/ui |
  | `48H3.patch` | Duellbühne und Gewänder je Epoche, Kerbe, Lichterkette | mittendrin; Hilfsdateien mit Unterstrich vorn nicht übernehmen | stage, figure, papertown, title, skin |
  | `48H4.patch` | Knöpfe aus Goldpapier, eine Kantenart, Feld „Tag", Ortszeichen | mittendrin | style.css, labels, dom, icons |
  | `32a.patch` | Funde aus `31a.md` beheben, Balancing messen | angefangen (18 Dateien), ungetestet, Balancing noch nicht gemessen | src/core, commands, main |

- **Nächste Schritte in dieser Reihenfolge:**
  1. Patches einzeln übernehmen, zuerst 48E2 und 48G3. Jeder: `git apply --3way`, durchlesen, Szenarien des Bereichs, Bilder ansehen, committen, Patch löschen. Halbfertige mit einem frischen Subagent zu Ende bringen, der den Patch in seiner Arbeitskopie hat.
     32a und 48G3 ändern beide `src/core`: 48G3 zuerst.
  2. **32b** (neu): Funde aus `docs/funde/31b.md` beheben, 10 wichtige, 19 geringe, am besten erst nach 48G3, 48H3 und 48H4, weil dieselben Dateien betroffen sind.
  3. Gesamtlauf: `npm test` allein, dann `KERNE=4 node tools/all.mjs`. **Seit Schritt 18 gab es keinen.**
  4. Welle 2, Rest: Schritt 29 (Lesbarkeit bei 375 px), Welle 3 (40, 41), dann Bildrate (33, 34), 42b bis 47.
- **Entscheidungen von heute für 32a:** „Neues Spiel" bei laufender Runde fragt einmal nach und rechnet die alte wie eine Niederlage mit Reliquien ab. „Nicht mit mir" zählt nur bei wirklich abgewehrter Erhebung. Begleitende Späher helfen im Duell, der Baumeister verbilligt auch den Thron, Ruinen zählen beim Gebot „erinnern" auch bei Einkommen halb.
- **Arbeitsweise:** bis zu 10 Subagents gleichzeitig (Wunsch des Nutzers vom 31.12.), je Bereich einer, Regeln für sie: [docs/SUBAGENTS.md](docs/SUBAGENTS.md). Für jedes Paket besser einen frischen nehmen, das spart Limit.
- **So steigst du ein:** Abschnitt L der Schrittliste, jedes Paket hat eine Zeile. Bei 🔨 zuerst `git log --grep "48A3"` und `docs/wip/<Paket>.patch` ansehen. Liegt dort ein Patch:
  `git apply --3way`, durchlesen, Szenarien des Bereichs, Bilder ansehen, übernehmen, Patch löschen. Fehlt etwas aus der Paketzeile, den Rest neu vergeben.
  Aufträge an Subagents: Pfad der Arbeitskopie, Paketzeile, Funde in `docs/funde/`, erlaubte Dateien des Bereichs, [docs/SUBAGENTS.md](docs/SUBAGENTS.md) als Regeln.
- **Arbeitskopien:** Ordner mit je einem `git worktree` außerhalb des Projekts, `node_modules` als Verknüpfung eine Ebene höher. Kein `git stash` (gilt für alle zugleich).
- **Der Branch ist in Ordnung:** Auf `grosser-umbau` liegt nur Geprüftes. Letzter Gesamtlauf nach Schritt 18: 174 Tests grün, 88 von 89 Läufen grün, der rote Test ist seitdem berichtigt.
  Seitdem einzeln geprüft, aber **ohne neuen Gesamtlauf**: Schritt 19 und die Behebungen in [docs/FUNDE.md](docs/FUNDE.md).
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
- 🔨 **21a** (jetzt 48C, 48D) Landschaft, Tiere, Wetter, Anführer, Teilchen: `docs/funde/20b3.md`, dazu die Stilfunde zu Jüngern, Thron und Wasser aus `35.md`.
  Drin und in allen drei Epochen im Bild gesehen: Winkelmaß statt Zollstock (dessen Form ähnelte einer verbotenen Rune), Spiegel, Feder. Alles Weitere offen.
- 🔨 **21b** (jetzt 48A, 48B) Orte, Bauten, Grundlagen: `docs/funde/20b1.md`, `20b2.md`, dazu die Stilfunde zu Orten, Nacht und Schildern aus `35.md`.
  Noch nichts geändert. Zuerst die offenen wichtigen Funde: `territory.js:247` (Gebiete werden zwölffach neu gemalt), `terrain.js:244` (Wälder werden schwarz), dann `paint` in `renderer.js` mit `try/finally` absichern.
- 🔨 **21c** (jetzt 48E) Menschen (`people.js`, `figures.js`): Papierkante statt Comic-Umriss, niemand auf Dächern oder auf dem Zählring (`35.md`).
  Noch nichts geändert.

**G · Übrige Details.** Vieles ist schon gebaut und nur zu prüfen; Fehlendes nachbauen.
- ✅ **22** Gebäude G1 bis G11 (`structures.js`, `works.js`).
- ✅ **23** Anführer und Jünger A1 bis A10 (`leaders.js`).
- ✅ **24** Wunder und Duelle W1 bis W9 (`effects.js`, `src/ui/duelui.js`).
- ✅ **25** Oberfläche und Klang K1 bis K10 (`src/ui/`). **Ton nie abspielen.**
- ✅ **26** Grafikschwächen: Geschenk und Bekehrung blass auf Gold; Zorn und Wegbruch je Epoche fast gleich; Finsternisscheibe wuchtig; Wagen fahren über den Kraftort.
- ✅ **27** Dürre und Regen als Zustand: `state.drought` in `src/core/events.js` (jetzt nach Neuladen weg), Regen für den Klang (`rain: 0` in `src/game/fx.js`). Mit Test und altem Spielstand.
- ✅ **28** Landschaft in `gallery.html` aufnehmen, Szenario `gallery` grün.
- ⬜ **29** Gezählt: in DETAILS.md sind 95 Details abgehakt, mehr als die Hälfte mit „Z". Offen: alle Epochen und Zoomstufen bei 375 px auf Lesbarkeit ansehen.

**H · Abschluss Phase 5**
- ✅ **30a** Aufräumen wie im Skill `simplify` über `src/core`, `src/game`, `src/ui`, `src/main.js`. Verhalten bitgenau gleich (docs/funde/30a.md).
- 🔨 **30b** (in 48A bis 48E, nach den Fehlern) Dasselbe über `src/render` nach den Listen „Vereinfachen" aus 20b1 bis 20b3, zusammen mit Schritt 21.
- ⬜ **31** Skill `code-review` (high), Funde in `docs/FUNDE.md`.
- ⬜ **32** Funde beheben. Danach alles grün.
- ⬜ **33** FPS messen, wenn sonst nichts läuft: `EPOCH=stamm|mittel|neu node tools/shots.mjs fps mobil`. Werte in Abschnitt 5 eintragen.
- ⬜ **34** Leistung verbessern, bis auch nachts mindestens 45 erreicht sind, oder ehrlich Grund und Messwert notieren.

**I · Phase 6, Runde 1.** Frische Subagents, die den Chat nicht kennen; Funde in `docs/FUNDE.md`.
- ✅ **35** Stil: Ein Subagent sieht nur Bilder und beschreibt ihn. Klingt es beliebig oder uneinheitlich, überarbeiten.
- ✅ **36a** Fehler, Handybedienung und Lesbarkeit (auch für 29): Stammeszeit.
- ✅ **36b** Dasselbe: Mittelalter.
- ✅ **36c** Dasselbe: Neuzeit.
- ✅ **37** Verständlichkeit für neue Spieler und Balancing, alle drei Epochen.
- ⬜ **38** Skill `code-review` (high).
- ⬜ **39** Alle Funde beheben, geteilt in 39a und 39b. Danach alles grün.
- ⬜ **39a** (jetzt 48G) Texte und Anleitung nach `docs/funde/37.md`.
  Noch nichts geändert. Erst 30a übernehmen, weil beide dieselben Dateien ändern.
- ⬜ **39b** (jetzt 48H) Duellbühne, Kulissen, Rahmen aus `docs/funde/35.md` und alles aus `36a` bis `36c`, erst nach 30a.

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

**L · Restarbeit in Wellen** (Aufteilung des Nutzers vom 30.12., ersetzt die Reihenfolge von 21, 30b, 39). Jede Datei gehört nur einem Bereich.
Wer eine fremde oder gemeinsame Datei braucht (`config.js`, `palette.js`, `paper.js`, `gallery.html`), meldet es dem Hauptchat.
Funde stehen mit Dateiname und Zeile in `docs/funde/`, unten nur Stichworte.

*Welle 1* (Dateien in `src/render`, wenn nichts anderes dasteht)
- ✅ **48-0** Gemeinsames vorab: Ortsradius `TOWN_RADIUS` in `config.js`, tote Ersatzspuren (`addLocal`) entfernt, `aideSpot` in `leaders.js` für Jünger und ihr Zeichen.
- **48A Grundlagen:** renderer, terrain, territory, roads, scars, rise, view, patterns, decor, light, effects
  - ✅ **48A1** `territory.js:247` Gebiete zwölffach neu · `terrain.js:244` schwarze Wälder samt Vereinfachen 241–246 · `paint` mit `try/finally` · Kacheln verschieden scharf (35)
  - ✅ **48A2** Übergänge: `renderer.js:241` (Streifen, Rechteck), `:167` (Größenänderung), `:222` (Lichtkegel 255) · `territory.js:243` (Lichthof) · `patterns.js:16` (Muster nach Laden)
  - 🔨 **48A3** `roads.js:175` · „Weniger Bewegung" in renderer, rise · `renderer.js:284`, `:370` · `rise.js:59`, `:86`
  - 🔨 **48A4** (dazu: Belag von Schnee und Dürre liegt weit draußen über, nah unter den Bäumen; `frame()` aus `scenery.js` auch ins Zwischenbild) Stil (35): Gebiet über Wasser, graue Vielecke, Sicheln, Enthüllung, Schilder über Effekten, Frühling/Sommer · Vereinfachen aus 20b1
- **48B Orte und Bauten:** villages, landmarks, props, structures, works, sprites, marks
  - ✅ **48B1** Stil (35): Ort nachts Braunoliv, Ort überladen (höchstens zwei Schmuckarten, Zählring frei), Wimpelkette, Tafeln und Flammen beim Aufstand
  - ✅ **48B2** `villages.js:259`, `:354` · `sprites.js:29` (zweimal) · `structures.js:86`, `:143` samt `marks.js` („Weniger Bewegung")
  - 🔨 **48B3** `villages.js:212` · `structures.js:153`, `:179` · Seuchenlöcher (35) · Vereinfachen aus 20b2
- **48C Landschaft:** scenery, wildlife, birds, weather, marvels, particles
  - ✅ **48C1** Obergrenzen gleichmäßig verteilen (`scenery.js:304`, `:285`, `wildlife.js:151`, `birds.js:46`) · Regen und Schnee im Bild prüfen · `birds.js:64` · `scenery.js:189`, `:192`
  - 🔨 **48C2** `marvels.js:120` · `particles.js:54` · „Weniger Bewegung" in scenery, marvels · Frühling mit Blütenteppich (35) · Hunde `wildlife.js:147` · Wagen wenden und halten auf dem Zählring (`Traffic`, statt 14 etwa 40) · Lichtspiegelungen gerecht verteilen · kein Regen neben der Welt
  - 🔨 **48C3** Vereinfachen aus 20b3 (scenery, wildlife, birds, particles)
- **48D Anführer und Jünger:** leaders, gait
  - ✅ **48D1** `gait.js:50`, `:49`, `:69` · `leaders.js:137`, `:118` · am Thron stehen drei Anführer übereinander (35)
  - ✅ **48D2** „Weniger Bewegung" (`leaders.js:141`, `gait.js:74`) · Jünger je Epoche unterscheidbar (35) · `leaders.js:150` · Vereinfachen
- 🔨 **48D3** Frische Code-Prüfung von leaders.js und gait.js, Funde gleich beheben
- ✅ **31a** Frische Code-Prüfung von `src/core` und `src/game`: 4 wichtige, 17 geringe Funde in `docs/funde/31a.md`
- 🔨 **32a** Diese Funde beheben, danach Balancing neu messen (Seeds ab 2001, docs/BALANCING.md)
- ✅ **31b** Dasselbe für `src/ui` und `style.css`: 10 wichtige, 19 geringe Funde in `docs/funde/31b.md`
- ⬜ **32b** Diese Funde beheben (nach 48G3, 48H3, 48H4). Die drei Punkte, die auch in `31a.md` stehen (Zifferntasten, „Neues Spiel" ohne Warnung, Speicher), macht 32a
- **48E Menschen:** people, figures
  - ✅ **48E1** Stil (35): Papierkante statt Comic-Umriss, niemand auf Dächern, Zählring frei
  - 🔨 **48E2** Code-Prüfung von `people.js` und `figures.js` (fehlte in 20b3), Funde beheben, Backen beim Umschlag auf Nacht (20b3, Vereinfachen)
- ✅ **36b** Rest der Prüfung Mittelalter. Doppeltipp gilt jetzt einmal (`echo` in `hud.js`, Szenario `doppeltipp`), übrig zwei kleine Funde zum Freibrief, gehören zu 48G3
- **48G Texte und Anleitung** (39a, `docs/funde/37.md`), `src/core`, `src/game`, in `src/ui` town, hud, tutorial, meta, me, cults, founding, build, risebar, duelui
  - ✅ **48G1** Falsche Texte. Namen der Epoche kommen aus Platzhaltern (`named`, `anyName` in `data/epochs.js`), `tests/texte.test.mjs` bewacht sie
  - ✅ **48G2** „So geht's" im Titel und in der Pause, wie man verliert, Seelenfunken, Epochenregel, Niederlage mit Grund
  - 🔨 **48G3** Warnungen: Glaube unter 25, Spaltung, verlorene Weihe, Ablauf des Pakts, dazu die zwei Funde zum Freibrief aus 36b
  - 🔨 **48G4** Wörter ohne Erklärung, Führung in den ersten Minuten
- **48H Bühne, Rahmen, Bedienung** (39b, aus 35 und 36a bis 36c), erst nach 30a: in `src/ui` stage, skin, papertown, title, figure, bubbles, coach, divine, dazu `style.css`, `src/main.js`, `src/render/labels.js`
  - ✅ **48H1** Titel verzerrt nach Drehen, göttliche Flamme, Kulissenhäuser der Neuzeit, „Du" in der Fernsicht
  - ✅ **48H2** Hinweiszettel über Kartenköpfen (Kerbe, quer), Tipp auf Rivalenschild, Sprechblasen, Kopfzeile bei 667×375, Schadenszahl im Duell quer über dem Gesicht (`.ouch`)
  - 🔨 **48H3** (stage, figure, papertown, title, skin) Duellhimmel und Gewand je Epoche, Kerbe am Tafelrand, Lichterkette am Titel
  - 🔨 **48H4** (nach 48H2: style.css, labels) Knöpfe aus Goldpapier, eine Kantenart, Feld „Tag", Ortszeichen mit Luft

*Welle 2:* alles grün, Schritt 29, dann die Code-Prüfung (31, 38) nach denselben Bereichen, danach Funde beheben (32).
*Welle 3:* Schritt 40 mit frischen Prüfern gleichzeitig für Stil, jede Epoche, Verständlichkeit und Code, dann 41 und live stellen.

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
