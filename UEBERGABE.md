# Übergabe

Für jemanden, der nur dieses Repo kennt. Reihenfolge zum Lesen: diese Datei, [AUFTRAG.md](AUFTRAG.md) (Abschnitt 0, dann 1), danach nach Bedarf
PLAN, STYLE, DETAILS, DECISIONS. Diese Datei zeigt immer nur den **aktuellen** Stand; Verlauf und Subagent-Liste stehen in [STATUS.md](STATUS.md).

## 1. Wo wir stehen
- **Datum:** 26.12.2026 · **Branch:** `grosser-umbau` (nie auf `main` pushen, das ist die Live-Seite)
- **Letzter inhaltlicher Commit:** `33cd6d9` „WIP Umbau Phase 4: neue Grafik zusammengeführt"
- **Phase 4 von 6**, halb fertig: Logik, Grafik, Oberfläche und Klang sind gebaut und zusammengeführt, aber nicht abgenommen.
- Phasen 0, 1, 2 fertig. Phase 3: Regeln gebaut, Balancing offen. Phase 5: nur Liste und Geschichten-Logik. Phase 6 und Live-Gang offen.

## 2. Genauer nächster Schritt
1. **Grafik anschließen** in `src/render/renderer.js` (Zeichner sind fertig, werden aber nicht oder alt aufgerufen):
   `drawBuildingLive(…, t, night)` und `buildingSig(state, b)` aus `structures.js`, letzteres in `watch`, damit Bauten sich bei Ausbau und Schaden neu zeichnen;
   `drawDisciple` je Jünger (Jünger sind sonst unsichtbar); `drawRuin` in `scars.js`; `{ lazy: true }` für aufgeschobenes Backen;
   `useClock` aus `view.js` mit `src/core/clock.js`. Dazu Bauten nachts wärmer (jetzt zu grau), Lichtkegel nachts weniger weiß,
   `STUFF`-Farben aus `works.js` nach `palette.js`.
2. **Ansehen:** `EPOCH=stamm node tools/shots.mjs proto mobil` (ebenso `mittel`, `neu`), Bilder in `shots/`.
3. **Leistung messen, ohne dass etwas anderes läuft:** `EPOCH=stamm node tools/shots.mjs fps mobil`, je Epoche. Ziel ≥ 45 FPS, auch nachts.
4. Danach die drei Aufgaben aus Abschnitt 5 parallel vergeben, dann `code-review` (Stufe high), dann Phase 5.

## 3. Fertig und geprüft
- **Logik `src/core`** (ohne DOM): Lehren, Gebote, Weihe und Pilgernetz, Jünger, Erhebung als Finale (auch für Rivalen), Epochenregeln, 8 Gebäude und der Thron,
  8 Wunder, 18 Ereignisse, 7 Persönlichkeiten, 14 Segen, Prüfungen, Omen, Spielstand v2. Geprüft mit 158 Tests.
- **Dokumente:** PLAN.md (Regeln, Datenvertrag Abschnitt 4), STYLE.md, DETAILS.md, `docs/RECHERCHE.md`; zwei freie Schriften in `fonts/`.
- **Werkzeuge:** `tools/bot.mjs` (Balancing), `tools/all.mjs` (Szenarien parallel), `tools/shots.mjs` (ein Szenario), `tools/sheet.mjs` (Kontaktbogen).

## 4. Halb fertig
| Teil | Funktioniert | Fehlt | Dateien |
|---|---|---|---|
| Grafik | Karte, Gebiete, Straßen, Bauten, Anführer, Menschen, Nacht | Abschnitt 2; Finsternis und neue Effekte nie im Bild geprüft | `src/render/` |
| Oberfläche | Startet; Kopfzeile, Ortskarte, Bauen, Wunder, Gebotskarte bei 375×812 angesehen | siehe 5A | `src/ui/`, `src/game/`, `src/main.js`, `style.css` |
| Balancing | KI nutzt alle Systeme, Bot misst | siehe 5B | `src/core/ai*`, `src/core/data/personalities.js`, `config.js` |
| Geschichten | Logik und Texte für Gerüchte, Ortsgeschichten, Überraschungen, Legende | siehe 5C | `src/core/{rumors,legend,surprises}.js`, `src/core/data/{stories,rumors}.js` |
| Klang | Musik, Umgebung, Effekte rechnerisch geprüft | Anbindung an die Oberfläche prüfen; niemand hat ihn gehört | `src/ui/{audio,music,ambience}.js` |
| Galerie | `objekte.html` (Musterbogen) | `gallery.html` ist defekt, neu bauen | `gallery.html` |

## 5. Offene Aufgaben zum Neustarten (zurzeit läuft kein Subagent)
Höchstens vier zugleich, nie zwei an derselben Datei, Modell Opus für Umsetzung, Sonnet für Tests. Jeder liest zuerst PLAN.md, STYLE.md und diese Datei.

**5A Oberfläche** (`src/ui`, `src/game`, `src/main.js`, `index.html`, `style.css`, `tools/scenarios`). Jeden Bildschirm ansehen und korrigieren:
Gründung, Segen, Prüfungen, Buch der Götter, Optionen, Sieg, Niederlage, Duell, Erhebungsband, Randfahnen, Jünger entsenden, Hinweis bei altem Spielstand,
Pause, Tastatur; Größen 375×667, 390×844, Querformat, Desktop. Tutorial fertigstellen. Rote Szenarien an neue Abläufe anpassen.
Neu: Szenarien `kult`, `juenger`, `entscheidung`, `erhebung`, `epochenregeln`, `altstand`, `einstellungen`. `tools/scenarios/_*.mjs` löschen.
Aus dem Auftrag: Duell-Hinweis nicht mehr klein schreiben, „Prophet ab …" gut lesbar, keine weiße Scrollleiste.
*Fertig, wenn* `node tools/all.mjs` komplett grün ist und alle Bildschirme angesehen sind.

**5B Balancing** (`src/core/ai*`, `src/core/data/personalities.js`, Zahlen in `config.js`, `tools/bot*`, `tests/ai.test.mjs`).
Lehre `waage` stärken, `weg` schwächen, Rivalen auf Normal bremsen (`think`, `riseFrom`), Tests für KI-Erhebung, Leicht und Schwer messen.
Messen: `node tools/bot.mjs stamm,mittel,neu 48 normal aktiv` (Seeds ab `--ab=`; fürs Ende frische Seeds nehmen).
*Fertig, wenn* der aktive Bot in jeder Epoche in 25–40 min (Median) gewinnt, Rivalen 15–35 % holen und die Lehren höchstens Faktor 1,4 auseinanderliegen.

**5C Geschichten anzeigen** (nach 5A, teilt sich Dateien): `rumor`, `say`, `epithet` in `src/game/fx.js`; `state.wonder` und `landmarkOf` als neues Modul
über `renderer.layers`; Legende bei Sieg und Niederlage; Texte `geweiht`, `entweiht`, `geheilt`, `zwietracht`, `rueckkehr` verdrahten.

**Danach:** Phase 5 (≥ 60 Einträge aus DETAILS.md, dann `simplify`, `code-review`), Phase 6 (≥ 2 Prüfrunden), Galerie, README,
Vorher-Nachher-Bilder, Übernahme in `main`, Live-Prüfung, Abschlussbericht (Inhalt siehe AUFTRAG.md, „ABSCHLUSS").

## 6. Stil und Entscheidungen
- **Stil „Leuchtkasten"** ([STYLE.md](STYLE.md)): Die Welt ist geschnittenes Papier, Glaube ist das Licht dahinter, jeder Kult stanzt sein Lochmuster.
  Gewählt aus vier Prototypen (Jury 73 von 90, nächster 64). Andere Stile nicht einmischen.
- Regeln und Zahlen: [PLAN.md](PLAN.md). Details: [DETAILS.md](DETAILS.md) (91 Einträge, noch keiner abgehakt). Begründungen: [DECISIONS.md](DECISIONS.md).
- Zeichnen: Ruhendes liegt in einem Standbild (`renderer.layers.still`, `invalidate`), Bewegtes nur im Sichtfeld. Schnittstellen im Kopf von `renderer.js`.
- Alte Partien enden mit Hinweis und werden zu Reliquien. Kein Build, Zufall nur über `rng.js`, Zahlen in `config.js`.

## 7. Messwerte, Fehler, Fehlversuche
- **Tests** (26.12., allein gelaufen): 158 von 158 grün. Unter Last scheitern einzelne `fuzz`-Läufe am Zeitlimit, dann allein wiederholen.
- **Szenarien** (23.12.): 8 von 20 Läufen grün (`basic`, `duel`, `epochs`, `rivals`). Rot: `menu`, `duelreload`, `tutorial` (alte Knopfnamen),
  `powers` (Gebotskarte liegt davor), `build` (Ausbau erst nach der Bauzeit), `longplay` (22–25 FPS unter Last, Ursache ungeklärt).
- **Leistung:** nach dem Zusammenführen nicht in Ruhe gemessen. Bester Stand davor: Tag 50, Nacht 55, Nacht weit 42, Kamera 38 FPS. Alter Stand: Nacht 27.
- **Balancing** (aktiver Bot, Normal, 144 Runden): Siege Stamm 60 %, Mittel 60 %, Neu 52 %, Median 28–30 min; Rivalen siegen in 41 %;
  Lehren von 21 % (`waage`) bis 79 % (`weg`); Profil passiv 0 von 18, normal 5 von 18.
- **Verworfen:** Stile Ton, Gewebe, Kultur (Nacht oder Fernsicht zu langsam, Besitz schlechter lesbar). FPS-Messung neben anderen Läufen ist wertlos.

## 8. Einrichtung auf einem neuen Account
1. Repo klonen, `git switch grosser-umbau`, `npm install`, `npx playwright install chromium`. Node 26 und Python 3 (für `npm run serve`) waren im Einsatz.
2. GitHub-Zugang mit Schreibrecht auf das Repo; der Nutzer meldet ihn selbst an.
3. `.claude/settings.json` ist nicht im Git. Die 17 freigegebenen Regeln stehen in AUFTRAG.md, Abschnitt 2; vor dem Eintragen den Nutzer bestätigen lassen.
4. Nur lokal und entbehrlich: `shots/` (Bilder) und `proto/` (alte Werkstatt). Die Vorher-Bilder für den Vergleich liegen verkleinert in `docs/vergleich/`;
   die passenden Nachher-Bilder macht `EPOCH=stamm|mittel|neu node tools/shots.mjs compare` (gleiche Karte, drei Zoomstufen).
5. Skills laut Auftrag: `run`, `code-review` (high), `simplify`. Fehlt einer, ohne ihn arbeiten.
6. **Ton nie abspielen.** Die Freigaben des Nutzers (AUFTRAG.md, Abschnitt 2) gelten für das Projekt weiter; Werkzeug-Nachfragen kann es trotzdem geben.
