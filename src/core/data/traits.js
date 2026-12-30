// Begabungen der Jünger. Die Zahlen stehen in config.js (DISCIPLE).
import { DISCIPLE } from '../config.js';

export const TRAITS = {
  redner: { name: 'Redner', desc: 'Predigt alle 12 s mit halber Kraft.', quip: 'Redet gern. Hört nie auf. Perfekt.' },
  heiler: { name: 'Heiler', desc: 'Keine Seuche am Ort, Glaubensziel +10.', quip: 'Hat warme Hände und kalte Umschläge.' },
  waechter: { name: 'Wächter', desc: 'Abwerbung dort −60 %. Hält den Thron mit 80 % Tempo, andere Jünger nur mit 50 %.', quip: 'Steht. Schaut. Mehr braucht es oft nicht.' },
  baumeister: { name: 'Baumeister', desc: 'Gebäude im Umkreis 300: Bau und Ausbau −30 %, Wirkung +25 %.', quip: 'Kann eine Wand ansehen, bis sie gerade steht.' },
  spaeher: { name: 'Späher', desc: 'Zeigt Absichten der Rivalen im Umkreis 700. Hinweise im Duell stimmen öfter.', quip: 'War schon da, bevor du gerufen hast.' },
  haendler: { name: 'Händler', desc: `+${DISCIPLE.haendler.offerings * 60} Opfergaben je Minute. Fundorte werden ${DISCIPLE.haendler.early} s früher gemeldet.`, quip: 'Verkauft dir deine eigene Sandale. Mit Gewinn.' },
  verfuehrer: { name: 'Verführer', desc: `Zieht je Minute etwa ${Math.round((1 - (1 - DISCIPLE.verfuehrer.rate) ** 60) * 100)} % der fremden Anhänger am Ort herüber.`, quip: 'Lächelt. Und schon trägt jemand deine Farbe.' },
};

export const TRAIT_IDS = Object.keys(TRAITS);
