# Status

**Aktueller Stand, nächster Schritt und offene Aufgaben: [UEBERGABE.md](UEBERGABE.md).** Auftrag im Wortlaut: [AUFTRAG.md](AUFTRAG.md).
Diese Datei ist das Logbuch: Phasen, Ausgangswerte, Subagent-Einsätze, Vorgeschichte.

## Großer Umbau (Branch `grosser-umbau`, begonnen 2026-12-23)
Alter Stand: Tag `vor-dem-umbau` (auch auf GitHub), entspricht `main`.

| Phase | Stand |
|---|---|
| 0 Freigaben | fertig 23.12. |
| 1 Ausgangslage | fertig 23.12. |
| 2 Stil-Wettbewerb | fertig 23.12.: Leuchtkasten (DECISIONS.md, Bilder in `docs/stil/`) |
| 3 Regeln und Inhalte | fertig bis auf Restmessungen im Balancing (docs/BALANCING.md) |
| 4 Stil umsetzen | **läuft**: Grafik und Galerie fertig, Oberfläche fast fertig, Geschichten-Anzeige und Code-Review offen |
| 5 Details | begonnen: Landschaft fertig (20 Details), Orte und Menschen als Nächstes |
| 6 Prüfrunden | offen |
| Live-Gang | offen |

Verlauf: 23.12. abends auf Wunsch des Nutzers pausiert, 26.12. weiter mit fester Übergabe. 26.12. abends wieder pausiert.

### Ausgangswerte (Tag `vor-dem-umbau`)
- Tests: 38 von 38 grün; alle 11 Szenarien in beiden Ansichten in Ordnung.
- Leistung (CPU 4-fach gedrosselt, Software-Grafik): Mittag 61 / 55 / 59 FPS bei Zoom 1,1 / 0,6 / 0,3; wandernde Kamera 32; Morgennebel 33; Abend 60; **Nacht 27**.
- Balancing (aktiver Bot `tools/bot.mjs`, Normal, 8 Seeds je Epoche, 60 min): Stamm 2/8 Siege (18, 19 min), Mittelalter 2/8 (19, 23 min), Neuzeit 2/8 (23, 44 min). Rivalen können nicht gewinnen; der stärkste hatte am Ende 343–919 Anhänger.
- Vorher-Bilder: `docs/vergleich/vorher-mobil.jpg` und `vorher-desktop.jpg` (Seed 4242, drei Epochen, drei Zoomstufen).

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
| Übergabe | Frischer Blick nur auf das Repo: nächster Schritt richtig erkannt, 15 Ungenauigkeiten und Lücken gefunden, behoben | Sonnet |
| Übergabe | UEBERGABE.md nach den Grafik-Anschlüssen neu geschrieben | Sonnet |
| Umbau 4 | 5A Oberfläche (angehalten: alle Spielszenarien einzeln grün, einige Bildschirme ungesehen, Gesamtlauf fehlt) | Opus |
| Umbau 3 | 5B Balancing (angehalten: Normal gemessen und im Ziel, andere Schwierigkeiten und Profile offen) | Opus |
| Umbau 4 | 5D Galerie neu, Grafikprüfung (fertig: 540 Felder grün, Schilder, Fundort, Wunder und Effekte überarbeitet) | Opus |
| Umbau 5 | 5E Landschaft (fertig: L1 bis L20, Tiere, Boote, Brücken, Ruinen, Wetter, Wasser) | Opus |
| Umbau 5 | Schritte 12 bis 15: Orte (fertig: O1 bis O15) | Opus |
| Umbau 5 | Schritte 16 bis 19: Menschen (fertig: M1 bis M13) | Opus |
| Umbau 5 | Schritte 20b1, 20b2, 20b3: Code-Prüfung der Grafik (fertig: 43 Fehler, davon 7 wichtig) | 3 × Opus |
| Umbau 5 | Schritt 30a: Aufräumen von Logik und Oberfläche (angehalten, fast fertig, Patch in `docs/wip/`) | Opus |
| Umbau 6 | Schritt 35: Stil nur anhand von Bildern (fertig: 27 Funde; Noten 8, 7, 6, 8) | Opus |
| Umbau 6 | Schritte 36a, 36b, 36c: Fehler, Handybedienung, Lesbarkeit je Epoche (a und c fertig, b fast) | 3 × Sonnet |
| Umbau 6 | Schritt 37: Verständlichkeit für neue Spieler (fertig: 30 Funde) | Sonnet |
| Umbau 6 | Schritte 21a, 21b, 21c: Funde beheben (kurz nach dem Start angehalten) | 3 × Opus |
| Umbau 6 | Schritt 42a: Dokumente an den Code angleichen (fertig, geprüft) | Sonnet |
| Umbau 6 | Schritt 36b, Rest: Mittelalter, Neuladen, Freibrief, Doppeltipp (fertig: 9 Funde, 5 wichtig) | Sonnet |
| Umbau 6 | Schritte 48A bis 48E, 48G, 48H: Funde beheben, je Bereich einer mit mehreren Paketen (läuft, siehe UEBERGABE.md Abschnitt L) | 7 × Opus |

## Vorgeschichte: Stand vor dem Umbau (20.12.2026)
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
