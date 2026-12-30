# Regeln für Subagents

Zuerst lesen, dann [STYLE.md](../STYLE.md) ganz und aus [PLAN.md](../PLAN.md) nur, was zum Auftrag gehört.

## Dateien
- Ändere **nur** die Dateien aus deinem Auftrag. Brauchst du eine andere (auch `config.js`, `palette.js`, `paper.js`, `gallery.html`, `tools/`), melde es dem Hauptchat mit genauem Vorschlag.
- Arbeite nur in deiner Arbeitskopie (Pfad steht im Auftrag), nie im Hauptordner und nie in fremden Arbeitskopien. Nicht committen, nicht pushen, nichts außerhalb löschen.
- **Kein `git stash`:** Der Zwischenspeicher gilt für alle Arbeitskopien gemeinsam, am 30.12. haben sich so zwei Stände vertauscht. Den alten Stand einer Datei liefert `git show HEAD:pfad`.
- `node_modules` findet Node einen Ordner höher, nichts installieren.
- Eigene Hilfsskripte nach `tools/scenarios/_name.mjs` (Unterstrich vorn, werden nie übernommen).

## Bauen
- Höchstens das Paket aus dem Auftrag, wichtige Funde zuerst. Prüfe jeden Fund am Code: Manches ist schon behoben oder war nur vermutet.
- Fehler an der Ursache beheben, kein neues Beiwerk. Erst wenn die Funde behoben sind, die zugehörigen Punkte unter „Vereinfachen".
- Spiellogik kennt kein DOM, die Grafik schreibt nie in den Spielstand, Zufall nur über `rng.js`, Zahlen in `config.js`.
- Kommentare auf Deutsch, kurz, nur wo der Grund nicht im Code steht. Stil der Umgebung übernehmen.
- Leistung: nichts Teures je Bild (STYLE.md 16).

## Prüfen
- Szenarien: `ORDNER=<dein Name> EPOCH=stamm|mittel|neu TEIL=… node tools/shots.mjs <szenario> mobil`, Bilder in `shots/<dein Name>/` (Galerie immer in `shots/`). Die Bilder selbst ansehen, vorher und nachher.
- Nur den eigenen Bereich testen, höchstens zwei Browserläufe zugleich, es arbeiten andere nebenher. Unabhängige Läufe nebeneinander starten statt nacheinander, eigene Messskripte auf etwa eine Minute auslegen.
- `npm test` nur, wenn du `src/core` geändert hast. Unter Last scheitern `fuzz`-Läufe am Zeitlimit, dann allein wiederholen.
- Bildraten nicht messen, das macht der Hauptchat allein. **Nie Ton abspielen.**
- Nur eigene Prozesse beenden.

## Melden (höchstens 15 Zeilen)
Je Fund: behoben (wo, wie geprüft, welches Bild zeigt es), nicht bestätigt oder offen mit Grund. Dazu Wünsche an fremde Dateien und Neues, das dir aufgefallen ist. Nichts als fertig melden, was du nicht getestet und gesehen hast.
