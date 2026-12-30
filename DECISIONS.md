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

---

# Großer Umbau (ab 2026-12-23)

## Freigaben und Rahmen
Der Nutzer hat freigegeben: Commits, Push von `grosser-umbau` und Tag `vor-dem-umbau`, Übernahme in
`main` samt Live-Gang bei fehlerfreien Tests, bis zu zwei OFL-Schriften. Bis zu vier Subagents zugleich
(ersetzt die alte Grenze von zwei). Laufende alte Partien enden mit Hinweis und werden in Reliquien umgerechnet.

## Acht Stilideen, vier Prototypen
| Idee | Bezug zum Spiel | Weiter? |
|---|---|---|
| **Rohton und Glasur**: Die Welt ist ungebrannter Ton. Glaube brennt und glasiert sie, jeder Kult mit eigener Glasur. Zerstörtes wird mit Gold gekittet. | Götter formen Menschen aus Ton; Glaube ist sichtbar als Glanz | ja |
| **Gewebe**: Die Welt ist rohes Leinen, jeder Kult webt sein Muster hinein, Zweifel lässt es ausfransen. | Glaube hält die Fäden zusammen | ja |
| **Kultur**: Kulte wachsen wie Kulturen unter der Lupe eines Gottes: Flechten, Korallen, Pilzgeflecht. | Wortspiel Kult/Kultur, Glaube wächst wirklich | ja |
| **Leuchtkasten**: Geschichtetes Scherenschnitt-Papier. Glaube ist das Licht dahinter, jeder Kult stanzt sein Lochmuster. | Unglaube ist dunkel, Nacht wird zum Höhepunkt | ja |
| **Glasfenster**: Orte als Scheiben, die Glaube von hinten beleuchtet. | stark, aber zu nah an echten Gotteshäusern | nein |
| **Blechspielzeug**: Anhänger sind Aufziehfiguren, Predigen zieht sie auf. | witzig, trägt aber Landschaft und Wetter schlecht | nein |
| **Marmorpapier**: Kulte sind Tinten, deren Grenzen ineinander schlieren. | schöne Grenzen, aber Häuser und Menschen gehen unter | nein |
| **Sternbilder**: Seelen als Lichter, Glaube zieht Linien und zeichnet deinen Gott über die Karte. | gute Zusatzidee, als ganzer Stil zu leer | nein (Idee des wachsenden Gottesbilds bleibt vorgemerkt) |

## Stilwahl: Leuchtkasten
Vier Prototypen im Spiel (Bilder in `docs/stil/`), anonym bewertet von einem unabhängigen Prüfer. Punkte von 90:
Leuchtkasten 73, Kultur 64, Gewebe 63, Rohton und Glasur 58. Meine eigene Wahl vor der Jury war dieselbe.
Gründe: Besitz am klarsten lesbar, stärkste Nacht, unbeleuchtetes Papier bleibt ruhig und verträgt daher am meisten Details,
neue Dinge entstehen schnell als Schnittformen, und die Idee trägt das Spiel: **Glaube ist das Licht hinter dem Papier, jeder Kult stanzt sein Muster in die Welt.**
Messung (Tag / Nacht / Nacht weit / Kamera nachts, 4-fach gedrosselt): Licht 49/33/50/44, Ton 60/41/26/47, Kultur 39/22/5/33, Gewebe 34/28/17/32 FPS.

Zu beheben laut Jury: Lichtrand wirkt wie Airbrush (besser gerissene/perforierte Kante, Schein nur nachts); Gelb auf Gelb (Gebäude neutral, Kultfarbe nur Akzent);
Anführer verdeckt den Ort; Rang und Gebäudestufe fehlen; Fläche und Mehrheit müssen in der Fernsicht übereinstimmen; Wunder überstrahlt alles;
Nacht verschluckt Straßen (Wege als Lichtperforation); Neuzeit-Häuser in Blau/Rot lesen sich als fremder Besitz.
Übernommene Informations-Ideen (ohne Stilmischung): Straßen werden im Gebiet ausgespart, ein gestanzter Ring zeigt die Anteile samt Ungebundenen, gepunktete Lichtlinien zeigen das Pilgernetz.
Kulturell heikel und zu ersetzen: Totempfahl, totenschädelartige Masken, Hörner, afrikanisch klingende Ortsnamen, „Regenzauber". Neu: „Klangmast" statt Totem, „Wolkenruf" statt Regenzauber, erfundene Silben für Orte und Namen.

## Überholt durch den Umbau
- „Grafik: Holzschnitt-Stil" ist durch den Leuchtkasten ersetzt (STYLE.md).
- „Tag und Nacht nur als Darstellung" gilt nicht mehr: Die Uhr (`core/clock.js`) ist Spielregel. Predigt, Glaube und Grafik lesen dieselben Werte.
- „Sparmodus statt Qualitätsmenü" gilt weiter, wirkt aber anders: Bei zähem Lauf entfallen zuerst Funkeln und Vögel, danach sinkt die Auflösung.

## Gott wird man nur durch die Erhebung
Die oberste Stufe hat keine Anhängerschwelle mehr. Damit ist die im Auftrag genannte Schwäche behoben (Sofortsieg bei vielen Anhängern,
Rivalen ohne Gefahr): Auch Rivalen können sich erheben, und das Finale lässt sich stören.

## Der Anspruch sinkt in späten Runden
Ab Minute 30 braucht die Erhebung je Minute 3 % weniger Anhänger, höchstens die Hälfte, damit keine Partie im Gleichstand stecken bleibt.
Der Thron kann nicht zerstört werden.

## Rivalen spielen nach denselben Regeln
Die KI nutzt dieselben Befehle und Kosten wie der Spieler. Die Schwierigkeit ändert Einkommen, Denktempo, Zahl der Rivalen,
ihre Seelenfunken, ab wann sie sich erheben und wie viele sich gegen dich zusammentun. Balancing-Änderungen samt Gründen: docs/BALANCING.md.

## Alte Spielstände werden nicht fortgesetzt
Der Spielstand hat Version 2. Ein Stand der Version 1 endet mit einem Hinweis und wird in Reliquien umgerechnet. Reliquien und Segen bleiben.

## Standbild und Module für die Grafik
Ruhendes liegt in einem Standbild mit ringförmig belegten Flächen: Beim Verschieben der Kamera wird nur der neue Streifen gemalt.
Zusätze hängen sich über `renderer.layers`, `renderer.miracles` und `renderer.fx` ein, ohne `renderer.js` zu ändern.
Menschen, Tiere, Wetter und Landschaft sind reine Darstellung und stehen nicht im Spielstand.

## Geschichten mit eigenem Würfel
Gerüchte und Legenden erkennen Taten am Vergleich des Spielstands, nicht an `state.fx`. So hängt nichts davon ab, wann die Oberfläche
die Liste leert. Ihr Zufall (`state.tale.rng`) ist vom Spiel-Zufall getrennt.

## Kulturell heikle Namen ersetzt
„Klangmast" statt Totem, „Wolkenruf" statt Regenzauber, erfundene Silben für Orte.

## Zwei freie Schriften
Barlow Semi Condensed und Saira Stencil One (beide OFL) liegen in `fonts/`.
