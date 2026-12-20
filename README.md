# Cult Ascension

Browserspiel in der Draufsicht: Als Anführer eines frei erfundenen Kults gewinnst du
Anhänger und steigst vom Prediger über Prophet und Halbgott zum Gott auf. Rivalisierende
KI-Kulte, Duelle zwischen Göttern, drei Epochen.

**Spielen:** https://aron-dev123.github.io/cult-ascension/ (Handy und Desktop)

Alle Kulte, Götter und Zeichen sind erfunden; das Spiel bezieht sich auf keine reale Religion.

## Entwickeln
- Kein Build-Schritt: `npm run serve`, dann http://localhost:5180
- Logik-Tests: `npm test`
- Browser-Tests mit Screenshots (Handy + Desktop): `node tools/shots.mjs <szenario>`
  (Szenarien in `tools/scenarios/`, Bilder landen in `shots/`)
- Balancing-Simulation: `node tools/balance.mjs <minuten> <seeds> <leicht|normal|schwer>`

Aufbau, Zahlen und Entscheidungen: [PLAN.md](PLAN.md), [DECISIONS.md](DECISIONS.md), [STATUS.md](STATUS.md).
