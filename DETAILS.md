# DETAILS.md – Kleinigkeiten, die die Welt lebendig machen

Wirkung: **A** = sofort spürbar, **B** = fällt beim Spielen auf, **C** = Freude beim genauen Hinsehen.
**Z** = verrät etwas über den Spielzustand oder reagiert auf den Spieler. Abgehakt wird erst, was im Spiel ist und im Bild oder Test geprüft wurde.
Zoom: w = weit, m = mittel, n = nah.

## Orte (Datei `src/render/villages.js`)
- [x] O1 A Z m: Jeder Ort hat einen eigenen Grundriss (Ring, Straßendorf, Hang, Hafen, Kreuzung) passend zu Straßen und Ufer.
- [x] O2 A Z w/m: Jeder Ort hat ein eigenes Wahrzeichen (aus 10 je Epoche), das auch auf dem Ortsschild als kleines Zeichen steht.
- [x] O3 A Z m: Der Ort wächst sichtbar mit der Bevölkerung: mehr Häuser, zweiter Ring, Vorstadt.
- [x] O4 B Z m: Felder oder Gärten am Rand, deren Reife der Tageszeit und den Opfergaben folgt; bei Dürre braun und eingerollt.
- [x] O5 B Z n: Vorratsstapel wachsen mit dem Einkommen des Orts, bei Wunder „Fülle" quellen sie über.
- [x] O6 A Z m: Seuche: grünliche Tücher vor den Türen, Rauchfähnchen, leere Plätze.
- [x] O7 A Z m: Fest: Girlanden zwischen den Häusern, Lampions, Tanzkreis.
- [x] O8 A Z m: Der herrschende Kult hängt sein Zeichen auf: Banner am Platz, Lochfenster in Kultform, Bodenrosette.
- [x] O9 B Z m: Umkämpfter Ort: zwei Bannerfarben, abgerissene Plakate, Kreidestriche auf dem Platz.
- [x] O10 B Z m: Glaube unter 30: dunkle Fenster, schiefe Fensterläden, zugeklebte Löcher.
- [x] O11 B Z m: Aufstand: umgestürzte Karren, Fackeln, geballte Menschengruppe.
- [x] O12 C n: Wäscheleinen, Zäune, Brunnen, Holzstapel, Karren, Bänke, Hühner je nach Epoche.
- [x] O13 B Z n: Fenster gehen abends nacheinander an, nachts aus, in hellen Orten bleiben sie an.
- [x] O14 B Z m: Mittelalter: Sitz der Herrin mit Fahne in der Farbe des Freibriefs.
- [x] O15 B Z m: Herzort: Laternenkranz und doppelter Rand.

## Menschen (`src/render/people.js`, neu anlegen)
- [x] M1 A m: Menschen gehen zwischen Häusern, Feldern und Platz, statt zu stehen.
- [x] M2 A Z m: Bei einer Predigt sammeln sie sich im Halbkreis um den Anführer, umso mehr, je besser sie wirkt.
- [x] M3 A Z m: Bei Wundern reißen sie die Arme hoch, laufen herbei oder weichen zurück (Zorn).
- [x] M4 B Z m: Gläubige verneigen sich vor Heiligtümern; bei hohem Glauben öfter.
- [x] M5 B Z m: Pilgerzüge mit Laternen wandern auf den Straßen des Netzes zum Herzort.
- [x] M6 B Z m: Anhänger verschiedener Kulte streiten: Zeigefinger, Papierkugeln, kleine Sprechblasen mit Lochzeichen.
- [x] M7 B Z m: Bei Seuche, Aufstand und Zorn fliehen Menschen aus dem Ort.
- [x] M8 B m: Arbeiten: hacken, tragen, fischen, hämmern, fegen, telefonieren je nach Epoche.
- [x] M9 C n: Kinder rennen, lassen Drachen steigen oder folgen dem Anführer.
- [x] M10 B Z m: Wanderer tragen Bündel, Pilger Laternen, Flüchtlinge Karren.
- [x] M11 B Z m: Neu Bekehrte klappen ihren Umhang um: Papier wird hell, Kragen in Kultfarbe.
- [x] M12 B Z m: Nachts schlafen die meisten; in hellen Orten sitzen sie ums Licht.
- [x] M13 C Z n: Wer den eigenen Anführer sieht, winkt; Rivalenanhänger drehen sich weg.

## Landschaft (`src/render/wildlife.js`, `scenery.js`, `weather.js`, alle neu anlegen)
- [x] L1 A m: Tiere je Epoche: Langhalsherden und Wildschweine / Schafe, Störche / Tauben, Stadtfüchse, Hunde. *Stamm: Langhälse, Bachen mit Frischlingen, Großohr-Antilopen. Mittel: Schafe mit Hund, Störche, Gänsemarsch. Neu: Füchse, Hunde. Enten überall, Tauben in `birds.js`.*
- [x] L2 B Z m: Tiere weichen Anführern aus und fliehen vor Wundern. *Ausnahme: Einem Propheten der Wurzel laufen Tiere nach. Herdensegen lockt sie zum Ort.*
- [x] L3 A m: Boote: Einbaum / Kahn mit Segel / Fähre und Ausflugsboot, mit Kielwelle. *Dazu Floß, Fischerkahn, Tretschwan. Wimpel in der Farbe des nächsten Hafenorts, Segel gerefft bei Sturm.*
- [x] L4 A m: Bewegtes Wasser: wandernde Wellenbögen, Glitzern, Schaum am Ufer.
- [x] L5 B w: Brücken aus Papierbögen, wo Straßen Wasser queren. *Bastseile und Laternen / Tortürme / Schrägseile an Pylonen; im Pilgernetz leuchten die Laternen in Kultfarbe.*
- [x] L6 B m: Ruinen und alte Papierlagen früherer Kulte, je Epoche anders. *Urtiere / Reste der Stammeszeit / eingezäunte Reste des Mittelalters. Das alte Lochmuster leuchtet auf, wenn ein Anführer vorbeikommt.*
- [x] L7 B m: Besondere Bäume und Felsen als Landmarken (Riesenbaum, Balancierfelsen, Blitzbaum). *Dazu Geysir (bricht bei Wundern aus), Windmühle und Windrad (zeigen den Wind), Plakatwand (zeigt den größten Kult).*
- [x] L8 A Z w/m: Wetter: Papierregen, Wind mit Schnipseln, Schnee bei Wolfswinter; Dürre lässt Wiesen vergilben. *Wechselt nach Seed, folgt Vorzeichen und Ereignissen; Schnee bleibt nur, wo kein Glaube leuchtet.*
- [x] L9 B m: Wolkenbögen ziehen mit Schatten über die Karte. *Werden über Orten und Anführern durchsichtig.*
- [x] L10 B m: Vogelschwärme steigen auf, wenn jemand vorbeiläuft. *Auch bei Wundern; über Festen kreisen helle Vögel, über Seuchen Krähen.*
- [x] L11 B Z m: Kraftorte summen: schwebende Steine drehen sich schneller, wenn ein Gebäude sie nutzt. *Und leuchten dann in Kultfarbe.*
- [x] L12 C n: Blumen, Pilze, Schilf, Zeitungsblätter, Glühwürmchen in der Nacht.
- [x] L13 B Z m: Verkehr auf Straßen: Träger / Händlerkarren / Autos und Busse; stockt bei Wegbruch. *Dichte nach Einwohnerzahl, Wimpel im Pilgernetz, nachts Scheinwerfer.*
- [x] L14 B Z m: Unterbrochene Straße: Riss mit Absperrung, geflickt mit Klebestreifen, wenn sie heilt. *Riss und Flicken in `roads.js`; neu: Fackeln oder Blinklichter, Umleitung, Arbeiter, die flicken.*
- [x] L15 C w: Kartenrand als Leuchtkasten-Rahmen mit Schrauben und Lagenkanten. *Nachts leuchtet die Fuge.*
- [x] L16 C m: Jahreszeitliche Farbdrift der Wälder im Lauf der Partie. *Frühling bis Spätherbst in 28 Minuten, jeder Baum zu seiner Zeit; im Spätherbst Flocken (Mittelalter, Neuzeit).*
- [x] L17 A Z w/m: Kultlicht spiegelt sich nachts als Schlitze auf dem Wasser, am Tag nur ein Hauch.
- [x] L18 B Z m: Blütensaum um Orte mit festem Glauben, dürres Laub, wo Zweifel herrscht.
- [x] L19 A Z m: Wolfswinter: Nachts schleichen Wölfe um jeden Ort, in dem kein Feuer brennt.
- [x] L20 B Z m: Erhebung ab Akt 2: Papierschnipsel wirbeln um den Thron.

## Gebäude (`src/render/structures.js`, `src/render/works.js`)
- [x] G1 A Z m: Drei Ausbaustufen mit klar anderer Silhouette.
- [x] G2 A Z m: Bauphase in drei Klappschritten mit Bauleuten.
- [x] G3 A Z m: Zerstörung: Gebäude brennt vom Rand her ein, Ruine mit Rauch bleibt.
- [x] G4 B Z m: Besucher gehen ein und aus, mehr bei hohem Glauben.
- [x] G5 B m: Eigene Bewegung je Typ: Flamme, drehende Scheibe, Fahnen, Klappdeckel, blätternde Seiten, Lichtschlitz.
- [x] G6 B Z m: Speicher füllt sich sichtbar; Schule zeigt die Zahl der Jünger als Plätze.
- [x] G7 B Z m: Warte: Lichtschlitz zeigt auf den nächsten Rivalen; abgewehrter Zorn lässt einen Papierschild aufklappen.
- [x] G8 B Z m: Gebäude auf Kraftorten schweben eine Lage höher und haben Goldkante.
- [x] G9 B Z w: Thron wächst mit dem Fortschritt, Lichtsäule von weit sichtbar.
- [x] G10 C Z n: Eroberte Gebäude tragen noch einen Fetzen der alten Kultfarbe.
- [x] G11 C n: Kleinkram am Bau: Leiter, Eimer, Blumenkübel, Fahrräder.

## Anführer und Jünger (`src/render/leaders.js`)
- [x] A1 A Z m: Rang an Scheiben, Größe und Schweben erkennbar.
- [x] A2 A Z m: Lehre an Umhang und Beigabe erkennbar.
- [x] A3 B Z m: Persönlichkeit an Haltung und Gefolge erkennbar.
- [x] A4 A Z m: Spur in der Welt: kurz leuchtende Lochtritte in Kultform.
- [x] A5 B m: Laufbewegung: Umhang schwingt, Stab tippt, im Wasser Papierboot.
- [x] A6 B Z m: Absicht der Rivalen als kleines Zeichen über dem Kopf (wenn Späher oder Warte sie sieht).
- [x] A7 B Z m: Erschöpft nach Duell: geknickter Umhang, langsames Atmen.
- [x] A8 B Z m: Tod und Wiederkehr: Figur faltet sich zusammen, Laterne bleibt; entfaltet sich am Herzort.
- [x] A9 B Z m: Jünger mit Gegenstand der Begabung und eigener Tätigkeit am Ort.
- [x] A10 C Z n: Sprüche in kleinen Papierblasen, passend zu Persönlichkeit und Lage.

## Wunder und Duelle (`src/render/miracles.js` neu anlegen, `src/ui/duelui.js`)
- [x] W1 A Z m: Alle 8 Wunder mit Ankündigung, Höhepunkt, Nachwirkung.
- [x] W2 A Z m: Spuren: Brandloch, Riss, Flicken, blühender Kreis, Schleierbahn, Zwietracht-Zickzack.
- [x] W3 A Z: Duell als Bühne im Leuchtkasten mit beiden Göttern, Haltung sichtbar statt nur im Text.
- [x] W4 B Z: Treffer reißen Papierlagen aus der Figur; Lebenspunkte sind Lagen.
- [x] W5 B Z: Göttlicher Zug mit eigener kurzer Szene je Lehre.
- [x] W6 B Z m: Nach einem Duell bleibt ein Kampfplatz mit Schnipseln.
- [x] W7 A Z w: Akt 2 der Erhebung: Lochzeichnung des Gottes über der Karte.
- [x] W8 B Z m: Finsternis und Komet als Papierscheiben am oberen Rand mit Schatten auf dem Land.
- [x] W9 B Z: Zuschauer-Bonus: Lichter der Zuschauer steigen auf.

## Oberfläche und Klang (`src/ui/**`)
- [x] K1 A: Eigener Satz gestanzter Symbole für alle Gebäude, Wunder, Jünger, Gebote, Ereignisse.
- [x] K2 A: Karten klappen auf, Knöpfe drücken ein, Zahlen falten um.
- [x] K3 A Z: Jede Berührung antwortet: Lochwelle am Finger, passender Klang, Vibration (abschaltbar).
- [x] K4 A Z: Musik wächst mit Rang, Epoche, Nacht und Erhebung.
- [x] K5 A Z: Umgebungsklang je Landschaft, Epoche und Tageszeit.
- [x] K6 B Z: Kopfzeile zeigt Tageszeit als wandernde Lochscheibe.
- [x] K7 B Z: Rang-Emblem oben links ist dein eigenes Kultzeichen und bekommt je Rang eine Lage dazu.
- [x] K8 B Z: Wichtige Ereignisse außerhalb des Bildes zeigen eine Papierfahne am Rand mit Richtung.
- [x] K9 B Z: Sieg und Niederlage als eigene Leuchtkasten-Szenen mit deinem Gott.
- [x] K10 B Z: Titelbild zeigt den zuletzt gespielten Gott und die Tageszeit.

## Geschichten (`src/core/data/stories.js`, `src/core/rumors.js`)
- [x] S1 B Z: Jeder Ort hat eine zweizeilige Geschichte aus Bausteinen, passend zu Lage und Wahrzeichen.
- [x] S2 A Z: Gerüchte über dich und Rivalen, die sich auf echte Taten beziehen (Zorn, Verrat, Fest, Sieg).
- [x] S3 B Z: Meldungen in mehreren Fassungen, damit sich nichts sofort wiederholt.
- [x] S4 B Z: Rivalen kommentieren deine Taten in ihrer Art.
- [x] S5 B Z: Seltene Überraschungen: wandernde Riesenschildkröte, Papierwal, verlorener Brief, singender Stein, Doppelgänger, Kind mit Schere. Mindestens 6, jede mit kleiner Wirkung.
- [x] S6 C Z: Am Ende einer Runde eine kurze Legende deines Kults aus den echten Ereignissen.
- [x] S7 C Z: Beinamen für Anführer nach Taten („der Dreimalgefallene", „die mit den vollen Scheunen").

Summe: 91 Details, davon 71 mit Bezug zum Spielzustand.
