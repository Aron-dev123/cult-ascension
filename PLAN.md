# Cult Ascension – Plan

Browserspiel, Vogelperspektive. Du führst einen erfundenen Kult und steigst vom
unbekannten Prediger zum Gott auf. Alles ist fiktiv: eigene Kulte, eigene Götter,
eigene Symbole. Keine realen Religionen, keine realen religiösen Zeichen
(kein Kreuz, kein Halbmond, kein Davidstern o. Ä.).

## 1. Spielkonzept

**Ziel eines Durchlaufs:** Stufe **Gott** erreichen. Danach Siegbildschirm,
Weiterspielen ist möglich.

**Niederlage:** alle Seelenfunken verbraucht (siehe Tod) oder kein einziger
Anhänger mehr, nachdem du schon Prophet warst.

**Kernschleife:** Laufen → Predigen / Wanderer bekehren → Opfergaben sammeln →
Bauen → Einfluss für Wunder → Aufsteigen → Rivalen verdrängen oder im Duell töten.

### Ressourcen

| Ressource | Entsteht durch | Wofür |
|---|---|---|
| **Anhänger** | Predigen, Wanderer, Tempel, Mundpropaganda, Wunder, Duelle | Aufstieg, Macht, Einkommen |
| **Glaube** (0–100, je Siedlung und Kult) | Predigten, Altäre, Tempel, Wunder | Einkommen, Macht; niedrig = Abfall, Ketzerei |
| **Opfergaben** | Anhänger × Glaube, Tempel | Bauen, Ausstattung |
| **Einfluss** | Anhänger × Glaube, Statuen | Wunder/Fähigkeiten, Pakte |
| **Macht** | abgeleitet: Anhänger^0,6 × Glaube × Stufe | Duelle |

### Welt
- Welt 3000 × 3000 Einheiten, zufällig aus einem Seed (wiederspielbar, Seed sichtbar).
- Gelände per Rauschfunktion: Wasser, Wiese, Wald, Hügel. Wasser bremst auf 40 %.
- 6 **Kraftorte** (heilige Quellen, Monolithen): Gebäude in ≤ 70 Einheiten ×1,5 Wirkung.
- 24 **Siedlungen** (Mindestabstand 280), Größen klein 15–40, mittel 40–90, groß 90–150.
  Bevölkerung wächst langsam bis zur Kapazität (+0,4 %/min).
- 14 **Wanderer** zugleich, laufen zwischen Siedlungen.

### Anhänger gewinnen
- **Predigen:** Anführer ≤ 130 Einheiten an der Siedlung, 2,5 s Kanal.
  Bekehrt `ungebunden × 0,12 × Stufenfaktor` (mind. 1) und von jedem Rivalen
  `Anhänger × 0,05 × Stufenfaktor × (1 − Glaube/100)`. Eigener Glaube dort +15.
  Ermüdung: jede Predigt am selben Ort teilt die Wirkung durch (1 + Ermüdung);
  Ermüdung +1 je Predigt, baut sich mit 1 pro 30 s ab.
- **Wanderer:** in ≤ 60 Einheiten → sofort bekehrt, läuft zur nächsten Siedlung
  mit eigenen Anhängern und zählt dort.
- **Mundpropaganda:** je Kult pro Sekunde `ungebunden × 0,0015 × Anteil × Glaube/100`.
- **Gebäude** (unten) und **Wunder** (unten).

### Glaube
- Treibt mit 0,4/s auf einen Zielwert: 35 + Altar/Tempel-Bonus (bis +45).
- Rivalen mit mehr Anwesenheit drücken den Zielwert (bis −15).
- Glaube < 25: 1 %/s × (25 − G)/25 der Anhänger fallen ab (ungebunden).
- **Ketzerei:** ≥ 30 eigene Anhänger und Glaube < 32 für 25 s → Spaltung:
  ein Abtrünnigen-Kult (KI) entsteht mit 50 % deiner Anhänger dort.

### Bauen (M2)
Drei Rollen, je Epoche anders benannt und gezeichnet:

| Rolle | Kosten | Radius | Wirkung |
|---|---|---|---|
| **Altar** | 25 Opfergaben | 170 | Glaubens-Ziel +20, Mundpropaganda ×1,5 |
| **Tempel** | 80 | 250 | bekehrt `ungebunden × 0,004/s`, Glaubens-Ziel +25, +0,4 Opfergaben/s je Gebäude |
| **Statue** | 60 | 220 | +0,6 Einfluss/s + 0,01 je eigenem Anhänger im Radius, Rivalen-Druck −50 % |

- Wirkung fällt linear mit der Entfernung zur Siedlung ab.
- **Ort:** Kraftort ×1,5, Hügel Radius ×1,2, nicht auf Wasser, Mindestabstand 60.
- **Ausstattung** Stufe 2/3 (je Epoche eigene Namen, z. B. Gold, Weihrauch):
  Kosten 60/120, Wirkung ×1,5/×2, Radius ×1,15/×1,3.

### Aufstieg (M3)
| Stufe | ab Anhängern | Predigt-Faktor | Macht-Faktor | neue Fähigkeit |
|---|---|---|---|---|
| Prediger | 0 | 1,0 | 1,0 | – |
| Prophet | 40 | 1,25 | 1,5 | **Offenbarung** (30 Einfluss, 25 s): Aura um dich, Glaube +25, bekehrt 10 % Ungebundene |
| Halbgott | 260 | 1,5 | 2,2 | **Zeichen** (80, 40 s): Ziel ≤ 450 von dir, bekehrt 15 % Ungebundene + 5 % schwacher Rivalen, heilt Seuchen |
| Gott | 750 | 1,8 | 3,2 | Sieg (Weiterspielen möglich) |

Fähigkeiten wirken stärker (×1,5), wenn Siedlungen mit eigenen Anhängern im
Umkreis zuschauen. Das steigert die Anbetung und zieht Ungebundene an.
Die Stufe sinkt nie durch Anhängerverlust, nur durch Tod. Beim Aufstieg steigt
der Glaube in allen eigenen Orten um 10.

### Rivalen (M4)
3 KI-Kulte (Leicht 2, Schwer 4). Jeder hat Anführer, Gott, Farbe, Symbol und eine
Persönlichkeit:
- **Eiferer:** predigt in fremden Hochburgen, fordert früh Duelle.
- **Baumeister:** baut viel, verteidigt.
- **Wanderprediger:** sucht Ungebundene, meidet Streit.
- **Intrigant:** schließt Pakte und bricht sie (Verrat).

Die KI entscheidet alle 1,5 s nach Nutzwert (Ungebundene, stehlbare Anhänger,
Entfernung, Ermüdung). Sie gehorcht denselben Regeln wie du.
**Pakt:** 40 Einfluss (zahlt, wer anbietet), 3 min kein Predigen in Orten, in
denen der andere die Mehrheit hat, kein Abwerben seiner Anhänger und keine Duelle. Ein Intrigant bricht ihn mit 30 % Chance.

Ab Halbgott zusätzlich **Zorn** (180 Einfluss, 60 s): zerstört ein Rivalengebäude
oder reißt 25 % der fremden Anhänger eines Ortes an dich.

> Stand nach der Balancing-Prüfung (M5): Alle konkreten Zahlen gelten so, wie sie in
> `src/core/config.js` stehen; diese Tabelle nennt die Grundidee.

### Duelle (M5)
- Erst wenn beide Halbgott sind. Herausfordern, wenn der Anführer des Rivalen ≤ 300
  entfernt ist; danach 5 min Erschöpfung. Die KI fordert dich frühestens ab Minute 7
  und höchstens alle 2 min heraus. Ablehnen: −15 Glaube in allen deinen Siedlungen.
- Vor dem Duell siehst du die geschätzte Siegchance (Monte-Carlo, 300 Läufe).
- Runden: beide wählen verdeckt **Schlag**, **Schild** oder **Zeichen**.
  Schlag schlägt Zeichen, Zeichen schlägt Schild, Schild schlägt Schlag.
  Sieger der Runde macht `24 × 2·Pw/(Pw+Pl)` Schaden, Gleichstand je `8 × …`.
  100 Lebenspunkte. Die KI hat Vorlieben je Persönlichkeit und lernt deine Muster.
- Die angedeutete Haltung der KI stimmt nur zu 42 % – ein Hinweis, keine Garantie.
- **Sieg:** Hat der Rivale noch einen Seelenfunken (Normal/Schwer: 1), fällt er nur:
  du nimmst 50 % seiner Anhänger, er kehrt nach 20 s zurück. Sonst stirbt er endgültig:
  du übernimmst 35 % seiner Anhänger, der Rest wird ungebunden, seine Gebäude werden
  deine (Ausstattung −1).
- **Dein Tod:**
  - Du verlierst einen **Seelenfunken** (Start: 2).
  - Der Sieger nimmt 50 % deiner Anhänger, 15 % fallen ab, der Rest bleibt
    als Märtyrer-Gemeinde (Glaube +20).
  - Deine Stufe sinkt um eins, du wirst nach 20 s am größten eigenen Ort
    wiedergeboren.
  - Erhalten bleiben: Gebäude, Ressourcen, übrige Anhänger, Reliquien.
  - Tod ohne Seelenfunken = Ende des Durchlaufs.

### Epochen (M6)
| | Stammeszeit | Mittelalter | Neuzeit |
|---|---|---|---|
| Look | warme Erdtöne, Hütten, Feuer | Pergamentkarte mit Tusche | Nachtstadt, Neonlicht |
| Altar / Tempel / Statue | Feuerstelle / Steinkreis / Totem | Schrein / Tempel / Standbild | Kiosk / Versammlungshalle / Leuchtsäule |
| Wunder | Ahnenruf / Regenzauber / Blitz der Ahnen | Lichtvision / Heilquelle / Himmelsfeuer | Massenvision / Heilungsshow / Blackout |
| Ereignisse | Dürre, Wolfswinter | Seuche, Komet | Stromausfall, Skandal |

### Ereignisse
Alle 60–120 s ein Zufallsereignis, z. B. Seuche (Bevölkerung sinkt, Heilung
bekehrt stark), Komet (Glaube aller schwankt), Fest (+Glaube), Pilgerzug
(Wanderer-Welle).

### Meta-Fortschritt (M6/M7)
Ende eines Durchlaufs → **Reliquien** = Anhänger/20 + Stufe×10 + besiegte Götter×15.
Dauerhafte Segen: +1 Seelenfunke, +30 Start-Opfergaben, +10 % Predigtkraft,
+15 % Einfluss. Schwierigkeitsgrade Leicht/Normal/Schwer.

## 2. Balancing-Ansatz
- Zielspieldauer bis Gott: 25–40 min (Normal).
- Weltbevölkerung ~1500 → ~2000. Gott (600) braucht also Rivalen-Anhänger:
  Duelle und Zorn sind der Weg nach oben, aber riskant.
- Zahlen stehen zentral in `src/core/config.js`. Ein Headless-Simulationsskript
  (`tests/balance.mjs`) lässt KI gegen KI laufen und meldet Tempo und Verteilung.

## 3. Architektur
```
index.html, style.css
src/core/      reine Spiellogik, kein DOM (in Node testbar)
  config.js    alle Zahlen
  rng.js       Seed-Zufall
  world.js     Kartengenerator, Gelände
  state.js     neuer Spielstand
  sim.js       Tick: Bewegung, Wirtschaft, Glaube
  actions.js   Befehle (predigen, bauen, Wunder, Pakt)
  ai.js        Rivalen-KI
  duel.js      Duell-Regeln, Siegchance
  events.js    Zufallsereignisse
  save.js      (De-)Serialisierung, Speicher mit try/catch
  data/        Epochen, Namen, Texte
src/render/    Canvas: Kamera, Gelände-Cache, Zeichner je Epoche, Partikel
src/ui/        DOM-Oberfläche, Eingabe (Touch/Maus/Tastatur), Ton
src/main.js    Schleife: feste Logik-Schritte 1/30 s, Zeichnen per requestAnimationFrame
tests/         node --test (Logik), Playwright-Rauchtest (Screenshots, Konsole)
```
Leistung: Gelände einmal in Offscreen-Canvas, Anhänger als Punktgruppen
(max. 24 Punkte je Siedlung und Kult), Partikel-Pool mit Obergrenze.

## 4. Meilensteine und Abnahme
| | Inhalt | Abnahme |
|---|---|---|
| M1 | Karte, Kamera, Anhänger (Stammeszeit) | Karte erscheint ohne Konsolenfehler; Ziehen/Pinch/Rad zoomen; Tippen läuft hin; Predigen und Wanderer bekehren erhöhen Anhänger; Logik-Tests grün |
| M2 | Bauen | Bau-Menü, Vorschau mit Radius und Ort-Bonus, Ressourcen sinken, Gebäude wirken messbar (Test) |
| M3 | Aufstieg, Fähigkeiten | Stufenwechsel bei Schwellen mit Effekt; Fähigkeiten mit Kosten/Abklingzeit; Glaube/Abfall wirkt |
| M4 | Rivalen-KI | 3 KI-Kulte wachsen sichtbar, bauen, nutzen Fähigkeiten; Pakt/Verrat; Ketzerei |
| M5 | Duelle, Tod | Duell-Oberfläche, Siegchance, Übernahme (nach Balancing 35 %), Tod mit Seelenfunken, Niederlage |
| M6 | 3 Epochen, Menü, Speichern | Epochenwahl ändert Look/Namen/Gebäude; Speichern/Laden übersteht Neuladen |
| M7 | Balancing, Politur, Ton, Tutorial | Balance-Skript im Zielkorridor; Tutorial; Ton; Handy-Feinschliff |
