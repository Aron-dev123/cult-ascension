# Cult Ascension

Browserspiel in der Draufsicht. Du gründest einen frei erfundenen Kult, gewinnst Anhänger und erhebst
dich zum Gott, bevor es ein Rivale tut. Die Welt ist geschnittenes Papier, Glaube ist das Licht dahinter
(Stil „Leuchtkasten", [STYLE.md](STYLE.md)).

**Spielen:** https://aron-dev123.github.io/cult-ascension/ (Handy und Desktop)

Alle Kulte, Götter und Zeichen sind erfunden. Das Spiel bezieht sich auf keine reale Religion.

## Starten
Online über den Link oben. Lokal ohne Build-Schritt: `npm run serve` (braucht Python), dann http://localhost:5180.

Ein neues Spiel hat drei Schritte: Zeit, Kult, Lehre. Alles ist vorbelegt. Zur Wahl stehen:
- **Epoche:** Stammeszeit, Mittelalter, Neuzeit
- **Schwierigkeit:** Leicht (2 Rivalen), Normal (3), Schwer (4)
- **Kult:** Name, Gott, Anführer, Zeichen, Farbe und Lehre
- **Omen:** bis zu zwei Erschwernisse, je +25 % Reliquien
- **Tagesweissagung** (ein Seed pro Tag) oder eigener Seed

## Ziel
- **Sieg:** Wer zuerst die Erhebung vollendet, wird Gott. Das kann auch ein Rivale sein.
- **Niederlage:** Ein Rivale vollendet seine Erhebung, du fällst im Duell ohne Seelenfunken, oder du verlierst alle Anhänger, nachdem du schon Prophet warst.

## Regeln in Kürze
**Werte.** Anhänger bringen den Aufstieg. Glaube (0 bis 100, je Ort und Kult) bestimmt Einkommen und Halt.
Mit Opfergaben baust du, mit Einfluss wirkst du Wunder, schließt Pakte und bezahlst den Thron.
Unter Glaube 25 fallen Anhänger ab. Große Gemeinden mit schwachem Glauben spalten sich.

**Stufen.** Prediger, Prophet (ab 40 Anhängern), Halbgott (ab 260). Gott wird man nur durch die Erhebung.

**Predigen.** Ein Ort antippen, noch einmal antippen. Eine Predigt dauert 3 Sekunden. Oft hintereinander am selben Ort wirkt sie schwächer. Wanderer in deiner Nähe schließen sich an.

### Die drei Epochen
| Epoche | Regel | Eigene Aktion | Risiko |
|---|---|---|---|
| Stammeszeit: Feuer und Nacht | Nachts sinkt der Glaube in dunklen Orten. Predigten in hellen Orten wirken nachts ×1,6. | Nachtfeuer (8 Opfergaben) | Wolfswinter: lange Nächte, dunkle Orte verlieren Bewohner |
| Mittelalter: Gunst der Herren | Die vier größten Orte haben eine Herrin oder einen Herrn. Ab 60 Gunst und mehr als alle anderen gehört dir der Freibrief: Rivalen dürfen dort nicht predigen, Opfergaben +30 %. | Geschenk (30 Opfergaben) | Gunst sinkt, ein Turnier mischt sie neu |
| Neuzeit: Sendung und Skandal | Orte im Umkreis deiner Leuchtsäulen und Sendemasten bespielst du aus der Ferne. | Senden (60 % Wirkung, 12 s Pause) | Skandal bei 100: Enthüllung, Glaube −15, 6 % der Anhänger gehen |

### Lehren und Gebote
Die Lehre gilt die ganze Runde. Wurzel, Glut und Weg sind frei, die anderen schaltest du durch Prüfungen frei.

| Lehre | Vorteil | Nachteil |
|---|---|---|
| Wurzel | Gebäude −20 %, geweihte Orte halbieren Abwerbung | Anführer 12 % langsamer |
| Glut | Predigten ×1,1, stehlen doppelt und nehmen Rivalen 8 Glauben, Zorn −30 % | Glaube sinkt 15 % schneller |
| Weg | Anführer 20 % schneller, Begleiter bei jedem zweiten Wanderer, Netz überspringt einen ungeweihten Ort | Tempel bekehren 60 % langsamer |
| Fest | Aktion Fest am Ort (25 Opfergaben) | Opfergaben −5 % |
| Schleier | Rivalen sehen deine Zahlen nicht und werben nur unter Glaube 65 ab | Mundpropaganda halbiert |
| Waage | Pakte halb so teuer, doppelt so lang, bringen beiden Opfergaben; dritter Weg bei Entscheidungen | Predigten stehlen nur halb |

Beim Aufstieg zum Propheten und zum Halbgott wählst du eines von drei **Geboten** (zehn gibt es).

### Weihe und Pilgernetz
Ein Ort ist **geweiht**, wenn du dort 20 Sekunden lang mindestens die Hälfte der Bewohner und Glaube ab 45 hast.
Er verliert die Weihe unter 40 % oder Glaube unter 30. Geweihte Orte, die über Straßen am **Herzort** hängen,
bilden das **Pilgernetz**: Glaubensziel +8, Opfergaben ×1,25. Ein gebrochener Weg trennt ganze Äste ab.

### Jünger
Prophet hat 1 Platz, Halbgott 2, jede Schule gibt 1 dazu (höchstens 4). Drei Kandidaten stellen sich vor.
Du entsendest sie an Orte: Redner, Heiler, Wächter, Baumeister, Späher, Händler oder Verführer.
Fällt der Glaube dort zu lange unter 25, läuft ein Jünger zum stärksten Rivalen über.

### Gebäude
Acht Arten mit je drei Ausbaustufen, Namen je nach Epoche. Jedes weitere eigene Gebäude derselben Art kostet mehr.
Kraftorte verstärken Bauten ×1,5. Zerstörtes bleibt 180 Sekunden als Ruine.

| Stamm / Mittelalter / Neuzeit | ab Anhängern | Opfergaben | Wirkung |
|---|---|---|---|
| Feuerstelle / Schrein / Kiosk | Start | 25 | Glaube, Mundpropaganda |
| Steinkreis / Tempel / Versammlungshalle | Start | 80 | bekehrt Ungebundene, bringt Opfergaben |
| Klangmast / Standbild / Leuchtsäule | 20 | 60 | Einfluss, halber Druck der Rivalen |
| Ausguck / Glockenturm / Sendemast | 40 | 75 | zeigt Absichten, fängt Zorn und Wegbruch ab |
| Vorratsgrube / Zehntscheune / Stiftung | 40 | 60 | Opfergaben je Netzort, schützt vor Dürre |
| Langhaus / Pilgerherberge / Gästehaus | 60 | 70 | zieht Wanderer an, Orte wachsen weiter |
| Kräuterzelt / Spital / Klinik | 60 | 65 | hält Seuchen fern, Ermüdung klingt schneller ab |
| Geschichtenkreis / Skriptorium / Akademie | 180 | 110 | +1 Jüngerplatz |

### Wunder
Kosten in Einfluss. Eigene Zuschauer verstärken die Wirkung.

| Wunder (Stamm / Mittelalter / Neuzeit) | ab Anhängern | Einfluss | Wirkung |
|---|---|---|---|
| Ahnenruf / Lichtvision / Massenvision | 40 | 30 | um dich: Glaube +25, bekehrt |
| Herdensegen / Volle Scheunen / Gratisproben | 90 | 45 | Ort: 60 s dreifache Opfergaben, Bewohner +8 % |
| Rauchwand / Nebelschleier / Funkstille | 150 | 50 | Ort: 60 s kein fremdes Predigen oder Abwerben |
| Wolkenruf / Heilquelle / Heilungsshow | 260 | 80 | Gebiet: bekehrt, heilt Seuche |
| Blitz der Ahnen / Himmelsfeuer / Blackout | 260 | 180 | zerstört ein Gebäude, trifft den Thron oder reißt 25 % eines Orts an dich |
| Großes Trommeln / Glockenruf / Eilmeldung | 330 | 70 | Menschen aus dem Umkreis ziehen in den Zielort |
| Flüstergeister / Zerrspiegel / Gerüchtewelle | 390 | 120 | fremder Ort: Glaube −35, Spaltung |
| Erdriss / Brückensturz / Straßensperre | 450 | 100 | Straße 90 s unterbrochen |

### Ereignisse
Seuche, Fest, Pilgerzug, Komet, Dürre, Finsternis, Fundort, Aufstand, je Epoche Wolfswinter, Turnier oder Trend.
Dazu Entscheidungen wie Findelkind, Falscher Prophet oder Flüchtlinge. Schaden kündigt sich vorher an.
Daneben gibt es Gerüchte, Sprüche der Rivalen und seltene Überraschungen auf der Karte.

### Duelle und Pakte
Zwei Halbgötter in Reichweite können sich duellieren: **Schlag** schlägt Zeichen, **Zeichen** schlägt Schild,
**Schild** schlägt Schlag. Einmal je Duell hast du den **göttlichen Zug** deiner Lehre. Die Haltung des Gegners
verrät meistens, was kommt. Du hast 2 Seelenfunken: Wer damit fällt, verliert Anhänger und eine Stufe und kehrt nach 20 Sekunden zurück.
Pakte mit Rivalen verhindern Angriffe. Ein Intrigant kann Verrat planen.

### Erhebung (Finale)
1. **Anspruch:** Halbgott, 420 Anhänger, 4 Orte im Pilgernetz. Nach 30 Minuten sinkt die nötige Zahl der Anhänger langsam, höchstens auf die Hälfte.
2. **Thron** auf einem Kraftort errichten (150 Opfergaben, 120 Einfluss).
3. **Halten:** Du bleibst am Thron, oder ein Jünger hält ihn mit weniger Tempo. Grundtempo 5,5 Minuten, je nach Glaube im Netz schneller oder langsamer.
4. **Stören:** Fremde Anführer am Thron bremsen. Zorn und verlorene Duelle werfen zurück.
5. **Drei Akte:** Der Ruf, Die Zeichen (Bund gegen dich), Die lange Nacht (Wunder kosten die Hälfte).
6. Bei 90 % folgt das **Letzte Aufbegehren**: ein Duell am Thron.

### Nach der Runde
Reliquien kaufen **Segen** (bis zu 4 angelegt). **Prüfungen** geben Reliquien und schalten Lehren frei.
Siege stehen im **Buch der Götter**.

## Bedienung
**Handy:** Karte antippen zum Laufen, Ort antippen für seine Karte, ziehen zum Verschieben, zwei Finger zum Zoomen.
Unten liegen Ich, Predigen, Bauen, Wunder, Kulte. Oben stehen Tempo (Pause, 1 bis 3) und Menü.

**Desktop:** Maus und Mausrad wie oben, dazu Tasten:

| Taste | Aktion |
|---|---|
| Pfeile oder W A S D, + und − | Kamera und Zoom |
| Leertaste, T | Pause, Tempo |
| P, B, V, K, I, C | Predigen, Bauen, Wunder, Kulte, Ich, zum Anführer |
| 1 bis 8 | Wunder wählen, im Baumenü oder bei Entscheidungen die Zeile |
| Enter, Esc | Bestätigen, schließen oder Menü |
| N, F, H, U, J, X, E | im Infofeld: Nachtfeuer/Geschenk/Senden, Fest, Herzort, Ausbau, Jünger, Duell, Erhebung |

Gespeichert wird von selbst im Browser. Unter Einstellungen lassen sich Musik, Umgebung, Effekte, Vibration,
Hinweise und „Weniger Bewegung" schalten.

## Entwickeln
**Weiterarbeiten (auch mit einer neuen Claude-Sitzung): zuerst [UEBERGABE.md](UEBERGABE.md) lesen**, der Auftrag steht in [AUFTRAG.md](AUFTRAG.md).

Einmalig: `npm install`, `npx playwright install chromium`.

| Befehl | Zweck |
|---|---|
| `npm test` | Logik-Tests (`node --test`) |
| `node tools/shots.mjs <szenario> [mobil\|desktop]` | ein Browser-Szenario mit Screenshots nach `shots/`, Konsolenfehler gelten als Fehlschlag |
| `KERNE=2 node tools/all.mjs [szenario …]` | alle Szenarien nebeneinander (ohne `perf`, `compare`, `proto`, `fps`); `KERNE` begrenzt die Zahl, sonst 7 |
| `node tools/bot.mjs [Epochen] [Seeds] [leicht\|normal\|schwer] [aktiv\|normal\|passiv]` | Balancing-Simulation, Optionen `--ab=`, `--lehre=`, `--setze=`, `--kurz`, `--json=` |

Umgebungsvariablen für die Szenarien (nur wirksam, wo ein Szenario sie liest):
- `EPOCH=stamm|mittel|neu` wählt die Epoche.
- `W` und `H` setzen die Größe im Handy-Format.
- `TEIL` wählt Teile langer Szenarien (`landschaft`, `menschen`, `orte`, `welt`, `gallery`).
- `ORDNER=name` legt die Bilder nach `shots/name`.

`gallery.html` zeigt alles je Epoche mit dem Spielcode, zum Beispiel `gallery.html?epoche=neu&nacht=1`.
`?start=stamm&lehre=glut` überspringt das Titelbild (Testzugang, speichert nicht).

Aufbau, Zahlen und Entscheidungen: [PLAN.md](PLAN.md), [DECISIONS.md](DECISIONS.md), [STATUS.md](STATUS.md),
[docs/BALANCING.md](docs/BALANCING.md). Alle Spielzahlen stehen in `src/core/config.js`.
