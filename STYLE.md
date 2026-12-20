# STYLE.md – Art Direction „Holzschnitt"

Die Welt ist ein Blatt aus einem erfundenen heiligen Buch: in Holz geschnitten, in wenigen Farben gedruckt, von oben gesehen. Jede Form ist von Hand geschnitzt, nichts ist glatt oder glänzend. Was du baust und bekehrst, wird ins Blatt gedruckt.

Gilt für alles, was auf der Karte gezeichnet wird (Canvas). Die Bedienoberfläche (HTML) übernimmt Farben und Schrift, bleibt aber schlicht.

## 1. Grundregeln

1. **Flächen statt Verläufe.** Objekte bestehen aus flachen Farbflächen. Farbverläufe sind nur für Licht erlaubt (Feuer, Glanz von Wundern, Lampen bei Nacht).
2. **Tuschekontur um jedes Ding.** Siehe Kontur-Regel.
3. **Schraffur statt Schatten.** Schatten sind diagonale Tuschelinien (45°, von links unten nach rechts oben), nie dunkle, weiche Flecken.
4. **Licht kommt von oben links.** Schatten fallen nach rechts unten. Jedes Objekt hat genau eine helle Kante oben links, als eigene flache Fläche.
5. **Geschnitzte Formen.** Kreise sind leicht unregelmäßige Vielecke (8–12 Ecken, ±8 % Radius-Abweichung, aus dem Seed, also stabil). Gerade Kanten dürfen leicht schief sein, außer in der Neuzeit.
6. **Kultfarben sind Sonderfarben.** Kultfarben erscheinen nur auf Dingen, die einem Kult gehören (Anhänger, Gebäude-Akzente, Banner, Ringe). Gelände und Neutrales nie in Kultfarbe.
7. **Wenige Farben.** Jede Epoche hat genau 8 Grundfarben. Zwischentöne entstehen nur durch Mischen zweier Grundfarben in festen Stufen 25 / 50 / 75 %. Dazu kommen die Lichtfarben und die Kultfarben.

## 2. Kontur-Regel

| Was | Stärke (Welteinheiten) |
|---|---|
| Große Formen: Gebäude, Bäume, Anführer, Totems | 1,8 |
| Kleine Formen: Anhänger, Steine, Felsen, Kleinteile | 1,3 |
| Innenlinien: Dachfirst, Strohbündel, Gesicht | 1,0 |
| Gelände: Küste, Höhenlinien | ca. 1,5 (im Kachelbild) |

- Kontur immer in der Tuschefarbe der Epoche, voll deckend.
- Lichteffekte (Glanz, Funken, Lampenschein) haben **keine** Kontur. Daran erkennt man, was Licht ist und was Ding.
- Feste Effektformen (Strahlen, Ringe, Blitz) bekommen eine Tusche-Unterlage: erst breiter Tuschestrich, darauf der Farbstrich.
- Ab Zoom < 0,45 (Übersicht) entfallen Innenlinien und Schraffur; Außenkonturen bleiben.

## 3. Paletten (je 8 Grundfarben)

Rollen: **Tusche** (Konturen, Schrift) · **Papier** (Lichtkanten, Gipfel, Wellenkämme) · **Boden hell** · **Boden grün** · **Wald** · **Wasser** · **Akzent** (Dächer, Feuerstellen) · **Stein**.

### Stammeszeit – „Erde und Glut"
| Tusche | Papier | Ocker | Oliv | Wald | Wasser | Rost | Stein |
|---|---|---|---|---|---|---|---|
| `#1f1a15` | `#ecdcb0` | `#c79b4b` | `#7c8a3b` | `#4d6b2e` | `#2f5f5e` | `#b4532a` | `#8f8878` |

Warm, sonnig, trocken. Runde Hütten mit Strohkegel, Steinkreise, Totems aus Holz.

### Mittelalter – „Pergament und Krapp"
| Tusche | Papier | Weizen | Salbei | Wald | Wasser | Krapp | Kalk |
|---|---|---|---|---|---|---|---|
| `#231d19` | `#f1e6c8` | `#d4bb7a` | `#93a067` | `#56703f` | `#4f6a78` | `#a33a2c` | `#b9b2a0` |

Hell, gemäßigt, Felder. Rechteckige Häuser mit Satteldach (Firstlinie, helle und dunkle Dachhälfte), Hallen mit Rundturm, Standbilder auf Sockeln.

### Neuzeit – „Druckerschwärze und Signal"
| Tusche | Papier | Beton | Moos | Wald | Wasser | Signal | Chrom |
|---|---|---|---|---|---|---|---|
| `#16161c` | `#e9e4d8` | `#a9a69c` | `#6d8560` | `#3d5545` | `#3f5f7a` | `#d6452f` | `#c9ccd1` |

Kühl, städtisch. Exakte rechte Winkel, Flachdächer mit Oberlichtern, Raster, Straßen mit Mittelstreifen.

### Lichtfarben (alle Epochen, nur ohne Kontur)
`#fff3c8` Glanzkern · `#f6d36b` Flamme · `#e8742c` Glut · Neuzeit zusätzlich `#ffe08a` Lampe.

### Kultfarben
Die Kultfarben aus `src/core/state.js` (`CULT_COLORS`) gelten als Druckfarben. Sie stehen immer mit Tuschekontur da und sind dadurch auf jedem Boden lesbar.

## 4. Formensprache je Element

- **Gebäude:** von oben gesehen, Grundriss + Dach. Höhe zeigt sich nur über die Länge der Schraffur-Schatten (flach 2, Haus 4, Tempel 5, Statuen und Säulen lang 25–46; die Lichtsäule der Neuzeit ist das höchste Bauwerk und wirft den längsten Schatten).
- **Siedlungen:** ein getretener Platz in hellem Bodenton mit gestrichelter Tuschekante; Häuser darauf; in der Mitte das Feuer (Stamm), der Brunnen (Mittel) oder der Platz mit Lampe (Neu).
- **Figuren:** Spielfiguren-Prinzip: Körperscheibe in Kult- oder Papierfarbe, Kopf als kleinere Scheibe, beides mit Kontur. Epochen-Merkmal: Stamm rund, Mittel mit Kapuzenspitze, Neu mit kantigen Schultern. Anhänger stehen in kleinen Gruppen (2–5) beieinander, nicht als Streusel.
- **Anführer:** doppelt so groß wie Anhänger, mit Stab, Ring in Kultfarbe. Stufe sichtbar: Prophet = Ring, Halbgott = Ring + 8 Strahlen, Gott = Ring + 16 Strahlen.
- **Bäume:** geschnitzte Blattballen (Vieleck) mit heller Kappe oben links und schraffiertem Schatten.
- **Gelände:** Posterisiert in harte Farbflächen. Küste als Tuschelinie, Hügel mit Höhenlinien, Wasser mit waagerechten Papier-Wellenlinien, Sand gesprenkelt, Papierkorn über allem.

## 5. Licht und Stimmung

- **Tageslicht:** Grundzustand. Keine Tönung.
- **Tag und Nacht:** ein Zyklus von 6 Spielminuten (nur Darstellung, keine Spielwirkung; das Spiel beginnt am Morgen). Nachts liegt eine Lasur in der Nachtfarbe über der Karte (Stamm `#3d3a66`, Mittel `#3b4566`, Neu `#262c4d`, höchstens 50 % Deckung), in der Dämmerung eine warme Lasur `#e9a66e` (höchstens 22 %). Lichtquellen stechen durch: Ortsmitten, Gebäude (Tempel in Kultfarbe), Kraftorte, Laternen der Neuzeit, Anführer (Götter leuchten am weitesten).
- **Glanz bei Wundern:** weiche Lichtsprites in Lichtfarbe plus Kultfarbe, zusätzlich die geschnitzte Effektform (Strahlen, Ringe, Splitter) mit Tusche-Unterlage. Nachts stärker.
- **Nebel:** Lasur in Papierfarbe, die langsam über die Karte zieht; am Morgen dicht (bis 42 %), tagsüber keiner, nachts leicht.
- **Effektlinien** (Ringe, Strahlen, Blitz, Regen) behalten am Bildschirm ihre Breite und ihren Tusche-Rand, auch weit herausgezoomt.
- **Lesbarkeit geht vor:** Ortsnamen, Bauvorschau und Zielhilfe liegen über Lasur und Nebel.
- **Erlaubte weiche Dinge:** nur Licht und Nebel. Alles andere ist hart geschnitten.

## 6. Schrift

- Ortsnamen: Serifenschrift (Georgia), fett, Tusche mit Papier-Rand. Neuzeit: Trebuchet MS fett.
- Zahlen über Köpfen (+3): Kultfarbe mit Tusche-Rand.

## 7. Leistung (Handy)

- Gelände wird einmal pro Kachel gerechnet und gemerkt; nie pro Bild.
- Statische Teile der Siedlungen (Platz, Häuser) werden als Bild gemerkt und nur neu gezeichnet, wenn sich die Häuserzahl ändert.
- Lichtsprites und Schraffurmuster werden einmal vorgerendert.
- Gebäude werden als Bild gemerkt; lebendig gezeichnet werden nur Flammen, Figuren, Ringe und Effekte.
- Geländekacheln entstehen zeilenweise über mehrere Bilder (4 ms je Bild), höchstens 24 bleiben im Speicher. Ruht die Kamera, wird das Gelände nur noch kopiert.
- Nebel wird klein gerendert (128 Pixel breit) und vergrößert; Tageszeit-Lasur ist eine einfache Fläche, keine Multiplikation.
- **Sparmodus:** Läuft das Spiel 4 Sekunden lang unter etwa 33 Bildern/s, entfallen Nebel und Laternenschein für den Rest der Sitzung.
- Kein `filter: blur`, keine Schatten-Unschärfe (`shadowBlur`) im Spiel.
- Messung: `node tools/shots.mjs perf` (Handy-Format, CPU 4-fach gedrosselt, Software-Grafik). Vor der Überarbeitung: 26–42 FPS ruhend, 27–35 mit wandernder Kamera. Ziel: nicht langsamer.

## 8. Prüfen

`gallery.html` zeigt alle Gebäude, Figuren, Wunder-Effekte und einen Kartenausschnitt je Epoche nebeneinander, gezeichnet mit dem echten Spielcode. Jede Änderung an der Grafik wird dort und im Handy-Format gegen diese Datei geprüft.
