# Balancing

**Stand 30.12.2026: vollständig gemessen, alle Ziele erreicht.** Ändern sich danach Zahlen in `src/core/`, gilt das nicht mehr; dann alles
neu messen, mit Seeds ab 2001.

Werkzeug: `tools/bot.mjs`, der Spieler dahinter `tools/botspieler.mjs`. Eine Runde läuft bis zum Sieg, zur Niederlage oder 60 Spielminuten.
Zahlen eingefroren mit Commit `c1aebf7`.

## Schlussmessung: Normal, aktiver Bot
Seeds 1001–1048 (beim Einstellen nie benutzt), jede Karte mit allen sechs Lehren: 288 Runden je Epoche, 864 insgesamt.
`KERNE=5 node tools/bot.mjs stamm,mittel,neu 48 normal aktiv --ab=1001 --lehre=alle`

| Ziel | Stamm | Mittelalter | Neuzeit | gesamt | erreicht |
|---|---|---|---|---|---|
| Sieg im Median nach 25–40 min | 28,7 | 29,1 | 29,6 | 29,0 | ja |
| Siege des Bots | 79 % | 70 % | 74 % | 74 % | – |
| Rivalen gewinnen 15–35 % | 20 % | 27 % | 26 % | 25 % | ja |
| Zeitablauf klein | 2 von 288 | 7 von 288 | 0 von 288 | 1 % | ja |
| Finale gestört (30 s Störer am Thron oder Treffer) | 99 % | 99 % | 100 % | 99 % | ja |
| Finale mit Rückschlag ab 10 Punkten, Abbruch oder Führungswechsel | 48 % | 48 % | 53 % | 50 % | ja |

Ein Teil der Siege fällt früher als 25 Minuten (die schnellsten nach 18), einzelne erst nach über 50.
Die eigene Erhebung dauert im Median 8,6 min. Sie bricht fast nie ab, verloren wird sie als Wettlauf.

**Lehren** (je 144 Runden): Schleier 77, Weg 76, Waage 75, Wurzel 74, Fest 73, Glut 72 %. Faktor 1,08, Ziel höchstens 1,4. Je Lehre und Epoche
(48 Runden) streuen die Werte von 65 bis 85 %.
**Gebote** (je 149–207 Runden): Schweigen 82, Fürchten 78, Zweifeln 78, Bauen 75, Wachen 75, Zählen 75, Erinnern 72, Teilen 72, Heilen 70, Wandern 69 %.
Faktor 1,19. Nur grob: Ein Gebot hat nur, wer Prophet wurde, und das zweite nur, wer Halbgott wurde.

**Was Rivalen benutzen** (Anteil der 864 Runden, in denen es mindestens einer tat; nichts bei 0):
Feuerstelle, Tempel, Statue 100 %, Herberge 96, Warte 93, Schule 91, Heilhaus 86, Speicher 81, Thron 57 %.
Vision, Fülle 100 %, Zorn 97, Schleier 94, Zwietracht 70, Zeichen 69, Wegbruch 34, Ruf 28 %.
Jünger, Gebote, Nachtfeuer, Geschenke 100 %, Senden 96, Fest 42 (nur Prasser), Erhebung 56 %.

## Andere Schwierigkeiten und Spielweisen
Seeds 1001–1024, 24 Runden je Epoche, 72 je Zeile, dieselben Zahlen wie oben (30.12.2026).
`KERNE=5 node tools/bot.mjs stamm,mittel,neu 24 <Grad> <Profil> --ab=1001`

| Messung | Siege Stamm / Mittel / Neu | gesamt | Median der Siege | Erwartung | erfüllt |
|---|---|---|---|---|---|
| Normal, passiv | 0 / 0 / 0 | 0 % (71 Niederlagen, 1 offen) | – | verliert meistens | ja |
| Normal, durchschnittlich | 13 / 14 / 9 von 24 | 50 % | 34,5 / 33,5 / 33,2 min | ungefähr offen | ja |
| Leicht, aktiv | 23 / 23 / 24 | 97 % | 25,5 / 23,9 / 22,6 min | deutlich leichter als 74 % | ja |
| Leicht, durchschnittlich | 16 / 19 / 22 | 79 % | 27,4 / 28,7 / 27,0 min | gewinnt meistens | ja |
| Schwer, aktiv | 6 / 11 / 9 | 36 % | 41,5 / 32,2 / 38,7 min | deutlich schwerer, spielbar | ja |
| Schwer, durchschnittlich | 4 / 6 / 2 | 17 % | 51,1 / 34,1 / 33,6 min | sehr schwer, möglich | ja |

- **10-Minuten-Ziel** (2 Gebäude, 2 Wunder, 1 Gebot neu): aktiv und durchschnittlich in 92 bis 100 % der Runden, passiv in 8 %.
- In keiner Messung steht bei Rivalen ein Gebäude oder Wunder auf 0. Am seltensten auf Leicht: Wegbruch 6 %, Zeichen 15 %, Thron 17 %.
- Je Epoche sind es nur 24 Runden, einzelne Werte streuen also um etwa ±10 Punkte. Die durchschnittliche Neuzeit auf Normal (38 %) liegt am unteren Rand.

## Was geändert wurde und warum
Ausgangslage auf 576 Runden (Seeds 101–132): 57 % Siege, 41 % Rivalen, Lehren von Glut 44 bis Schleier 70 % (Faktor 1,6).

| Änderung | Grund |
|---|---|
| Rivalen auf Normal: Einkommen 0,8 → 0,7, Erhebung ab Minute 28 statt 26 | Das Einkommen war der wirksamste Hebel: In verlorenen Runden wuchs der stärkste Rivale davon |
| `rise` der Persönlichkeiten 0,92–1,12 statt fast überall 1 | Alle Rivalen zogen in derselben Minute los |
| Schwer: Einkommen 1,25 → 0,85, Denkpause 1,5 → 2,4 s, Erhebung ab Minute 24 statt 18 | Der aktive Bot gewann dort nur 6 % |
| Glut: Jede Predigt nimmt Rivalen am Ort 8 Glauben (`DOCTRINE.doubt`) | Schwächste Lehre; stärkt ihre Idee, Schutz gegen Abwerbung hilft auch hier |
| Waage: Paktpartner treten dem Bund gegen deine Erhebung erst nach Ablauf des Pakts bei (`rise.loyal`) | Zweitschwächste Lehre; der Pakt zählt jetzt auch im Finale |
| Schleier: Mundpropaganda ×0,65 → ×0,5; Weg: Tempel ×0,5 → ×0,4 | Stärkste Lehren, ihr Nachteil war kaum zu spüren |
| Gebot Schweigen: Predigt −12 → −18 %; Teilen: Opfergaben −15 → −10 % | Bestes und eines der schwächsten Gebote |
| `AI.unloved` 0,35 → 0,5 | Rivalen greifen öfter zu Bauten und Wundern, die nicht zu ihren Lieblingen gehören |
| Bot mit Waage bietet öfter Pakte an, auch direkt vor der Erhebung | Wer diese Lehre wählt, nutzt ihren billigen Vorteil; sonst spielt der Bot wie zuvor |

## Ohne Erfolg versucht
- **Nur die Mindestzeit** auf Normal weiter anheben (28 → 30 min) oder nur einen Störer zulassen: Siegquote kaum verändert.
- **Bot sucht gezielt schwächere Halbgötter zum Duell:** nicht mehr Duellsiege, eher weniger Siege. Wieder entfernt.
- Stichproben unter etwa 100 Runden je Lehre: Die Karte streut stärker als die Lehre, Unterschiede von 10 Punkten sind dort Zufall.
