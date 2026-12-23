# Status

## Großer Umbau (Branch `grosser-umbau`, begonnen 2026-12-23)
Auftrag: neuer eigenständiger Stil, ausgebaute Spielregeln, sehr viel mehr Details. Alter Stand: Tag `vor-dem-umbau`.
Freigaben des Nutzers: Commits, Push von Branch/Tag, am Ende Übernahme in `main` und Live-Gang (nur bei fehlerfreien Tests), bis zu zwei OFL-Schriften (≤ 400 KB), Kontingent ausschöpfen. Ton nie abspielen.

**PAUSIERT auf Wunsch des Nutzers am 2026-12-23, 20:07 Uhr.** Erst weitermachen, wenn der Nutzer es sagt. Es laufen keine Subagents, nichts ist geplant.
Alles liegt lokal auf dem Branch `grosser-umbau`. Alle Commits ab `46fdcb6` (einschließlich) sind **nicht gepusht** (Nutzer: „Nichts veröffentlichen"). Das Live-Spiel auf `main` ist unverändert.

| Phase | Stand |
|---|---|
| 0 Freigaben | fertig |
| 1 Ausgangslage | fertig |
| 2 Stil-Wettbewerb | fertig: Leuchtkasten (DECISIONS.md, Bilder in `docs/stil/`) |
| 3 Regeln und Inhalte | **halb fertig**: Regeln und KI gebaut, Balancing offen |
| 4 Stil umsetzen | **aktuelle Phase, halb fertig**: Grafik, Oberfläche, Klang gebaut und zusammengeführt, nicht abgenommen |
| 5 Details | vorbereitet: DETAILS.md (91 Einträge, noch keiner abgehakt), Geschichten-Logik fertig |
| 6 Prüfrunden | offen |
| 7 Live-Gang | offen |

### Fertig
- `PLAN.md` (Regeln und Datenvertrag), `STYLE.md` (Stilbibel), `DETAILS.md`, `docs/RECHERCHE.md`, Schriften in `fonts/`.
- **Logik** `src/core`: Lehren, Gebote, Weihe und Pilgernetz, Jünger, Erhebung, Epochenregeln, 9 Gebäude, 8 Wunder, 18 Ereignisse, Segen, Prüfungen, Omen, Spielstand v2.
- **KI** `src/core/ai/*`: alle Systeme eingebaut, 7 Persönlichkeiten. **Bot** `tools/bot.mjs` (Profile aktiv, normal, passiv).
- **Geschichten** `src/core/{rumors,legend,surprises}.js`, `data/{stories,rumors}.js`: Logik und Texte für S1–S7.
- **Klang** `src/ui/{audio,music,ambience}.js`: nur rechnerisch geprüft, niemand hat ihn gehört.
- **Grafik** `src/render`: erste vollständige Fassung von Gebieten, Anteilsring, Straßen, Spuren, Erhebung, Gebäuden, Anführern, Menschen (aus der Werkstatt `proto/licht` übernommen; `proto/` ist nicht im Git und wird nicht mehr gebraucht).
- `npm test`: 158 von 158 grün, wenn nichts anderes läuft (unter Last scheitern einzelne Dauerläufe am Zeitlimit).

### Halb fertig (WIP)
- **Balancing** (aktiver Bot, Normal, 144 Runden, Tuning-Seeds): Siege Stamm 60 %, Mittel 60 %, Neu 52 %, Median 28–30 min. Rivalen gewinnen 41 % (Ziel 15–35). Lehren von `waage` 21 % bis `weg` 79 % (Ziel: höchstens Faktor 1,4). Leicht und Schwer ungemessen, Schlussmessung mit frischen Seeds fehlt.
- **Oberfläche** `src/ui`, `src/game`, `src/main.js`: startet. Nur einmal bei 375×812 angesehen: Symbole, Kopfzeile, Ortskarte, Bauen, Wunder, Gebotskarte. Bilder ungesehen: Gründung, Segen, Prüfungen, Buch der Götter, Optionen, Sieg, Niederlage, Duell. Ungeprüft: Erhebungsband, Klang-Anbindung, Randfahnen, Jünger entsenden, Altstand-Hinweis, Pause, Tastatur, 375×667, Desktop, Querformat. Tutorial halb.
- **Szenarien: 8 von 20 Läufen grün** (basic, duel, epochs, rivals). Rot wegen alter Abläufe: menu, duelreload, tutorial (Knopfnamen), powers (Gebotskarte liegt davor), build (Ausbau erst nach der Bauzeit). Rot: longplay mit 22–25 FPS unter Last, Ursache ungeklärt.
- **Leistung**: 45 FPS nicht belegt. Bester Lauf in der Werkstatt Tag 50, Nacht 55, Nacht weit 42, Kamera 38; nach dem Zusammenführen nicht gemessen.

### Was die Subagents offen haben
- **Welt und Licht:** in Ruhe messen (`EPOCH=… node tools/shots.mjs fps mobil`), sonst `build`-Schritte in `renderer.draw` senken; `core/clock.js` per `useClock` (view.js) einhängen; Finsternis und neue fx-Namen im Bild prüfen.
- **Figuren und Gebäude:** in `renderer.js` anschließen: `drawBuildingLive(…, t, night)`, `buildingSig` in `watch`, `drawDisciple` je Jünger (Jünger sind im Spiel noch unsichtbar), `drawRuin` in `scars.js`, `{ lazy: true }`. Bauten wirken nachts zu grau, Lichtkegel nachts fast weiß. `STUFF`-Farben aus `works.js` nach `palette.js`.
- **KI und Balancing:** `waage` stärken, `weg` schwächen, Rivalen auf Normal etwas bremsen (`think`/`riseFrom` in `personalities.js`), Tests für Signaturen und KI-Erhebung, Leicht/Schwer, Schlussmessung.
- **Oberfläche:** Bilder `shots/_rahmen-mobil-*`, `shots/_buehne-mobil-*` ansehen und korrigieren; rote Szenarien anpassen; sieben neue Szenarien (kult, juenger, entscheidung, erhebung, epochenregeln, altstand, einstellungen); Wegwerf-Szenarien `_blick`, `_buehne`, `_rahmen` löschen. Wunsch an die Logik: `incomeOf(state, cid)`.
- **Geschichten:** Anzeige fehlt ganz (`rumor`, `say`, `epithet` in `src/game/fx.js`; `state.wonder` und `landmarkOf` zeichnen; Legende bei Sieg und Niederlage). Texte für `geweiht`, `entweiht`, `geheilt`, `zwietracht`, `rueckkehr` sind noch nicht verdrahtet. Schnittweg des Kindes (`roads` mit `cutout`) wird nicht gezeichnet.
- **Galerie:** `gallery.html` ist defekt und wird neu gebaut; `objekte.html` ist der Musterbogen der Figuren und Gebäude.

### Genauer nächster Schritt
1. In `src/render/renderer.js` die fünf Anschlüsse von „Figuren und Gebäude" und `useClock` einbauen, Nachtfarben der Bauten korrigieren.
2. `EPOCH=stamm node tools/shots.mjs proto mobil` ansehen und `fps` ohne andere Last messen, je Epoche.
3. Danach parallel: Oberfläche fertigstellen (Agent, Dateien `src/ui`, `src/game`, `src/main.js`, Szenarien) und Balancing abschließen (Agent, `src/core/ai*`, `config.js`, `data/personalities.js`, `tools/bot*`).
4. `code-review` mit Stufe high, dann Phase 5 nach DETAILS.md.

Höchstens vier Subagents zugleich, nie zwei an derselben Datei, Modelle Opus/Sonnet. Ein großer Auftrag kostet etwa 10–20 % eines 5-Stunden-Fensters.

### Ausgangswerte (Tag `vor-dem-umbau`)
- Tests: 38 von 38 grün; alle 11 Szenarien in beiden Ansichten in Ordnung.
- Leistung (CPU 4-fach gedrosselt, Software-Grafik): Mittag 61 / 55 / 59 FPS bei Zoom 1,1 / 0,6 / 0,3; wandernde Kamera 32; Morgennebel 33; Abend 60; **Nacht 27**.
- Balancing (aktiver Bot `tools/bot.mjs`, Normal, 8 Seeds je Epoche, 60 min): Stamm 2/8 Siege (18, 19 min), Mittelalter 2/8 (19, 23 min), Neuzeit 2/8 (23, 44 min). Rivalen können nicht gewinnen; der stärkste hatte am Ende 343–919 Anhänger.
- Vorher-Bilder: `EPOCH=stamm node tools/shots.mjs compare` am Tag, abgelegt in `shots/vorher/`.


**Aktuell:** M1–M7 fertig, Grafik im Holzschnitt-Stil überarbeitet (STYLE.md, gallery.html). Wartet auf Rückmeldung aus echtem Spielen. Spielbar: https://aron-dev123.github.io/cult-ascension/

## Fertig
- Repo, PLAN.md, DECISIONS.md
- M1: Karte, Kamera, Predigen, Wanderer (Stammeszeit)
- M2: Bauen (Feuerstelle, Steinkreis, Totem), Vorschau mit Radius/Ortsbonus, Ausstattung
- M3: Aufstieg mit Banner, 3 Wunder (Ahnenruf, Regenzauber, Blitz der Ahnen), Zuschauer-Bonus, Zufallsereignisse, Ton (Web Audio, im Menü abschaltbar), Sieg bei Stufe Gott
- M4: 2–4 KI-Kulte (Eiferer, Baumeister, Wanderprediger, Intrigant), Pakte mit Verrat, Ketzerei/Spaltung, Kulte-Panel; Balance-Skript `tools/balance.mjs`
- M5: Duelle (Schlag/Schild/Zeichen mit Haltungs-Hinweis), Siegchance, Übernahme von Anhängern + Gebäuden, KI fordert heraus (ab Minute 7), Ausweichen kostet Glauben, dein Tod mit Seelenfunken und Wiedergeburt, Niederlage

- M6: Titelbild, Neues Spiel mit Epoche/Schwierigkeit/Seed, automatisches Speichern (alle 15 s, beim Verlassen) und Weiterspielen, Wege je Epoche (Pfade, Pflaster, beleuchtete Straßen), Reliquien und 4 dauerhafte Segen

- M7: Schritt-Tutorial mit hervorgehobenen Knöpfen (abschaltbar), Wunder-Texte aus der Konfiguration, Aufstiegs-Banner nennt alle neuen Fähigkeiten, Langzeit-Test (20 Spielminuten, 61 FPS), Querformat am Handy geprüft, README

- Abschluss-Review umgesetzt: Duelle überstehen Neuladen, Effekt-Ringe repariert, Pakt-Sperre beim Predigen erklärt, Anzeigen oben antippbar mit Erklärung, Glaube im Tutorial, Tastenhilfe in der Pause, erloschene Kulte verlieren ihre Gebäude, Mittelalter-Namen neutraler, toter Code entfernt

- Grafik-Überarbeitung (Holzschnitt, Regeln in STYLE.md, Galerie `gallery.html`): Gebäude, Figuren und Siedlungen, Gelände, Effekte und Licht mit Tag-Nacht (6 Spielminuten), Morgennebel, Nachtlichtern; Sparmodus bei langsamen Geräten; Leistungsmessung `node tools/shots.mjs perf`

## Als Nächstes
- Rückmeldung aus echtem Spielen abwarten (Tempo, Verständlichkeit)

## Bekannte Probleme
- Mittelalter und Neuzeit sind spielbar und eigen gestaltet, aber weniger oft getestet als die Stammeszeit.
- Balancing wurde nur für die Spielregeln gemessen, die in allen Epochen gleich sind; nur die Namen und der Look wechseln.
- Kein Tutorial außer dem Start-Hinweis (M7).
- Leistung nur mit gedrosselter CPU und Software-Grafik im Testbrowser gemessen, nicht auf einem echten Handy. Gedrosselt: mittags 52–60 FPS, wandernde Kamera ~31, Morgennebel ~31 und Nacht ~28 (mit Sparmodus 51–60). Der Sparmodus springt erst nach 4 Sekunden Zähigkeit an.
- Die Neuzeit-Landschaft ist bewusst blass (Papier-Grün); das Stil-Review fand sie zu verwaschen. Offen für Geschmacksrückmeldung.
- Tempo gemessen mit Bot (Normal: Gott nach 19 min mit Duellen, 30 min ohne); mit echten Spielern noch nicht geprüft.

## Subagenten-Einsätze
| Wann | Wofür | Modell |
|---|---|---|
| M1 | Review M1 gegen PLAN.md (9 Funde, behoben: Panel-Sperre, Tasten-Wiederholung, Rechtsklick, Pinch, Knopfgrößen, Startort) | Sonnet |
| M2+M3 | Review Bauen/Wunder/Ereignisse (10 Funde, behoben u. a.: Gebäude-Einkommen je Ort mehrfach gezählt, Zorn zog Kosten ohne Wirkung, fehlende Rückmeldungen) | Sonnet |
| M4 | Review Rivalen-KI (8 Funde, behoben u. a.: abgelaufenes Paktangebot blockierte alle weiteren, KI zahlte keine Paktkosten, Verrat nur noch beim Intriganten) | Sonnet |
| nach M5 | Balancing-Prüfung mit eigenem Spieler-Bot (Duelle machten Gott in 6 min möglich; 8 Vorschläge, alle umgesetzt) | Opus |
| M6 | Review Menü/Speichern/Meta (12 Funde, behoben u. a.: Vorschau-Welt wurde als Spielstand gespeichert, Escape schloss das Titelbild, Reliquien bei Neuladen nach Sieg doppelt, Testzugang überschrieb echten Spielstand, Wege je Kachel komplett gezeichnet) | Sonnet |
| Abschluss | Gesamt-Review gegen alle Anforderungen (11 Funde, alle behoben; wichtigster: Neuladen im tödlichen Duell entkam dem Tod) | Opus |
| Grafik | Stil-Review aller Galerie- und Spielbilder gegen STYLE.md (15 Funde; behoben: Tusche-Rand der Effekte und Ringe beim Herauszoomen zu dünn, Regen ohne Tusche-Unterlage, Aufstiegs-Banner überdeckte Ortsnamen, Schattenregel in STYLE.md an Säulen angepasst; nicht bestätigt: dünne Mittelalter-Konturen, Verlauf an der Lichtsäule, fehlende Laternen) | Sonnet |
| Umbau 2 | Stil-Prototypen Rohton und Glasur, Gewebe, Kultur, Leuchtkasten (je 21 Bilder, spielbar) | 4 × Opus |
| Umbau 2 | Unabhängige, anonyme Stilbewertung (Sieger Leuchtkasten, 8 Schwächen, heikle Zeichen benannt) | Opus |
| Umbau 3 | Neue Spiellogik nach PLAN.md | Opus |
| Umbau 3 | KI, Bot, Balancing (angehalten, halb fertig) | Opus |
| Umbau 4 | Welt und Licht; Figuren und Gebäude; Klang; Oberfläche (Welt und Oberfläche angehalten) | 4 × Opus |
| Umbau 5 | Geschichten, Gerüchte, Überraschungen (Logik fertig, Anzeige offen) | Opus |
