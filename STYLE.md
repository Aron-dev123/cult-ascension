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
| Papier | grobes Faserpapier mit Rindenstückchen | Büttenpapier mit Rippung, Goldschnitt | Zeitung, Rasterfolie, Blaupause, Wellpappe |
| Kante | gerissen, faserig | mit der Schere, sanft geschwungen | mit dem Laser, gerade, 45°-Ecken |
| Wasser | gewelltes Seidenpapier | geschichtete blaue Bögen, Wellenscheren | Blaupause mit Raster |
| Häuser | Kegel- und Kuppeldächer aus Streifen | Faltdächer mit First, kleine Türme | Schachteln, Lochfassaden, Dachaufbauten |
| Verbindung | Bast, Holzdorn | Siegel, Nadelstich | Klammer, Klebeband, Büroklammer |
| Stimmung | morgenwarm, erdig | klar, luftig, Garten | trocken, städtisch, leicht komisch |

Neuzeit-Häuser sind grau, creme und kartonbraun. Blau und Rot sind dort für Kulte reserviert (Ausnahme: winzige Autos in entsättigten Tönen).

## 3. Farben
Die Farben der Karte stehen in `src/render/palette.js`. Die Oberfläche hat ihre Grundfarben in `style.css` (`:root`) und ihr Rahmenpapier in `src/ui/skin.js` (`MAT`).
Einzelne Zeichner mischen daraus oder setzen kleine eigene Papiertöne. Neue Farbgruppen gehören nach `palette.js`.

| Gruppe | Wofür |
|---|---|
| `PALETTES` | je Epoche: Wasser, Land, Wald, Höhen, Straße, Häuser, Schatten (`shade`), Nacht (`night`, `nightA`) |
| `STUFF` | unbeleuchtete Baustoffe je Epoche samt Papiersorte (`tex`) |
| `cultLight(farbe)` | Licht eines Kults: `core`, `warm`, `paper`, `sheet`, `deep`, `dark`, `cut`, `text` |
| `LIGHT` | Lampenlicht ohne Kultfarbe (Kraftorte, freie Feuer) |
| `WEAR` | Spuren und Hilfsmittel: Klebeband, Ruß, Absperrung, Glut, Schnipsel |
| `CRAFT` | gedämpfte bunte Papiere für Wahrzeichen und Ortsleben (Ton, Messing, Stroh, Hühner …); nie als Kultfarbe |
| `FIELD` | Felder je Epoche: Erde, Furche, Trieb, Grün, reif, Stoppel, Dürre |
| `PLIGHT` | Seuche und Aufstand: Tücher, Flecken, Rauch, Plakat |

- **Unbeleuchtetes Papier** ist gedämpft. Satte Farbe kommt durch Licht.
- **Gebiete** sind tagsüber zu etwa drei Vierteln deckend (`COVER` in `territory.js`), nachts leuchten sie.
- **Figur auf Grund:** Im eigenen Gebiet stehen Menschen, Häuser und Gebäude auf einem hellen, neutralen Papierplatz mit eigener Schnittkante, damit nie Gelb auf Gelb steht.
- **Nacht:** `night` liegt mit etwa drei Vierteln Deckung über allem Unbeleuchteten; Kultlicht, Fenster, Laternen und Lochwege stechen durch.
- **Schatten:** ein Papierteil (`piece` in `paper.js`) hat Schlagschatten und dunkle Schnittkante unten rechts, helle Kante oben links.
- **Oberfläche:** dunkles Passepartout (Stamm Aubergine, Mittelalter Blau, Neuzeit Schiefer), cremefarbene Karten, Gold nur für „jetzt möglich" und Göttliches.

## 4. Lochsprachen der Kulte
Die Sprache folgt aus `sigil` (Form und Ring), die Dichte aus den Strahlen, die Drehung aus `rot`. In einer Partie sprechen nie zwei Kulte dieselbe (`patterns.js`).

| Sprache | Leitloch (Schilder, Laternen, Fenster) |
|---|---|
| Strahlen | Keil |
| Spirale | Punkt |
| Wellenbänder | Welle |
| Augen | Auge |
| Dreieckskränze | Dreieck |
| Schuppen | Sichel |
| Doppelpunkte | Punktpaar |
| Blattpaare | Blatt |

Kultzeichen (`ui/sigil.js`) haben eine der Formen Linse, Spirale, Auge oder Keil und 0, 3, 7, 9, 11, 13, 16 oder 20 Strahlen, nie 4, 5, 6 oder 8.
**Glaube** steuert Zahl, Größe und Schärfe der Löcher: unter 30 wenige, flackernde Löcher mit zugeklebten Stellen; ab 45 volles Muster; geweiht zusätzlich ein geschlossener Lochkranz am Rand; über 75 ein zweiter, feiner Kranz.
**Anteile:** Umkämpfte Gebiete teilen sich in Sektoren mit gerissener Fuge. Um den Ortsplatz liegt ein **gestanzter Anteilsring** mit allen Kulten und dem ungebundenen Rest in Papierweiß. Der größte Sektor hat dieselbe Farbe wie das Namensschild.
**Straßen** sind im Gebiet ausgespart. Gehören sie zum Pilgernetz, tragen sie eine Punktlinie aus Licht, deren Punkte langsam zum Herzort wandern. Der Herzort trägt ein doppeltes Schild und eine kleine Laterne am Namen.

## 5. Figuren
- **Menschen:** kleine gefaltete Papierfiguren schräg von oben: Umhang (Trapez oder Kegel), Kopfscheibe, Schatten. Ungebunden: neutrales Papier. Gläubig: heller Umhang mit Kultlicht im Inneren und Kragen in Kultfarbe. Klar menschlich, nie gesichtslos gruselig: Kopfbedeckung statt Totenkopf-Maske.
- **Anführer:** deutlich größer als das Volk, eigener heller Standbogen, damit er nichts verdeckt; steht am Ortsrand, nie mitten auf Häusern. **Rang** auf einen Blick: Prediger ohne Schein; Prophet eine gelochte Scheibe; Halbgott zwei gegenläufig drehende Scheiben mit Zackenrand; Gott eine große Laternensonne mit schwebenden Bögen. Scheibenradius höchstens 36 Einheiten, die Bögen des Gottes reichen bis 41 (`HALO` in `leaders.js`).
- **Lehre** bestimmt Umhang und Beigabe: Wurzel (breiter Mantel, Zweig), Glut (kurzer Umhang, Fackel), Weg (Reiseumhang, Stab mit Fähnchen), Fest (Girlande, Trommel), Schleier (Kapuze, Schleierbahn), Waage (zweifarbiger Umhang, zwei Schalen).
- **Persönlichkeit** bestimmt Haltung, Gesicht und Gefolge (mit dem Rang wachsend).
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
- Mindestens 13 px (Ausnahme: die kleinen Tastenkürzel am Desktop, 12 px). Kontrast mindestens 4,5:1. Keine Großbuchstaben-Wüsten.

## 9. Bewegung
Kurz und mit Gewicht: Karten klappen in 0,2 bis 0,3 s auf, Knöpfe drücken sich 2 px ins Papier, Zahlen springen um eine Falz. Dauerbewegung nur bei Licht, Fahnen, Wasser, Tieren, Menschen. „Weniger Bewegung" in den Einstellungen schaltet Zierbewegung ab; voreingestellt nach `prefers-reduced-motion`.

## 10. Klang
Papier, Holz und Luft: Rascheln, Falten, Stanzen, Zupfen, Spieluhr, gedämpfte Trommel. Musik wird erzeugt (Web Audio): je Epoche eigene Skala und Instrumente, wächst mit Rang, Nacht und Erhebung um Stimmen. Umgebung: Wind, Wasser, Vögel, Grillen, Stadtbrummen je nach Epoche, Ort und Zeit. Musik, Umgebung und Effekte einzeln abschaltbar.

## 11. Oberfläche
Oben und unten rahmt ein Passepartout aus Nachtpapier das Bild. Knöpfe sind Laschen mit gestanztem, hinterleuchtetem Symbol: hell = möglich, matt = gesperrt, Gold = empfohlen. Infofelder sind cremefarbene Karten mit Perforationskante, Meldungen sind Papierstreifen (höchstens zwei zugleich, unter der Kopfzeile). Eigene Symbole (keine Emojis, keine Schriftzeichen als Ersatz). Rollbalken im Papierstil. Tippflächen mindestens 44 px.

## 12. Drei Zoomstufen
| Stufe | Zoom | Zeigt |
|---|---|---|
| weit | < 0,45 | Höhenbögen, Gebiete mit Randkranz, Schilder, Pilgernetz, Anführer als Scheibe, dein dunkles „Du"-Schild mit Zeiger, Thron. Keine Menschen, keine Kleinteile |
| mittel | 0,45–1,15 | Orte, Häuser, Gruppen von Menschen, Gebäude, Tiere, Boote, Wetter |
| nah | > 1,15 | Kleinteile: Wäsche, Werkzeug, Vorräte, Fensterlicht, Gesten, Lochstaub |

## 13. Orte
- **Grundriss** nach Lage (`PLANS` in `villages.js`): Ring, Straßendorf, Kreuzung, Hang, Hafen.
- **Wahrzeichen:** eines je Ort aus zehn je Epoche, etwas größer als ein Haus, dasselbe Bild gestanzt auf dem Ortsschild (`landmarks.js`).
- **Wachstum:** Bauplätze stehen in fester Reihenfolge. Wächst der Ort, kommen hinten welche dazu, keiner zieht um.
- **Zustand sichtbar:** Felder reifen über den Tag, Vorräte wachsen mit dem Einkommen; Dürre, Seuche, Fest, Aufstand und Glaube verändern das Bild.
- **Fenster** gehen abends nacheinander an, nachts wird geschlafen. Helle Orte und Finsternis lassen alle brennen.
- **Platz für Bauten:** Häuser und Felder, die einem Heiligtum im Weg stehen, werden nicht gezeichnet.

## 14. Menschen
- **Alltag je Epoche** (`ALLTAG` in `people.js`): Abläufe aus Weg, Tätigkeit und Heimkehr ins Haus. Wege führen um Häuser, Wasser, Bauten und Bäume herum.
- **Anlässe** unterbrechen den Alltag (`ANLAESSE`): Schreck, Predigt, Wunder, Anführer, Andacht, Gruß; dazu Flucht, Tanz beim Fest und Streit an der Grenze zweier Kulte.
- Anhänger bleiben im Gebiet ihres Kults; zu Platz, Tor, Feld und Wasser gehen sie und kommen zurück.
- **Unterwegs:** Pilgerzüge auf den Straßen des Netzes, Wanderer des Spielstands.
- Reine Darstellung: nichts davon steht im Spielstand. Höchstens 90 Menschen je Bild.

## 15. Verbote
Tuschekonturen und Holzschnitt-Schraffur, Pixelart, Pergament-Fantasy, beliebiges Neon, Glanzplastik, Verlaufs-Knöpfe, Emojis. Totempfähle, Masken mit Totenschädel, Hörner, Tipis, Kreuze, Halbmonde, Sterne mit fünf oder sechs Zacken als Zeichen, Räder mit acht Speichen und andere echte Glaubenszeichen. Kein Blut.

## 16. Leistung
Ziel: mindestens 45 Bilder/s mit 4-fach gedrosselter CPU, auch nachts (`node tools/shots.mjs fps mobil`).
Ruhendes liegt im **Standbild** (`renderer.still`) und wird nur in geänderten Rechtecken neu gemalt; Bewegtes wird als fertiges Bildchen kopiert, nur im Sichtfeld, mit Obergrenzen (Menschen 90, Tiere 24, Fahrzeuge 14, Boote 6, Partikel 160). Kein `shadowBlur` und kein `ctx.filter` pro Bild, nur beim einmaligen Backen. Bauarbeit läuft in Scheiben, je Bild wenige Schritte, weniger bei langsamen Bildern. Alle Zwischenspeicher haben Obergrenzen; Ziel unter 80 MB.

## 17. Prüfen
`gallery.html` zeigt alles je Epoche mit echtem Spielcode. Jede Änderung wird dort, im Handy-Format (375 px) und in allen drei Zoomstufen geprüft.
