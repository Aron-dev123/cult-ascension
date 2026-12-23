# STYLE.md – „Leuchtkasten"

**Leitidee:** Die Welt ist ein Stapel geschnittener Papierbögen auf einem Leuchttisch. Land ohne Glauben ist unbeleuchtetes Papier: matt, kühl, still.
**Glaube ist das Licht hinter dem Papier.** Wo ein Kult Anhänger hat, geht das Licht an, und der Kult stanzt sein eigenes Lochmuster in die Bögen.
Götter schneiden, stanzen, reißen und flicken die Welt. Alles, was im Spiel geschieht, geschieht mit Papier und Licht.

Gilt überall: Karte, Figuren, Gebäude, Wunder, Duelle, Titelbild, Menüs, Knöpfe, Symbole, Tutorial, Sieg und Niederlage, Galerie.

## 1. Die sieben Gesetze
1. **Papier oder Licht, nichts Drittes.** Jedes Ding ist ein geschnittenes, gefaltetes, gestapeltes Papierteil oder Licht, das durch Papier fällt.
2. **Tiefe entsteht durch Lagen.** Jede Lage hat eine helle Schnittkante oben links und einen weichen Kontaktschatten unten rechts. Höhere Dinge haben mehr Lagen und einen weiteren Schatten. Licht kommt von oben links.
3. **Kultfarbe = Licht.** Volle, satte Farbe gibt es nur, wo ein Kult leuchtet. Neutrales Papier bleibt gedämpft. Häuser, Bäume, Tiere und Straßen tragen nie eine Kultfarbe als Fläche, höchstens ein beleuchtetes Fenster oder Banner.
4. **Löcher sind Sprache.** Jeder Kult hat genau eine Lochform und eine Anordnung (Abschnitt 4). Sie taucht überall auf, wo der Kult ist: Gebiet, Heiligenschein, Laternen, Wunder, Duell, Buch der Götter.
5. **Ruhe vor Reichtum.** Orte, Besitz, Anführer und Knöpfe sind bei 375 px sofort erkennbar. Details sind unbeleuchtet, klein und leise. Was stört, fliegt raus.
6. **Kanten sind geschnitten.** Gebiete enden an gerissenen oder perforierten Kanten, nie in weichem Sprühnebel. Weicher Lichtschein ist nachts erlaubt und tagsüber höchstens 10 Einheiten breit.
7. **Jede Bewegung ist eine Papierbewegung:** klappen, falten, drehen, rutschen, flattern, reißen. Nichts zerfließt, nichts wabert.

## 2. Material je Epoche
| | Stammeszeit | Mittelalter | Neuzeit |
|---|---|---|---|
| Papier | grobes Faserpapier, Rinde, Bast | Büttenpapier mit Rippung, Goldschnitt | Graupappe, Millimeterpapier, Zeitung, Fahrscheine, Rasterfolie |
| Kante | gerissen, faserig | mit der Schere, sanft geschwungen | mit dem Laser, gerade, 45°-Ecken |
| Wasser | gewelltes Seidenpapier | geschichtete blaue Bögen, Wellenscheren | Blaupause mit Raster |
| Häuser | Kegel- und Kuppeldächer aus Streifen | Faltdächer mit First, kleine Türme | Schachteln, Lochfassaden, Dachaufbauten |
| Verbindung | Bast, Holzdorn | Siegel, Nadelstich | Klammer, Klebeband, Büroklammer |
| Stimmung | morgenwarm, erdig | klar, luftig, Garten | trocken, städtisch, leicht komisch |

Neuzeit-Häuser sind grau, creme und kartonbraun. Blau und Rot sind dort für Kulte reserviert (Ausnahme: winzige Autos in entsättigten Tönen).

## 3. Farben
Alle Farben stehen in `src/render/palette.js` (`PALETTES` je Epoche, `LIGHT`, `cultLight(farbe)`). Neue Farben nur dort.
- **Unbeleuchtetes Papier:** Sättigung unter 25 %, Helligkeit nach Höhe gestaffelt (höher = dunkler, Gipfel hell).
- **Kultlicht:** aus jeder Kultfarbe entstehen `core` (fast weiß), `warm`, `sheet` (durchleuchtetes Papier), `deep`, `cut` (Schnittkante). Tagsüber sind Gebiete ein gut lesbarer, aber nicht greller Ton (Deckung etwa 75 %), nachts leuchten sie voll.
- **Figur auf Grund:** Im eigenen Gebiet stehen Menschen, Häuser und Gebäude auf einem hellen, neutralen Papierplatz mit eigener Schnittkante, damit nie Gelb auf Gelb steht.
- **Nacht:** `night` als Bogen über allem Unbeleuchteten; Kultlicht, Fenster, Laternen und Lochwege stechen durch.
- **Oberfläche:** tiefes Auberginen-/Nachtpapier als Passepartout, cremefarbene Karten, Gold nur für „jetzt möglich" und Göttliches.

## 4. Lochsprachen der Kulte
Form und Anordnung kommen aus `sigil` (Form, Strahlen, Ring, Drehung) und der Kultnummer, nie zwei gleiche in einer Partie: Schlitzstrahlen, Punktspirale, Schuppen, Wellenbänder, Dreieckskränze, Augen, Doppelpunkte, Blattpaare.
**Glaube** steuert Zahl, Größe und Schärfe der Löcher: unter 30 wenige, flackernde Löcher mit zugeklebten Stellen; ab 45 volles Muster; geweiht zusätzlich ein geschlossener Lochkranz am Rand; über 75 ein zweiter, feiner Kranz.
**Anteile:** Umkämpfte Gebiete teilen sich in Sektoren mit gerissener Fuge. Um den Ortsplatz liegt ein **gestanzter Anteilsring** mit allen Kulten und dem ungebundenen Rest in Papierweiß. Der größte Sektor hat dieselbe Farbe wie das Namensschild.
**Straßen** sind im Gebiet ausgespart. Gehören sie zum Pilgernetz, tragen sie eine Punktlinie aus Licht, deren Punkte langsam zum Herzort wandern. Der Herzort trägt ein doppeltes Schild und eine kleine Laterne am Namen.

## 5. Figuren
- **Menschen:** kleine gefaltete Papierfiguren schräg von oben: Umhang (Trapez oder Kegel), Kopfscheibe, Schatten. Ungebunden: neutrales Papier. Gläubig: heller Umhang mit Kultlicht im Inneren und Kragen in Kultfarbe. Klar menschlich, nie gesichtslos gruselig: Kopfbedeckung statt Totenkopf-Maske.
- **Anführer:** etwa 2,2-mal so groß, eigener heller Standbogen, damit er nichts verdeckt; steht am Ortsrand, nie mitten auf Häusern. **Rang** auf einen Blick: Prediger ohne Schein; Prophet eine gelochte Scheibe; Halbgott zwei gegenläufig drehende Scheiben mit Zackenrand; Gott eine große Laternensonne mit schwebenden Bögen. Höchstens 34 Einheiten Radius (Gott 46).
- **Lehre** bestimmt Umhang und Beigabe: Wurzel (breiter Mantel, Zweig), Glut (kurzer Umhang, Fackel), Weg (Reiseumhang, Stab mit Fähnchen), Fest (Girlande, Trommel), Schleier (Kapuze, Schleierbahn), Waage (zweifarbiger Umhang, zwei Schalen).
- **Persönlichkeit** bestimmt Haltung und Gefolge (2–4 Begleiter).
- **Jünger:** 1,4-fache Größe, Schärpe in Kultfarbe, Gegenstand der Begabung.

## 6. Gebäude
Papierarchitektur aus neutralem Papier, von innen in Kultfarbe beleuchtet; Kultfarbe nie als Außenwand.
**Ausbaustufe** an der Silhouette: Stufe 1 niedrig, ein Bogen; Stufe 2 zweite Lage, Fähnchen, mehr Löcher; Stufe 3 hoch, dritte Lage, goldene Schnittkante, drehende Lochscheibe. **Bauphase:** Bogen liegt flach mit Falzlinien, klappt in drei Schritten auf, Bleistiftriss und Klammern. **Ruine:** verkohlter Rand, eingerissene Lagen, Klebestreifen.

| Typ | Grundform (Silhouette unverwechselbar) |
|---|---|
| altar | kleine offene Laterne mit Flamme / Schrein mit Dächlein / Kiosk mit Markise |
| tempel | Ring aus Steinbögen um Lochscheibe / Kuppelhalle / Halle mit Bühnendach |
| statue | hoher schlanker Mast: Klangmast mit Papierfahnen / Standbild / Leuchtsäule, wirft Lichtkegel |
| herberge | langes Dach mit vielen kleinen Fenstern, Vordach, Bänke |
| heilhaus | Zelt mit großen Blättern / Haus mit Garten / Klinik mit Dachkreis (kein Kreuz) |
| warte | Turm mit Ausguck, drehender Lichtschlitz |
| speicher | runder Bauch mit Klappdeckel / Scheune / Tresorschachtel |
| schule | offener Halbkreis mit Sitzstufen und Seiten, die umblättern |
| thron | große Treppe aus gestapelten Bögen auf dem Kraftort, wächst mit dem Fortschritt der Erhebung |

## 7. Licht, Zeit, Wunder
- Tag, Dämmerung, Nacht folgen `core/clock.js`. Finsternis und lange Nacht sehen gleich dunkel aus, mit heller Scheibenkante am oberen Bildrand.
- **Jedes Wunder hat drei Takte:** Ankündigung (0,4–0,8 s: Papier spannt sich, Löcher deuten sich an), Höhepunkt (Bögen klappen, Licht bricht durch), Nachwirkung (Spur für 30–180 s: Brandloch, Flicken, neue Triebe, Riss). Helligkeit begrenzen: Figuren und Ort bleiben immer als Silhouette sichtbar.
- **Erhebung:** Der Thron wächst Bogen für Bogen; Akt 1 Lichtwege aus allen Orten, Akt 2 das Bild des Gottes erscheint als Lochzeichnung über der Karte, Akt 3 Nacht, nur Kulte leuchten.

## 8. Schrift
- **Fließtext und Zahlen:** Barlow Semi Condensed (Medium, Bold). **Titel und Zahlen im Großformat:** Saira Stencil One (sieht gestanzt aus). Beide OFL, in `fonts/`. Reserve: `system-ui`.
- Mindestens 13 px, auf Knöpfen 13,5 px fett. Kontrast mindestens 4,5:1. Keine Großbuchstaben-Wüsten.

## 9. Bewegung
Kurz und mit Gewicht: Karten klappen in 180–260 ms auf, Knöpfe drücken sich 2 px ins Papier, Zahlen springen um eine Falz. Dauerbewegung nur bei Licht, Fahnen, Wasser, Tieren, Menschen. `prefers-reduced-motion` schaltet Zierbewegung ab.

## 10. Klang
Papier, Holz und Luft: Rascheln, Falten, Stanzen, Zupfen, Spieluhr, gedämpfte Trommel. Musik wird erzeugt (Web Audio): je Epoche eigene Skala und Instrumente, wächst mit Rang, Nacht und Erhebung um Stimmen. Umgebung: Wind, Wasser, Vögel, Grillen, Stadtbrummen je nach Epoche, Ort und Zeit. Musik, Umgebung und Effekte einzeln abschaltbar.

## 11. Oberfläche
Oben und unten rahmt ein Passepartout aus Nachtpapier das Bild. Knöpfe sind Laschen mit gestanztem, hinterleuchtetem Symbol: hell = möglich, matt = gesperrt, Gold = empfohlen. Infofelder sind cremefarbene Karten mit Perforationskante, Meldungen sind Papierstreifen (höchstens zwei zugleich, unter der Kopfzeile). Eigene Symbole (keine Emojis, keine Schriftzeichen als Ersatz). Rollbalken im Papierstil. Tippflächen mindestens 44 px.

## 12. Drei Zoomstufen
| Stufe | Zoom | Zeigt |
|---|---|---|
| weit | < 0,45 | Höhenbögen, Gebiete mit Randkranz, Schilder, Pilgernetz, Anführer als Scheibe, Thron. Keine Menschen, keine Kleinteile |
| mittel | 0,45–1,15 | Orte, Häuser, Gruppen von Menschen, Gebäude, Tiere, Boote, Wetter |
| nah | > 1,15 | Kleinteile: Wäsche, Werkzeug, Vorräte, Fensterlicht, Gesten, Lochstaub |

## 13. Verbote
Tuschekonturen und Holzschnitt-Schraffur, Pixelart, Pergament-Fantasy, beliebiges Neon, Glanzplastik, Verlaufs-Knöpfe, Emojis. Totempfähle, Masken mit Totenschädel, Hörner, Tipis, Kreuze, Halbmonde, Sterne mit fünf oder sechs Zacken als Zeichen, Räder mit acht Speichen und andere echte Glaubenszeichen. Kein Blut.

## 14. Leistung
Ziel: mindestens 45 Bilder/s mit 4-fach gedrosselter CPU, auch nachts (`node tools/shots.mjs fps mobil`).
Ruhendes liegt im **Standbild** (`renderer.still`) und wird nur in geänderten Rechtecken neu gemalt; Bewegtes wird als fertiges Bildchen kopiert, nur im Sichtfeld, mit Obergrenzen (Menschen 90, Tiere 24, Partikel 160). Kein `shadowBlur` und kein `ctx.filter` pro Bild, nur beim einmaligen Backen. Bauarbeit in Zeitscheiben, höchstens 4 ms je Bild. Alle Zwischenspeicher haben Obergrenzen; Ziel unter 80 MB.

## 15. Prüfen
`gallery.html` zeigt alles je Epoche mit echtem Spielcode. Jede Änderung wird dort, im Handy-Format (375 px) und in allen drei Zoomstufen geprüft.
