// Das Inhaltsmodell an einer Stelle: Welche Arten von Einträgen es gibt, welche Felder sie haben und wie sie geprüft
// werden. Server (Prüfung beim Speichern) und Redaktion (Formulare) lesen dieselbe Beschreibung; ein neues Feld ist
// deshalb eine Zeile hier und keine neue Maske. Läuft im Browser und in Node.js.

export const SPRACHEN = ['de', 'en'];

// Feldtypen: text und langtext sind je Sprache, liste ist eine Folge von Unterfeldern, ref/refs verweisen auf andere
// Einträge. `pflicht` gilt für Deutsch; Englisch darf fehlen (die Oberfläche zeigt dann den deutschen Text).
const t = (name, label, mehr = {}) => ({ name, typ: 'text', label, ...mehr });
const lt = (name, label, mehr = {}) => ({ name, typ: 'langtext', label, ...mehr });
const optionen = (label = 'Antworten') => ({ name: 'optionen', typ: 'liste', label, min: 2, max: 8, einzeln: 'Antwort', felder: [
  t('text', 'Antwort', { pflicht: true }),
  { name: 'richtig', typ: 'bool', label: 'richtig' },
] });

export const INTERAKTIONSTYPEN = {
  quiz: { label: 'Quiz (mehrere Fragen, je eine richtige Antwort)', felder: [
    { name: 'fragen', typ: 'liste', label: 'Fragen', min: 1, max: 10, einzeln: 'Frage', felder: [
      t('frage', 'Frage', { pflicht: true }), optionen(), lt('erklaerung', 'Erklärung nach der Antwort', { pflicht: true }),
    ] },
  ] },
  mehrfach: { label: 'Multiple Choice (mehrere richtige Antworten möglich)', felder: [
    t('frage', 'Frage', { pflicht: true }), optionen(), lt('erklaerung', 'Erklärung nach der Antwort', { pflicht: true }),
  ] },
  richtigfalsch: { label: 'Richtig oder falsch', felder: [
    { name: 'aussagen', typ: 'liste', label: 'Aussagen', min: 1, max: 10, einzeln: 'Aussage', felder: [
      t('text', 'Aussage', { pflicht: true }), { name: 'richtig', typ: 'bool', label: 'Die Aussage stimmt' },
      lt('erklaerung', 'Erklärung', { pflicht: true }),
    ] },
  ] },
  bilderraetsel: { label: 'Bilderrätsel (Bild und Frage)', felder: [
    { name: 'medium', typ: 'ref', art: 'medium', filter: { typ: 'bild' }, label: 'Bild', pflicht: true },
    t('frage', 'Frage', { pflicht: true }), optionen(), lt('erklaerung', 'Erklärung nach der Antwort', { pflicht: true }),
  ] },
  zuordnung: { label: 'Zuordnung (Paare bilden)', felder: [
    t('frage', 'Aufgabe', { pflicht: true }),
    { name: 'paare', typ: 'liste', label: 'Paare', min: 2, max: 8, einzeln: 'Paar', felder: [
      t('links', 'Begriff', { pflicht: true }), t('rechts', 'gehört zu', { pflicht: true }),
    ] },
    lt('erklaerung', 'Erklärung nach der Antwort', { pflicht: true }),
  ] },
};

export const INFOGRAFIKTYPEN = {
  hotspot: { label: 'Bild mit anklickbaren Punkten', felder: [
    { name: 'medium', typ: 'ref', art: 'medium', filter: { typ: 'bild' }, label: 'Bild', pflicht: true },
    { name: 'punkte', typ: 'liste', label: 'Punkte', min: 1, max: 12, einzeln: 'Punkt', felder: [
      { name: 'x', typ: 'zahl', label: 'x (Prozent von links)', min: 0, max: 100, pflicht: true },
      { name: 'y', typ: 'zahl', label: 'y (Prozent von oben)', min: 0, max: 100, pflicht: true },
      t('titel', 'Titel', { pflicht: true }), lt('text', 'Text', { pflicht: true }),
    ] },
  ] },
  balken: { label: 'Balkendiagramm aus einer Tabelle', felder: [
    t('einheit', 'Einheit der Werte', { pflicht: true }),
    { name: 'werte', typ: 'liste', label: 'Werte', min: 2, max: 12, einzeln: 'Wert', felder: [
      t('label', 'Beschriftung', { pflicht: true }), { name: 'wert', typ: 'zahl', label: 'Wert', pflicht: true },
      lt('text', 'Erklärung beim Anklicken'),
    ] },
    { name: 'fundstelle', typ: 'einzeilig', label: 'Fundstelle in der Quelle (z. B. Tabelle 2)' },
  ] },
};

const aktivSortierung = [
  { name: 'sortierung', typ: 'zahl', label: 'Reihenfolge (kleiner zuerst)', min: 0, max: 9999 },
  { name: 'aktiv', typ: 'bool', label: 'aktiv (auf der Seite sichtbar)' },
];

export const ARTEN = {
  kategorie: { label: 'Themenkategorie', mehrzahl: 'Themenkategorien', ebene: 1, felder: [
    t('titel', 'Titel', { pflicht: true }), lt('beschreibung', 'Beschreibung'),
    { name: 'bild', typ: 'ref', art: 'medium', filter: { typ: 'bild' }, label: 'Bild' }, ...aktivSortierung,
  ] },
  schwerpunkt: { label: 'Themenschwerpunkt', mehrzahl: 'Themenschwerpunkte', ebene: 2, felder: [
    { name: 'kategorie', typ: 'ref', art: 'kategorie', label: 'Kategorie', pflicht: true },
    t('titel', 'Titel', { pflicht: true }), lt('kurz', 'Kurzbeschreibung'), ...aktivSortierung,
  ] },
  ausstellung: { label: 'Ausstellung', mehrzahl: 'Ausstellungen', ebene: 3, felder: [
    { name: 'schwerpunkt', typ: 'ref', art: 'schwerpunkt', label: 'Themenschwerpunkt', pflicht: true },
    t('titel', 'Titel', { pflicht: true }), t('untertitel', 'Untertitel'),
    lt('einleitung', 'Einleitung', { pflicht: true }),
    { name: 'kernaussagen', typ: 'zeilen', label: 'Kernaussagen (eine je Zeile)', pflicht: true },
    lt('bedeutung', 'Was das bedeutet'),
    { name: 'publikation', typ: 'ref', art: 'publikation', label: 'Grundlage (Publikation)', pflicht: true },
    { name: 'medien', typ: 'refs', art: 'medium', label: 'Medien (das erste ist das Titelbild)' },
    { name: 'infografik', typ: 'ref', art: 'infografik', label: 'Infografik' },
    { name: 'interaktionen', typ: 'refs', art: 'interaktion', label: 'Interaktive Elemente' },
    { name: 'schlagwoerter', typ: 'schlagwoerter', label: 'Schlagwörter (mit Komma getrennt)' },
    { name: 'verwandt', typ: 'refs', art: 'ausstellung', label: 'Verwandte Ausstellungen' },
    ...aktivSortierung,
  ] },
  publikation: { label: 'Publikation', mehrzahl: 'Publikationen', felder: [
    { name: 'titel', typ: 'einzeilig', label: 'Titel (Original)', pflicht: true },
    { name: 'autoren', typ: 'zeilenEinfach', label: 'Autorinnen und Autoren (eine Person je Zeile)', pflicht: true },
    { name: 'datum', typ: 'datum', label: 'Veröffentlichungsdatum', pflicht: true },
    { name: 'zeitschrift', typ: 'einzeilig', label: 'Zeitschrift oder Verlag' },
    lt('kurzbeschreibung', 'Kurzbeschreibung', { pflicht: true }),
    { name: 'schlagwoerter', typ: 'schlagwoerter', label: 'Schlagwörter (mit Komma getrennt)' },
    { name: 'doi', typ: 'einzeilig', label: 'DOI' },
    { name: 'url', typ: 'url', label: 'Link zur Publikation', pflicht: true },
    { name: 'lizenz', typ: 'einzeilig', label: 'Lizenz' }, { name: 'lizenz_url', typ: 'url', label: 'Link zur Lizenz' },
    { name: 'pdf', typ: 'ref', art: 'medium', filter: { typ: 'pdf' }, label: 'PDF-Datei' },
    { name: 'medien', typ: 'refs', art: 'medium', label: 'Verknüpfte Medien' },
  ] },
  medium: { label: 'Medium', mehrzahl: 'Medien', felder: [
    { name: 'datei', typ: 'datei', label: 'Datei', pflicht: true },
    t('titel', 'Titel', { pflicht: true }),
    t('alt', 'Alternativtext (was ist zu sehen?)', { pflichtWenn: { typ: ['bild'] }, max: 600 }),
    lt('beschreibung', 'Text-Alternative (für Audio und Video: was ist zu hören oder zu sehen?)', { pflichtWenn: { typ: ['audio', 'video'] } }),
    lt('untertitel', 'Untertitel im Format WebVTT (nur Video)', { pflichtWenn: { typ: ['video'] } }),
    { name: 'urheber', typ: 'einzeilig', label: 'Urheberin oder Urheber', pflicht: true },
    { name: 'lizenz', typ: 'einzeilig', label: 'Lizenz', pflicht: true },
    { name: 'lizenz_url', typ: 'url', label: 'Link zur Lizenz' }, { name: 'quelle_url', typ: 'url', label: 'Fundort' },
    { name: 'download', typ: 'bool', label: 'Herunterladen erlauben' },
  ] },
  interaktion: { label: 'Interaktives Element', mehrzahl: 'Interaktive Elemente', typen: INTERAKTIONSTYPEN, felder: [
    { name: 'typ', typ: 'auswahl', label: 'Art', werte: Object.keys(INTERAKTIONSTYPEN), pflicht: true },
    t('titel', 'Titel', { pflicht: true }),
  ] },
  infografik: { label: 'Infografik', mehrzahl: 'Infografiken', typen: INFOGRAFIKTYPEN, felder: [
    { name: 'typ', typ: 'auswahl', label: 'Art', werte: Object.keys(INFOGRAFIKTYPEN), pflicht: true },
    t('titel', 'Titel', { pflicht: true }), lt('einleitung', 'Einleitung'),
    { name: 'quelle', typ: 'einzeilig', label: 'Quelle der Angaben', pflicht: true },
  ] },
  seite: { label: 'Seite', mehrzahl: 'Seiten', felder: [
    t('titel', 'Titel', { pflicht: true }), lt('text', 'Text (Leerzeile = neuer Absatz, **fett**)', { pflicht: true }),
    { name: 'fusszeile', typ: 'bool', label: 'in der Fußzeile verlinken' }, ...aktivSortierung,
  ] },
};

export const MEDIENTYPEN = {
  'image/jpeg': 'bild', 'image/png': 'bild', 'image/webp': 'bild',
  'audio/ogg': 'audio', 'audio/mpeg': 'audio', 'audio/wav': 'audio', 'audio/x-wav': 'audio',
  'video/webm': 'video', 'video/mp4': 'video', 'application/pdf': 'pdf',
};

/** Alle Felder eines Eintrags, auch die von seiner Art (typ) abhängigen. */
export function felder(art, doc = {}) {
  const a = ARTEN[art];
  if (!a) throw new Error(`Unbekannte Art: ${art}`);
  const extra = a.typen?.[doc?.typ]?.felder ?? [];
  return [...a.felder, ...extra];
}

const leer = (v) => v === undefined || v === null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length);

/**
 * Prüft einen Eintrag. `gibt(art, slug)` meldet, ob ein Verweisziel existiert. Liefert Meldungen in Alltagsdeutsch
 * mit dem Pfad des Feldes, damit die Redaktion direkt zur Stelle springen kann.
 */
export function pruefe(art, doc, gibt = () => true) {
  const fehler = [];
  const melde = (pfad, meldung) => fehler.push({ pfad, meldung });
  if (!ARTEN[art]) return [{ pfad: '', meldung: `Unbekannte Art „${art}“` }];
  if (typeof doc !== 'object' || doc === null || Array.isArray(doc)) return [{ pfad: '', meldung: 'Kein Eintrag' }];
  if (ARTEN[art].typen && !ARTEN[art].typen[doc.typ]) melde('typ', 'Bitte eine Art wählen');
  pruefeFelder(felder(art, doc), doc, '', melde, gibt, doc);
  if (art === 'interaktion') pruefeAntworten(doc, melde);
  return fehler;
}

function pruefeFelder(liste, obj, praefix, melde, gibt, wurzel) {
  for (const f of liste) {
    const pfad = praefix + f.name;
    const v = obj?.[f.name];
    const pflicht = f.pflicht || (f.pflichtWenn && Object.entries(f.pflichtWenn).every(([k, w]) => w.includes(wurzel[k])));
    switch (f.typ) {
      case 'text': case 'langtext':
        if (v !== undefined && (typeof v !== 'object' || v === null || Array.isArray(v))) { melde(pfad, `${f.label}: Text je Sprache erwartet`); break; }
        if (pflicht && leer(v?.de)) melde(`${pfad}.de`, `${f.label} (Deutsch) fehlt`);
        for (const s of Object.keys(v ?? {})) if (!SPRACHEN.includes(s)) melde(`${pfad}.${s}`, `${f.label}: unbekannte Sprache „${s}“`);
        for (const s of SPRACHEN) if (v?.[s] !== undefined && typeof v[s] !== 'string') melde(`${pfad}.${s}`, `${f.label}: Text erwartet`);
        if (f.typ === 'text') for (const s of SPRACHEN) if (typeof v?.[s] === 'string' && v[s].length > (f.max ?? 300)) melde(`${pfad}.${s}`, `${f.label}: höchstens ${f.max ?? 300} Zeichen`);
        break;
      case 'zeilen': // je Sprache eine Liste von Sätzen
        if (pflicht && leer(v?.de)) melde(`${pfad}.de`, `${f.label} (Deutsch) fehlt`);
        for (const s of SPRACHEN) if (v?.[s] !== undefined && (!Array.isArray(v[s]) || v[s].some((x) => typeof x !== 'string'))) melde(`${pfad}.${s}`, `${f.label}: Liste von Sätzen erwartet`);
        break;
      case 'schlagwoerter':
        for (const s of SPRACHEN) if (v?.[s] !== undefined && (!Array.isArray(v[s]) || v[s].some((x) => typeof x !== 'string' || !x.trim()))) melde(`${pfad}.${s}`, `${f.label}: Liste von Wörtern erwartet`);
        break;
      case 'einzeilig': case 'url': case 'datum': case 'datei': case 'auswahl':
        if (pflicht && leer(v)) { melde(pfad, `${f.label} fehlt`); break; }
        if (leer(v)) break;
        if (typeof v !== 'string') { melde(pfad, `${f.label}: Text erwartet`); break; }
        if (f.typ === 'url' && !/^https?:\/\/[^\s]+$/.test(v)) melde(pfad, `${f.label}: bitte eine vollständige Adresse mit https://`);
        if (f.typ === 'datum' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) melde(pfad, `${f.label}: Datum als JJJJ-MM-TT`);
        if (f.typ === 'auswahl' && !f.werte.includes(v)) melde(pfad, `${f.label}: „${v}“ gibt es nicht`);
        break;
      case 'zeilenEinfach':
        if (pflicht && leer(v)) melde(pfad, `${f.label} fehlt`);
        if (v !== undefined && (!Array.isArray(v) || v.some((x) => typeof x !== 'string'))) melde(pfad, `${f.label}: Liste erwartet`);
        break;
      case 'zahl':
        if (pflicht && (v === undefined || v === null || v === '')) { melde(pfad, `${f.label} fehlt`); break; }
        if (v === undefined || v === null || v === '') break;
        if (typeof v !== 'number' || !Number.isFinite(v)) melde(pfad, `${f.label}: Zahl erwartet`);
        else if ((f.min !== undefined && v < f.min) || (f.max !== undefined && v > f.max)) melde(pfad, `${f.label}: zwischen ${f.min} und ${f.max}`);
        break;
      case 'bool':
        if (v !== undefined && typeof v !== 'boolean') melde(pfad, `${f.label}: ja oder nein erwartet`);
        break;
      case 'ref':
        if (pflicht && leer(v)) { melde(pfad, `${f.label} fehlt`); break; }
        if (!leer(v) && (typeof v !== 'string' || !gibt(f.art, v))) melde(pfad, `${f.label}: „${v}“ gibt es nicht`);
        break;
      case 'refs':
        if (v === undefined) break;
        if (!Array.isArray(v)) { melde(pfad, `${f.label}: Liste erwartet`); break; }
        v.forEach((x, i) => { if (typeof x !== 'string' || !gibt(f.art, x)) melde(`${pfad}.${i}`, `${f.label}: „${x}“ gibt es nicht`); });
        break;
      case 'liste': {
        const n = Array.isArray(v) ? v.length : 0;
        if (v !== undefined && !Array.isArray(v)) { melde(pfad, `${f.label}: Liste erwartet`); break; }
        if (f.min && n < f.min) melde(pfad, `${f.label}: mindestens ${f.min}`);
        if (f.max && n > f.max) melde(pfad, `${f.label}: höchstens ${f.max}`);
        (v ?? []).forEach((el, i) => pruefeFelder(f.felder, el, `${pfad}.${i}.`, melde, gibt, wurzel));
        break;
      }
      default:
        melde(pfad, `Unbekannter Feldtyp ${f.typ}`);
    }
  }
}

function pruefeAntworten(doc, melde) {
  const richtige = (opts) => (opts ?? []).filter((o) => o.richtig === true).length;
  if (doc.typ === 'quiz') (doc.fragen ?? []).forEach((q, i) => { if (richtige(q.optionen) !== 1) melde(`fragen.${i}.optionen`, `Frage ${i + 1}: Genau eine Antwort muss richtig sein`); });
  if (doc.typ === 'bilderraetsel' && richtige(doc.optionen) !== 1) melde('optionen', 'Genau eine Antwort muss richtig sein');
  if (doc.typ === 'mehrfach' && richtige(doc.optionen) < 1) melde('optionen', 'Mindestens eine Antwort muss richtig sein');
  if (doc.typ === 'zuordnung') {
    const rechts = (doc.paare ?? []).map((p) => p.rechts?.de?.trim());
    if (new Set(rechts).size !== rechts.length) melde('paare', 'Jedes Ziel darf nur einmal vorkommen');
  }
}

/** Text in der gewünschten Sprache, sonst Deutsch; `sprache` sagt, welche Sprache der Text wirklich hat. */
export function tx(feld, sprache) {
  if (feld === undefined || feld === null) return { text: '', sprache };
  if (typeof feld === 'string') return { text: feld, sprache: 'de' };
  const v = feld[sprache];
  if (!leer(v)) return { text: v, sprache };
  return { text: feld.de ?? '', sprache: 'de' };
}

/** Alle Verweise eines Eintrags (für „wird verwendet in“ und den Löschschutz). */
export function verweise(art, doc) {
  const out = [];
  const lauf = (liste, obj) => {
    for (const f of liste) {
      const v = obj?.[f.name];
      if (f.typ === 'ref' && !leer(v)) out.push({ art: f.art, slug: v, feld: f.name });
      if (f.typ === 'refs' && Array.isArray(v)) for (const x of v) out.push({ art: f.art, slug: x, feld: f.name });
      if (f.typ === 'liste' && Array.isArray(v)) for (const el of v) lauf(f.felder, el);
    }
  };
  lauf(felder(art, doc), doc);
  return out;
}

export function slugAus(text) {
  return String(text ?? '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'eintrag';
}
