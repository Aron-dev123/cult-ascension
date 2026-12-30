// Lehren und Gebote: Namen und Texte. Die Zahlen dazu stehen in config.js.
// Platzhalter wie {zorn} füllt named() aus epochs.js mit dem Namen der Epoche.
import { DOCTRINE, DOCTRINE_MODS, COMMANDMENT, COMMANDMENT_MODS } from '../config.js';

const less = (factor) => `${Math.round((1 - factor) * 100)} %`;   // 0.7 → „30 %"

export const DOCTRINES = {
  wurzel: {
    name: 'Lehre der Wurzel', motto: 'Wir gehen nicht weg. Wir waren schon immer hier.',
    rule: 'Gebäude kosten 20 % weniger. Deine geweihten Orte wehren Abwerbung zur Hälfte ab.',
    drawback: 'Dein Anführer geht 12 % langsamer.',
    move: { id: 'fels', name: 'Fels', desc: 'Diese und die nächste Runde nimmst du keinen Schaden.' },
  },
  glut: {
    name: 'Lehre der Glut', motto: 'Wer nicht brennt, wärmt niemanden.',
    rule: `Deine Predigten wirken ${Math.round((DOCTRINE_MODS.glut.preach - 1) * 100)} % stärker, werben Rivalen doppelt so viele Anhänger ab und nehmen ihnen am Ort ${DOCTRINE.doubt} Glauben. {zorn} kostet ${less(DOCTRINE_MODS.glut.zornCost)} weniger.`,
    drawback: 'Dein Glaube sinkt 15 % schneller.',
    move: { id: 'flamme', name: 'Flamme', desc: 'Ein Schlag mit doppeltem Schaden. Ein Schild hält ihn trotzdem auf.' },
  },
  weg: {
    name: 'Lehre des Weges', motto: 'Ankommen ist was für Leute ohne Ziel.',
    rule: 'Dein Anführer geht 20 % schneller, jeder zweite bekehrte Wanderer bringt einen Begleiter mit, und dein Pilgernetz reicht über einen ungeweihten Ort hinweg.',
    drawback: `{tempel.plural} bekehren ${less(DOCTRINE_MODS.weg.templeConvert)} langsamer.`,
    move: { id: 'ausweichen', name: 'Ausweichen', desc: 'Diese Runde trifft nichts, und du siehst den nächsten Zug voraus.' },
  },
  fest: {
    name: 'Lehre des Festes', motto: 'Erst essen, dann erleuchten.',
    rule: 'Du kannst an Orten ein Fest feiern (25 Opfergaben): Glaube +25, Ermüdung weg, 60 s vierfache Mundpropaganda.',
    drawback: 'Opfergaben-Einkommen −5 %. Irgendwer muss den Kuchen bezahlen.',
    move: { id: 'rausch', name: 'Rausch', desc: 'Du ahmst deinen Gegner nach, und der Gleichstand zählt als dein Sieg.' },
  },
  schleier: {
    name: 'Lehre des Schleiers', motto: 'Frag nicht. Du bekämst eine Antwort.',
    rule: 'Rivalen sehen deine Zahlen nicht und werben dir nur dort jemanden ab, wo dein Glaube unter 65 liegt.',
    drawback: 'Mundpropaganda halbiert. Geheimnisse sprechen sich schlecht herum.',
    move: { id: 'trugbild', name: 'Trugbild', desc: 'Dein Gegner schlägt blind zu, und seine Haltung verrät diese Runde die Wahrheit.' },
  },
  waage: {
    name: 'Lehre der Waage', motto: 'Jeder hat recht. Manche nur weniger.',
    rule: `Pakte kosten die Hälfte, gelten doppelt so lange, bringen beiden Seiten ${DOCTRINE.pactOfferings * 60} Opfergaben je Minute und halten auch, wenn du dich erhebst. Bei Entscheidungen siehst du einen dritten Weg.`,
    drawback: 'Deine Predigten werben Rivalen nur halb so viele ab.',
    move: { id: 'ausgleich', name: 'Ausgleich', desc: 'Eure Lebenspunkte werden gemittelt.' },
  },
};

export const DOCTRINE_IDS = Object.keys(DOCTRINES);
export const FREE_DOCTRINES = ['wurzel', 'glut', 'weg'];

export const COMMANDMENTS = {
  teilen: { name: 'Du sollst teilen', desc: 'Mundpropaganda ×1,6, aber Opfergaben −10 %.' },
  wachen: { name: 'Du sollst wachen', desc: `Deine Gebäude an Orten mit Glaube ab ${COMMANDMENT.guardFaith} überstehen je einmal {zorn.akk}.` },
  wandern: { name: 'Du sollst wandern', desc: 'Alle 40 s bricht aus deinem Herzort ein bekehrter Pilger in den nächsten fremden Ort auf.' },
  schweigen: { name: 'Du sollst schweigen', desc: 'Rivalen werben dir nur halb so viele ab. Deine eigenen Predigten wirken 18 % schwächer.' },
  bauen: { name: 'Du sollst bauen', desc: 'Ausbau kostet 35 % weniger, Bauzeit halbiert.' },
  fuerchten: { name: 'Du sollst fürchten', desc: `{zorn}, {zwietracht} und {wegbruch} kosten ${less(COMMANDMENT_MODS.fuerchten.dreadCost)} weniger. Jeder Einsatz kostet dich überall ${COMMANDMENT.dreadFaith} Glaube.` },
  erinnern: { name: 'Du sollst erinnern', desc: 'Stirbst du, verlierst du nur halb so viele Anhänger. Ruinen wirken wie ein halbes Gebäude weiter.' },
  zweifeln: { name: 'Du sollst zweifeln', desc: 'Abtrünnige aus deinen Reihen beginnen mit einem Pakt mit dir. Ketzerei braucht doppelt so lange.' },
  zaehlen: { name: 'Du sollst zählen', desc: 'Die Erhebung braucht 12 % weniger Anhänger.' },
  heilen: { name: 'Du sollst heilen', desc: 'Seuchen in deinen Orten dauern halb so lange, danach ziehen 8 % neue Bewohner zu.' },
};

export const COMMANDMENT_IDS = Object.keys(COMMANDMENTS);
