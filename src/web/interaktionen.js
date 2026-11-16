// Die fünf Interaktionsformen: Quiz, Mehrfachauswahl, Richtig/Falsch, Bilderrätsel, Zuordnung. Alle sind Formulare
// mit echten Bedienelementen (Optionsfelder, Kästchen, Auswahllisten), also ohne Maus bedienbar. Die Rückmeldung
// kommt sofort, in Worten und mit Zeichen (nicht nur in Farbe), und wird Bildschirmlesern angesagt.

import { h, leere, textBloecke, fokus, neueId } from './ui.js';
import { T, L, LT } from './i18n.js';
import { werteAus, mischung } from '../shared/auswertung.js';
import { abbildung } from './medien.js';

const ZEICHEN = { richtig: '✓', teilweise: '◐', falsch: '✗' };

/** Ein interaktives Element. `melde(ereignis, wert)`: 'begonnen' beim ersten Prüfen, dann das Ergebnis. */
export function interaktion(el, melde = () => {}) {
  const id = neueId('aufgabe');
  const koerper = h('div', { class: 'aufgabe-koerper' });
  const karte = h('section', { class: `aufgabe aufgabe-${el.typ}`, 'aria-labelledby': `${id}-t`, 'data-interaktion': el.slug },
    h('p', { class: 'kicker' }, T('typen')[el.typ] ?? el.typ),
    L(el.titel, 'h3', { id: `${id}-t` }),
    koerper);
  let begonnen = false;
  const start = () => { if (!begonnen) { begonnen = true; melde('begonnen'); } };
  const fertig = (erg) => melde(erg.stufe, erg);
  const bauen = { quiz, mehrfach, richtigfalsch, bilderraetsel, zuordnung }[el.typ];
  const neu = () => leere(koerper, bauen(el, id, { start, fertig, neu }));
  if (bauen) neu();
  return karte;
}

function rueckmeldung(stufe, text, punkte) {
  return h('div', { class: `rueckmeldung rueckmeldung-${stufe}`, tabindex: '-1' },
    h('p', { class: 'rueckmeldung-kopf' }, h('span', { class: 'zeichen', 'aria-hidden': 'true' }, ZEICHEN[stufe]), ' ',
      h('strong', {}, T(stufe)), punkte ? ` ${punkte}` : ''),
    text ? textBloecke(text) : null);
}

/** Gruppe von Optionsfeldern oder Kästchen mit Legende. */
function auswahl(name, legende, optionen, mehrfach = false, hinweis = null) {
  const hid = hinweis ? `${name}-h` : undefined;
  return h('fieldset', { class: 'auswahl', 'aria-describedby': hid },
    h('legend', {}, legende),
    hinweis ? h('p', { class: 'hinweis', id: hid }, hinweis) : null,
    optionen.map((o, i) => h('label', { class: 'option' },
      h('input', { type: mehrfach ? 'checkbox' : 'radio', name, value: String(i) }),
      h('span', { class: 'option-text' }, LT(o.text)),
      h('span', { class: 'option-marke' }))));
}

const gewaehlt = (form, name) => [...form.querySelectorAll(`input[name="${name}"]:checked`)].map((x) => Number(x.value));
function sperre(form) { for (const x of form.querySelectorAll('input, select')) x.disabled = true; }
function fehlt(form, text) {
  let f = form.querySelector('.formfehler');
  if (!f) { f = h('p', { class: 'formfehler', role: 'alert' }); form.querySelector('.aufgabe-knoepfe').before(f); }
  f.textContent = text;
}
const knoepfe = (...k) => h('div', { class: 'aufgabe-knoepfe' }, ...k);
const knopf = (text, attrs = {}) => h('button', { type: 'submit', class: 'knopf', ...attrs }, text);

/** Markiert eine Option nach dem Prüfen mit Zeichen und Wort. */
function markiere(label, art) {
  label.classList.add(`option-${art}`);
  const marke = label.querySelector('.option-marke');
  marke.textContent = { richtigeAntwort: `✓ ${T('richtigeAntwort')}`, ihreFalsche: `✗ ${T('ihreAntwort')}`, zuRechtAn: `✓ ${T('zuRechtAn')}`,
    zuRechtAus: '', fehltAn: `! ${T('fehltAn')}`, falschAn: `✗ ${T('falschAn')}` }[art] ?? '';
}

function quiz(el, id, { start, fertig, neu }) {
  const antworten = [];
  const wrap = h('div', {});
  const zeige = (i) => {
    const q = el.fragen[i];
    const name = `${id}-q${i}`;
    const platz = h('div', { class: 'rueckmeldung-platz', 'aria-live': 'polite' });
    const form = h('form', { class: 'aufgabe-form', novalidate: true },
      h('p', { class: 'fortschritt' }, T('frageVon', i + 1, el.fragen.length)),
      auswahl(name, LT(q.frage), q.optionen),
      knoepfe(knopf(T('pruefen'))), platz);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (form.dataset.geprueft) return;
      const g = gewaehlt(form, name);
      if (!g.length) return fehlt(form, T('bitteWaehlen'));
      start();
      form.dataset.geprueft = '1';
      antworten[i] = g[0];
      const erwartet = q.optionen.findIndex((o) => o.richtig);
      const labels = form.querySelectorAll('.option');
      markiere(labels[erwartet], 'richtigeAntwort');
      if (g[0] !== erwartet) markiere(labels[g[0]], 'ihreFalsche');
      sperre(form);
      form.querySelector('.formfehler')?.remove();
      const ok = g[0] === erwartet;
      const letzte = i === el.fragen.length - 1;
      const weiterKnopf = h('button', { type: 'button', class: 'knopf', onclick: () => (letzte ? ende() : zeige(i + 1)) }, letzte ? T('ergebnisZeigen') : T('weiter'));
      leere(platz, rueckmeldung(ok ? 'richtig' : 'falsch', LT(q.erklaerung)), knoepfe(weiterKnopf));
      form.querySelector('.aufgabe-knoepfe button[type=submit]').remove();
      fokus(platz.querySelector('.rueckmeldung'), false);
    });
    leere(wrap, form);
    if (i > 0) fokus(form.querySelector('legend'), false);
  };
  const ende = () => {
    const erg = werteAus(el, antworten);
    fertig(erg);
    const box = rueckmeldung(erg.stufe, null, T('punkte', erg.punkte, erg.max));
    leere(wrap, h('div', { 'aria-live': 'polite' }, box), erg.stufe === 'richtig' ? h('p', { class: 'stempel-hinweis' }, T('stempelBekommen')) : null,
      knoepfe(h('button', { type: 'button', class: 'knopf knopf-zweit', onclick: neu }, T('nochmal'))));
    fokus(box, false);
  };
  zeige(0);
  return wrap;
}

function mehrfach(el, id, { start, fertig, neu }) {
  const name = `${id}-m`;
  const platz = h('div', { class: 'rueckmeldung-platz', 'aria-live': 'polite' });
  const form = h('form', { class: 'aufgabe-form', novalidate: true },
    auswahl(name, LT(el.frage), el.optionen, true, T('mehrereMoeglich')), knoepfe(knopf(T('pruefen'))), platz);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (form.dataset.geprueft) return;
    const g = gewaehlt(form, name);
    if (!g.length) return fehlt(form, T('bitteWaehlen'));
    start();
    form.dataset.geprueft = '1';
    const erg = werteAus(el, g);
    const labels = form.querySelectorAll('.option');
    el.optionen.forEach((o, i) => {
      const an = g.includes(i);
      markiere(labels[i], o.richtig ? (an ? 'zuRechtAn' : 'fehltAn') : (an ? 'falschAn' : 'zuRechtAus'));
    });
    sperre(form);
    form.querySelector('.formfehler')?.remove();
    form.querySelector('.aufgabe-knoepfe').remove();
    fertig(erg);
    leere(platz, rueckmeldung(erg.stufe, LT(el.erklaerung), T('punkte', erg.punkte, erg.max)),
      erg.stufe === 'richtig' ? h('p', { class: 'stempel-hinweis' }, T('stempelBekommen')) : null,
      knoepfe(h('button', { type: 'button', class: 'knopf knopf-zweit', onclick: neu }, T('nochmal'))));
    fokus(platz.querySelector('.rueckmeldung'), false);
  });
  return form;
}

function richtigfalsch(el, id, { start, fertig, neu }) {
  const platz = h('div', { class: 'rueckmeldung-platz', 'aria-live': 'polite' });
  const zeilen = el.aussagen.map((a, i) => h('fieldset', { class: 'rf-zeile' },
    h('legend', {}, LT(a.text)),
    h('div', { class: 'rf-knoepfe' },
      h('label', { class: 'option option-kompakt' }, h('input', { type: 'radio', name: `${id}-a${i}`, value: '1' }), h('span', { class: 'option-text' }, T('stimmt'))),
      h('label', { class: 'option option-kompakt' }, h('input', { type: 'radio', name: `${id}-a${i}`, value: '0' }), h('span', { class: 'option-text' }, T('stimmtNicht')))),
    h('div', { class: 'rf-erklaerung' })));
  const form = h('form', { class: 'aufgabe-form', novalidate: true }, zeilen, knoepfe(knopf(T('pruefen'))), platz);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (form.dataset.geprueft) return;
    const antwort = el.aussagen.map((_, i) => { const g = gewaehlt(form, `${id}-a${i}`); return g.length ? g[0] === 1 : undefined; });
    if (antwort.some((x) => x === undefined)) return fehlt(form, T('bitteAlle'));
    start();
    form.dataset.geprueft = '1';
    const erg = werteAus(el, antwort);
    zeilen.forEach((z, i) => {
      const ok = erg.je[i].richtig;
      z.classList.add(ok ? 'rf-richtig' : 'rf-falsch');
      leere(z.querySelector('.rf-erklaerung'), h('p', {}, h('span', { class: 'zeichen', 'aria-hidden': 'true' }, ok ? '✓ ' : '✗ '),
        h('strong', {}, ok ? T('richtig') : T('falsch')), ' ', el.aussagen[i].richtig ? T('aussageStimmt') : T('aussageStimmtNicht'), ' ', LT(el.aussagen[i].erklaerung)));
    });
    sperre(form);
    form.querySelector('.formfehler')?.remove();
    form.querySelector('.aufgabe-knoepfe').remove();
    fertig(erg);
    leere(platz, rueckmeldung(erg.stufe, null, T('punkte', erg.punkte, erg.max)),
      erg.stufe === 'richtig' ? h('p', { class: 'stempel-hinweis' }, T('stempelBekommen')) : null,
      knoepfe(h('button', { type: 'button', class: 'knopf knopf-zweit', onclick: neu }, T('nochmal'))));
    fokus(platz.querySelector('.rueckmeldung'), false);
  });
  return form;
}

function bilderraetsel(el, id, { start, fertig, neu }) {
  const name = `${id}-b`;
  const platz = h('div', { class: 'rueckmeldung-platz', 'aria-live': 'polite' });
  // Das Bild verrät die Lösung nicht im Alternativtext: Bildschirmleser hören die neutrale Frage
  const m = el.medium ? { ...el.medium, alt: el.frage, titel: el.titel } : null;
  const form = h('form', { class: 'aufgabe-form raetsel', novalidate: true },
    m ? abbildung(m, { groessen: '(min-width: 900px) 520px, 100vw', ohneTitel: true, klasse: 'raetsel-bild' }) : null,
    h('div', {}, auswahl(name, LT(el.frage), el.optionen), knoepfe(knopf(T('pruefen'))), platz));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (form.dataset.geprueft) return;
    const g = gewaehlt(form, name);
    if (!g.length) return fehlt(form, T('bitteWaehlen'));
    start();
    form.dataset.geprueft = '1';
    const erg = werteAus(el, g[0]);
    const labels = form.querySelectorAll('.option');
    markiere(labels[erg.je[0].erwartet], 'richtigeAntwort');
    if (!erg.je[0].richtig) markiere(labels[g[0]], 'ihreFalsche');
    sperre(form);
    form.querySelector('.formfehler')?.remove();
    form.querySelector('.aufgabe-knoepfe').remove();
    fertig(erg);
    leere(platz, rueckmeldung(erg.stufe, LT(el.erklaerung)),
      erg.stufe === 'richtig' ? h('p', { class: 'stempel-hinweis' }, T('stempelBekommen')) : null,
      knoepfe(h('button', { type: 'button', class: 'knopf knopf-zweit', onclick: neu }, T('nochmal'))));
    fokus(platz.querySelector('.rueckmeldung'), false);
  });
  return form;
}

function zuordnung(el, id, { start, fertig, neu }) {
  const reihenfolge = mischung(el.paare.length, el.slug);
  const platz = h('div', { class: 'rueckmeldung-platz', 'aria-live': 'polite' });
  const zeilen = el.paare.map((p, i) => {
    const sid = `${id}-z${i}`;
    return h('div', { class: 'zu-zeile' },
      h('label', { for: sid, class: 'zu-begriff' }, LT(p.links)),
      h('span', { class: 'zu-pfeil', 'aria-hidden': 'true' }, '→'),
      h('select', { id: sid, class: 'zu-auswahl' }, h('option', { value: '' }, `– ${T('waehle')} –`),
        reihenfolge.map((j) => h('option', { value: String(j) }, LT(el.paare[j].rechts)))),
      h('p', { class: 'zu-ergebnis' }));
  });
  const form = h('form', { class: 'aufgabe-form', novalidate: true },
    h('p', { class: 'aufgabe-frage', id: `${id}-f` }, LT(el.frage)),
    h('div', { class: 'zu-liste', role: 'group', 'aria-labelledby': `${id}-f` }, zeilen),
    knoepfe(knopf(T('pruefen'))), platz);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (form.dataset.geprueft) return;
    const antwort = zeilen.map((z) => z.querySelector('select').value);
    if (antwort.some((x) => x === '')) return fehlt(form, T('bitteAlle'));
    start();
    form.dataset.geprueft = '1';
    const erg = werteAus(el, antwort.map(Number));
    zeilen.forEach((z, i) => {
      const ok = erg.je[i].richtig;
      z.classList.add(ok ? 'zu-richtig' : 'zu-falsch');
      leere(z.querySelector('.zu-ergebnis'), h('span', { class: 'zeichen', 'aria-hidden': 'true' }, ok ? '✓ ' : '✗ '),
        ok ? T('richtig') : `${T('richtigWaere')}: ${LT(el.paare[i].rechts)}`);
    });
    sperre(form);
    form.querySelector('.formfehler')?.remove();
    form.querySelector('.aufgabe-knoepfe').remove();
    fertig(erg);
    leere(platz, rueckmeldung(erg.stufe, LT(el.erklaerung), T('punkte', erg.punkte, erg.max)),
      erg.stufe === 'richtig' ? h('p', { class: 'stempel-hinweis' }, T('stempelBekommen')) : null,
      knoepfe(h('button', { type: 'button', class: 'knopf knopf-zweit', onclick: neu }, T('nochmal'))));
    fokus(platz.querySelector('.rueckmeldung'), false);
  });
  return form;
}
