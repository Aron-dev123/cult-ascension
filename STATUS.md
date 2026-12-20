# Status

**Aktuell:** M1–M7 fertig, Abschluss-Review umgesetzt. Wartet auf Rückmeldung aus echtem Spielen. Spielbar: https://aron-dev123.github.io/cult-ascension/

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

## Als Nächstes
- Rückmeldung aus echtem Spielen abwarten (Tempo, Verständlichkeit)

## Bekannte Probleme
- Mittelalter und Neuzeit sind spielbar und eigen gestaltet, aber weniger oft getestet als die Stammeszeit.
- Balancing wurde nur für die Spielregeln gemessen, die in allen Epochen gleich sind; nur die Namen und der Look wechseln.
- Kein Tutorial außer dem Start-Hinweis (M7).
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
