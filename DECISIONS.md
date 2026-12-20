# Entscheidungen

- **Repo öffentlich**, weil GitHub Pages bei kostenlosem Konto nur öffentliche Repos ausliefert. (Freigabe 2026-12-20)
- **Kein Build-Tool.** Native ES-Module laufen direkt auf GitHub Pages; ein Build-Schritt brächte hier nur Aufwand. Tests laufen mit `node --test` auf denselben Dateien.
- **Hauptagent läuft auf Opus 5.5**, nicht Sonnet (die Sitzung war so gestartet). PLAN.md darum direkt geschrieben statt per Opus-Subagent.
- **Logik in festen Schritten von 1/30 s**, Wirtschaft und Glaube alle 0,5 s. Zeichnen unabhängig per `requestAnimationFrame`.
- **Gelände als Funktion des Seeds** statt gespeichertem Raster: Spielstand bleibt klein, Gelände wird beim Laden neu berechnet.
- **Anhänger als Kommazahlen** je Siedlung und Kult; angezeigt wird abgerundet. So wirken kleine Raten (Tempel, Mundpropaganda) gleichmäßig.
- **Keine Wegfindung.** Anführer laufen gerade, Wasser bremst auf 40 %. Reicht für offene Karten und spart Rechenzeit auf dem Handy.
- **Symbole der Kulte** werden aus Kreis, Strahlen, Spirale, Auge und Dreieck erzeugt; Kreuz-, Halbmond- und Sternformen sind ausgeschlossen.
- **Ton:** reine Web-Audio-Synthese, erst nach der ersten Berührung aktiv (Browser-Regel).
- **Review M2 zusammen mit M3:** M2 war klein und durch Tests abgedeckt; ein gemeinsamer Reviewer spart Limit.
- **Spieler-Aufstieg** zeigt ein Banner statt einer Meldung; Rivalen-Aufstiege kommen als Meldung.
