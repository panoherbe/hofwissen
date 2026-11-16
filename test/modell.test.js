import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pruefe, tx, verweise, slugAus, ARTEN, INTERAKTIONSTYPEN } from '../src/shared/modell.js';
import { werteAus, mischung } from '../src/shared/auswertung.js';

const t = (de, en) => ({ de, ...(en ? { en } : {}) });

test('Pflichtfelder werden in Alltagsdeutsch gemeldet, mit Pfad zum Feld', () => {
  const f = pruefe('ausstellung', { titel: t('') });
  const pfade = f.map((x) => x.pfad);
  assert.ok(pfade.includes('titel.de'));
  assert.ok(pfade.includes('schwerpunkt'));
  assert.ok(pfade.includes('publikation'));
  assert.ok(f.find((x) => x.pfad === 'schwerpunkt').meldung.includes('fehlt'));
});

test('Englisch darf fehlen, Deutsch nicht', () => {
  assert.deepEqual(pruefe('kategorie', { titel: t('Rind') }), []);
  assert.equal(pruefe('kategorie', { titel: { en: 'Cattle' } }).length, 1);
});

test('Quiz: genau eine richtige Antwort je Frage', () => {
  const frage = (richtig) => ({ frage: t('F?'), erklaerung: t('E'), optionen: [{ text: t('a'), richtig: richtig[0] }, { text: t('b'), richtig: richtig[1] }] });
  assert.deepEqual(pruefe('interaktion', { typ: 'quiz', titel: t('Q'), fragen: [frage([true, false])] }), []);
  assert.match(pruefe('interaktion', { typ: 'quiz', titel: t('Q'), fragen: [frage([true, true])] })[0].meldung, /Genau eine/);
  assert.match(pruefe('interaktion', { typ: 'quiz', titel: t('Q'), fragen: [frage([false, false])] })[0].meldung, /Genau eine/);
});

test('Zuordnung: jedes Ziel nur einmal; Mehrfachauswahl: mindestens eine richtig', () => {
  const zu = { typ: 'zuordnung', titel: t('Z'), frage: t('?'), erklaerung: t('E'), paare: [{ links: t('a'), rechts: t('x') }, { links: t('b'), rechts: t('x') }] };
  assert.ok(pruefe('interaktion', zu).some((f) => /nur einmal/.test(f.meldung)));
  const mc = { typ: 'mehrfach', titel: t('M'), frage: t('?'), erklaerung: t('E'), optionen: [{ text: t('a'), richtig: false }, { text: t('b'), richtig: false }] };
  assert.ok(pruefe('interaktion', mc).some((f) => /Mindestens eine/.test(f.meldung)));
});

test('Alle fünf Interaktionsformen sind im Modell', () => {
  assert.deepEqual(Object.keys(INTERAKTIONSTYPEN).sort(), ['bilderraetsel', 'mehrfach', 'quiz', 'richtigfalsch', 'zuordnung']);
});

test('Verweise müssen existieren; unbekannte Art wird abgelehnt', () => {
  const gibt = (art, slug) => art === 'schwerpunkt' && slug === 'da';
  const f = pruefe('ausstellung', { titel: t('A'), schwerpunkt: 'weg', publikation: 'p', einleitung: t('x'), kernaussagen: { de: ['k'] } }, gibt);
  assert.ok(f.some((x) => x.pfad === 'schwerpunkt' && /gibt es nicht/.test(x.meldung)));
  assert.equal(pruefe('gibtsnicht', {})[0].pfad, '');
});

test('Zahlen, Adressen und Datum werden geprüft', () => {
  const f = pruefe('publikation', { titel: 'T', autoren: ['A'], datum: '16.11.2026', url: 'doi.org/x', kurzbeschreibung: t('k') });
  assert.ok(f.some((x) => x.pfad === 'datum'));
  assert.ok(f.some((x) => x.pfad === 'url'));
  const p = pruefe('infografik', { typ: 'hotspot', titel: t('H'), quelle: 'q', medium: 'm', punkte: [{ x: 120, y: 5, titel: t('p'), text: t('t') }] });
  assert.ok(p.some((x) => x.pfad === 'punkte.0.x'));
});

test('Medium: Alternativtext Pflicht für Bilder, Text-Alternative und Untertitel für Video', () => {
  const basis = { datei: 'x', titel: t('T'), urheber: 'U', lizenz: 'CC0' };
  assert.ok(pruefe('medium', { ...basis, typ: 'bild' }).some((x) => x.pfad === 'alt.de'));
  const v = pruefe('medium', { ...basis, typ: 'video' }).map((x) => x.pfad);
  assert.ok(v.includes('beschreibung.de') && v.includes('untertitel.de'));
  assert.deepEqual(pruefe('medium', { ...basis, typ: 'pdf' }), []);
});

test('tx: Übersetzung, sonst Deutsch mit Kennzeichen', () => {
  assert.deepEqual(tx(t('Rind', 'Cattle'), 'en'), { text: 'Cattle', sprache: 'en' });
  assert.deepEqual(tx(t('Rind'), 'en'), { text: 'Rind', sprache: 'de' });
});

test('verweise findet Referenzen auch in Listen', () => {
  const v = verweise('infografik', { typ: 'hotspot', medium: 'bild-1', punkte: [] });
  assert.deepEqual(v, [{ art: 'medium', slug: 'bild-1', feld: 'medium' }]);
  assert.equal(verweise('ausstellung', { interaktionen: ['a', 'b'] }).length, 2);
});

test('slugAus macht aus Titeln Kennungen', () => {
  assert.equal(slugAus('Hitzestress bei Kühen – Übersicht'), 'hitzestress-bei-kuehen-uebersicht');
  assert.equal(slugAus('  '), 'eintrag');
});

test('Kein Feld hat einen unbekannten Typ', () => {
  for (const art of Object.keys(ARTEN)) {
    const typen = ARTEN[art].typen ? Object.keys(ARTEN[art].typen) : [undefined];
    for (const typ of typen) assert.ok(!pruefe(art, { typ }).some((f) => /Unbekannter Feldtyp/.test(f.meldung)), `${art}/${typ}`);
  }
});

// --- Auswertung --------------------------------------------------------------------------------------------------------

const opt = (...r) => r.map((x, i) => ({ text: t(`o${i}`), richtig: x }));

test('Quiz: Punkte je richtiger Frage', () => {
  const q = { typ: 'quiz', fragen: [{ optionen: opt(false, true) }, { optionen: opt(true, false) }] };
  assert.equal(werteAus(q, [1, 0]).stufe, 'richtig');
  assert.deepEqual([werteAus(q, [1, 1]).punkte, werteAus(q, [1, 1]).stufe], [1, 'teilweise']);
  assert.equal(werteAus(q, [0, 1]).stufe, 'falsch');
});

test('Mehrfachauswahl: jede Antwort zählt einzeln', () => {
  const m = { typ: 'mehrfach', optionen: opt(true, true, false) };
  assert.equal(werteAus(m, [0, 1]).stufe, 'richtig');
  assert.deepEqual([werteAus(m, [0]).punkte, werteAus(m, [0]).max], [2, 3]);
  assert.equal(werteAus(m, [0, 1, 2]).stufe, 'teilweise');
});

test('Richtig/Falsch, Bilderrätsel, Zuordnung', () => {
  const rf = { typ: 'richtigfalsch', aussagen: [{ richtig: true }, { richtig: false }] };
  assert.equal(werteAus(rf, [true, false]).stufe, 'richtig');
  assert.equal(werteAus(rf, [false, true]).stufe, 'falsch');
  const b = { typ: 'bilderraetsel', optionen: opt(false, false, true) };
  assert.equal(werteAus(b, 2).stufe, 'richtig');
  assert.equal(werteAus(b, 0).je[0].erwartet, 2);
  const z = { typ: 'zuordnung', paare: [{}, {}, {}] };
  assert.equal(werteAus(z, [0, 1, 2]).stufe, 'richtig');
  assert.equal(werteAus(z, [1, 0, 2]).punkte, 1);
});

test('Mischung der Zuordnung: nie die Lösung, immer gleich für denselben Eintrag', () => {
  for (let n = 2; n <= 8; n++) {
    for (const salz of ['a', 'b', 'zu-magen', 'x1']) {
      const m = mischung(n, salz);
      assert.deepEqual([...m].sort((a, b) => a - b), [...Array(n).keys()]);
      assert.ok(m.some((v, i) => v !== i), `${n} ${salz}`);
      assert.deepEqual(m, mischung(n, salz));
    }
  }
});
