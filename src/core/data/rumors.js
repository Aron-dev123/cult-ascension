// Gerüchte. Jede Tat hat Texte über dich (du) und über Rivalen (er), je Epoche und für alle.
// {ort} {ort2} Orte · {wer} Name des Handelnden · {wen} {wem} Gegenüber („dich"/„dir", wenn du es bist)
// {stufe} Rang · {name} Jünger. Ein Text gilt nur, wenn alle seine Platzhalter bekannt sind.
// Texte unter „alle" bekommen einen Anfang aus OPENINGS. Höchstens 140 Zeichen, auch mit langen Namen.

export const OPENINGS = {
  stamm: ['Am Feuer heißt es: ', 'Die Fischer sagen: ', 'Bei den Hütten hört man: ', 'Die Alten murmeln: ', 'Die Kinder rufen: '],
  mittel: ['Auf dem Markt heißt es: ', 'Im Wirtshaus hört man: ', 'Am Brunnen flüstert man: ', 'Ein Händler schwört: ', 'Die Bäckerin weiß: '],
  neu: ['Im Netz steht: ', 'In der Bahn hört man: ', 'Ein Podcast behauptet: ', 'Aus dem Gruppenchat: ', 'Eilmeldung, unbestätigt: '],
};

export const RUMORS = {
  zorn: {
    alle: { du: ['Seit deinem Wunder bei {ort} grüßt man erst dich und dann das Wetter.'], er: ['{wer} hat bei {ort} gezürnt. Angeblich ging es um einen Löffel.'] },
    stamm: { du: ['Seit dem Blitz bei {ort} verbeugen sich sogar die Ziegen vor dir.'], er: ['Bei {ort} hat es geblitzt. {wer} behauptet, das sei nur Räuspern gewesen.'] },
    mittel: { du: ['In {ort} richtet man die Wetterfahne jetzt nach deiner Laune aus.'], er: ['Über {ort} fiel Himmelsfeuer. {wer} schickt eine Rechnung für die Beleuchtung.'] },
    neu: { du: ['Nach dem Blackout bei {ort} verkauft jemand Kerzen mit deinem Gesicht.'], er: ['Blackout bei {ort}. {wer} nennt es „eine kreative Pause".'] },
  },
  abgewehrt: {
    alle: { du: ['Dein letzter Donner blieb im Hals stecken. Man hat höflich weggesehen.'], er: ['{wer} hat gezürnt, und nichts fiel um. Man bot einen Stuhl an.'] },
  },
  verrat: {
    alle: { du: ['Dein Pakt mit {wem} hielt kürzer als ein Käse in der Sonne.'], er: ['{wer} hat den Pakt mit {wem} gebrochen und danach nach dem Weg gefragt.'] },
    stamm: { du: ['Du hast {wem} die Hand gegeben und sie dann zurückverlangt. So etwas spricht sich herum.'], er: ['{wer} hat mit {wem} Brot geteilt und dann das Messer behalten. Und das Brot.'] },
    mittel: { du: ['Das Siegel unter deinem Pakt mit {wem} war noch warm. Die Schreiber sind empört.'], er: ['{wer} hat den Vertrag mit {wem} gelesen, gelacht und gefaltet. Zu einem Vogel.'] },
    neu: { du: ['Du hast {wen} entfolgt. In den Kommentaren gibt es schon Popcorn.'], er: ['{wer} kündigt {wem} den Pakt per Sprachnachricht. Sieben Minuten lang.'] },
  },
  pakt: {
    alle: { du: ['Dein Pakt mit {wem} hält bestimmt. Es laufen nur ganz kleine Wetten dagegen.'], er: ['{wer} hat einen Pakt mit {wem}. Seitdem zählen beide ihre Löffel.'] },
    stamm: { du: ['Für deinen Pakt mit {wem} wurde drei Tage lang Suppe getauscht. Sie war dieselbe.'], er: ['{wer} hat {wem} ein Fell geschenkt. Es fehlt nun jemand anderem.'] },
    mittel: { du: ['Dein Pakt mit {wem} trägt vier Siegel. Eines davon ist Marmelade.'], er: ['{wer} und ein Pakt mit {wem}: Der Schreiber hat vorsichtshalber Bleistift genommen.'] },
    neu: { du: ['Dein Pakt mit {wem} hat Nutzungsbedingungen. Niemand hat sie gelesen.'], er: ['{wer} hat jetzt einen Pakt mit {wem}. Das gemeinsame Foto wurde elfmal wiederholt.'] },
  },
  sieg: {
    alle: { du: ['Die Kinder spielen dein Duell gegen {wen} nach. Alle wollen du sein.'], er: ['{wer} hat {wen} geschlagen und sagt, das sei nur das Aufwärmen gewesen.'] },
    stamm: { du: ['Nach deinem Sieg über {wen} will jeder einen Stein vom Kampfplatz. Er ist fast leer.'], er: ['{wer} hat {wen} besiegt. Sogar das Echo hat zweimal hingehört.'] },
    mittel: { du: ['Drei Barden besingen deinen Sieg über {wen}. Leider gleichzeitig.'], er: ['{wer} hat {wen} vom Platz gefegt. Der Platz gilt seitdem als sauber.'] },
    neu: { du: ['Dein Duell gegen {wen} läuft überall in Zeitlupe. Die Haare saßen.'], er: ['{wer} gegen {wen}: Das Video hat Millionen Aufrufe und einen Remix.'] },
  },
  niederlage: {
    alle: { du: ['Du bist gegen {wen} gefallen. Man lobt vor allem die Landung.'], er: ['{wer} hat gegen {wen} verloren und sucht den Schuldigen seitdem im Boden.'] },
    stamm: { du: ['Du seist gar nicht gefallen, sagen die Alten. Du habest dich nur schnell hingelegt.'], er: ['{wer} liegt seit dem Duell viel. „Lauern" nennt das die Sippe.'] },
    mittel: { du: ['In {ort} verkauft man Splitter deiner Niederlage. Die meisten sind vom Zaun.'], er: ['{wer} will das Duell wiederholen, aber diesmal ohne Gegner.'] },
    neu: { du: ['Dein Sturz gegen {wen} ist jetzt ein Klingelton.'], er: ['{wer} erklärt die Niederlage gegen {wen} in zwölf Kurzvideos.'] },
  },
  fest: {
    alle: { du: ['Dein Fest in {ort} war so gut, dass einige noch immer dort sind.'], er: ['{wer} hat in {ort} gefeiert. Die Suppe wird inzwischen verehrt.'] },
    stamm: { du: ['In {ort} tanzt man noch. Nur die Trommel hat um eine Pause gebeten.'], er: ['Beim Fest von {wer} in {ort} hat eine Ziege mitgesungen. Zweite Stimme.'] },
    mittel: { du: ['Nach deinem Fest in {ort} sucht man noch drei Fässer und einen Ratsherrn.'], er: ['{wer} ließ in {ort} auftischen. Der Tisch steht noch. Knapp.'] },
    neu: { du: ['Dein Fest in {ort} hat fünf Sterne und eine Beschwerde über zu gute Laune.'], er: ['{wer} gab in {ort} Freigetränke aus. Der Glaube kam danach von allein.'] },
  },
  wegbruch: {
    alle: { du: ['Bei {ort} fehlt ein Stück Weg. Man hat dich mit etwas sehr Langem gesehen.'], er: ['{wer} hat den Weg nach {ort} zerlegt. Wer dort ist, bleibt zum Essen.'] },
    stamm: { du: ['Seit der Boden bei {ort} riss, fragt man dich, bevor man losgeht.'], er: ['Der Riss bei {ort} sei schon immer da gewesen, sagt {wer}. Nur kürzer.'] },
    mittel: { du: ['Der Weg zwischen {ort} und {ort2} war morsch, sagst du. Der Zimmermann hat geweint.'], er: ['{wer} bedauert den Vorfall bei {ort} und verkauft jetzt Fährscheine.'] },
    neu: { du: ['Die Baustelle bei {ort} hat keinen Bauherrn. Aber dein Logo.'], er: ['Straßensperre bei {ort}. {wer} hat das Schild selbst aufgehängt. Schief.'] },
  },
  heilung: {
    alle: { du: ['In {ort} ist man gesund und schiebt es auf dich.'], er: ['{wer} hat {ort} geheilt. Nur ein Schnupfen blieb, aus Treue.'] },
    stamm: { du: ['Seit deinem Regen über {ort} fragt jeder mit Husten nach dir.'], er: ['{wer} ließ es über {ort} regnen. Das Fieber ist weg, die Felle auch.'] },
    mittel: { du: ['Das Wasser von {ort} hilft jetzt angeblich auch gegen Langeweile. Man dankt dir.'], er: ['{wer} hat in {ort} die Seuche vertrieben. Der Bader sucht neue Arbeit.'] },
    neu: { du: ['Nach deiner Show in {ort} ging sogar der Getränkeautomat wieder.'], er: ['{wer} heilt {ort} vor Publikum. Die Krankenkasse bittet um Rückruf.'] },
  },
  tempel: {
    alle: { du: ['Dein erstes großes Haus in {ort} steht. Manche kommen nur wegen des Dachs.'], er: ['{wer} hat in {ort} groß gebaut. Die Tür klemmt, aber eindrucksvoll.'] },
    stamm: { du: ['Dein Steinkreis bei {ort} hat einen Stein, der nur zu Besuch sein soll.'], er: ['{wer} hat bei {ort} Steine im Kreis gestellt. Seitdem läuft dort niemand mehr geradeaus.'] },
    mittel: { du: ['Dein Tempel in {ort} hat viele Fenster. Die Leute zählen sie beim Zuhören.'], er: ['Für den Tempel in {ort} hat {wer} jeden Stein gesegnet. Einige zweimal, zur Sicherheit.'] },
    neu: { du: ['Deine Halle in {ort} hat hundert Klappstühle und einen bequemen. Es gibt Streit.'], er: ['{wer} eröffnet eine Halle in {ort}. Einlass ab sieben, Erleuchtung ab acht.'] },
  },
  erhebung: {
    alle: { du: ['Du willst hoch hinaus. In {ort} hält man schon die Leiter.'], er: ['{wer} will aufsteigen. Unten hält man Kissen bereit.'] },
    stamm: { du: ['Der Himmel hat noch einen Platz für dich frei, sagen die Alten. Er sei nur etwas wacklig.'], er: ['{wer} sitzt auf dem Himmelsstein und fragt ständig, ob man schon etwas sieht.'] },
    mittel: { du: ['Die Glöckner üben heimlich ein Stück für deinen Aufstieg. Es hat zu viele Töne.'], er: ['{wer} hat einen hohen Stuhl bestiegen. Runter geht es laut Zimmermann auch.'] },
    neu: { du: ['Deine Erhebung wird live übertragen. Die Werbepause ist ausverkauft.'], er: ['{wer} steht auf der Weltbühne. Der Soundcheck dauert verdächtig lange.'] },
  },
  gescheitert: {
    alle: { du: ['Deine Erhebung blieb auf halber Höhe stehen. Die Aussicht soll schön gewesen sein.'], er: ['{wer} war fast ein Gott. Jetzt heißt es wieder: Schuhe abputzen.'] },
    stamm: { du: ['Du bist wieder unten. Man ist erleichtert: Oben hätte dich niemand gehört.'], er: ['{wer} ist vom Himmelsstein geklettert und sagt, oben ziehe es.'] },
    mittel: { du: ['Dein hoher Stuhl steht leer. Eine Katze hat sofort zugesagt.'], er: ['Der hohe Stuhl von {wer} ist zu haben. Kaum gebraucht.'] },
    neu: { du: ['Deine Erhebung wurde abgesetzt. Die zweite Staffel gilt als sicher.'], er: ['{wer} verschiebt die Erleuchtung. Tickets behalten ihre Gültigkeit.'] },
  },
  aufstieg: {
    alle: { du: ['Du bist jetzt {stufe}. Das haben alle immer schon gewusst, seit heute.', 'Als {stufe} musst du nirgends mehr anstehen. Du stehst trotzdem gern vorn.'],
      er: ['{wer} nennt sich jetzt {stufe}. Das Türschild war schon länger fertig.', '{wer} ist jetzt {stufe} und grüßt nur noch mit zwei Fingern.'] },
  },
  weihe: {
    alle: { du: ['{ort} gehört jetzt ganz zu dir. Sogar die Tauben haben sich umgestellt.'], er: ['{ort} schwört jetzt auf {wer}. Gestern war es noch Kamillentee.'] },
  },
  freibrief: {
    alle: { du: ['Mit deinem Freibrief für {ort} darfst du dort jetzt auch mittags läuten.'], er: ['{wer} hat den Freibrief für {ort} und liest ihn allen vor. Auch nachts.'] },
  },
  skandal: {
    alle: { du: ['Die Enthüllung über dich ist halb so wild. Die andere Hälfte kommt morgen.'], er: ['{wer} gibt alles zu, außer dem, wonach gefragt wurde.'] },
  },
  findelkind: {
    alle: { du: ['Das Kind aus {ort} hat dein Lächeln, sagen alle. Du übst es seitdem.', 'Das Findelkind von {ort} kann schon „Nein" sagen. Man erkennt deine Schule.'],
      er: ['{wer} hat in {ort} ein Findelkind aufgenommen. Das Kind hat jetzt das Sagen.'] },
  },
  fluechtlinge: {
    alle: { du: ['Die Neuen in {ort} kochen besser als die Alten. Man dankt dir mit vollem Mund.'], er: ['{wer} hat in {ort} Platz gemacht. Es wurde erst eng und dann gemütlich.'] },
  },
  falscher: {
    alle: { du: ['Der falsche Prophet von {ort} war nicht echt. Du warst es wenigstens manchmal.'], er: ['In {ort} gab es kurz zweimal {wer}. Einmal hätte gereicht.'] },
  },
  streit: {
    alle: { du: ['Seit du in {ort} geschlichtet hast, streitet man dort nur noch mit Termin.'], er: ['{wer} hat in {ort} geschlichtet. Nun sind beide Seiten gegen {wer}.'] },
  },
  beruhigt: {
    alle: { du: ['In {ort} liegen die Mistgabeln wieder beim Mist. Das war dein Verdienst.'], er: ['{wer} hat {ort} beruhigt. Mit Worten, heißt es, und mit sehr viel Käse.'] },
  },
  aufgegeben: {
    alle: { du: ['In {ort} hat man auf dich gewartet. Dann auf Regen. Dann ging man.'], er: ['{wer} kam nicht nach {ort}. Dabei hatte der Aufstand extra aufgeräumt.'] },
  },
  gekniffen: {
    alle: { du: ['Du bist dem Duell mit {wem} ausgewichen. Sehr elegant, sagen die, die dich einholten.'], er: [] },
  },
  abwerbung: {
    alle: { du: ['Immer mehr Leute laufen zu dir über. Einige üben noch, welches Knie zuerst.'], er: ['{wer} wirbt anderen die Leute ab. Wer zuhört, bekommt einen Hut.'] },
  },
  ueberlaufen: {
    alle: { du: ['{name} folgt jetzt {wem} und hat deinen guten Mantel mitgenommen.'], er: ['{name} hat genug von {wer}. Es lag am Essen, heißt es.'] },
  },
  spaltung: {
    alle: { du: ['In {ort} gibt es jetzt zwei Meinungen über dich. Beide haben eine Fahne.'], er: ['Bei {wer} streitet man um die wahre Lehre. Es geht um die Sitzordnung.'] },
  },
  fund: {
    alle: { du: ['Du warst zuerst am Fundort. Barfuß, heißt es, wegen der Geschwindigkeit.'], er: ['{wer} hat den Fund bei {ort} eingesteckt und nennt es Vorsehung.'] },
  },
  thron: {
    alle: { du: ['Du baust bei {ort} einen Thron. Man fragt, ob noch ein Hocker dazukommt.'], er: ['{wer} baut bei {ort} etwas sehr Hohes. Wegen der Aussicht, heißt es.'] },
  },
  erloschen: {
    alle: { du: [], er: ['Von {wer} redet kaum noch jemand. Nur die Schulden sind noch gläubig.'] },
  },
  schildkroete: { alle: { du: ['Du bist mit der großen Schildkröte gegangen. Sie soll dich „flott" genannt haben.'], er: [] } },
  papierwal: { alle: { du: ['Der Papierwal hat dir zugezwinkert. Das macht er sonst nie, sagen die Boote.'], er: [] } },
  brief: { alle: { du: ['Du hast in {ort} einen alten Brief abgegeben. Jetzt warten alle auf Post von dir.'], er: [] } },
  singstein: { alle: { du: ['Der singende Stein hat jetzt ein Lied über dich. Eine Strophe, viele Wiederholungen.'], er: [] } },
  doppelgaenger: { alle: { du: ['In {ort} standest du neben dir. Die Leute fanden beide nett.'], er: [] } },
  scherenkind: { alle: { du: ['Das Kind mit der Schere sagt, du darfst den Weg behalten. Vorerst.'], er: [] } },
  tuer: { alle: { du: ['Du gingst durch eine Tür und kamst bei {ort} heraus. Die Tür streitet alles ab.'], er: [] } },
  vogelscheuche: { alle: { du: ['Die Vogelscheuche bei {ort} hat dich empfohlen. Die Krähen überlegen noch.'], er: [] } },
  wolke: { alle: { du: ['Die kleine Wolke vermisst dich. Sie regnet seitdem etwas beleidigt.'], er: [] } },
  huhn: { alle: { du: ['Du hast ein Huhn um Rat gefragt. Das Huhn hat jetzt Sprechstunden.'], er: [] } },
  // ---------- Lage: gilt nur, solange es stimmt ----------
  reich: {
    alle: { du: ['Deine Vorräte sind so voll, dass die Mäuse Eintritt verlangen.'], er: ['{wer} hat so viele Opfergaben, dass man sie nach Farben sortiert.'] },
    neu: { du: ['Dein Spendenkonto hat jetzt einen eigenen Parkplatz.'], er: [] },
  },
  arm: {
    alle: { du: ['Deine Opferschale ist leer. Aus Mitleid hat jemand einen Knopf hineingelegt.'], er: ['{wer} predigt jetzt gegen eine warme Mahlzeit.'] },
  },
  gross: {
    alle: { du: ['Niemandem folgen so viele wie dir. Manche dachten nur, hier gäbe es Brot.'], er: ['{wer} hat die meisten Anhänger im Land. Gezählt hat {wer} selbst.'] },
  },
  schwach: {
    alle: { du: ['In {ort} glaubt man nur noch jeden zweiten Tag an dich. Schau mal vorbei.'], er: ['In {ort} gähnt man schon, bevor {wer} Luft holt.'] },
  },
  netz: {
    alle: { du: ['Zwischen deinen Orten laufen so viele Pilger, dass die Wege um Urlaub bitten.'], er: ['Die Wege von {wer} sind so belebt, dass man rechts überholt wird.'] },
  },
  bauten: {
    alle: { du: ['Du baust so viel, dass sich die Landkarte beschwert.'], er: ['{wer} baut schon wieder. Die Schubkarre hat um Gnade gebeten.'] },
  },
  tod: {
    alle: { du: ['Du bist gerade tot. Das soll aber vorübergehen.'], er: ['{wer} ist gerade tot und nimmt trotzdem noch Opfergaben an.'] },
  },
  seuche: {
    alle: { du: ['In {ort} hustet man und fragt, ob du zufällig in der Nähe bist.'], er: [] },
  },
  winter: {
    alle: { du: ['Im Wolfswinter rückt man zusammen. Vor allem, um über dich zu reden.'], er: ['{wer} hat im Wolfswinter kalte Füße und nennt es Demut.'] },
  },
  finsternis: {
    alle: { du: ['Die Sonne ist weg. Drei Leute haben sofort dich verdächtigt.'], er: ['Die Sonne ist weg. {wer} sagt, sie sei nur kurz eine Kerze holen.'] },
  },
  still: {
    alle: {
      du: ['Über dich gibt es gerade nichts zu erzählen. Das macht alle misstrauisch.', 'Du hast vor einer Pfütze Segensgesten geübt. Die Pfütze war gerührt.', 'Du redest im Schlaf, und es sollen deine besseren Predigten sein.'],
      er: ['{wer} soll heimlich deine Predigten auswendig lernen.', '{wer} hat eine neue Handbewegung. Sie bedeutet nichts, sieht aber gut aus.', '{wer} hat heute schon zweimal bedeutungsvoll geschwiegen.'],
    },
    stamm: { du: ['Ein Hirsch hat dich angesehen und genickt. Oder er hatte etwas im Auge.'], er: ['{wer} schläft auf einem Stein, damit die Träume härter werden.'] },
    mittel: { du: ['Ein Lebkuchen auf dem Markt sieht dir ähnlich. Er kostet zwei Heller und bröselt.'], er: ['{wer} hat sich einen Bart gemalt. Der Regen war dagegen.'] },
    neu: { du: ['Jemand hat dich im Supermarkt gesehen. Du hast Bananen gesegnet, dann gewogen.'], er: ['{wer} hat ein neues Profilbild: von unten, mit Gegenlicht.'] },
  },
};

// Lagen, die sich aus dem Spielstand ergeben und keine Taten sind
export const SITUATIONS = ['reich', 'arm', 'gross', 'schwach', 'netz', 'bauten', 'tod', 'seuche', 'winter', 'finsternis', 'still'];

// Alle Texte als Liste: { id, what, who: 'du'|'er', epoch: 'alle'|…, text }
export const RUMOR_LIST = Object.entries(RUMORS).flatMap(([what, eras]) => Object.entries(eras).flatMap(([epoch, sides]) =>
  Object.entries(sides).flatMap(([who, texts]) => texts.map((text, i) => ({ id: `${what}.${epoch}.${who}.${i}`, what, who, epoch, text })))));
