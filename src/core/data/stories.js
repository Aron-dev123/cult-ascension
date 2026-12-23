// Geschichten der Orte, Wahrzeichen, Fassungen der Meldungen, Sprüche der Rivalen, Bausteine der Legende.
// Reine Texte und die Funktionen, die daraus feste Geschichten bauen. Verbraucht keinen Spiel-Zufall.
//
// Platzhalter: {ort} Ortsname, {ein} Ortsgröße mit Artikel, {wen}/{wem} Gegenüber, {n} Zahl.
import { terrainAt, isWater, T } from '../world.js';
import { hash2, seedFromString } from '../rng.js';

export const fill = (text, vals) => text.replace(/\{(\w+)\}/g, (all, k) => vals[k] ?? all);

// ---------- Wahrzeichen ----------
// gern = Lagen, die gut passen. Jeder Satz muss für sich stehen können (zweiter Satz der Ortsgeschichte).

export const LANDMARKS = {
  stamm: [
    { id: 'riesenrippen', name: 'Riesenrippen', gern: ['huegel', 'ebene'], saetze: [
      'Die Riesenrippen am Rand gehörten einem Tier, von dem man nur weiß: Es hatte Hunger.',
      'Unter den Riesenrippen trocknet man Felle und erzählt den Kindern, das Tier komme gleich zurück.',
      'Zwischen den Riesenrippen wird geheiratet, weil es dort nur einen Ausgang gibt.'] },
    { id: 'hohlbaum', name: 'Hohler Baum', gern: ['wald'], saetze: [
      'Im hohlen Baum wohnt seit Jahren jemand, der nur kurz den Regen abwarten wollte.',
      'Der hohle Baum beantwortet jede Frage, allerdings immer mit derselben Antwort.',
      'In den hohlen Baum passen neun Leute oder zwei, die sich nicht mögen.'] },
    { id: 'wippstein', name: 'Wackelstein', gern: ['huegel', 'kraft'], saetze: [
      'Der Wackelstein ist noch nie gefallen, aber man isst in seinem Schatten trotzdem schneller.',
      'Einmal im Jahr schubsen alle am Wackelstein, und danach sind alle erleichtert.',
      'Am Wackelstein lehnt niemand mehr, seit es einmal fast geklappt hätte.'] },
    { id: 'lehmofen', name: 'Großer Lehmofen', gern: ['gross', 'klein'], saetze: [
      'Der große Lehmofen war noch nie kalt, und keiner weiß mehr, wer zuletzt Holz geholt hat.',
      'Im großen Lehmofen gelingt jedes Brot, nur das für Gäste nicht.',
      'Um den großen Lehmofen stehen die Hütten so eng wie Leute im Winter.'] },
    { id: 'einbaum', name: 'Umgedrehter Einbaum', gern: ['kueste'], saetze: [
      'Unter dem umgedrehten Einbaum tagt der Rat, denn als Boot war er noch undichter.',
      'Auf dem umgedrehten Einbaum sitzen die Alten und warten, dass das Wasser zu ihnen kommt.',
      'Den umgedrehten Einbaum nennt man Dach, und niemand fragt nach seiner ersten Fahrt.'] },
    { id: 'muschelberg', name: 'Muschelberg', gern: ['kueste'], saetze: [
      'Der Muschelberg wächst mit jedem Essen, und vom Gipfel aus sieht man schon das nächste.',
      'Im Muschelberg liegt angeblich eine Perle, aber wer räumt danach wieder auf?',
      'Auf dem Muschelberg rutschen die Kinder, und man hört es drei Täler weit.'] },
    { id: 'geweihtor', name: 'Geweihtor', gern: ['kreuzung', 'wald'], saetze: [
      'Durch das Geweihtor geht man nur gebückt, was Fremde für Höflichkeit halten.',
      'Das Geweihtor hat noch nie einen Feind aufgehalten, aber schon viele Mützen.',
      'Am Geweihtor hängt ein Geweih zu viel, und der Hirsch dazu schaut manchmal vorbei.'] },
    { id: 'bienenkoerbe', name: 'Bienenkörbe', gern: ['klein', 'ebene'], saetze: [
      'Bei den Bienenkörben spricht man leise, denn die Bienen petzen.',
      'Die Bienenkörbe liefern Honig, Wachs und eine gute Ausrede, nicht näher zu kommen.',
      'Zwischen den Bienenkörben hat noch nie jemand einen Streit zu Ende gebracht.'] },
    { id: 'dampfloch', name: 'Dampfloch', gern: ['kraft', 'huegel'], saetze: [
      'Aus dem Dampfloch zischt es immer pünktlich, nur weiß niemand, wofür.',
      'Am Dampfloch kocht man Eier und nennt das Ergebnis Weisheit.',
      'Das Dampfloch seufzt nachts, und die Leute seufzen zurück.'] },
    { id: 'fischgestell', name: 'Fischgestell', gern: ['kueste', 'kreuzung'], saetze: [
      'Am Fischgestell hängt der Fang so hoch, dass nur die Katzen wissen, wie man drankommt.',
      'Das Fischgestell weist im Nebel den Weg, auch mit geschlossenen Augen.',
      'Unter dem Fischgestell verliebt man sich langsam, aber gründlich.'] },
  ],
  mittel: [
    { id: 'muehlrad', name: 'Großes Mühlrad', gern: ['kueste'], saetze: [
      'Das große Mühlrad dreht sich seit Jahren rückwärts, und das Mehl wird trotzdem fertig.',
      'Am großen Mühlrad hat jemand die Zeit gemessen und sie dann verlegt.',
      'Das große Mühlrad quietscht eine Melodie, zu der inzwischen getanzt wird.'] },
    { id: 'schiefturm', name: 'Schiefer Turm', gern: ['gross', 'huegel'], saetze: [
      'Der schiefe Turm ist gerade, sagt sein Baumeister, nur der Rest sei schief.',
      'Im schiefen Turm wohnt niemand, aber alle wetten auf die Richtung.',
      'Den schiefen Turm stützt ein Balken, und den Balken stützt die Hoffnung.'] },
    { id: 'ziehbrunnen', name: 'Alter Ziehbrunnen', gern: ['klein', 'ebene'], saetze: [
      'Im alten Ziehbrunnen liegen so viele Wünsche, dass das Wasser nach Münzen schmeckt.',
      'Der alte Ziehbrunnen gibt jedes Echo zurück, nur etwas höflicher.',
      'Am alten Ziehbrunnen schöpft man jede Neuigkeit, bevor sie passiert ist.'] },
    { id: 'marktlinde', name: 'Marktlinde', gern: ['wald', 'gross'], saetze: [
      'Unter der Marktlinde wurde schon alles versprochen, manches zweimal am selben Tag.',
      'Die Rundbank der Marktlinde hat zwölf Plätze und dreizehn Stammgäste.',
      'Die Marktlinde verliert ihre Blätter erst, wenn der Rat es erlaubt.'] },
    { id: 'windmuehle', name: 'Windmühle', gern: ['huegel', 'ebene'], saetze: [
      'Die Windmühle dreht sich auch bei Flaute, und der Müller möchte nicht darüber reden.',
      'Der Windmühle fehlt ein Flügel, seit jemand im Streit mit ihr gewonnen hat.',
      'Die Windmühle mahlt am Tag Korn und in der Nacht Gerüchte.'] },
    { id: 'taubenhaus', name: 'Taubenhaus', gern: ['klein', 'kreuzung'], saetze: [
      'Im Taubenhaus landen Briefe, die keiner geschrieben hat, und werden gern beantwortet.',
      'Das Taubenhaus hat mehr Stockwerke als jedes Wohnhaus, und die Tauben lassen es spüren.',
      'Aus dem Taubenhaus fliegt jeden Morgen eine Taube los und bringt abends Klatsch.'] },
    { id: 'heckenlabyrinth', name: 'Heckenlabyrinth', gern: ['wald', 'kraft'], saetze: [
      'Im Heckenlabyrinth sucht man noch den Gärtner, der es angelegt hat.',
      'Das Heckenlabyrinth hat einen Ausgang, aber in der Mitte soll es netter sein.',
      'Wer im Heckenlabyrinth schummelt, kommt beim Nachbarn in der Küche heraus.'] },
    { id: 'zollschranke', name: 'Zollschranke', gern: ['kreuzung'], saetze: [
      'Die Zollschranke steht allein auf der Wiese, und trotzdem zahlen die meisten.',
      'An der Zollschranke kostet der Hinweg nichts, und genau da sollte man nachdenken.',
      'Die Zollschranke ist seit Jahren kaputt, aber der Zöllner macht das Geräusch.'] },
    { id: 'karpfenteich', name: 'Karpfenteich', gern: ['kueste', 'ebene'], saetze: [
      'Im Karpfenteich schwimmt ein Karpfen, der älter ist als die Gründungsurkunde, und beleidigter.',
      'Am Karpfenteich angelt man ohne Haken, denn es geht um die Ruhe.',
      'Der Karpfenteich friert nie zu, angeblich aus Höflichkeit.'] },
    { id: 'wetterhahn', name: 'Riesiger Wetterhahn', gern: ['kraft', 'gross'], saetze: [
      'Der riesige Wetterhahn zeigt nie den Wind an, sondern wer gerade flunkert.',
      'Den riesigen Wetterhahn hat ein Schmied zehnmal zu groß gemacht und dann behauptet, das müsse so.',
      'Unter dem riesigen Wetterhahn schläft man gut, bis er sich dreht.'] },
  ],
  neu: [
    { id: 'riesenrad', name: 'Riesenrad', gern: ['gross', 'ebene'], saetze: [
      'Das Riesenrad fährt seit dem letzten Stadtfest weiter, weil niemand den Schlüssel hat.',
      'Vom Riesenrad aus sieht man, wer seine Steuer auf dem Balkon macht.',
      'Eine Gondel im Riesenrad ist seit Jahren besetzt, und man klopft dort höflich an.'] },
    { id: 'gasometer', name: 'Gasometer', gern: ['ebene', 'gross'], saetze: [
      'Im alten Gasometer ist heute ein Museum für Dinge, die mal im Gasometer waren.',
      'Der Gasometer hallt so schön, dass dort sogar Behördenbriefe gut klingen.',
      'Auf dem Gasometer wächst eine Wiese, und ein Schaf hat hinauf-, aber nicht heruntergefunden.'] },
    { id: 'freibad', name: 'Freibad mit Rutsche', gern: ['klein', 'kueste'], saetze: [
      'Die Rutsche im Freibad ist wegen Rekordversuchen bis auf Weiteres überfüllt.',
      'Im Freibad liegt seit Mai ein Handtuch, und niemand wagt es wegzunehmen.',
      'Das Freibad hat auch im Winter offen, nur das Wasser ist dagegen.'] },
    { id: 'minigolf', name: 'Minigolfplatz', gern: ['klein', 'wald'], saetze: [
      'Auf dem Minigolfplatz hat noch niemand Bahn 7 geschafft, auch nicht ihr Erbauer.',
      'Der Minigolfplatz wurde zum Denkmal erklärt, bevor jemand den Ball wiederfand.',
      'Am Minigolfplatz werden mehr Verträge geschlossen als im Rathaus.'] },
    { id: 'kreisverkehr', name: 'Kreisverkehr mit Kunst', gern: ['kreuzung'], saetze: [
      'Im Kreisverkehr steht Kunst, und seit der Einweihung fährt ein Taxi darum herum.',
      'Die Kunst im Kreisverkehr heißt „Ohne Titel", die Leute haben andere Vorschläge.',
      'Der Kreisverkehr hat fünf Ausfahrten, und eine davon kennt kein Navi.'] },
    { id: 'hafenkran', name: 'Alter Hafenkran', gern: ['kueste'], saetze: [
      'Der alte Hafenkran hebt nichts mehr, aber er nickt, wenn man ihn grüßt.',
      'Auf dem alten Hafenkran gibt es ein Café mit drei Tischen und sehr ehrlichem Wind.',
      'Den alten Hafenkran hat jemand beim Umzug mitgebracht und nie wieder abgeholt.'] },
    { id: 'dachgarten', name: 'Dachgarten', gern: ['gross', 'wald'], saetze: [
      'Im Dachgarten wachsen Tomaten, Kräuter und der Streit um die Gießkanne.',
      'Der Dachgarten ist so dicht, dass die Post dort mit Kompass kommt.',
      'Auf dem Dachgarten summen Bienen, die angeblich Miete zahlen.'] },
    { id: 'parkschnecke', name: 'Parkhaus-Schnecke', gern: ['kreuzung', 'gross'], saetze: [
      'Die Parkhaus-Schnecke hat sieben Ebenen, und auf der achten parkt trotzdem jemand.',
      'In der Parkhaus-Schnecke fährt man nach oben, um in Ruhe nachzudenken.',
      'Die Parkhaus-Schnecke gewann einen Preis für Architektur und zwei für Geduld.'] },
    { id: 'sternwarte', name: 'Sternwarte', gern: ['huegel', 'kraft'], saetze: [
      'Die Sternwarte sucht seit Jahren Leben im All und findet vor allem Fliegen auf der Linse.',
      'In der Sternwarte brennt nachts Licht, was dort niemand für ein Problem hält.',
      'Die Kuppel der Sternwarte klemmt, darum kennt man hier ein Stück Himmel besonders gut.'] },
    { id: 'riesendonut', name: 'Riesen-Donut', gern: ['kreuzung', 'klein'], saetze: [
      'Der Riesen-Donut auf dem Backshop ist größer als der Backshop.',
      'Durch das Loch im Riesen-Donut fliegt jeden Abend dieselbe Möwe, und alle klatschen.',
      'Der Riesen-Donut war als Scherz gemeint und steht jetzt im Wappen.'] },
  ],
};

// ---------- Lage der Orte: erster Satz ----------

export const PLACE_WORDS = {
  stamm: ['ein Rastplatz', 'ein Lager', 'ein Großlager'],
  mittel: ['ein Weiler', 'ein Dorf', 'eine Stadt'],
  neu: ['eine Siedlung', 'ein Stadtteil', 'eine Großstadt'],
};

export const PLACE_LINES = {
  alle: {
    kueste: ['{ort}, {ein} am Ufer, hat mehr Boote als Leute, die rudern können.',
      'In {ort} riecht alles nach Wasser, sogar die Ausreden.',
      '{ort} wurde gegründet, weil jemand nicht weiterkonnte: Da war Wasser.'],
    wald: ['{ort}, {ein} zwischen Bäumen, wurde zweimal gegründet, weil man es nicht wiederfand.',
      'Um {ort} stehen so viele Bäume, dass man die netteren mit Namen grüßt.',
      'In {ort} kommt der Wald jedes Jahr einen Schritt näher, und alle tun, als merkten sie nichts.'],
    huegel: ['{ort}, {ein} am Hang, hat starke Waden und schwache Handkarren.',
      'In {ort} rollt alles, was man fallen lässt, zu den Nachbarn.',
      '{ort} liegt so hoch, dass man Besuch schon am Vortag sieht und sich verstecken kann.'],
    kreuzung: ['{ort}, {ein} an vielen Wegen, kennt jede Neuigkeit zuerst und meistens falsch.',
      'Nach {ort} führen so viele Wege, dass kaum jemand mit Absicht ankommt.',
      'In {ort} wollte man nur kurz rasten, und das ist jetzt Generationen her.'],
    kraft: ['Bei {ort} kribbelt der Boden, und alle behaupten, das seien die Schuhe.',
      '{ort}, {ein} neben einem Kraftort, schläft schlecht und träumt dafür in Farbe.',
      'In {ort} stehen allen die Haare zu Berge, was hier als Frisur gilt.'],
    gross: ['{ort}, {ein} mit viel Betrieb, hat für jede Meinung zwei Stammplätze.',
      'In {ort} leben so viele Leute, dass einige sich noch nie gestritten haben.'],
    klein: ['{ort}, {ein} mit wenig Betrieb, hat einen Weg und drei Meinungen dazu.',
      'In {ort} kennen sich alle, und genau das ist das Problem.',
      '{ort} ist so klein, dass Gerüchte dort im Kreis laufen.'],
    ebene: ['{ort}, {ein} auf flachem Land, gilt als ruhig, und darauf ist man dort laut stolz.',
      'Um {ort} ist es so flach, dass man dem Hund drei Tage beim Weglaufen zusieht.',
      '{ort} entstand, als jemand sagte: „Hier ist es auch nicht schlechter."'],
    immer: ['In {ort} wird erst gegrüßt und dann überlegt, wer das eigentlich war.',
      '{ort} hat einen Gründer, eine Gründerin und zwei Fassungen der Geschichte.',
      'In {ort} gilt man nach zwanzig Jahren als neu und nach vierzig als zugezogen.',
      '{ort} liegt genau dort, wo beim Kartenzeichnen ein Krümel lag.',
      'In {ort} schließt man die Türen nicht ab, man klemmt sie nur sehr entschieden zu.'],
  },
  stamm: {
    kueste: ['In {ort} zählt man die Jahre nach großen Fischen und die Fische nach Gefühl.'],
    wald: ['In {ort} hat jede Hütte einen Baum in der Mitte, weil der zuerst da war.'],
    huegel: ['{ort} ruft man von Hang zu Hang, darum hat hier niemand ein Geheimnis.'],
    kreuzung: ['In {ort} kreuzen sich die Pfade von fünf Sippen, und jede hat den Kessel vergessen.'],
    kraft: ['Bei {ort} summt der Fels, und die Ältesten summen vorsichtshalber mit.'],
    gross: ['In {ort} brennen so viele Feuer, dass die Nacht einen Umweg macht.'],
    klein: ['{ort} besteht aus drei Hütten und einer Ziege, die mitstimmen darf.'],
    ebene: ['Bei {ort} blieb die große Herde einmal stehen, und die Sippe tat es ihr nach.'],
  },
  mittel: {
    kueste: ['{ort} lebt vom Fisch, vom Fährgeld und vom Ziehen an fremden Seilen.'],
    wald: ['In {ort} gehört der Wald der Herrschaft, das Holz seltsamerweise allen.'],
    huegel: ['{ort} hat steile Gassen und das beste Rollgemüse weit und breit.'],
    kreuzung: ['{ort} hat vier Wirtshäuser, weil vier Straßen Durst machen.'],
    kraft: ['In {ort} läuten die Glocken manchmal von selbst, und der Glöckner bekommt trotzdem Lohn.'],
    gross: ['{ort} hat eine Mauer, zwei Tore und einen langen Streit über das dritte.'],
    klein: ['{ort} hat einen Schultheiß, einen Hahn und keine klare Rangfolge.'],
    ebene: ['Um {ort} steht das Korn so gerade, dass Nachbarn sich daran ein Beispiel nehmen sollen.'],
  },
  neu: {
    kueste: ['{ort} wirbt mit Wasserblick, gemeint ist an manchen Tagen der Keller.'],
    wald: ['{ort} wirbt mit Natur vor der Tür, und die Natur hat inzwischen geklingelt.'],
    huegel: ['{ort} hat Aufzüge, Aussicht und eine Seilbahn, die nur bergab fährt.'],
    kreuzung: ['In {ort} treffen sich sechs Buslinien, aber nie zur selben Zeit.'],
    kraft: ['In {ort} laden Telefone schneller, und niemand möchte wissen, warum.'],
    gross: ['{ort} schläft nie, was vor allem an der Müllabfuhr liegt.'],
    klein: ['{ort} hat eine Haltestelle, einen Automaten und große Pläne.'],
    ebene: ['{ort} entstand auf einem Parkplatz, der sich entwickeln wollte.'],
  },
};

const RING = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);

// Lage eines Orts: kueste, wald, huegel, kreuzung, kraft, gross, klein, ebene (mehrere möglich)
export function placeTags(state, sid) {
  const s = state.settlements[sid], tags = [];
  const around = (r) => RING.map(([c, q]) => [s.x + c * r, s.y + q * r]);
  const here = terrainAt(state.seed, s.x, s.y);
  if ([...around(90), ...around(150)].some(([x, y]) => isWater(state.seed, x, y))) tags.push('kueste');
  if (here === T.FOREST || around(110).filter(([x, y]) => terrainAt(state.seed, x, y) === T.FOREST).length >= 4) tags.push('wald');
  if (here === T.HILL || around(110).filter(([x, y]) => terrainAt(state.seed, x, y) === T.HILL).length >= 4) tags.push('huegel');
  if (state.roads.filter((r) => !r.until && (r.a === sid || r.b === sid)).length >= 4) tags.push('kreuzung');
  if (state.kraftorte.some((k) => Math.hypot(k.x - s.x, k.y - s.y) < 300)) tags.push('kraft');
  if (!tags.some((t) => t === 'wald' || t === 'huegel' || t === 'kueste')) tags.push('ebene');
  if (s.size === 2) tags.push('gross');
  if (s.size === 0) tags.push('klein');
  return tags;
}

// Plan der ganzen Karte: Wahrzeichen und Sätze je Ort, möglichst ohne Wiederholung.
// Hängt nur von Seed, Epoche und Lage ab; deshalb darf er zwischengespeichert werden.
const plans = new Map();

function planOf(state) {
  const key = `${state.epoch}|${state.seed}|${state.settlements.length}`;
  let plan = plans.get(key);
  if (plan) return plan;
  const salt = seedFromString(state.epoch) ^ state.seed;
  const marks = LANDMARKS[state.epoch], uses = marks.map(() => 0), at = marks.map(() => []);
  const usedLines = new Set();
  const lines = { ...PLACE_LINES.alle }, own = PLACE_LINES[state.epoch];
  plan = [];
  const order = state.settlements.map((s) => s.id).sort((a, b) => hash2(salt, a, 11) - hash2(salt, b, 11) || a - b);
  for (const sid of order) {
    const s = state.settlements[sid], tags = placeTags(state, sid);
    // Erst reihum jedes Wahrzeichen einmal, dabei das passendste; Doppelgänger weit auseinander
    const few = Math.min(...uses);
    let best = 0, score = -Infinity;
    marks.forEach((m, i) => {
      if (uses[i] > few) return;
      const near = at[i].some((o) => Math.hypot(o.x - s.x, o.y - s.y) < 700);
      const v = m.gern.filter((t) => tags.includes(t)).length * 2 - (near ? 3 : 0) + hash2(salt + i, sid, 5);
      if (v > score) { score = v; best = i; }
    });
    const second = uses[best]++;
    at[best].push(s);
    // Erster Satz: aus den Lagen dieses Orts, sonst einer, der überall stimmt
    const pool = [...tags.flatMap((t) => [...(own[t] || []), ...(lines[t] || [])])].filter((l) => !usedLines.has(l));
    const rest = lines.immer.filter((l) => !usedLines.has(l));
    const from = pool.length ? pool : rest.length ? rest : lines.immer;
    const first = from[Math.floor(hash2(salt, sid, 23) * from.length)];
    usedLines.add(first);
    plan[sid] = { mark: best, first, second: marks[best].saetze[second % marks[best].saetze.length] };
  }
  if (plans.size > 20) plans.clear();
  plans.set(key, plan);
  return plan;
}

// Wahrzeichen eines Orts: { id, name }. Bleibt die ganze Runde gleich.
export function landmarkOf(state, sid) {
  const { id, name } = LANDMARKS[state.epoch][planOf(state)[sid].mark];
  return { id, name };
}

// Zwei feste Sätze über einen Ort
export function townStory(state, sid) {
  const p = planOf(state)[sid], s = state.settlements[sid];
  return `${fill(p.first, { ort: s.name, ein: PLACE_WORDS[state.epoch][s.size] })} ${p.second}`;
}

// ---------- Fassungen häufiger Meldungen ----------
// Bei den Ereignissen kommt der Text aus data/events.js als weitere Fassung dazu.

export const VARIANTS = {
  stamm: {
    plague: ['In {s} glühen die Stirnen, nicht vor Eifer. Ein Wolkenruf könnte heilen.', 'Halb {s} liegt unter Fellen und stöhnt im Takt. Regen täte gut, am besten gerufener.'],
    fest: ['{s} feiert, weil die Beeren reif sind. Oder überreif. Die Stimmung ist bestens.', 'In {s} wird getrommelt, bis die Nachbarn mittrommeln. Alle hören gern zu.'],
    pilger: ['Eine Sippe sucht ein neues Feuer. Höflich, aber mit viel Gepäck.', 'Wanderer kommen über den Hügel. Sie fragen nach dem Weg und nach dem Sinn.'],
    komet: ['Ein Stern mit Schweif! Die Alten sagen, der sei schon immer zu spät gekommen.', 'Am Himmel brennt etwas und fällt nicht herunter. Das gibt zu denken.'],
    duerre: ['Der Fluss ist nur noch eine Meinung. Dürre! Die Vorräte schrumpfen.', 'Kein Regen, kein Korn. Die Gruben leeren sich schneller, als man zählen kann.'],
    finsternis: ['Jemand hat die Sonne zugedeckt! Solange es dunkel ist, kosten Wunder die Hälfte.', 'Mittag ohne Licht. Die Ziegen gehen schlafen. Wunder kosten jetzt die Hälfte.'],
    fund: ['Ein Fuchs hat etwas Glänzendes ausgegraben. Es gehört dem, der zuerst da ist.', 'Kinder erzählen von einem Loch voller Glitzer. Wer zuerst kommt, darf hineingreifen.'],
    aufstand: ['In {s} trommeln sie, aber nicht vor Freude. Man will ein Wort hören. Jetzt.', '{s} murrt so laut, dass die Vögel umziehen.'],
    wolfswinter: ['Es riecht nach Schnee und nach Wolf. Die Nächte werden lang, haltet die Feuer am Brennen.', 'Wolfswinter! Die Dunkelheit hat Verstärkung mitgebracht. Haltet die Orte hell.'],
  },
  mittel: {
    plague: ['In {s} husten sie im Chor. Eine Heilquelle könnte helfen.', 'Der Bader von {s} hat aufgegeben und liegt daneben. Eine Heilquelle täte gut.'],
    fest: ['In {s} ist Kirmes. Der Bürgermeister hat den Hut verloren und ist sehr zugänglich.', '{s} feiert die Ernte mit drei Spielleuten, die einander nicht mögen. Die Ohren sind offen.'],
    pilger: ['Pilger mit Blasen an den Füßen und Fragen im Kopf sind unterwegs.', 'Ein Pilgerzug singt sich durchs Land. Den Text kennt nur die erste Reihe.'],
    komet: ['Ein Schweifstern! Drei Gelehrte erklären ihn, jeder anders.', 'Am Himmel steht ein Komet. Die Leute schauen hoch und dann zu ihren Propheten.'],
    duerre: ['Das Korn ist kurz geblieben, die Gesichter lang. Missernte! Die Vorräte schrumpfen.', 'Hagel, Käfer und schlechte Laune: Missernte. Die Vorräte schrumpfen.'],
    finsternis: ['Die Sonne schließt mitten am Tag. Solange es dunkel ist, kosten Wunder die Hälfte.', 'Sonnenfinsternis! Der Nachtwächter ist verwirrt, und Wunder kosten die Hälfte.'],
    fund: ['Im Wald steht eine Kiste ohne Besitzer. Das ändert sich, sobald jemand ankommt.', 'Ein Fuhrmann hat etwas Schweres verloren und schämt sich. Wer es zuerst findet, behält es.'],
    aufstand: ['{s} hat eine Liste mit Beschwerden. Sie ist an die Tür genagelt. An deine, sagen viele.', 'In {s} läuten sie Sturm. Man will reden, und zwar laut.'],
    turnier: ['Turnier! Wer oben sitzt, vergibt die Gunst neu, je nach Laune und Lanze.', 'Fanfaren, Pferde, Wurststände: Das Turnier mischt die Gunst der Herren neu.'],
  },
  neu: {
    plague: ['Ganz {s} ist krankgeschrieben. Eine Heilungsshow käme gut an.', 'In {s} ist der Tee ausverkauft. Etwas geht um, und es braucht eine Heilungsshow.'],
    fest: ['{s} hat eine Straße gesperrt, diesmal zum Tanzen. Alle sind gut gelaunt.', 'Foodtrucks in {s}! Wer satt ist, hört zu.'],
    pilger: ['Eine Reisegruppe „Sinn und Seele" ist gelandet. Halbpension.', 'Dreißig Leute mit Yogamatten suchen einen Ort, der etwas mit ihnen macht.'],
    komet: ['Ein Komet! Die App zeigt „selten", die Leute zeigen nach oben.', 'Alle filmen den Kometen. Danach fragen sie, was er bedeutet.'],
    duerre: ['Die Kurse fallen, die Mundwinkel auch. Wirtschaftskrise! Die Spenden brechen ein.', 'Krise! Selbst das Kleingeld ist vorsichtig geworden. Die Spenden brechen ein.'],
    finsternis: ['Sonnenfinsternis! Die Schutzbrillen sind ausverkauft, und Wunder kosten die Hälfte.', 'Mittags gehen die Straßenlaternen an. Finsternis! Solange kosten Wunder die Hälfte.'],
    fund: ['Jemand hat einen Koffer verloren und will es nicht gewesen sein. Wer zuerst kommt, hat ihn.', 'Ein Paket ohne Absender steht im Grünen. Der Lieferstatus: „Hol es dir."'],
    aufstand: ['In {s} hängen Transparente. Die Rechtschreibung ist gut, die Stimmung nicht.', '{s} streikt gegen den Glauben, bis jemand persönlich vorbeikommt.'],
    trend: ['Du bist nicht im Trend, der Trend ist bei dir: Eine Minute lang zählt jede Sendung doppelt.', 'Alle wollen gerade erleuchtet werden! Eine Minute lang zählt Senden doppelt, Skandal prallt ab.'],
  },
  alle: {
    fundDu: ['Gefunden: +{n} {was}!', 'Du bist zuerst da: +{n} {was}.', 'Einmal bücken, +{n} {was}. So leicht kann es sein.'],
    fundAndere: ['{wer} war zuerst am Fundort.', '{wer} winkt dir vom Fundort aus zu. Mit vollen Händen.', 'Der Fund ist weg, und {wer} pfeift sehr unschuldig.'],
    ruhe: ['Du sprichst mit den Leuten in {s}. Die Mistgabeln sinken.', '{s} hört dir zu und schämt sich ein bisschen. Der Aufstand ist vorbei.', 'Du bist gekommen, das reicht {s} schon. Es gibt Suppe statt Streit.'],
    aufruhr: ['Der Aufstand in {s} hat dich jeden fünften Anhänger dort gekostet.', '{s} hat vergeblich auf dich gewartet. Jeder fünfte Anhänger dort ist gegangen.', 'In {s} ist die Geduld aus. Jeder fünfte Anhänger dort sucht sich etwas Neues.'],
    geheilt: ['{s} ist geheilt. Die Menschen jubeln dir zu!', '{s} steht wieder auf und will dich umarmen. Alle auf einmal.', 'In {s} ist die Seuche vorbei. Man benennt eine Suppe nach dir.'],
    geweiht: ['{s} ist dir geweiht.', '{s} gehört jetzt zu dir, mit allen Hühnern.', 'In {s} hängt dein Zeichen über jeder Tür. {s} ist dir geweiht.', '{s} hat sich entschieden: für dich.'],
    entweiht: ['{s} ist nicht länger geweiht.', '{s} nimmt dein Zeichen von der Tür. Der Ort ist nicht länger geweiht.', 'In {s} schaut man an dir vorbei. Die Weihe ist dahin.'],
    rueckkehr: ['Du kehrst in {s} zurück!', 'In {s} klopft es von innen. Du bist wieder da!', '{s} staunt: Du bist zurück und möchtest frühstücken.'],
    zwietracht: ['Jemand sät Zwietracht in {s}! Glaube −{n}.', 'In {s} flüstert es hinter jeder Hand. Glaube −{n}.', '{s} glaubt plötzlich an das Gegenteil. Glaube −{n}.'],
  },
};
export const VARIANT_KINDS = [...new Set(Object.values(VARIANTS).flatMap((v) => Object.keys(v)))];

// ---------- Rivalen reden ----------
// drohung: gegen dich · niederlage: es lief schlecht · pakt · neid: dir gelingt etwas
// triumph: ihnen gelingt etwas · erhebung: sie erheben sich

export const SAY = {
  eiferer: {
    drohung: ['Ich komme. Bring Stühle mit, es dauert.', 'Dein Glaube wackelt. Ich höre es bis hierher.', 'Das merke ich mir. In Großbuchstaben.',
      'Du hast angefangen. Ich höre damit auf. Mit dir.', 'Meine Geduld war kurz. Jetzt ist sie vorbei.', 'Ich predige dich in Grund und Boden!', 'Pack schon mal. Nur das Nötigste.'],
    niederlage: ['Die Sonne stand falsch!', 'Ich habe nur kurz Luft geholt.', 'Wer lacht da? Ich habe ALLES gehört.', 'Verloren? Ich nenne es: laut aufgehört.',
      'Noch mal! Sofort! Nach einer kleinen Pause.', 'Das zählt nicht. Ich hatte noch nicht geschrien.'],
    pakt: ['Gut. Ich schreie dann in die andere Richtung.', 'Ein Pakt. Fühlt sich an wie zu enge Schuhe.', 'Frieden. Wie lange noch?', 'Ich verspreche, leiser zu drohen.',
      'Du auf der einen Seite, ich auf der anderen. Und Finger weg von meiner Fackel.', 'Einverstanden. Aber ich gucke weiter böse.'],
    neid: ['Hübsch. Und wo ist das Feuer?', 'Das klatschen die nur, weil ihnen kalt ist.', 'Ich hätte das lauter gemacht.', 'Freu dich ruhig. Freude macht unaufmerksam.',
      'Na und? Ich habe heute schon dreimal gewonnen. Gegen mich.', 'Glück! Reines, freches Glück!'],
    triumph: ['HA!', 'So klingt Wahrheit: laut und mit Echo.', 'Seht ihr? Man muss nur wollen. Und brüllen.', 'Noch eine Flamme mehr. Es wird gemütlich.',
      'Ich habe gewonnen, und meine Stimme ist noch da!', 'Schreibt das auf. Groß.'],
    erhebung: ['Platz da oben! Ich komme mit Anlauf!', 'Der Himmel hat lange genug geschwiegen. Ich nicht.', 'Schaut her! Alle! Auch du dahinten!', 'Ich steige auf. Wer stört, wird angestrahlt.',
      'Heute werde ich so laut, dass man mich morgen noch hört.', 'Macht das Licht aus. Ich übernehme.'],
  },
  baumeister: {
    drohung: ['Ich reiße nichts ab. Ich plane nur um dich herum. Eng.', 'Deine Mauern sind aus Hoffnung. Meine aus Stein.', 'Ich habe deinen Grundriss gesehen. Mein Beileid.',
      'Das wird teuer. Ich schreibe schon.', 'Du stehst auf meinem Bauplatz.', 'Ein Riss genügt. Ich weiß, wo er ist.'],
    niederlage: ['Das war ein tragender Fehler.', 'Gut. Dann eben mit mehr Pfosten.', 'Ich hatte gesagt: erst trocknen lassen!', 'Der Plan war richtig. Die Welt war schief.',
      'Eingestürzt ist es sehr ordentlich.', 'Ich messe nach. Allein, bitte.'],
    pakt: ['Eine Brücke zwischen uns. Belastbar bis zwei Ochsen.', 'Abgemacht. Ich baue dir ein Tor. Von meiner Seite abschließbar.', 'Handschlag. Vorsicht, Mörtel.', 'Endlich jemand, der Fundamente zu schätzen weiß.',
      'Der Pakt steht. Ich habe ihn abgestützt.', 'Wir teilen uns die Leiter. Dienstags du.'],
    neid: ['Ganz nett. Wer hat das verfugt?', 'Es steht. Noch.', 'So baut man, wenn man es eilig hat.', 'Respekt. Schief, aber Respekt.',
      'Das hätte ein Dach verdient.', 'Ich gratuliere und lege unauffällig eine Wasserwaage an.'],
    triumph: ['Gerade. Fest. Meins.', 'Man sieht es von drei Dörfern aus. So war es gedacht.', 'Fertig vor der Zeit. Rahmt diesen Tag ein.', 'Stein auf Stein, und keiner musste schreien.',
      'Das hält länger als jede Predigt.', 'Bitte nicht anlehnen. Nur staunen.'],
    erhebung: ['Letzte Etage. Vorsicht, Himmel.', 'Ich habe die Treppe selbst gebaut. Natürlich komme ich an.', 'Von hier oben sieht man jede schiefe Hütte.', 'Richtfest! Ich bin der Kranz.',
      'Bitte den Bauplatz räumen, hier entsteht eine Gottheit.', 'Das Fundament war ich. Das Dach bin ich auch.'],
  },
  wanderer: {
    drohung: ['Ich gehe hier nur spazieren. Durch alle deine Orte.', 'Deine Leute wollten mal raus. Ich habe eine Karte.', 'Ich will keinen Streit. Ich will nur deinen Weg.',
      'Dreh dich nicht um. Ich bin längst vorbei.', 'Du stehst. Ich gehe. Rate, wer weiter kommt.', 'Schöne Orte hast du. Ich nehme sie mit.'],
    niederlage: ['Kurze Rast. Sehr kurze.', 'Falsch abgebogen. Passiert.', 'Ich habe nur einen Stein im Schuh.', 'Der Weg ist das Ziel. Zum Glück, denn das Ziel ist weg.',
      'Dann laufe ich eben außen herum.', 'Auch rückwärts ist eine Richtung.'],
    pakt: ['Fein. Wir teilen uns den Schatten.', 'Komm mit! Du trägst den Proviant.', 'Ein Freund am Weg ist besser als eine Bank. Fast.', 'Abgemacht. Ich winke, wenn ich vorbeikomme.',
      'Dein Feuer, meine Geschichten. Das reicht für lange.', 'Frieden! Dann kann ich die guten Sandalen schonen.'],
    neid: ['Schön hast du es. Mir wäre es zu fest.', 'So viele Leute! Und alle sitzen?', 'Ich habe davon unterwegs gehört. Übertrieben, dachte ich.', 'Glückwunsch. Bleibst du etwa hier?',
      'Das kann man sich ansehen. Einmal rundherum.', 'Du sammelst Orte wie ich Blasen.'],
    triumph: ['Hier war ich noch nicht. Jetzt gehört es mir.', 'Sie sind mitgegangen! Einfach so!', 'Wer viel geht, wird viel gefunden.', 'Noch ein Ort, noch ein Stempel im Kopf.',
      'Der Wind war auf meiner Seite. Der ist auch viel unterwegs.', 'Und das alles zu Fuß.'],
    erhebung: ['Jetzt gehe ich nach oben. Da war ich noch nie.', 'Der letzte Weg ist steil. Ich habe Brote dabei.', 'Bleibt nicht stehen, schaut nur kurz hoch!', 'Oben soll es keine Straßen geben. Perfekt.',
      'Ich setze mich. Zum ersten Mal. Merkt euch das.', 'Zwei Schritte noch. Dann fliegen die Sandalen.'],
  },
  intrigant: {
    drohung: ['Ich? Ich habe gar nichts gesagt. Frag deine Leute.', 'Man redet über dich. Ich habe nur angefangen.', 'Pass auf dich auf. Das meine ich zu achtzig Prozent nett.',
      'Ich kenne dein Geheimnis. Das andere auch.', 'Wie geht es deinen Freunden? Meinen, meine ich.', 'Es wäre schade um deinen guten Ruf. Wirklich. Schade.'],
    niederlage: ['Interessant. Sehr interessant. Wer wusste davon?', 'Das war Absicht. Fragt nicht, welche.', 'Ich ziehe mich zurück. Hinter den Vorhang.', 'Jemand hat geplaudert. Hoffentlich war ich es.',
      'Verloren haben nur die, die mir geglaubt haben.', 'Notiz an mich: Plan B war Plan A.'],
    pakt: ['Vertrau mir. Das tun die wenigsten zweimal.', 'Wunderbar! Unterschreib hier, hier und blind.', 'Freunde für immer. Das Wort ist dehnbar.', 'Meine Hand darauf. Die andere bleibt hinter dem Rücken.',
      'Wir zwei gegen alle! Sag es ruhig weiter. Oder nein.', 'Ein Pakt! Ich hatte ihn schon vorbereitet. Mehrere.'],
    neid: ['Beeindruckend. Wer hat dir geholfen? Nur Namen, bitte.', 'Wie schön für dich. Ich notiere es.', 'Ich freue mich. Siehst du? So sieht das aus.', 'Das hast du ganz allein geschafft? Sagt man das so?',
      'Genieß es. Gerade jetzt. Heute.', 'Ich habe allen erzählt, wie bescheiden du bist.'],
    triumph: ['Ich weiß gar nicht, wie das passiert ist. Doch.', 'Alle haben zugestimmt. Einige sogar freiwillig.', 'Ein Zufall jagt den nächsten. Ich halte die Leine.', 'Danke, danke. Dankt vor allem mir.',
      'Drei Briefe, zwei Lügen, ein Sieg.', 'Schaut nicht mich an. Schaut, was ich habe.'],
    erhebung: ['Ich wollte nie nach oben. Ihr habt mich überredet. Erinnert ihr euch?', 'Von oben hört man alles. Endlich.', 'Bitte bleibt sitzen. Es ist längst beschlossen.', 'Der Himmel schuldet mir noch etwas.',
      'Fast da. Hat jemand den Zweitschlüssel?', 'Ich verspreche, ein nahbares Rätsel zu bleiben.'],
  },
  asket: {
    drohung: ['Ich habe Zeit.', 'Du hast so viel. Es wird dich bremsen.', 'Mein Schweigen kommt näher.', 'Ich habe auf Schlaf verzichtet. Auf dich verzichte ich auch.',
      'Dein Hunger verrät dich.', 'Drei Atemzüge. Dann bin ich da.'],
    niederlage: ['Gut. Wieder etwas weniger.', 'Ich spüre nichts. Das üben wir hier.', 'Schmerz ist auch nur Besuch.', 'Ich habe den Sieg losgelassen. Er war schwer.',
      'Kaltes Wasser. Dann weiter.', 'Das nehme ich als Übung.'],
    pakt: ['Ja.', 'Wir schweigen ab jetzt gemeinsam.', 'Kein Fest, bitte. Ein Nicken genügt.', 'Ich teile mit dir, was ich habe: Ruhe.',
      'Ein Pakt wiegt nichts. Das gefällt mir.', 'Frieden. Er passt in eine leere Schale.'],
    neid: ['Viel Glanz. Wer putzt das?', 'Ich gönne es dir. Das ist meine heutige Übung.', 'Mehr. Immer mehr. Und dann?', 'Schön. Ich hatte einmal eine Schüssel.',
      'Applaus ist auch nur Lärm mit Händen.', 'Du siehst müde aus vom Haben.'],
    triumph: ['Es ging von selbst. Nach neun Jahren.', 'Wenige. Aber sie blinzeln nicht.', 'Ich erlaube mir ein Lächeln. So. Vorbei.', 'Ein Reiskorn mehr auf der Waage.',
      'Stille hat gewonnen. Sagt es leise.', 'Gut. Zurück an die Arbeit.'],
    erhebung: ['Ich lege jetzt auch das Gewicht ab.', 'Oben ist es kalt. Angenehm.', 'Ich steige auf. Bitte keine Musik.', 'Wer nichts trägt, kommt leicht hinauf.',
      'Nur noch der Boden hält mich. Er zittert.', 'Es wird still. Sehr, sehr still.'],
  },
  prasser: {
    drohung: ['Ich lade deine Leute ein. Alle. Mit Nachtisch.', 'Du wirst staunen, was ein voller Tisch anrichtet.', 'Noch lächle ich. Das liegt am Braten.', 'Ich kaufe dir den Boden unter den Füßen weg. In bar.',
      'Bei mir gibt es Nachschlag. Bei dir gibt es Ärger.', 'Vorsicht, ich habe schon größere Portionen geschafft.'],
    niederlage: ['Mir ist der Appetit vergangen. Kurz.', 'Wer hat den Deckel vom Topf gelassen?', 'Das war schwer verdaulich.', 'Gut, dann heute nur vier Gänge.',
      'Bringt mir etwas Süßes. Es ist ernst.', 'Verloren. Aber satt!'],
    pakt: ['Setz dich! Der Pakt ist gleich gar.', 'Auf uns! Wer hat den Korken?', 'Du bringst den Salat. So fängt Freundschaft an.', 'Abgemacht. Mein Tisch ist dein Tisch. Mein Teller nicht.',
      'Frieden macht hungrig. Zum Glück.', 'Ein Bündnis mit Soße. Herrlich.'],
    neid: ['Bravo! Und wo gibt es hier etwas zu essen?', 'Ein schöner Erfolg. Etwas trocken.', 'So viele Gäste, und keiner kaut?', 'Ich applaudiere, sobald ich die Hände frei habe.',
      'Gut gemacht. Mit Butter wäre es perfekt.', 'Feierst du das etwa ohne mich?'],
    triumph: ['Eine Runde für alle! Zwei für mich!', 'Das schmeckt nach mehr.', 'Man muss die Leute nur dort abholen, wo sie Hunger haben.', 'Gewonnen! Rückt die Tische zusammen!',
      'Ich habe geteilt. Jetzt habe ich mehr. Komisch, oder?', 'Das kommt auf die Speisekarte.'],
    erhebung: ['Heute wird im Himmel gedeckt!', 'Ich steige auf. Haltet mir den Teller nach.', 'Oben ist noch ein Platz frei. Zwei, wenn ich sitze.', 'Der Himmel hängt voller Würste. Ich habe sie bestellt.',
      'Kommt alle! Göttlichkeit gibt es heute umsonst.', 'Ein letzter Gang. Nach oben.'],
  },
  spiegel: {
    drohung: ['Ich mache, was du machst. Nur in deinen Orten.', 'Dreh dich um. Nein, andersherum. Zu spät.', 'Du bist gut. Ich bin die verbesserte Fassung.', 'Ich weiß, was du denkst. Ich hatte es zuerst.',
      'Bald fragt man dich, ob du mich nachmachst.', 'Was du kannst, kann ich seit eben auch.'],
    niederlage: ['Genau wie du neulich. Weißt du noch?', 'Das habe ich mir falsch abgeschaut.', 'Ich habe nur gezeigt, wie es bei dir aussähe.', 'Fehler kopiere ich auch. Aus Treue.',
      'Spiegelverkehrt war das ein Sieg.', 'Merkt euch das Gesicht. Es war deins.'],
    pakt: ['Einverstanden. Das wollte ich gerade sagen. Du auch?', 'Wir passen zusammen. Eigentlich sind wir eins.', 'Ein Pakt! Wer von uns bin jetzt ich?', 'Ich verspreche dir alles, was du mir versprichst.',
      'Gib mir die Hand. Die andere linke.', 'Zwei gleiche Meinungen. Praktisch.'],
    neid: ['Das sah gut aus. Mach es noch mal, langsamer.', 'Darf ich kurz mitschreiben?', 'Genau so hatte ich es vor. Frag, wen du willst.', 'Toller Einfall von mir.',
      'Wie hast du den linken Arm gehalten?', 'Ich gratuliere uns.'],
    triumph: ['Kommt dir das bekannt vor?', 'Gelernt habe ich das bei den Besten. Bei mir.', 'Das Original wäre jetzt stolz.', 'Siehst du, so war deine Idee gemeint.',
      'Nachgemacht? Vorgemacht!', 'Du darfst es gern zurückkopieren.'],
    erhebung: ['Ich steige auf. Du hättest das auch gleich getan.', 'Schau genau hin. Diesmal kopierst du.', 'Von oben sehe ich aus wie du. Nur höher.', 'Einer von uns wird Gott. Ich habe uns eingetragen.',
      'Der Thron stand so da. Du hast ihn doch auch gesehen.', 'Jetzt übe ich etwas Neues: der Erste sein.'],
  },
};

// ---------- Legende ----------
// Je Zeile ein Satz über dich in der Vergangenheit. {ort} {ort2} {wen} {wem} {stufe} {name}

export const LEGEND = {
  // {gott} steht immer im Nominativ, damit jeder Name passt
  anfang: {
    stamm: ['Als die Feuer noch klein waren, hatte {gott} in {ort} genau eine Stimme: deine.', 'Die Alten erzählen, {gott} habe in {ort} zum ersten Mal gehustet, und du habest es übersetzt.', 'Es war eine kalte Nacht in {ort}, und {gott} brauchte dringend eine Stimme.'],
    mittel: ['Es war einmal in {ort}, da stiegst du auf eine Kiste, und {gott} räusperte sich.', 'In der Chronik von {ort} steht zwischen zwei Suppenflecken: Heute sprach {gott}, und zwar durch dich.', 'Zu {ort}, an einem Markttag ohne Wurst, meldete sich {gott} zum ersten Mal zu Wort.'],
    neu: ['Angefangen hat es in {ort}: ein geliehener Lautsprecher, drei Leute, und dann sprach {gott}.', 'Der erste Beitrag aus {ort} hieß „Wer ist eigentlich {gott}?" und gefiel drei Leuten, dich eingerechnet.', 'In {ort} hing eines Morgens ein Zettel an der Laterne: {gott} sucht Mitwirkende.'],
  },
  taten: {
    zorn: ['Bei {ort} hast du den Himmel rufen lassen, und er kam sofort.', 'Dein Zorn traf {ort}, und seitdem klopft man dort an, bevor man lügt.'],
    verrat: ['Du gabst {wem} dein Wort und nahmst es wieder mit nach Hause.', 'Den Pakt mit {wem} hast du gebrochen, sauber in der Mitte.'],
    verraten: ['{wen} nanntest du Freund, bis der Pakt dir um die Ohren flog.', 'Der Verrat von {wem} tat weh, aber er ergab ein gutes Lied.'],
    pakt: ['Mit {wem} teiltest du eine Weile Weg, Brot und Misstrauen.'],
    sieg: ['Bei {ort} standest du {wem} gegenüber, und nur du standest danach noch.', 'Du hast {wen} im Duell besiegt, und der Staub brauchte drei Tage, um sich zu setzen.'],
    niederlage: ['Bei {ort} hat {wen} dich zu Fall gebracht, und die Leute hielten den Atem für dich an.', 'Gegen {wen} bist du gefallen und hast dabei, heißt es, noch gezwinkert.'],
    fest: ['In {ort} gabst du ein Fest, von dem einige bis heute nicht zurück sind.', 'Beim Fest von {ort} hast du bewiesen, dass Glaube durch den Magen geht.'],
    wegbruch: ['Zwischen {ort} und {ort2} ließest du den Weg verschwinden und zeigtest auf das Wetter.'],
    heilung: ['Als {ort} krank lag, kamst du, und das Fieber hatte plötzlich einen anderen Termin.', '{ort} wurde gesund, und niemand dort lässt sich ausreden, dass du es warst.'],
    tempel: ['In {ort} stand bald dein erstes großes Haus, mit einer Tür, die klemmte wie das Schicksal.', 'Dein erstes großes Haus wuchs in {ort}, Bogen um Bogen.'],
    aufstieg: ['Aus dir wurde {stufe}, und das ganz ohne Prüfung.', 'Man nannte dich nun {stufe}, erst im Scherz und dann im Stehen.'],
    weihe: ['{ort} schenkte dir sein ganzes Herz und ein halbes Huhn.'],
    freibrief: ['Den Freibrief von {ort} trugst du so lange bei dir, bis man ihn riechen konnte.'],
    skandal: ['Dann kam alles heraus, sogar das mit dem Whirlpool, und du bliebst trotzdem.'],
    findelkind: ['In {ort} nahmst du ein Findelkind auf, und es nahm dich auch.'],
    fluechtlinge: ['Als Fremde vor {ort} standen, rücktest du zur Seite und sie rückten nach.'],
    streit: ['In {ort} hast du einen Streit geschlichtet, an den sich heute nur noch die Anwälte erinnern.'],
    falscher: ['In {ort} trat ein falscher Prophet auf, und du warst zum Glück echter.'],
    beruhigt: ['In {ort} standst du allein vor den Mistgabeln und fragtest, wer gekocht habe.'],
    aufgegeben: ['In {ort} wartete man auf dich, und du kamst einen Aufstand zu spät.'],
    gekniffen: ['Dem Duell mit {wem} bist du ausgewichen, was heute als Weisheit gilt.'],
    abwerbung: ['Viele, die anderen folgten, folgten bald dir, und einige brachten Stühle mit.'],
    ueberlaufen: ['{name} verließ dich für {wen}, und der Platz am Feuer blieb lange warm.'],
    spaltung: ['In {ort} spaltete sich deine Lehre, denn zwei hatten verschieden zugehört.'],
    fund: ['Bei {ort} fandest du, was andere noch suchten.'],
    thron: ['Bei {ort} ließest du einen Thron errichten, vorerst ohne Lehne.'],
    erhebung: ['Bei {ort} begann deine Erhebung, und selbst die Vögel flogen einen Bogen.'],
    gescheitert: ['Einmal schon warst du dem Himmel nah, dann fiel alles noch einmal herunter.'],
    abgewehrt: ['Einmal blieb dir der Donner im Hals stecken, und alle haben es gehört.'],
    schildkroete: ['Ein Stück des Weges gingst du mit einer Schildkröte, die einen Wald trug.'],
    papierwal: ['Ein Wal aus Papier grüßte dich vom Wasser her, und du grüßtest zurück.'],
    brief: ['Du brachtest einen verlorenen Brief nach {ort}, und dort wurde lange geweint und dann gelacht.'],
    singstein: ['Mit einem singenden Stein hast du die zweite Stimme geübt.'],
    doppelgaenger: ['In {ort} begegnetest du dir selbst und behieltst recht.'],
    scherenkind: ['Ein Kind schnitt dir mit der Schere einen Weg nach {ort2}, den es vorher nicht gab.'],
    tuer: ['Du gingst durch eine Tür, die nirgends stand, und kamst bei {ort} heraus.'],
    vogelscheuche: ['Bei {ort} nickte dir eine Vogelscheuche zu, und das Feld bekehrte sich.'],
    wolke: ['Eine kleine Wolke lief dir hinterher wie ein Hund und regnete, wo es nötig war.'],
    huhn: ['Den besten Rat deines Lebens gab dir ein Huhn.'],
  },
  rivale: {
    erhebung: ['{wer} griff nach dem Himmel und bekam ihn beinahe zu fassen.'],
    gescheitert: ['{wer} wollte aufsteigen und kam auf demselben Weg wieder herunter.'],
  },
  leer: ['Viel ist nicht überliefert, außer dass es meistens windig war.', 'Von großen Taten schweigt die Überlieferung, sie räuspert sich nur.', 'Was danach geschah, weiß niemand genau, und alle erzählen es gern.'],
  ende: {
    sieg: ['Nach {min} Minuten stieg {gott} zum Himmel auf, und unten hielt jemand die Leiter.', 'Dann ging über dem Papierhimmel ein Licht an, und es war {gott}.'],
    gott: ['Am Ende aber saß {wer} oben, und du hattest die schlechtere Aussicht.', 'Dann stieg {wer} hinauf, und deine Geschichte wurde zur Fußnote mit Charme.'],
    duell: ['Dein letztes Duell verlorst du, deine Haltung nicht.', 'Der letzte Funke verlosch, und es roch noch lange nach Kerze.'],
    leer: ['Zuletzt hörte niemand mehr zu, und du hast trotzdem zu Ende gesprochen.', 'Am Ende gingen alle nach Hause, denn es gab dort Suppe.'],
    offen: ['Wie es ausgeht, ist noch nicht ausgeschnitten.', 'Der Rest liegt noch als ganzer Bogen auf dem Tisch.'],
  },
  schluss: {
    stamm: ['Wenn das Feuer knackt, sagen die Alten: Da lacht jemand mit.', 'Seitdem lässt man am Feuer einen Platz frei, für alle Fälle.'],
    mittel: ['So steht es geschrieben, und der Schreiber war fast nüchtern.', 'Wer es nicht glaubt, zahlt die nächste Runde.'],
    neu: ['Es gibt dazu eine Serie, aber das Original war besser.', 'Quelle: alle, die dabei waren, und viele, die es behaupten.'],
  },
  beiname: ['Bis heute fragt man: War das nicht die Gestalt {beiname}?', 'In die Überlieferung ging jemand ein {beiname}, und das bist du.'],
};
