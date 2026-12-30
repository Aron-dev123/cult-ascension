# Cult Ascension – Plan (Fassung 2, großer Umbau)

Browserspiel in der Draufsicht. Du gründest einen erfundenen Kult, prägst mit seinem Glauben das Land
und erhebst dich zum Gott, bevor es ein Rivale tut. Alles ist erfunden: Kulte, Götter, Zeichen.
Keine realen Religionen und keine realen religiösen Zeichen. Ton: leicht ironisch, ohne Blut und Grausamkeit.

Alle Zahlen stehen in `src/core/config.js`. Die Werte hier sind Startwerte; nach dem Balancing gilt `config.js`.

## 1. Spielbogen

**Kernschleife:** Laufen → predigen → Orte weihen → Orte zum Pilgernetz verbinden → bauen, Jünger entsenden,
Wunder wirken → aufsteigen → die Erhebung beginnen und verteidigen.

**Sieg:** Wer zuerst die **Erhebung** vollendet, wird Gott. Das kann auch ein Rivale sein.
**Niederlage:** ein Rivale vollendet seine Erhebung, der letzte Seelenfunke ist weg, oder nach Stufe Prophet ist kein Anhänger mehr übrig.
**Dauer:** 25 bis 40 Minuten auf Normal.

| Ressource | Entsteht durch | Wofür |
|---|---|---|
| Anhänger | Predigt, Wanderer, Tempel, Mundpropaganda, Wunder, Jünger, Duelle | Aufstieg, Einkommen, Macht |
| Glaube 0–100 je Ort und Kult | Predigt, Gebäude, Netz, Wunder | Einkommen, Macht, Weihe; niedrig = Abfall und Ketzerei |
| Opfergaben | Anhänger × Glaube, Tempel, Speicher | Bauen, Geschenke, Entscheidungen |
| Einfluss | Anhänger × Glaube, Statuen | Wunder, Pakte, Erhebung |

Stufen: Prediger → Prophet (40) → Halbgott (260) → Gott (nur durch Erhebung, keine Schwelle mehr).

## 2. Die fünf neuen Systeme

### 2.1 Lehre und Gebote (der eigene Kult)
Bei der **Kultgründung** wählst du Kultname, Gottesname, Anführername, Symbol (Form, Strahlen, Ring, Drehung), Farbe und **Lehre**.
Alles ist vorbelegt, „Los geht's" reicht. Die Lehre ändert Regeln:

| id | Lehre | Regel | Nachteil | Göttlicher Zug im Duell |
|---|---|---|---|---|
| `wurzel` | Lehre der Wurzel | Gebäude −20 % Kosten; geweihte Orte wehren Abwerbung zur Hälfte ab | Anführer 12 % langsamer | **Fels**: nächste Runde kein Schaden an dir |
| `glut` | Lehre der Glut | Predigten wirken ×1,1, stehlen doppelt von Rivalen und nehmen ihnen am Ort 8 Glauben (Schutz gegen Abwerbung hilft auch dagegen); Zorn −30 % Kosten | Glaube sinkt 15 % schneller | **Flamme**: Schlag mit doppeltem Schaden |
| `weg` | Lehre des Weges | Anführer 20 % schneller; jeder zweite bekehrte Wanderer bringt einen Begleiter mit; Netz reicht über einen ungeweihten Ort hinweg | Tempel bekehren 60 % langsamer | **Ausweichen**: diese Runde trifft nichts, du siehst den nächsten Zug |
| `fest` | Lehre des Festes | Aktion **Fest** am Ort (25 Opfergaben): Glaube +25, Ermüdung weg, 60 s vierfache Mundpropaganda | Opfergaben-Einkommen −5 % | **Rausch**: Gleichstand zählt diese Runde als Sieg |
| `schleier` | Lehre des Schleiers | Rivalen sehen deine Zahlen nicht und werben nur ab, wenn dein Glaube dort unter 65 liegt | Mundpropaganda halbiert | **Trugbild**: Gegner spielt zufällig, dein Hinweis ist diese Runde wahr |
| `waage` | Lehre der Waage | Pakte kosten die Hälfte, bringen beiden 0,5 Opfergaben/s und gelten doppelt so lange; Paktpartner treten dem Bund gegen deine Erhebung erst bei, wenn der Pakt abläuft; bei Entscheidungen eine zusätzliche dritte Möglichkeit | Predigten stehlen nur halb | **Ausgleich**: beide Lebenspunkte werden gemittelt |

Am Anfang sind Wurzel, Glut und Weg frei. Fest, Schleier und Waage schaltet man durch Prüfungen frei (2.6).

**Gebote:** Beim Aufstieg zum Propheten und zum Halbgott wählst du eines von drei zufälligen Geboten. Sie gelten bis zum Ende der Runde.

| id | Gebot | Wirkung |
|---|---|---|
| `teilen` | Du sollst teilen | Mundpropaganda ×1,6; Opfergaben −10 % |
| `wachen` | Du sollst wachen | Gebäude in Orten mit Glaube ≥ 60 überstehen jeden ersten Zorn |
| `wandern` | Du sollst wandern | alle 40 s bricht aus dem Herzort ein bekehrter Pilger in den nächsten fremden Ort auf |
| `schweigen` | Du sollst schweigen | Rivalen werben dir halb so viel ab; eigene Predigt −18 % |
| `bauen` | Du sollst bauen | Ausbau −35 % Kosten; Bauzeit halbiert |
| `fuerchten` | Du sollst fürchten | Zorn, Zwietracht und Wegbruch −35 % Kosten; jeder Einsatz kostet dich überall 4 Glaube |
| `erinnern` | Du sollst erinnern | beim Tod verlierst du nur halb so viel; Ruinen wirken wie ein halbes Gebäude weiter |
| `zweifeln` | Du sollst zweifeln | Abtrünnige aus deinen Reihen beginnen mit einem Pakt mit dir; Glaube unter 32 löst erst nach doppelter Zeit Ketzerei aus |
| `zaehlen` | Du sollst zählen | die Erhebung braucht 12 % weniger Anhänger |
| `heilen` | Du sollst heilen | Seuchen in deinen Orten dauern halb so lange und bringen beim Ende +8 % Ungebundene |

KI-Kulte haben ebenfalls Lehre und Gebote, passend zur Persönlichkeit.

### 2.2 Weihe und Pilgernetz (Raum statt Zahlen)
- Ein Ort ist **geweiht**, wenn ein Kult dort 20 s lang ≥ 50 % der Bewohner und Glaube ≥ 45 hat. Er verliert die Weihe unter 40 % oder Glaube < 30.
- Jeder Kult hat einen **Herzort** (Start: Startort). Du kannst ihn verlegen (geweihter Ort, 60 s Abklingzeit). Bei der KI ist es der größte geweihte Ort.
- Straßen verbinden Orte. Geweihte Orte, die über unbeschädigte Straßen und eigene geweihte Orte mit dem Herzort verbunden sind, bilden das **Pilgernetz**: Glaubensziel +8, Opfergaben ×1,25, sichtbarer Pilgerverkehr.
- Folge: Es zählt, *welche* Orte du nimmst. Ein gebrochener Weg oder ein verlorener Knoten trennt ganze Äste ab.
- Alle Orte sind über Straßen erreichbar; wo Wasser dazwischenliegt, steht eine Brücke.

### 2.3 Jünger (Hilfe statt Pflichtarbeit)
Plätze: Prophet 1, Halbgott 2, je Schule +1 (höchstens 4). Wird ein Platz frei, bieten sich drei Kandidaten an (Entscheidung).
Jünger laufen sichtbar zu dem Ort, an den du sie entsendest, und wirken dort dauerhaft:

| id | Begabung | Wirkung am Ort |
|---|---|---|
| `redner` | Redner | predigt alle 12 s mit halber Kraft |
| `heiler` | Heiler | keine Seuche, Glaubensziel +10 |
| `waechter` | Wächter | Abwerbung −60 %; am Thron läuft die Erhebung ohne dich mit 80 % weiter (andere Jünger: 50 %) |
| `baumeister` | Baumeister | Gebäude in 300 Umkreis: Bau und Ausbau −30 %, Wirkung +25 % |
| `spaeher` | Späher | zeigt Absichten der Rivalen in 700 Umkreis, Duell-Hinweise treffen 25 Prozentpunkte öfter |
| `haendler` | Händler | +0,5 Opfergaben/s, Fundorte werden 20 s früher gemeldet |
| `verfuehrer` | Verführer | zieht je Sekunde 0,25 % fremder Anhänger herüber |

Fällt der Glaube am Einsatzort 20 s lang unter 25, läuft der Jünger zum stärksten Rivalen dort über.

### 2.4 Die Erhebung (Finale)
1. **Anspruch:** Halbgott, ≥ 420 Anhänger, ≥ 4 Orte im Pilgernetz. Dann darfst du auf einem Kraftort einen **Thron** errichten (150 Opfergaben, 120 Einfluss, 20 s Bauzeit).
2. **Beginn:** Am fertigen Thron startest du die Erhebung. Alle erfahren davon. Fortschritt 0 → 100, Grundtempo 5 Minuten, je nach Hingabe im Netz ×0,6 bis ×1,4.
3. **Halten:** Der Anführer muss am Thron bleiben (160 Umkreis), oder ein Jünger hält ihn mit weniger Tempo. Sonst steht der Fortschritt still und sinkt langsam.
4. **Stören:** Jeder fremde Anführer in 160 Umkreis bremst um 40 %. Zorn auf den Thron −12, verlorenes Duell −35, unter 60 % des Anspruchs steht alles still. Der Thron kann nicht zerstört, nur beschädigt werden.
5. **Drei Akte:** ab 0 **Der Ruf** (Wanderer strömen zum Thron), ab 33 **Die Zeichen** (die übrigen Kulte schließen einen Bund gegen dich, dir bieten sie ihn an, wenn ein Rivale sich erhebt), ab 66 **Die lange Nacht** (die Sonne geht nicht mehr auf, Wunder kosten alle die Hälfte).
6. **Letztes Aufbegehren** bei 90: Der stärkste Gegner fordert zum Duell am Thron, egal wie weit er weg ist. Erhebt sich ein Rivale, bekommst du dieses Recht als letzte Chance.
7. Mehrere Erhebungen zugleich sind möglich: dann ist es ein Wettlauf.

KI-Kulte streben die Erhebung ab einer Mindestzeit an (Leicht und Normal 28, Schwer 24 Minuten), je nach Wesen bis zu 3 Minuten früher (Eiferer) oder gut 2 Minuten später (Baumeister), damit nicht alle zugleich losziehen.

### 2.5 Eigene Regeln je Epoche
| Epoche | Regel | Neue Aktion | Risiko |
|---|---|---|---|
| **Stammeszeit: Feuer und Nacht** | Nachts sinkt der Glaube in dunklen Orten. Orte im Umkreis einer Feuerstelle ihres Kults sind hell. Predigten in hellen Orten wirken nachts ×1,6. | **Nachtfeuer** (8 Opfergaben): macht einen Ort bis zum Morgen hell | Wolfswinter: Nächte dauern länger, dunkle Orte verlieren Bewohner |
| **Mittelalter: Gunst der Herren** | Die vier größten Orte haben eine Herrin oder einen Herrn mit Gunst 0–100 je Kult. Wer ≥ 60 und am meisten hat, besitzt den **Freibrief**: Rivalen dürfen dort nicht predigen, Opfergaben dort +30 %. | **Geschenk** (30 Opfergaben am Ort): Gunst +25, andere −5 | Gunst sinkt langsam; andere können überbieten; Turnier würfelt neu |
| **Neuzeit: Sendung und Skandal** | Orte im Radius eigener Leuchtsäulen und Sendemasten kannst du aus der Ferne bespielen. | **Senden**: Predigt ohne Anreise mit 60 % Wirkung, 12 s Abklingzeit | Jede Sendung, jedes Abwerben und jeder Angriff erhöht den **Skandal** (0–100, sinkt langsam). Bei 100: Enthüllung, überall Glaube −15 und 6 % Anhänger weg |

### 2.6 Grund für die nächste Runde
- **Segen** (Reliquien, dauerhaft, höchstens **4 zugleich angelegt**): funke, gaben, stimme, ruf (wie bisher) und neu
  `gefaehrte` (ein Jünger zum Start), `zunge` (Pakte +20 Punkte Annahme, doppelte Dauer), `unscheinbar` (Rivalen greifen dich 6 Minuten nicht an),
  `grundstein` (erster Tempel gratis), `narben` (Ruinen eigener Gebäude für die Hälfte wieder aufbauen), `viertes` (vier statt drei Gebote zur Wahl),
  `nachtauge` (bei Nacht und Finsternis Predigt ×1,3), `wiederkehr` (beim Tod sinkt die Stufe nicht), `deuter` (Ereignisse 15 s vorher sichtbar), `wahl` (Startort aus drei Orten wählen).
- **Prüfungen** (einmalige Ziele, geben Reliquien, manche schalten Lehren frei): mindestens 12, z. B. „Siege in jeder Epoche", „Siege ohne Zorn", „Wehre die Erhebung eines Rivalen über 66 ab", „Gewinne mit höchstens 5 Gebäuden".
- **Omen**: Vor jeder Runde bis zu zwei erschwerende Vorzeichen wählen, je +25 % Reliquien: `karg` (Opfergaben −25 %), `eifer` (Rivalen denken schneller), `naechte` (Nächte doppelt so lang), `unruhe` (doppelt so viele Ereignisse), `kalt` (Glaubensziel −5).
- **Tagesweissagung:** ein Seed pro Tag mit fester Epoche und Omen.
- **Buch der Götter:** deine Erhobenen mit Symbol, Lehre, Epoche, Dauer.

## 3. Inhalte

### Gebäude (8 und der Thron)
| Typ | Stamm / Mittel / Neu | ab | Kosten | Funktion |
|---|---|---|---|---|
| `altar` | Feuerstelle / Schrein / Kiosk | Start | 25 | Glaubensziel +20, Mundpropaganda ×1,5, Licht |
| `tempel` | Steinkreis / Tempel / Versammlungshalle | Start | 80 | bekehrt Ungebundene, Opfergaben |
| `statue` | Totem / Standbild / Leuchtsäule | 20 Anh. | 60 | Einfluss, halber Rivalendruck, Neuzeit: Sendegebiet |
| `herberge` | Langhaus / Pilgerherberge / Gästehaus | 60 Anh. | 70 | zieht Wanderer in 420 Umkreis an und bekehrt sie; Orte in Reichweite dürfen 20 % größer werden |
| `heilhaus` | Kräuterzelt / Spital / Klinik | 60 Anh. | 65 | Orte in Reichweite sind seuchenfest, Ermüdung klingt doppelt so schnell ab |
| `warte` | Ausguck / Glockenturm / Sendemast | Prophet | 75 | zeigt Absichten der Rivalen, fängt alle 120 s einen Zorn oder Wegbruch in Reichweite ab |
| `speicher` | Vorratsgrube / Zehntscheune / Stiftung | Prophet | 60 | +0,12 Opfergaben/s je Ort im Netz, schützt vor Dürre |
| `schule` | Geschichtenkreis / Skriptorium / Akademie | 180 Anh. | 110 | +1 Jüngerplatz, Jünger in Reichweite wirken ×1,5 |
| `thron` | Himmelsstein / Hoher Stuhl / Weltbühne | Anspruch | 150 + 120 Einfluss | Erhebung (2.4), nur auf Kraftort |

Je drei Ausbaustufen (Thron keine). Neue Gebäude haben **Bauzeit** (8–20 s) und wirken erst danach.
Zerstörte Gebäude hinterlassen für 180 s eine **Ruine**.

### Wunder (8)
| id | Stamm / Mittel / Neu | ab Anhängern | Kosten | Wirkung |
|---|---|---|---|---|
| `vision` | Ahnenruf / Lichtvision / Massenvision | 40 | 30 | um dich: Glaube +25, bekehrt 6 % Ungebundene und alle Wanderer |
| `fuelle` | Herdensegen / Volle Scheunen / Gratisproben | 90 | 45 | Ort: 60 s dreifache Opfergaben, Bewohner +8 % |
| `schleier` | Rauchwand / Nebelschleier / Funkstille | 150 | 50 | Ort: 60 s keine fremde Predigt, kein Abwerben, Glaube fällt nicht |
| `zeichen` | Regenzauber / Heilquelle / Heilungsshow | 260 | 80 | Gebiet: bekehrt 10 % Ungebundene, 5 % Zweifler, heilt Seuche |
| `zorn` | Blitz der Ahnen / Himmelsfeuer / Blackout | 260 | 180 | zerstört ein fremdes Gebäude, trifft den Thron oder reißt 25 % eines Orts an dich |
| `ruf` | Großes Trommeln / Glockenruf / Eilmeldung | 330 | 90 | 6 % der Bewohner und alle Wanderer aus 700 Umkreis ziehen in den Zielort |
| `zwietracht` | Flüstergeister / Zerrspiegel / Gerüchtewelle | 390 | 120 | fremder Ort: Glaube −35, bei großen Gemeinden sofort Ketzerei |
| `wegbruch` | Erdriss / Brückensturz / Straßensperre | 450 | 100 | Straße 90 s unterbrochen: trennt Pilgernetze, bremst Anführer |

### Ereignisse (18)
Ort und Welt: `plague`, `fest`, `pilger`, `komet`, `duerre`, `finsternis` (45 s Nacht, Wunder kosten die Hälfte), `fund` (Fundort: wer zuerst da ist, bekommt 60 Opfergaben oder 50 Einfluss),
`aufstand` (größter Ort mit Glaube < 40: 40 s Zeit hinzugehen, sonst −20 % der stärksten Gemeinde), je Epoche eines: `wolfswinter`, `turnier`, `trend` (Neuzeit: 60 s zählt Senden doppelt, Skandal steigt nicht).
**Mit Entscheidung:** `findelkind`, `streit`, `falscher` (Falscher Prophet), `fluechtlinge`, `ueberlaeufer`, `traum`, `talkshow`/`ratsherr`/`stammesrat` (je Epoche eigener Text).
Regeln: 2–3 Möglichkeiten mit sichtbarer Folge, 30 s Zeit, sonst die vorsichtige Wahl. Schaden kündigt sich an und ist abwendbar. Welt-Ereignisse treffen alle.

### Rivalen (7 Persönlichkeiten)
eiferer, baumeister, wanderer, intrigant (wie bisher) und neu **asket** (wenige Orte, sehr hoher Glaube, starke Duelle, Lehre des Schleiers),
**prasser** (Feste, Fülle, Geschenke, kauft Gunst und Gefolgschaft; geht in der Dürre ein), **spiegel** (ahmt Bauten, Wunder und Ziele des führenden Kults nach).
Jede Persönlichkeit hat feste Lehre, Gebots-Vorlieben, Lieblingsgebäude, Lieblingswunder, Jünger-Vorlieben, eigene Sprüche und eine sichtbare **Absicht** (`cult.ai.intent`).
Rivalen nutzen alle Gebäude, Wunder, Jünger, Epochenregeln, Entscheidungen und die Erhebung nach denselben Regeln wie du.
Sie wehren sich gemeinsam gegen den, der sich erhebt.

### Freischalten und Tutorial
Gebäude und Wunder erscheinen erst, wenn ihre Schwelle erreicht ist; das nächste wird angekündigt. Tutorial-Hinweise kommen einzeln und nur im passenden Moment:
predigen → bauen → weiterziehen → Glaube → Weihe → Gebot → Wunder → Jünger → Netz → Epochenregel → Rivalen → Duell → Anspruch → Erhebung.

## 4. Datenmodell (Vertrag zwischen Logik, Grafik und Oberfläche)

Der Zustand ist reines JSON, Zufall nur über `rng.js`. `src/core` kennt kein DOM. Zeichner und Oberfläche ändern den Zustand nie direkt, nur über die Befehle unten.

```js
state = {
  version: 2, seed, epoch, difficulty, omens: [id], daily: bool, time, rng, nextId,
  settlements: [{ id, name, x, y, size: 0|1|2, pop, cap, f: {cid: n}, faith: {cid: 0..100}, fatigue, plague, heresy,
                  holy: cid|null, holyT: {cid: s},            // Weihe
                  veil: { cid, until }|null, bounty: until, feast: until, lit: until, riot: until|0,
                  lord: { name, favour: {cid: 0..100}, charter: cid|null }|null }],   // nur Mittelalter
  roads: [{ id, a, b, ax, ay, cx, cy, bx, by, len, bridge: bool, cut: until }],   // quadratische Kurve a–c–b
  kraftorte: [{x, y}],
  cults: [{ id, name, god, godGen, leaderName, color, sigil: { shape, rays, ring, rot }, isPlayer, personality,
            doctrine: id, commandments: [id], alive, tier: 0..3, offerings, influence, followers, lives, cd: {powerId: time}, pacts, duelReady,
            heart: sid, net: [sid], unlocked: { buildings: [type], powers: [id] }, scandal: 0..100,
            disciples: [{ id, name, trait, sid|null, x, y, moving: bool }],
            rise: null | { bid, p: 0..100, act: 0|1|2, held: 'leader'|'disciple'|null, disturb: n, since },
            ai: { intent: { kind, sid?, cid?, bid? } , ... } | null, stats,
            leader: { x, y, task, channel, dead, face } }],
  buildings: [{ id, cid, type, x, y, level: 0..2, kraft, hill, born, done, guard: time }],   // done > time = im Bau
  scars: [{ kind: 'ruin'|'zorn'|'duel'|'beben'|'enthuellung', x, y, type?, cid?, t, until }],  // Spuren auf der Karte
  wanderers: [{ id, x, y, cid|null, target, face, kind: 'wanderer'|'pilger'|'fluechtling'|'begleiter' }],
  spot: { x, y, kind: 'gaben'|'einfluss', until }|null,
  decision: { id, kind, title, text, sid?, options: [{ id, label, hint, ok: bool }], until }|null,   // nur für den Spieler
  forecast: { kind, at }|null, eclipse: until, winter: until, trend: until, drought: { from, until }|null, wet: until,
  duel, challenge, pactOffer, outcome: null|'win'|'lose', won, log, fx,
}
```

**Uhr** (`core/clock.js`): `DAY_LENGTH`, `dayPhase(state)` 0..1, `isNight(state)`, `nightness(state)` 0..1 (berücksichtigt Finsternis, lange Nacht, Wolfswinter, Omen). Die Grafik nutzt genau diese Werte.

**Befehle** (geben `{ok, reason}` oder `true/false` zurück): `commandMove, commandPreach, build, upgrade, usePower(state, cid, id, target)`, `holdFeast(state, cid, sid)`, `lightFire`, `giveGift`, `broadcast`, `setHeart`, `sendDisciple(state, cid, did, sid|bid)`, `choose(state, optionId)`, `buildThrone/startRise`, Pakt- und Duellbefehle wie bisher, `duelMove(state, move)` inklusive `'goettlich'` (einmal je Duell).
**Lesehilfen:** `can*`-Gegenstücke mit Begründung, `nextUnlock(state, cid)`, `intentText(state, cult)`, `riseClaim(state, cid)` (was noch fehlt), `faithTarget(state, s, cid)` mit Aufschlüsselung.

**Effekte** `state.fx` (Ton, Partikel, Meldungen): bisherige plus `holy, unholy, netlink, cut, unlock, decision, disciple, defect, gift, charter, broadcast, scandal, feast, fire, spot, spotTaken, rise, riseAct, riseHit, riseEnd, eclipse, ruin`.

**Spielstand:** Version 2. Ein Stand der Version 1 wird nicht fortgesetzt: `loadGame` meldet `{ legacy: true, relics }`, die Partie wird in Reliquien umgerechnet und das Titelbild erklärt das freundlich. Reliquien und Segen aus `cult-ascension-meta` bleiben erhalten.

## 5. Architektur
```
src/core/  config, clock, rng, world (Gelände, Orte, Straßen), state, sim, network, doctrine, disciples, rise,
           epochrules, events, powers, buildings, actions, diplomacy, duel, ai, meta, save, data/ (Epochen, Persönlichkeiten, Texte)
src/render/ Canvas; src/ui/ DOM, Eingabe, Klang; src/main.js Schleife
tools/     shots.mjs (ein Szenario), all.mjs (alle parallel), bot.mjs (Balancing), scenarios/
```

## 6. Balancing-Ziele
- Aktiver Bot auf Normal gewinnt in 25–40 Minuten, in allen Epochen, über mehrere Seeds.
- Rivalen gewinnen auf Normal gegen den aktiven Bot in etwa 15–35 % der Runden, gegen einen passiven Spieler meistens.
- Keine Lehre und kein Gebot ist mehr als 1,4-mal so erfolgreich wie das schwächste.
- Nach 10 Minuten hat ein durchschnittlicher Spieler mindestens zwei neue Gebäude, zwei Wunder und ein Gebot gesehen.

Gemessen: [docs/BALANCING.md](docs/BALANCING.md).
