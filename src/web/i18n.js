// Texte der Oberfläche in Deutsch und Englisch. Redaktionelle Inhalte kommen aus der Datenbank (je Sprache gepflegt);
// hier stehen nur Knöpfe, Überschriften und Hinweise.

import { h } from './ui.js';

export const TEXTE = {
  de: {
    marke: 'Hofwissen', markeZusatz: 'Forschung über Nutztiere, verständlich erzählt',
    springen: 'Zum Inhalt springen', navThemen: 'Themen', navSuche: 'Suche', navPass: 'Entdeckerpass', sprache: 'Sprache',
    spracheAndere: 'English', spracheAndereKurz: 'EN', spracheHinweis: 'Seite auf Englisch anzeigen',
    startKicker: 'Wissensplattform', startTitel: 'Was die Forschung über Nutztiere weiß, verständlich erzählt',
    startText: 'Jede Ausstellung fasst eine wissenschaftliche Veröffentlichung zusammen: mit Bildern, einer Grafik zum Anklicken und kleinen Rätseln. Alles ist frei zugänglich, die Rätsel sind freiwillig.',
    sucheLabel: 'Ausstellungen durchsuchen', suchePlatz: 'z. B. Hitze, Huhn, Magen', sucheKnopf: 'Suchen',
    tierarten: 'Tierarten', ausstellungen: 'Ausstellungen', ausstellung: 'Ausstellung', alleAusstellungen: 'Alle Ausstellungen',
    schwerpunkte: 'Themenschwerpunkte', anzahlAusstellungen: (n) => (n === 1 ? '1 Ausstellung' : `${n} Ausstellungen`),
    mitRaetseln: (n) => (n === 1 ? '1 Rätsel' : `${n} Rätsel`), mitGrafik: 'Grafik zum Anklicken',
    startPassTitel: 'Entdecken und sammeln', startPassText: 'Für jede besuchte Ausstellung und jedes gelöste Rätsel gibt es einen Stempel im Entdeckerpass. Wer nur lesen möchte, liest einfach.',
    zumPass: 'Zum Entdeckerpass',
    pfad: 'Sie sind hier', start: 'Start',
    grundlage: 'Grundlage dieser Ausstellung', kernaussagen: 'Was die Studie zeigt', bedeutung: 'Was das bedeutet',
    mitmachen: 'Selbst ausprobieren', mitmachenText: 'Freiwillig: Prüfen Sie Ihr Wissen. Die Antworten stehen alle in der Ausstellung.',
    infografik: 'Grafik zum Anklicken', medien: 'Bilder, Ton und Video', publikation: 'Die Publikation', verwandt: 'Weitere Ausstellungen',
    titel: 'Titel', autoren: 'Autorinnen und Autoren', datum: 'Veröffentlicht', zeitschrift: 'Erschienen in', kurzbeschreibung: 'Kurzbeschreibung',
    schlagwoerter: 'Schlagwörter', quelle: 'Quelle', lizenz: 'Lizenz', zurPublikation: 'Zur Publikation', pdfLaden: 'PDF herunterladen',
    pdfAnsehen: 'PDF ansehen', nurDeutsch: 'Dieser Text liegt nur auf Deutsch vor.', foto: 'Bild', urheber: 'Urheber',
    textAlternative: 'Was zu hören und zu sehen ist', untertitel: 'Untertitel', transkript: 'Beschreibung als Text',
    pruefen: 'Antwort prüfen', weiter: 'Nächste Frage', ergebnisZeigen: 'Ergebnis zeigen', nochmal: 'Noch einmal',
    richtig: 'Richtig!', teilweise: 'Zum Teil richtig.', falsch: 'Noch nicht ganz.', bitteWaehlen: 'Bitte zuerst eine Antwort wählen.',
    bitteAlle: 'Bitte zu jeder Zeile eine Antwort wählen.', frageVon: (i, n) => `Frage ${i} von ${n}`,
    punkte: (p, m) => `${p} von ${m} richtig`, richtigeAntwort: 'richtige Antwort', ihreAntwort: 'Ihre Antwort',
    stimmt: 'Richtig', stimmtNicht: 'Falsch', aussageStimmt: 'Die Aussage stimmt.', aussageStimmtNicht: 'Die Aussage stimmt nicht.',
    mehrereMoeglich: 'Mehrere Antworten können richtig sein.', zuRechtAn: 'richtig angekreuzt', zuRechtAus: 'zu Recht nicht angekreuzt',
    fehltAn: 'hätte angekreuzt werden müssen', falschAn: 'trifft nicht zu', waehle: 'bitte wählen', gehoertZu: 'gehört zu',
    richtigWaere: 'Richtig wäre', stempelBekommen: 'Stempel für Ihren Entdeckerpass', typen: { quiz: 'Quiz', mehrfach: 'Mehrfachauswahl',
      richtigfalsch: 'Richtig oder falsch?', bilderraetsel: 'Bilderrätsel', zuordnung: 'Zuordnen' },
    grafikHinweis: 'Wählen Sie einen Punkt, um mehr zu erfahren.', punkt: 'Punkt', allePunkte: 'Alle Punkte als Liste',
    alsTabelle: 'Werte als Tabelle', wert: 'Wert', bezeichnung: 'Bezeichnung', fundstelle: 'Fundstelle', angabenAus: 'Angaben aus',
    sucheTitel: 'Suche', treffer: (n) => (n === 1 ? '1 Ausstellung gefunden' : `${n} Ausstellungen gefunden`), keineTreffer: 'Keine Ausstellung passt. Versuchen Sie ein anderes Wort oder weniger Filter.',
    filter: 'Filter', tierart: 'Tierart', themengebiet: 'Themengebiet', schlagwort: 'Schlagwort', alle: 'alle', sortierung: 'Sortieren nach',
    sortRelevanz: 'Relevanz', sortAktualitaet: 'Aktualität (neueste Publikation zuerst)', sortTitel: 'Titel (A–Z)', filterZuruecksetzen: 'Filter zurücksetzen',
    passTitel: 'Ihr Entdeckerpass', passText: 'Stempel gibt es für jede besuchte Ausstellung und jedes ganz gelöste Rätsel. Alle Inhalte sind auch ohne Pass erreichbar.',
    besucht: 'besucht', geloest: 'gelöst', offen: 'noch offen', fortschritt: (a, b) => `${a} von ${b}`,
    passSpeichernFrage: 'Ihr Fortschritt gilt nur, solange diese Seite geöffnet ist. Auf Wunsch merkt sich dieser Browser ihn (nur auf Ihrem Gerät, nichts geht an uns).',
    passSpeichern: 'Fortschritt auf diesem Gerät merken', passGespeichert: 'Dieser Browser merkt sich Ihren Fortschritt.', passLoeschen: 'Fortschritt löschen',
    passGeloescht: 'Fortschritt gelöscht.', abzeichen: 'Abzeichen', ausstellungenBesucht: 'Ausstellungen besucht', raetselGeloest: 'Rätsel gelöst',
    abz: { erste: ['Erster Besuch', 'eine Ausstellung besucht'], raetsel: ['Rätselfreund', 'drei Rätsel gelöst'], tierarten: ['Rundgang', 'jede Tierart besucht'], alles: ['Alles entdeckt', 'alle Ausstellungen besucht und alle Rätsel gelöst'] },
    vorschau: 'Vorschau: So sähe die Seite nach dem Veröffentlichen aus. Noch nicht öffentlich.', vorschauSchliessen: 'Zurück zur Redaktion',
    nichtGefunden: 'Diese Seite gibt es nicht.', zurStartseite: 'Zur Startseite', fehler: 'Das hat nicht geklappt. Bitte laden Sie die Seite neu.',
    laden: 'Wird geladen …', fussText: 'Prototyp einer Wissensplattform. Texte, Bilder und Daten mit Quelle und Lizenz je Eintrag.', redaktion: 'Redaktion',
    statistikHinweis: 'Diese Seite zählt Aufrufe und Rätselergebnisse nur als Summen, ohne Cookies und ohne Ihre Adresse.',
  },
  en: {
    marke: 'Hofwissen', markeZusatz: 'Livestock research, explained',
    springen: 'Skip to content', navThemen: 'Topics', navSuche: 'Search', navPass: 'Explorer pass', sprache: 'Language',
    spracheAndere: 'Deutsch', spracheAndereKurz: 'DE', spracheHinweis: 'Show this page in German',
    startKicker: 'Knowledge platform', startTitel: 'What research knows about farm animals, explained clearly',
    startText: 'Each exhibition summarises one scientific publication, with pictures, a clickable graphic and short puzzles. Everything is freely accessible; the puzzles are optional.',
    sucheLabel: 'Search the exhibitions', suchePlatz: 'e.g. heat, hen, stomach', sucheKnopf: 'Search',
    tierarten: 'Species', ausstellungen: 'Exhibitions', ausstellung: 'Exhibition', alleAusstellungen: 'All exhibitions',
    schwerpunkte: 'Focus topics', anzahlAusstellungen: (n) => (n === 1 ? '1 exhibition' : `${n} exhibitions`),
    mitRaetseln: (n) => (n === 1 ? '1 puzzle' : `${n} puzzles`), mitGrafik: 'clickable graphic',
    startPassTitel: 'Explore and collect', startPassText: 'Every exhibition you visit and every puzzle you solve earns a stamp in your explorer pass. If you just want to read, just read.',
    zumPass: 'Open the explorer pass',
    pfad: 'You are here', start: 'Home',
    grundlage: 'Basis of this exhibition', kernaussagen: 'What the study shows', bedeutung: 'What it means',
    mitmachen: 'Try it yourself', mitmachenText: 'Optional: test your knowledge. All answers are in the exhibition.',
    infografik: 'Clickable graphic', medien: 'Pictures, sound and video', publikation: 'The publication', verwandt: 'More exhibitions',
    titel: 'Title', autoren: 'Authors', datum: 'Published', zeitschrift: 'Published in', kurzbeschreibung: 'Summary',
    schlagwoerter: 'Keywords', quelle: 'Source', lizenz: 'Licence', zurPublikation: 'Go to the publication', pdfLaden: 'Download PDF',
    pdfAnsehen: 'View PDF', nurDeutsch: 'This text is only available in German.', foto: 'Image', urheber: 'Author',
    textAlternative: 'What you can hear and see', untertitel: 'Captions', transkript: 'Description as text',
    pruefen: 'Check answer', weiter: 'Next question', ergebnisZeigen: 'Show result', nochmal: 'Try again',
    richtig: 'Correct!', teilweise: 'Partly correct.', falsch: 'Not quite.', bitteWaehlen: 'Please choose an answer first.',
    bitteAlle: 'Please choose an answer in every row.', frageVon: (i, n) => `Question ${i} of ${n}`,
    punkte: (p, m) => `${p} of ${m} correct`, richtigeAntwort: 'correct answer', ihreAntwort: 'your answer',
    stimmt: 'True', stimmtNicht: 'False', aussageStimmt: 'The statement is true.', aussageStimmtNicht: 'The statement is false.',
    mehrereMoeglich: 'More than one answer can be correct.', zuRechtAn: 'correctly ticked', zuRechtAus: 'correctly left unticked',
    fehltAn: 'should have been ticked', falschAn: 'does not apply', waehle: 'please choose', gehoertZu: 'belongs to',
    richtigWaere: 'Correct would be', stempelBekommen: 'Stamp for your explorer pass', typen: { quiz: 'Quiz', mehrfach: 'Multiple choice',
      richtigfalsch: 'True or false?', bilderraetsel: 'Picture puzzle', zuordnung: 'Matching' },
    grafikHinweis: 'Choose a point to learn more.', punkt: 'Point', allePunkte: 'All points as a list',
    alsTabelle: 'Values as a table', wert: 'Value', bezeichnung: 'Label', fundstelle: 'Location in source', angabenAus: 'Figures from',
    sucheTitel: 'Search', treffer: (n) => (n === 1 ? '1 exhibition found' : `${n} exhibitions found`), keineTreffer: 'No exhibition matches. Try another word or fewer filters.',
    filter: 'Filters', tierart: 'Species', themengebiet: 'Topic', schlagwort: 'Keyword', alle: 'all', sortierung: 'Sort by',
    sortRelevanz: 'Relevance', sortAktualitaet: 'Most recent publication first', sortTitel: 'Title (A–Z)', filterZuruecksetzen: 'Reset filters',
    passTitel: 'Your explorer pass', passText: 'You get a stamp for every exhibition you visit and every puzzle you solve completely. All content is available without the pass.',
    besucht: 'visited', geloest: 'solved', offen: 'still open', fortschritt: (a, b) => `${a} of ${b}`,
    passSpeichernFrage: 'Your progress only lasts while this page is open. If you like, this browser can remember it (only on your device, nothing is sent to us).',
    passSpeichern: 'Remember progress on this device', passGespeichert: 'This browser remembers your progress.', passLoeschen: 'Delete progress',
    passGeloescht: 'Progress deleted.', abzeichen: 'Badges', ausstellungenBesucht: 'exhibitions visited', raetselGeloest: 'puzzles solved',
    abz: { erste: ['First visit', 'visited one exhibition'], raetsel: ['Puzzle fan', 'solved three puzzles'], tierarten: ['Grand tour', 'visited every species'], alles: ['Explored it all', 'visited every exhibition and solved every puzzle'] },
    vorschau: 'Preview: this is how the page would look once published. Not public yet.', vorschauSchliessen: 'Back to the editors’ area',
    nichtGefunden: 'This page does not exist.', zurStartseite: 'Go to the home page', fehler: 'Something went wrong. Please reload the page.',
    laden: 'Loading …', fussText: 'Prototype of a knowledge platform. Texts, images and data with source and licence for every entry.', redaktion: 'Editors',
    statistikHinweis: 'This site counts page views and puzzle results only as totals, without cookies and without your address.',
  },
};

let aktuelle = 'de';
export const setzeSprache = (s) => { aktuelle = s === 'en' ? 'en' : 'de'; document.documentElement.lang = aktuelle; };
export const sprache = () => aktuelle;
export const T = (schluessel, ...args) => {
  const v = TEXTE[aktuelle][schluessel] ?? TEXTE.de[schluessel];
  return typeof v === 'function' ? v(...args) : v;
};

/** Redaktioneller Text in der aktuellen Sprache; fehlt die Übersetzung, der deutsche Text mit lang="de". */
export function L(feld, tag = 'span', attrs = {}) {
  if (feld === undefined || feld === null) return h(tag, attrs, '');
  const v = typeof feld === 'string' ? feld : feld[aktuelle];
  if (v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)) return h(tag, attrs, v);
  const de = typeof feld === 'string' ? feld : feld.de ?? '';
  return h(tag, { ...attrs, lang: aktuelle === 'de' ? undefined : 'de', title: aktuelle === 'de' ? undefined : T('nurDeutsch') }, de);
}

/** Nur der Text (z. B. für Attribute wie alt). */
export function LT(feld) {
  if (feld === undefined || feld === null) return '';
  if (typeof feld === 'string') return feld;
  const v = feld[aktuelle];
  return v !== undefined && v !== null && v !== '' ? v : feld.de ?? '';
}

export const uebersetzt = (feld) => typeof feld === 'object' && feld !== null && feld[aktuelle] !== undefined && feld[aktuelle] !== '' && !(Array.isArray(feld[aktuelle]) && !feld[aktuelle].length);

export function datumText(iso) {
  if (!iso) return '';
  const [j, m, t] = iso.split('-');
  return aktuelle === 'de' ? `${t}.${m}.${j}` : new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}
