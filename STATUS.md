# Status

## Großer Umbau (Branch `grosser-umbau`, begonnen 2026-12-23)
Auftrag: neuer eigenständiger Stil, ausgebaute Spielregeln, sehr viel mehr Details. Alter Stand: Tag `vor-dem-umbau`.
Freigaben des Nutzers: Commits, Push von Branch/Tag, am Ende Übernahme in `main` und Live-Gang (nur bei fehlerfreien Tests), bis zu zwei OFL-Schriften (≤ 400 KB), Kontingent ausschöpfen. Ton nie abspielen.

| Phase | Stand |
|---|---|
| 0 Freigaben | fertig |
| 1 Ausgangslage | fertig |
| 2 Stil-Wettbewerb | fertig: Leuchtkasten (DECISIONS.md) |
| 3 Regeln und Inhalte | PLAN.md fertig, Logik in Arbeit |
| 4 Stil umsetzen | offen |
| 5 Details | offen |
| 6 Prüfrunden | offen |
| 7 Live-Gang | offen |

### Hier weitermachen
1. **Logik (Subagent Opus „Neue Spiellogik bauen")** arbeitet an `src/core/**` und `tests/**` nach PLAN.md. Stand prüfen: `npm test`. Falls abgebrochen: denselben Agent fortsetzen oder neu beauftragen (Umfang: PLAN.md 1–4 ohne schlaue KI).
2. Danach **KI und Balancing** (Opus): `src/core/ai.js`, `tools/bot.mjs`, Ziele in PLAN.md 6.
3. **STYLE.md neu schreiben** (Leuchtkasten; Jury-Schwächen in DECISIONS.md), kulturell heikle Namen ersetzen.
4. **Grafik-Grundstil** auf zwei Agents: A `territory, patterns, terrain, contours, renderer, light, palette, paper, particles`; B `sprites, structures, decor, birds`. Prototyp-Code liegt schon in `src/render` und `src/ui`.
5. **Oberfläche** (`src/ui`, `main.js`, `index.html`, `style.css`): Kultgründung, Gebote, Jünger, Erhebungsleiste, Entscheidungen, Omen, Prüfungen, Buch der Götter, Duell, Tutorial. **Klang**: `audio.js` und neue `music.js`, nie abspielen.
6. Phase 5 (DETAILS.md), Phase 6, Live-Gang wie im Auftrag. `gallery.html` ist zurzeit defekt und wird neu gebaut.

Höchstens vier Subagents zugleich, nie zwei an derselben Datei, Modelle Opus/Sonnet. Jeder Prototyp-Agent kostete viel Kontingent (vier zusammen etwa 80 % eines 5-Stunden-Fensters): Aufträge klein und gezielt halten.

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
