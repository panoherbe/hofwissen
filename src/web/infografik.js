// Interaktive Infografiken, beide redaktionell gepflegt: ein Bild mit anklickbaren Punkten und ein Balkendiagramm
// aus einer Tabelle. Beide sind per Tastatur bedienbar und haben eine Textfassung (Liste bzw. Tabelle).

import { h, leere, textBloecke, bewegung, neueId } from './ui.js';
import { T, L, LT, sprache } from './i18n.js';
import { bild, nachweis } from './medien.js';

export function infografik(ig) {
  if (!ig) return null;
  const inhalt = ig.typ === 'hotspot' ? hotspot(ig) : ig.typ === 'balken' ? balken(ig) : null;
  return h('section', { class: 'infografik', 'aria-labelledby': 'ig-titel' },
    h('p', { class: 'kicker' }, T('infografik')),
    L(ig.titel, 'h2', { id: 'ig-titel' }),
    ig.einleitung ? textBloecke(LT(ig.einleitung), { class: 'lead-klein' }) : null,
    inhalt,
    h('p', { class: 'quelle-zeile' }, `${T('angabenAus')}: `, ig.quelle, ig.fundstelle ? ` (${ig.fundstelle})` : ''));
}

function hotspot(ig) {
  const panel = h('div', { class: 'hotspot-panel', 'aria-live': 'polite' }, h('p', { class: 'hinweis' }, T('grafikHinweis')));
  const knoepfe = [];
  const waehle = (i) => {
    knoepfe.forEach((k, j) => k.setAttribute('aria-pressed', String(i === j)));
    const p = ig.punkte[i];
    leere(panel, h('p', { class: 'hotspot-nr' }, `${T('punkt')} ${i + 1}`), L(p.titel, 'h3'), textBloecke(LT(p.text)));
  };
  ig.punkte.forEach((p, i) => {
    knoepfe.push(h('button', { type: 'button', class: 'hotspot-punkt', style: { left: `${p.x}%`, top: `${p.y}%` }, 'aria-pressed': 'false',
      'aria-label': `${T('punkt')} ${i + 1}: ${LT(p.titel)}`, onclick: () => waehle(i) }, String(i + 1)));
  });
  const m = ig.medium;
  return h('div', { class: 'hotspot' },
    h('div', { class: 'hotspot-flaeche' },
      h('div', { class: 'hotspot-bild', style: m?.datei?.breite ? { aspectRatio: `${m.datei.breite} / ${m.datei.hoehe}` } : undefined },
        bild(m, { groessen: '(min-width: 900px) 560px, 100vw' }), knoepfe),
      h('p', { class: 'nachweis-zeile' }, nachweis(m))),
    h('div', { class: 'hotspot-seite' }, panel,
      h('details', { class: 'textfassung' }, h('summary', {}, T('allePunkte')),
        h('ol', {}, ig.punkte.map((p) => h('li', {}, L(p.titel, 'strong'), ' – ', LT(p.text)))))));
}

function balken(ig) {
  const max = Math.max(...ig.werte.map((w) => Math.abs(w.wert)), 1);
  const zahl = (x) => Number(x).toLocaleString(sprache() === 'de' ? 'de-DE' : 'en-GB', { maximumFractionDigits: 2 });
  const einheit = LT(ig.einheit);
  const panel = h('div', { class: 'balken-panel', 'aria-live': 'polite' }, h('p', { class: 'hinweis' }, T('grafikHinweis')));
  const zeilen = [];
  const waehle = (i) => {
    zeilen.forEach((z, j) => z.setAttribute('aria-pressed', String(i === j)));
    const w = ig.werte[i];
    leere(panel, L(w.label, 'h3'), h('p', { class: 'balken-wert-gross' }, `${zahl(w.wert)} ${einheit}`), w.text ? textBloecke(LT(w.text)) : null);
  };
  const id = neueId('balken');
  const liste = h('div', { class: 'balken-liste', role: 'group', 'aria-labelledby': `${id}-e` },
    h('p', { class: 'balken-einheit', id: `${id}-e` }, einheit),
    ig.werte.map((w, i) => {
      const z = h('button', { type: 'button', class: 'balken-zeile', 'aria-pressed': 'false', onclick: () => waehle(i) },
        L(w.label, 'span', { class: 'balken-label' }),
        h('span', { class: 'balken-spur', 'aria-hidden': 'true' }, h('span', { class: 'balken', style: { '--anteil': String(Math.abs(w.wert) / max) } })),
        h('span', { class: 'balken-wert' }, zahl(w.wert)));
      zeilen.push(z);
      return z;
    }));
  if (bewegung() && 'IntersectionObserver' in globalThis) {
    liste.classList.add('wartet');
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { liste.classList.remove('wartet'); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(liste);
  }
  return h('div', { class: 'balkendiagramm' }, liste, panel,
    h('details', { class: 'textfassung' }, h('summary', {}, T('alsTabelle')),
      h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, T('bezeichnung')), h('th', { scope: 'col' }, `${T('wert')} (${einheit})`))),
        h('tbody', {}, ig.werte.map((w) => h('tr', {}, h('th', { scope: 'row' }, LT(w.label)), h('td', {}, zahl(w.wert))))))));
}
