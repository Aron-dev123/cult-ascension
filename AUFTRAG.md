# Auftrag

Der vollständige Auftrag des Nutzers im Wortlaut, mit allen Ergänzungen und den Antworten aus Phase 0.
Ersetzt oder gekürzt wurden nur lokale Pfade (`<lokaler Pfad>`), der Name eines anderen Repos (`<anderes Repo>`) und Angaben zum Nutzungskonto,
weil dieses Repo öffentlich ist. Den aktuellen Arbeitsstand zeigt [UEBERGABE.md](UEBERGABE.md).

## 0. Was gilt gerade (Kurzfassung)

Bei Widersprüchen gilt die jüngere Anweisung.

1. **Hauptauftrag ist der große Umbau** (Abschnitt 1) mit den Phasen 0 bis 6, festen Regeln und der Liste „Fertig, wenn".
2. **Alle Freigaben sind erteilt** (Abschnitt 2, Antwort „Alles ja"). Bis zum Ende ohne Rückfragen arbeiten, selbst entscheiden und
   in DECISIONS.md begründen. Fragen nur bei Kosten, neuen Konten, Löschen außerhalb des Projekts oder etwas, das sich nicht rückgängig machen lässt.
3. **Feste Übergabe** (Abschnitt 3): nach jeder Phase, jedem größeren Schritt, vor langen Schritten und vor dem Start mehrerer Subagents.
   Danach committen und `grosser-umbau` pushen. **Seit 30.12. dazu: kleine, nummerierte Schritte** mit ⬜ 🔨 ✅ in UEBERGABE.md,
   Stand vor und nach jedem Schritt pushen (Wortlaut in Abschnitt 4).
4. **Live-Gang erst am Ende:** `main` veröffentlicht die Live-Seite. Übernahme nur, wenn Tests und alle Szenarien nach der letzten Änderung
   fehlerfrei sind. Verfehlt nur ein Messwert sein Ziel, trotzdem live gehen und es dem Nutzer sagen.
5. **Pause seit 30.12. mittags** (Limit fast voll). Sie endet, sobald der Nutzer „mach weiter" sagt, dann ohne Rückfragen weiterarbeiten.
6. Aus den älteren Aufträgen (Abschnitt 5) gelten weiter: alles frei erfunden, keine realen Religionen; ehrlich berichten, nichts als fertig
   melden, was nicht getestet ist; nichts erfinden; keine noch größeren Modelle als Opus; keine verschachtelten Subagents; je Einsatz eine Zeile in STATUS.md.
   Seit 30.12. so viele Subagents gleichzeitig, wie Dateien und Limit hergeben (Abschnitt 4).
   Überholt sind dort die alten Modellnamen, die Grenze von zwei und von vier Subagents, die Meilensteine M1 bis M7 und der Holzschnitt-Stil.
7. **Ton nie abspielen** (kein Play in einem Browser mit Lautsprecher). Klang nur rechnerisch prüfen und das im Bericht sagen.
8. Mit dem Nutzer Deutsch, per Du und in einfacher Sprache reden.

## 1. Hauptauftrag: großer Umbau (23.12.2026)

~~~~text
Du bist Art Director, Game Designer und technischer Leiter von Cult Ascension.
Gib dem Spiel einen komplett neuen, eigenständigen Stil, sehr viel mehr Details und
kreativ ausgebaute Spielregeln. Du entscheidest selbst und arbeitest nach Phase 0
ohne Rückfragen bis zum Ende. Setze großzügig Subagents ein, Qualität geht vor
Sparsamkeit.

Lies zuerst README, PLAN, STYLE, DECISIONS und STATUS (.md) sowie den Code.

MODELLE FÜR SUBAGENTS
- Opus 5.6: Stil-Prototypen, Umsetzung, Spielregeln, Stil-Bewertung.
- Sonnet 5.6: Tests, Screenshots, Fehlersuche, Recherche.

PHASE 0: EINMAL ALLES FRAGEN
- Überlege, was du bis zum Schluss brauchst: Befehle, Pakete, Testbrowser, Websuche,
  Subagents, Git-Branch, Commits, Push, Veröffentlichung auf GitHub Pages.
- Prüfe, was davon noch nicht erlaubt ist. Stelle mir EINE gesammelte Liste mit
  kurzer Begründung und den passenden Regeln für .claude/settings.json.
- Stelle in derselben Nachricht alle inhaltlichen Fragen, ohne die es nicht geht.
- Teste nach meiner Antwort jede Berechtigung mit einem harmlosen Befehl, damit
  Nachfragen jetzt kommen und nicht später.
- Danach gilt: selbst entscheiden und in DECISIONS.md begründen. Ist etwas gesperrt,
  umgehe die Sperre nicht, arbeite woanders weiter und nenne es am Ende.
- Nicht ohne mich: Kosten, neue Konten, Löschen außerhalb des Projekts.

PHASE 1: AUSGANGSLAGE
- Markiere den jetzigen Stand mit einem Git-Tag und arbeite auf einem eigenen Branch.
- Lass Tests, Szenarien, Leistungsmessung und Balancing laufen. Notiere die Werte.
- Mache Vorher-Bilder: feste Seeds, alle drei Epochen, drei Zoomstufen.

PHASE 2: STIL-WETTBEWERB
- Entwickle mindestens 8 grundverschiedene Stilideen und wähle die 4 stärksten.
- Je ein Subagent baut dazu einen echten Prototyp im Spiel: gleiche Karte, Handyformat,
  mit Ort, Anführer, Gebäude, Wunder, Rivale, Menü und Nacht.
- Der Stil soll eine clevere Idee haben, die mit dem Spiel zu tun hat, nicht nur
  hübsch sein. Beispiel für die Denkrichtung, nicht als Vorgabe: Glaube verändert
  sichtbar die Welt, und jeder Kult prägt sein Gebiet mit eigener Bildsprache.
- Tabu: der jetzige Holzschnitt-Look in neuen Farben, Standard-Pixelart,
  Pergament-Fantasy, beliebiges Neon und Kopien bekannter Spiele.
- Ein unabhängiger Subagent bewertet anhand der Bilder: Wiedererkennung,
  Originalität, Lesbarkeit bei 375 px, Bezug zum Spiel, Leistung, Machbarkeit und
  ob der Stil sehr viele Details verträgt.
- Entscheide dich für EINEN Stil. Begründe die Wahl und mische nicht alle vier.

PHASE 3: SPIELREGELN UND INHALTE AUSBAUEN
- Recherchiere, was Spieler an Götter-, Kult- und Aufbauspielen lieben und was sie
  nervt. Übernimm Prinzipien, keine Inhalte.
- Sammle viele Ideen, baue dann 3 bis 5 neue Systeme richtig aus. Jedes muss neue
  Entscheidungen schaffen, statt nur Zahlen zu erhöhen, und zum neuen Stil passen.
- Diese Schwächen müssen gelöst werden:
  a) Endspiel: Bei 750 Anhängern gewinnt man sofort, Rivalen sind keine Gefahr.
     Auch ein Rivale muss gewinnen können, und das Finale muss spannend sein.
  b) Die drei Epochen spielen sich gleich. Jede braucht eigene Regeln.
  c) Der eigene Kult ist kaum gestaltbar. Name, Gott, Symbol und Lehre sollen
     wählbar sein, und die Lehre soll das Spiel verändern.
  d) Es gibt wenig Grund für weitere Runden.
- Mehr Inhalt, jeweils mit eigener Funktion statt nur anderem Aussehen:
  Gebäudearten 3 -> mindestens 7
  Wunder 3 -> mindestens 7
  Ereignisse 5 -> mindestens 12, einige davon mit Entscheidung für den Spieler
  Rivalen-Persönlichkeiten 4 -> mindestens 6
  Segen 4 -> mindestens 12
- Die KI muss alle neuen Gebäude, Wunder und Systeme sinnvoll nutzen.
- Neues schrittweise freischalten und im Tutorial erklären. Der Einstieg bleibt leicht.
- Schreibe die Regeln in PLAN.md, bevor du sie baust.

PHASE 4: STIL UND REGELN UMSETZEN
- Schreibe STYLE.md komplett neu: Leitidee, Farben, Formen, Schrift, Bewegung, Licht,
  Klang, Oberfläche, Verbote.
- Der Stil gilt überall: Karte, Figuren, Gebäude, Wunder, Duelle, Ereignisse, Titelbild,
  Menüs, Knöpfe, Symbole, Tutorial, Sieg, Niederlage. Dazu passende Effekte und
  erzeugte Musik, die mit Stufe und Epoche wächst und abschaltbar ist.
- Verteile die Arbeit auf Subagents mit klar getrennten Dateien. Nie zwei gleichzeitig
  an derselben Datei. Du führst zusammen und prüfst selbst.
- Behebe dabei: src/ui/panels.js:169 macht den Duell-Hinweis durch toLowerCase()
  falsch klein; "Prophet ab 40" ist schlecht lesbar; weiße Scrollleiste am Desktop.
- Committe nach jedem Schritt und halte STATUS.md so aktuell, dass eine neue Sitzung
  nach einem Abbruch nahtlos weitermachen kann.

PHASE 5: DETAILS, EIN EIGENER GROSSER ARBEITSSCHRITT
Die Welt wirkt noch zu leer und zu statisch. Baue sehr viel mehr Details ein. Plane
dafür mindestens so viel Arbeit ein wie für den Grundstil.

- ORTE: Jeder Ort soll eigen aussehen, mit verschiedenen Häusern, Plätzen, Feldern,
  Zäunen, Vorräten und einem Wahrzeichen. Er verändert sich sichtbar mit Größe,
  Glaube, Seuche, Fest und dem Kult, der dort herrscht.
- MENSCHEN: Anhänger tun sichtbar etwas: arbeiten, reden, beten, feiern, pilgern,
  streiten, fliehen. Bei Predigten versammeln sie sich, bei Wundern reagieren sie.
- LANDSCHAFT: Tiere, Boote, Ruinen, Brücken, besondere Bäume und Felsen, Wetter und
  bewegtes Wasser. Jede Epoche bekommt eigene Dinge, nicht nur andere Farben.
- GEBÄUDE: Jede Ausbaustufe ist auf den ersten Blick erkennbar. Dazu kommen Bauphase,
  kleine Bewegungen, Besucher und sichtbare Schäden oder Ruinen nach der Zerstörung.
- ANFÜHRER: Jede Stufe, Persönlichkeit und Lehre ist an Kleidung, Haltung, Gefolge
  und Spur in der Welt erkennbar.
- WUNDER UND DUELLE: Ankündigung, Höhepunkt und Nachwirkung. Große Ereignisse
  hinterlassen für eine Weile Spuren auf der Karte.
- OBERFLÄCHE UND KLANG: eigene Symbole, kleine Übergänge, Reaktion auf jede Berührung
  und Umgebungsgeräusche je Landschaft, Epoche und Tageszeit.
- GESCHICHTEN: abwechslungsreiche Meldungen, kurze Ortsgeschichten, Gerüchte über
  dich und deine Rivalen und seltene Überraschungen zum Entdecken.

So gehst du dabei vor:
- Schreibe zuerst DETAILS.md mit mindestens 80 konkreten Details, sortiert nach diesen
  Bereichen und nach Wirkung. Setze mindestens 60 davon um und hake sie dort ab.
- Verteile die Bereiche auf Subagents mit getrennten Dateien.
- Mindestens die Hälfte der Details soll etwas über den Spielzustand verraten oder auf
  den Spieler reagieren. Reine Deko ist nur der Rest.
- Drei Zoomstufen: weit weg klar und ruhig, mittel lebendig, nah voller Kleinigkeiten.
- Lesbarkeit geht vor: Orte, Kultfarben, Anführer und Knöpfe bleiben bei 375 px sofort
  erkennbar. Was stört, wird leiser gemacht oder entfernt.
- Statisches als Bild vorrendern, Bewegtes nur im sichtbaren Bereich zeichnen.

PHASE 6: PRÜFEN UND VERBESSERN, MINDESTENS 2 RUNDEN
- Ein frischer Subagent sieht nur Bilder und beschreibt den Stil. Klingt das beliebig
  oder uneinheitlich, überarbeite ihn.
- Weitere Subagents prüfen Fehler, Verständlichkeit für neue Spieler, Balancing,
  Handybedienung und alle drei Epochen gleich gründlich.
- Behebe die Funde und prüfe erneut.

FESTE REGELN
- Kein Build-Schritt, läuft auf GitHub Pages, Handy und Desktop, Texte auf Deutsch.
- Zahlen in config.js, Spiellogik in src/core ohne DOM, Zufall nur über rng.js.
- Alles erfunden: keine realen Religionen oder religiösen Zeichen.
- Nur selbst erzeugte Inhalte oder solche mit klar freier Lizenz.
- Alte Spielstände laden weiter oder werden mit freundlichem Hinweis beendet, nie mit
  einem Absturz. Reliquien und Segen bleiben erhalten.

FERTIG, WENN
- der neue Stil überall umgesetzt ist und nichts vom alten übrig ist,
- die Mindestmengen aus Phase 3 erreicht sind und alles eine eigene Funktion hat,
- mindestens 60 Details aus DETAILS.md im Spiel sind und Vorher-Nachher-Bilder
  derselben Karte in allen drei Epochen und Zoomstufen den Unterschied klar zeigen,
- Tests und alle Szenarien NACH der letzten Änderung fehlerfrei gelaufen sind,
- der gedrosselte Testbrowser auch bei Nacht mindestens 45 Bilder pro Sekunde schafft,
- ein aktiver Bot auf Normal in 25 bis 40 Minuten gewinnt und Rivalen echte Siegchancen
  haben, gemessen mit mehreren Seeds in allen Epochen,
- gallery.html und alle Dokumente aktuell sind,
- das Spiel veröffentlicht und die Live-Seite geprüft ist, falls ich das in Phase 0
  erlaubt habe. Sonst bleibt es auf dem Branch.

Erreichst du einen Punkt trotz ernsthafter Versuche nicht, sag das ehrlich mit
Messwert und Grund, statt ihn als erledigt zu melden.

ABSCHLUSS
Kurzer Bericht: gewählter Stil und warum, neue Regeln und Inhalte, die besten Details,
Messwerte vorher und nachher, was offen oder ungeprüft ist, und wie ich zum alten
Stand zurückkomme.

SKILLS
Nutze diese Skills an den genannten Stellen, falls sie in deiner Sitzung vorhanden sind.
Fehlt einer, mach die Arbeit ohne ihn und frag nicht nach.
- fewer-permission-prompts (Phase 0): findet in früheren Sitzungen häufige Befehle,
  die nur lesen, und schlägt Erlaubnis-Regeln vor.
- update-config (Phase 0): trägt die von mir bestätigten Regeln in
  .claude/settings.json ein. Nur bestätigte Regeln, keine zusätzlichen.
- deep-research (Phase 3): für die Recherche, was Spieler solcher Spiele mögen und
  was sie nervt. Halte das Ergebnis kurz, es soll Entscheidungen liefern.
- run (ab Phase 2): startet das Spiel und prüft Änderungen im echten Browser.
- code-review mit Stufe high (nach Phase 4, nach Phase 5 und in jeder Runde von
  Phase 6): sucht Fehler in den Änderungen. Behebe bestätigte Funde.
- simplify (einmal am Ende von Phase 5): räumt doppelten und umständlichen Code auf.
  Danach alle Tests erneut ausführen.
Nutze keine weiteren Skills nur, weil es sie gibt.
~~~~

## 2. Phase 0: Fragen und Antworten (23.12.2026)

Nachricht an den Nutzer:

~~~~text
Ich habe Dokumente und Code gelesen und bis auf die Prüfungen noch nichts gemacht: Am Spiel und an den Einstellungen ist nichts geändert. Technisch klappt schon alles, was ich ausprobiert habe: Push als Probelauf, Testbrowser, npm und Websuche. Subagents liefen am 20.12., die genauen Modelle prüfe ich nach deiner Antwort.

## Was ich von dir brauche

| # | Freigabe | Warum | Mein Vorschlag |
|---|---|---|---|
| 1 | Lokal arbeiten: Tag `vor-dem-umbau`, Branch `grosser-umbau`, Commits | Der alte Stand bleibt jederzeit erreichbar | Ja |
| 2 | Branch und Tag während der Arbeit zu GitHub pushen | Sicherung. Das Repo ist öffentlich, Zwischenstände sind also sichtbar | Ja |
| 3 | Am Ende in `main` übernehmen und live stellen, ohne dich noch mal zu fragen | Ersetzt das jetzige Spiel | Ja, aber nur wenn Tests und Szenarien fehlerfrei sind. Verfehlt nur ein Messwert sein Ziel, gehe ich trotzdem live und sage es dir |
| 4 | Bis zu zwei Schriften herunterladen und ins Repo legen (Google Fonts auf GitHub, freie Lizenz OFL, zusammen höchstens 400 KB) | Sonst sieht die Schrift auf jedem Gerät anders aus | Ja. Bei Nein nehme ich Systemschriften und selbst gezeichnete Titel |
| 5 | Dein Claude-Kontingent dafür ausschöpfen | Siehe unten | Ja |
| 6 | Die Regeln unten eintragen | Weniger Nachfragen | Ja |

**Zum Kontingent:** [Angaben zu Tarif und Verbrauch gekürzt] Der Umbau wird sehr wahrscheinlich mehrmals ans Limit stoßen. Kosten entstehen keine, weil die Zusatznutzung aus ist. Bleibt die Arbeit am Limit stehen, schreib danach einfach „weiter“.

## Regeln für `.claude/settings.json`

```json
{
  "permissions": {
    "allow": [
      "Bash(npm test)",
      "Bash(node --test tests/*)",
      "Bash(node tools/*)",
      "Bash(git add *)",
      "Bash(git commit *)",
      "Bash(git tag *)",
      "Bash(git switch *)",
      "Bash(git merge *)",
      "Bash(git push origin grosser-umbau)",
      "Bash(git push origin vor-dem-umbau)",
      "Bash(git push origin main)",
      "Bash(curl -s https://aron-dev123.github.io/cult-ascension/*)",
      "WebSearch",
      "Skill(anthropic-skills:deep-research)",
      "Skill(run)",
      "Skill(code-review)",
      "Skill(simplify)"
    ]
  }
}
```

- **Weitreichendste Regel:** `node tools/*` startet alle Skripte im Ordner `tools`, auch solche, die ich dort neu schreibe.
- **Lesebefehle:** Die häufigen aus deinen früheren Sitzungen (`grep`, `ls`, `git status` und so weiter) brauchen keine Regel.
- **Wo sie gelten:** Diese Sitzung wurde im Ordner `<anderes Repo>` gestartet. Soweit ich es erkennen kann, wirken die neuen Regeln deshalb erst in Sitzungen, die du in `cult-ascension` startest. Hier kann also trotzdem mal eine Nachfrage kommen.
- **Nicht öffentlich:** Die Datei kommt nicht ins GitHub-Repo.

## Was ich ohne Rückfrage so mache

Sag nur Bescheid, wenn dich etwas davon stört:
- **Alte Spielstände:** Weil sich die Regeln stark ändern, enden laufende Partien mit einem freundlichen Hinweis und werden in Reliquien umgerechnet. Reliquien und Segen bleiben.
- **Ton im Spiel:** leicht ironisch, ohne Blut und Grausamkeit.
- **Klang:** Ich prüfe ihn nur rechnerisch und spiele nichts ab. Wie er wirklich klingt, musst du am Ende selbst beurteilen.
- **Subagents:** bis zu vier gleichzeitig, statt wie bisher zwei. Ich kann nur „Opus“ oder „Sonnet“ wählen, nicht die Versionsnummer. Läuft dort etwas anderes als 5.6, sage ich es dir.

Inhaltliche Fragen habe ich sonst keine, Stil und Regeln entscheide ich wie gewünscht selbst.

Gibst du mir alle sechs Punkte so frei: lokal arbeiten, Branch und Tag `vor-dem-umbau` zu GitHub pushen, am Ende in `main` übernehmen und live stellen, bis zu zwei freie Schriften herunterladen, das Kontingent ausschöpfen und die 17 Regeln in die `.claude/settings.json` von `cult-ascension` eintragen? Antworte mit „Alles ja“, „Ja, ohne Live-Gang“ oder nenne die Nummern, die du anders willst.
~~~~

Antwort des Nutzers: **„Alles ja"**

Nachtrag: Die 17 Regeln sind lokal eingetragen. Die Datei `.claude/settings.json` liegt nicht im Git,
auf einem neuen Rechner muss der Nutzer sie neu bestätigen. Die Subagents liefen im Modelltest wie gewünscht.

## 3. Ergänzung: feste Übergabe (26.12.2026, gilt ab sofort)

~~~~text
Mach normal weiter, aber ab sofort mit einer festen Übergabe. Ich will jederzeit mit
einem zweiten Claude-Account weitermachen können, der nur das Repo kennt und nichts
von diesem Chat weiß.

EINMALIG, JETZT SOFORT
- Speichere meinen vollständigen Auftrag mit allen späteren Ergänzungen und deinen
  Antworten aus Phase 0 in AUFTRAG.md.
- Lege UEBERGABE.md mit dem aktuellen Stand an.
- Lass einen frischen Subagent nur das Repo lesen und sagen, was er als Nächstes tun
  würde. Stimmt das nicht oder fehlt ihm etwas, verbessere die Dateien.

NACH JEDER PHASE UND JEDEM GRÖSSEREN SCHRITT
Beauftrage einen Subagent (Sonnet 5.6), UEBERGABE.md neu zu schreiben. Er prüft den
Stand an Code, Git-Verlauf und Testergebnissen. Gib ihm dazu alles mit, was nur du
weißt. Prüfe die Datei selbst, bevor du sie committest.

INHALT VON UEBERGABE.md, höchstens 2 Seiten, immer der aktuelle Stand
1. Datum, Branch, letzter inhaltlicher Commit, aktuelle Phase
2. Der genaue nächste Schritt, mit Dateien und Befehlen
3. Fertig und geprüft
4. Halb fertig: was funktioniert, was fehlt, in welchen Dateien
5. Offene Aufgaben laufender Subagents, so beschrieben, dass man sie neu starten kann
6. Gewählter Stil und wichtige Entscheidungen, kurz, mit Verweis auf STYLE.md,
   PLAN.md, DETAILS.md und DECISIONS.md
7. Letzte Testergebnisse und Messwerte, bekannte Fehler, was schon erfolglos
   versucht wurde
8. Nötige Einrichtung und Berechtigungen auf einem neuen Account

SICHERN
- Nach jeder Übergabe alles committen und den Arbeitsbranch pushen, Unfertiges als
  "WIP" markiert. Nicht auf den Branch pushen, der die Live-Seite veröffentlicht.
- Das Limit kann ohne Warnung enden. Halte die Übergabe deshalb auch vor langen
  Schritten und vor dem Start mehrerer Subagents aktuell.
- Das Repo ist öffentlich: keine Passwörter, Tokens, E-Mail-Adressen oder privaten
  Pfade in diese Dateien.

Ist das Pushen noch nicht erlaubt, frag mich jetzt einmal danach. Sag mir kurz
Bescheid, wenn die erste Übergabe gepusht ist und wie der Branch heißt, und arbeite
dann ohne Pause weiter.
~~~~

Zum Pushen: Es war schon in Phase 0 erlaubt (Punkt 2), deshalb wurde nicht noch einmal gefragt.

## 4. Weitere Nachrichten während des Umbaus

- 23.12.2026: „mache weiter" (nach einem erreichten Nutzungslimit).
- 23.12.2026, **erledigt und aufgehoben**:

~~~~text
Bitte pausieren. Starte keine neuen Subagents und beginne keinen neuen Schritt.
Lass laufende Subagents ihren aktuellen Schritt kurz abschließen. Wer länger braucht,
soll abbrechen und melden, was fertig ist und was fehlt.
Führe dann die Ergebnisse zusammen und committe alles auf dem Branch, Unfertiges klar
als "WIP" markiert. Nichts veröffentlichen.
Schreibe in STATUS.md: aktuelle Phase, was fertig ist, was halb fertig ist, was die
Subagents noch offen haben und den genauen nächsten Schritt.
Sag mir Bescheid, wenn alles gesichert ist, und warte dann.
~~~~

- 26.12.2026, abends, **ausgeführt und am 30.12. aufgehoben („Mach weiter")**:

~~~~text
Bitte pausieren. Starte keine neuen Subagents und keinen neuen Schritt. Lass laufende
Subagents kurz abschließen, wer länger braucht, bricht ab und meldet seinen Stand.
Aktualisiere dann UEBERGABE.md, committe alles (Unfertiges als "WIP") und pushe den
Arbeitsbranch. Nichts veröffentlichen. Sag mir, wenn alles gesichert ist, nenn mir den
Branch und warte dann.
~~~~

- 30.12.2026, **gilt ab sofort dauerhaft**, Antwort auf die Frage, was bei einem Abbruch am Limit mitten in einem Schritt passiert:

~~~~text
Dann können wir das so machen, dass du dann die Arbeit, also das, was noch zu tun ist,
noch in kleinere Schritte unterteilst und die auch so in der Übergabe drinstehen und dann
eben nach jedem kleineren Schritt schreibst du eben die Zahl rein oder was weiß ich,
irgendwas, damit der neue Chat, den ich dann nutzen würde, falls du gegen das Limit läufst,
weiß, wo er weitermachen soll. Und das würde ich dir auch entsprechend dann sagen, wenn du
gegen das Limit gelaufen bist und ich wieder Limit habe, dass dann eben der neue Chat wieder
das Gleiche machen. Das heißt, das soll auch drinstehen in der Übergabe, dass das unser
Vorgehen ist. Das heißt, dass jeder dann weiß, okay, wenn er gegen das Limit gelaufen ist,
der nächste Punkt, der Punkt, den er aktuell gemacht hat, ist vermutlich schon gemacht. Und
eben dann ein anderer Status von dem neuen Chat. Also man soll dann immer bei dem letzten
Punkt, der drin steht, dann eben weitermachen und der wurde eben dann noch gar nicht gemacht,
sozusagen. Verstehst du, was ich meine?
~~~~

Umgesetzt als Abschnitt „So arbeiten wir" und Schrittliste in UEBERGABE.md. Weil der Schritt in Arbeit beim Abbruch gar nicht, halb oder ganz
gemacht sein kann, trägt er 🔨 und wird vom nächsten Chat zuerst geprüft. Die Grenze von zwei Seiten gilt seitdem nur noch für den Rest der Datei,
nicht für Vorgehen und Schrittliste.
- 30.12.2026, **gilt ab sofort**, hebt die Grenze von vier Subagents auf:

~~~~text
teile mal die Arbeit auf, dass es schneller geht. Spawne ruhig mehr Subagenten, bis das
Limit voll ist. Einfach, dass die Arbeit schneller geht.
~~~~
- 30.12.2026, etwas später: „Okay, Limit ist fast voll, mach mal bitte Pause und update den Stand."


## 5. Ältere Aufträge (Vorgeschichte, soweit nicht überholt)

### 5.1 Ursprünglicher Spielauftrag (20.12.2026)

~~~~text
Du bist mein Spieleentwickler und Game Designer. Du baust ein komplettes Browserspiel als neues GitHub-Repo (privates repo). Du hast Zugriff auf mein GitHub-Konto und darfst Repos anlegen. Arbeite nach der Freigabe-Runde lange selbstständig und frag mich nicht bei jeder Kleinigkeit.

SCHRITT 0: FREIGABEN (einmalig, in EINER Nachricht)
Bevor du irgendetwas baust, stelle mir alle Fragen zu Berechtigungen und Rahmenbedingungen gebündelt. Schlage jeweils einen Standard vor, damit ich nur "ja" sagen muss. Mindestens:
- Repo anlegen (Vorschlag: Name "cult-ascension", privat oder öffentlich?)
- Direkt auf main committen und pushen, oder Branches?
- GitHub Pages aktivieren, damit ich es per Handy spielen kann
- Pakete installieren (npm/pip), lokalen Dev-Server starten, Headless-Browser (z. B. Playwright) für Tests nutzen
- Dateien in diesem Repo löschen oder umbauen, wenn nötig
- Externe Assets: Standard ist keine. Alles per Code zeichnen, Sounds per Web Audio
- Subagenten einsetzen wie unten beschrieben (Vorschlag: ja)
- Wie weit darf ich dich ohne Rückfrage arbeiten lassen (Vorschlag: bis zum Meilenstein 5, dann kurzer Status)
Danach fragst du mich nichts mehr, außer es geht um etwas, das sich nicht rückgängig machen lässt. Triff Entscheidungen selbst und halte sie in DECISIONS.md fest.

SPIELIDEE
Du bist ein Kultführer und sammelst Anhänger, die dich anbeten. Ziel: vom unbekannten Prediger über den Halbgott zum Gott aufsteigen. Ansicht: Vogelperspektive (Top-down) auf eine Spielwelt.

Kernmechaniken (von mir vorgegeben):
1. Anhänger finden: Auf der Karte gibt es Siedlungen und Einzelpersonen. Du gewinnst sie durch Predigten, Wunder und Bauwerke.
2. Bauen: Tempel und Statuen bringen mehr Anhänger und Einfluss. Die Wirkung hängt von Ort und Ausstattung ab.
3. Epochen wählbar am Spielstart: Stammeszeit, Mittelalter, Neuzeit. Jede Epoche hat andere Gebäude, Aussehen, Gegner und Wunder.
4. Aufstieg: Genug Anhänger schalten Stufen frei (Prophet → Halbgott → Gott). Höhere Stufen bringen Fähigkeiten, die du vor den Anhängern zeigst. Das steigert Anbetung und zieht neue Anhänger an.
5. Macht wächst mit der Zahl der Anhänger.
6. Konkurrierende Kulte (KI-gesteuert) mit eigenen Anführern, Persönlichkeiten und Strategien.
7. Duelle: Du kannst gegen andere Götter kämpfen. Besiegst und tötest du einen, übernimmst du fast alle seine Anhänger (ein paar Überläufer bleiben weg). Du riskierst dabei deinen eigenen Tod. Definiere, was dein Tod bedeutet und was erhalten bleibt.

Weiterentwickeln: Arbeite das Konzept selbst aus und werde kreativ, ohne den Kern zu verändern. Ideen zum Prüfen und Auswählen: Glaube und Zweifel der Anhänger, Ketzerei und Spaltungen, Opfergaben als Ressource, Naturkatastrophen oder Seuchen als Chancen, Missionare, Diplomatie und Bündnisse mit anderen Kulten, Verrat, epochenspezifische Wunder, Zufallsereignisse, wiederspielbare Karten, Meta-Fortschritt zwischen Durchläufen, Schwierigkeitsgrade. Alles ist fiktiv. Keine realen Religionen, Glaubensrichtungen oder Gottheiten verwenden oder verspotten. Erfinde eigene Kulte und Götter.

TECHNIK
- Statische Web-App, läuft auf GitHub Pages, ohne Backend
- Vanilla JavaScript und Canvas 2D (kein schweres Framework). Falls du ein Build-Tool wie Vite für sinnvoll hältst, begründe es kurz in DECISIONS.md
- Handy zuerst: Touch-Steuerung (Tippen, Ziehen, Pinch-Zoom), große Buttons, kein ungewolltes Scrollen oder Zoomen. Desktop mit Maus und Tastatur ebenfalls
- Spielstand in localStorage mit try/catch
- Sprache der Oberfläche: Deutsch
- Spiellogik getrennt von Darstellung, damit man sie testen kann
- Saubere Struktur, kurze Kommentare, kein toter Code
- Leistung: flüssig auf einem normalen Smartphone, auch mit vielen Anhängern (zeichne Massen vereinfacht oder als Gruppen)
- Look: eigener, stimmiger Stil pro Epoche statt Standardoptik. Gutes Feedback bei Aktionen: Partikel, Animationen, Sound über Web Audio

SUBAGENTEN UND LIMIT
Ich habe ein begrenztes Nutzungslimit (Claude Pro). Ziel ist hohe Qualität, ohne das Limit ständig auszureizen. Subagenten starten ohne Vorwissen und kosten zusätzlich Limit. Setze sie nur ein, wenn sie echten Mehrwert bringen.

Modellwahl:
- Du selbst (Hauptagent): Claude Sonnet 5.5. Das ist dein Standard für Planung, Implementierung und Integration.
- Claude Opus 5.5: nur für die Konzept- und Architekturphase (PLAN.md), die Balancing-Prüfung nach M5 und eine einzige Abschlussprüfung am Ende. Sonst nicht.
- Claude Haiku 5.5: für mechanische, klar umrissene Aufgaben: Dateien durchsuchen, Tests und Screenshot-Läufe ausführen und zusammenfassen, Konsolenfehler sammeln, Boilerplate, Daten- und Textlisten (z. B. Namen, Ereignistexte), Formatierung.
- Keine noch größeren Modelle, auch wenn verfügbar.
- Wenn du das Modell pro Subagent nicht wählen kannst und sie dein Modell erben, setze sie noch sparsamer ein.

Einsatzregeln:
1. Gib jedem Subagenten einen präzisen Auftrag mit Ziel, betroffenen Dateien, Abnahmekriterien und gewünschtem Ausgabeformat. Verlange eine kurze Antwort (max. 15 Zeilen). Lange Ausgaben gehören in Dateien.
2. Parallel nur, wenn die Aufgaben wirklich unabhängig sind (z. B. Epochen-Grafiken, Sound, KI-Logik in getrennten Dateien). Maximal 2 gleichzeitig. Im Zweifel nacheinander.
3. Unabhängige Prüfung (frischer Blick): ein Reviewer-Subagent pro Meilenstein, nicht pro Commit. Er prüft gegen die Spielregeln und Abnahmekriterien aus PLAN.md und meldet Fehler. Das Beheben machst du selbst.
4. Kleine oder eng verzahnte Aufgaben machst du selbst. Kein Subagent für alles, was du in wenigen Schritten erledigst.
5. Keine verschachtelten Subagenten.
6. Führe in STATUS.md eine kurze Zeile pro Subagenten-Einsatz (wofür, welches Modell). So sehe ich, wohin das Limit geht.
7. Wenn eine Meldung kommt, dass das Limit knapp wird, oder du spürst, dass es eng wird: keine neuen Subagenten mehr starten, laufende Arbeit committen und pushen, STATUS.md aktualisieren.

ARBEITSWEISE
1. Lege zuerst PLAN.md an: Spielkonzept, Mechaniken mit Zahlen und Balancing-Ansatz, Architektur, Meilensteine mit Abnahmekriterien.
2. Baue in Meilensteinen, jeder ist lauffähig und committet:
   M1: Karte, Kamera, Anhänger-Grundmechanik (eine Epoche)
   M2: Bauen von Tempeln und Statuen, Wirkung auf Anhänger
   M3: Aufstieg und Wunder/Fähigkeiten
   M4: Rivalisierende Kulte mit KI
   M5: Duelle, Übernahme der Anhänger, Tod und Folgen
   M6: Alle drei Epochen, Menü, Epochenwahl, Speichern
   M7: Balancing, Politur, Sound, Tutorial, Handy-Feinschliff
3. Teste selbst, mechanisch und günstig: Starte das Spiel in einem Headless-Browser (Mobil-Viewport 390x844 und Desktop), prüfe die Konsole auf Fehler, mache Screenshots und schau sie dir an. Behebe Fehler, bevor du weitermachst. Teste die Spiellogik, soweit sinnvoll, mit kleinen automatischen Tests. Die unabhängige inhaltliche Prüfung läuft über den Reviewer-Subagenten (siehe oben), einmal pro Meilenstein.
4. Committe nach jedem Meilenstein mit sinnvoller Nachricht. Pushe regelmäßig, damit nichts verloren geht.
5. Führe STATUS.md: was fertig ist, was als Nächstes kommt, bekannte Probleme. Wenn das Limit knapp wird, committe, pushe und schreibe genau, wo es weitergeht.
6. Aktiviere GitHub Pages, sobald M1 läuft, und gib mir den Link zum Spielen.

REGELN FÜR DICH
- Ehrlich berichten: Was nicht funktioniert, sagst du. Nichts als fertig melden, was du nicht getestet hast.
- Nichts erfinden: Wenn du bei Technik oder Rechten etwas nicht weißt, prüfe es oder sag es.
- Am Ende jedes Abschnitts eine kurze Zusammenfassung (max. 5 Zeilen) mit dem Link zur aktuellen Version.


Starte jetzt mit Schritt 0.
~~~~

Vorschläge aus Schritt 0:

~~~~text
Ich habe vorab geprüft, was auf deinem Rechner und bei GitHub da ist. Daraus ergeben sich zwei Punkte, die du wissen solltest, bevor du freigibst:

- **GitHub Pages und privates Repo:** Bei kostenlosem GitHub läuft Pages nur mit öffentlichen Repos. Welchen Tarif du hast, konnte ich nicht auslesen; dein Repo `<anderes Repo>` ist öffentlich und hat Pages.
- **Modell:** Diese Sitzung läuft gerade auf Opus 5.5, nicht auf Sonnet 5.5. Mein eigenes Modell kann ich nicht selbst umstellen. Das Modell für jeden Subagenten kann ich dagegen einzeln wählen (Haiku, Sonnet oder Opus).

**Meine Vorschläge – ein „ja“ reicht für alle:**

1. **Repo:** neues Repo `Aron-dev123/cult-ascension`, **öffentlich**, damit Pages sicher läuft. Wenn du ein privates willst, versuche ich Pages trotzdem. Klappt das nicht, sage ich es dir und frage nach einer Alternative.
2. **Ordner:** `<lokaler Pfad>`. Der liegt außerhalb dieser Sitzung, darum fragt die App beim Anlegen einmal nach dem Zugriff.
3. **Commits:** direkt auf `main`, ein Commit pro Meilenstein, dazwischen kleine Zwischen-Commits. Gepusht wird regelmäßig.
4. **GitHub Pages:** einschalten, sobald M1 läuft. Danach schicke ich dir den Link.
5. **Werkzeuge:** Playwright als npm-Paket im Projekt installieren. Dazu kommt ein Chromium-Download von etwa 150 MB. Damit teste ich headless im Handy-Format 390×844 und am Desktop. Der lokale Dev-Server läuft mit `python -m http.server`.
6. **Build-Tool:** keins. Ich nutze reine JavaScript-Module, die direkt auf Pages laufen, und begründe das in DECISIONS.md.
7. **Löschen und Umbauen:** im neuen Repo frei, ohne Rückfrage. Dein Repo `<anderes Repo>` fasse ich nicht an.
8. **Externe Assets:** keine. Alles wird per Code gezeichnet, Sounds kommen aus Web Audio. Ich höre sie mir nie selbst an, sondern prüfe Audio nur still.
9. **Subagenten:** ja, nach deinen Regeln. Opus nur für PLAN.md, die Balancing-Prüfung nach M5 und die Abschlussprüfung. Haiku für mechanische Arbeit. Ein Reviewer pro Meilenstein, höchstens 2 gleichzeitig. Jeder Einsatz bekommt eine Zeile in STATUS.md.
10. **Wie weit ohne Rückfrage:** bis einschließlich M5, dann ein kurzer Status. Fragen würde ich vorher nur bei Dingen, die sich nicht rückgängig machen lassen, zum Beispiel wenn ein Repo gelöscht oder öffentlich gemacht werden soll.
11. **Nutzungslimit:** Wenn es knapp wird, committe und pushe ich und schreibe in STATUS.md genau, wo es weitergeht.

Wenn du etwas anders willst, nenn einfach die Nummer, zum Beispiel „1: privat“.
~~~~

Antwort des Nutzers: **„Alles ja"**

### 5.2 Grafik-Überarbeitung (20.12.2026, durch den großen Umbau ersetzt)

~~~~text
Überarbeite die Grafik des Spiels. Aktuell wirkt sie generisch.
1. Lege zuerst STYLE.md an: eigene Art Direction, pro Epoche feste Palette (5–8 Farben), Formensprache, Lichtstimmung, Outline-Regel. Schlage mir vorab 3 Stilrichtungen mit je einem kurzen Beispiel-Screenshot vor, ich wähle eine.
2. Baue eine Galerie-Seite (gallery.html), die alle Gebäude, Figuren, Wunder-Effekte und die Karte je Epoche nebeneinander zeigt.
3. Überarbeite in dieser Reihenfolge: Gebäude (Tempel, Statuen), Figuren/Anhängergruppen, Karte/Terrain, Effekte und Licht (Glow bei Wundern, Nebel, Tag-Nacht).
4. Prüfe jede Kategorie per Screenshot (Handy-Viewport) gegen STYLE.md. Ein Reviewer-Subagent (Haiku oder Sonnet) prüft nur die Stilkonsistenz.
5. Alles per Code, keine externen Bilddateien. Leistung auf dem Handy muss flüssig bleiben.
Committe pro Kategorie.
~~~~

Antwort des Nutzers auf die drei Stilvorschläge: **„A Woodcut"** (Holzschnitt; heute der alte Stand am Tag `vor-dem-umbau`).
