# Status

**Aktuell:** M5 fertig, Balancing-Prüfung läuft. Spielbar: https://aron-dev123.github.io/cult-ascension/

## Fertig
- Repo, PLAN.md, DECISIONS.md
- M1: Karte, Kamera, Predigen, Wanderer (Stammeszeit)
- M2: Bauen (Feuerstelle, Steinkreis, Totem), Vorschau mit Radius/Ortsbonus, Ausstattung
- M3: Aufstieg mit Banner, 3 Wunder (Ahnenruf, Regenzauber, Blitz der Ahnen), Zuschauer-Bonus, Zufallsereignisse, Ton (Web Audio, im Menü abschaltbar), Sieg bei Stufe Gott
- M4: 2–4 KI-Kulte (Eiferer, Baumeister, Wanderprediger, Intrigant), Pakte mit Verrat, Ketzerei/Spaltung, Kulte-Panel; Balance-Skript `tools/balance.mjs`
- M5: Duelle (Schlag/Schild/Zeichen mit Haltungs-Hinweis), Siegchance, Übernahme 85 % + Gebäude, KI fordert heraus (ab Minute 7), Ausweichen kostet Glauben, dein Tod mit Seelenfunken und Wiedergeburt, Niederlage

## Als Nächstes
- M6: alle drei Epochen, Startmenü mit Epochen- und Schwierigkeitswahl, Speichern/Laden

## Bekannte Probleme
- keine

## Subagenten-Einsätze
| Wann | Wofür | Modell |
|---|---|---|
| M1 | Review M1 gegen PLAN.md (9 Funde, behoben: Panel-Sperre, Tasten-Wiederholung, Rechtsklick, Pinch, Knopfgrößen, Startort) | Sonnet |
| M2+M3 | Review Bauen/Wunder/Ereignisse (10 Funde, behoben u. a.: Gebäude-Einkommen je Ort mehrfach gezählt, Zorn zog Kosten ohne Wirkung, fehlende Rückmeldungen) | Sonnet |
| M4 | Review Rivalen-KI (8 Funde, behoben u. a.: abgelaufenes Paktangebot blockierte alle weiteren, KI zahlte keine Paktkosten, Verrat nur noch beim Intriganten) | Sonnet |
