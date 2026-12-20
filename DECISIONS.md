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

## Spielstand als JSON des ganzen Zustands (M6)
Der Zustand ist reines JSON (keine Klassen, Zufall als Zahl), daher wird er komplett
gespeichert; das Gelände entsteht aus dem Seed neu. Ein Test prüft, dass ein geladener
Stand bitgenau gleich weiterläuft. Kein Speichern während eines Duells oder nach dem Ende.

## Testzugang ?start=<epoche> (M6)
Überspringt das Titelbild mit festem Seed. Nur für die automatischen Browsertests;
ohne Parameter startet das Spiel normal mit Menü.

## Seelenfunken: Spieler 2 (+1 Segen), KI je Grad (M5-Balancing)
Leicht: KI ohne Seelenfunken, Normal/Schwer: 1. So beendet eine Siegesserie nicht
sofort die Partie, und der Schwierigkeitsgrad wirkt auch für Duell-Spieler.

## Duelle werden gespeichert (Abschluss-Review)
Nach Start und jeder Runde wird gespeichert, Neuladen setzt das Duell fort. Sonst
könnte man einem tödlichen Duell durch Neuladen entkommen.

## Niederlage ohne Anhänger erst ab Prophet
Wie in PLAN.md: Ein Prediger ohne Anhänger kann neu anfangen; wer schon Prophet war
und alle verliert, hat verloren.

## Tutorial-Fortschritt im Spielstand
`state.tut` gehört zur Oberfläche, liegt aber im Zustand, damit er mitgespeichert
wird. Die Spiellogik liest ihn nie.

## Grafik: Holzschnitt-Stil (Grafik-Überarbeitung)
Aus drei vorgeschlagenen Richtungen gewählt. Regeln, Paletten und Prüfung stehen in
STYLE.md; die Galerie `gallery.html` zeigt alles je Epoche nebeneinander.

## Gebäude und Ortsbilder als gemerkte Bilder
Gebäude und Siedlungen werden einmal in ein Bild gezeichnet und danach nur kopiert;
Flammen, Figuren und Effekte bleiben lebendig. Gelände-Kacheln entstehen über mehrere
Bilder verteilt, damit die Kamera beim Wandern nicht ruckelt.

## Tag und Nacht nur als Darstellung
Der Tageszyklus (6 Spielminuten) ändert keine Spielregel. So bleibt das Balancing
gleich, und gespeicherte Spielstände brauchen kein neues Feld (die Tageszeit folgt aus
`state.time`).

## Sparmodus statt Qualitätsmenü
Nebel und Laternenschein kosten am meisten. Statt einer Einstellung schaltet das Spiel
sie selbst ab, wenn es 4 Sekunden lang zäh läuft (bis zum Neuladen).
