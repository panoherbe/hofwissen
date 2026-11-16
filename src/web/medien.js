// Medien: Bilder mit passenden Größen (srcset) und festen Maßen gegen Layoutsprünge, Audio und Video mit
// Text-Alternative und Untertiteln, PDF als Link. Jedes Medium nennt Urheber und Lizenz.

import { h, textBloecke } from './ui.js';
import { T, L, LT, sprache } from './i18n.js';

export const dateiUrl = (name) => `/dateien/${encodeURIComponent(name)}`;

/** <img> mit srcset; `groessen` ist das sizes-Attribut. */
export function bild(m, { groessen = '100vw', laden = 'lazy', klasse = '' } = {}) {
  if (!m?.datei) return null;
  const v = m.datei.varianten;
  const srcset = v ? Object.entries(v).map(([w, f]) => `${dateiUrl(f)} ${w}w`).join(', ') : undefined;
  const src = v ? dateiUrl(v[960] ?? Object.values(v).at(-1)) : dateiUrl(m.datei.name);
  return h('img', { src, srcset, sizes: srcset ? groessen : undefined, width: m.datei.breite, height: m.datei.hoehe,
    alt: LT(m.alt), loading: laden, decoding: 'async', class: klasse || undefined });
}

/** Zeile mit Urheber und Lizenz, Links zum Fundort und zur Lizenz. */
export function nachweis(m) {
  if (!m) return null;
  const teile = [m.urheber ? `${T('urheber')}: ${m.urheber}` : null];
  return h('span', { class: 'nachweis' },
    teile.filter(Boolean).join(''),
    m.lizenz ? [' · ', m.lizenz_url ? h('a', { href: m.lizenz_url, rel: 'license noopener', target: '_blank' }, m.lizenz) : m.lizenz] : null,
    m.quelle_url ? [' · ', h('a', { href: m.quelle_url, rel: 'noopener', target: '_blank' }, T('quelle'))] : null);
}

export function abbildung(m, opts = {}) {
  if (!m) return null;
  return h('figure', { class: `abbildung ${opts.klasse ?? ''}` },
    h('div', { class: 'abbildung-rahmen', style: m.datei?.breite ? { aspectRatio: `${m.datei.breite} / ${m.datei.hoehe}` } : undefined }, bild(m, opts)),
    h('figcaption', {}, opts.ohneTitel ? null : L(m.titel, 'span', { class: 'abbildung-titel' }), ' ', nachweis(m)));
}

/** Audio oder Video mit Untertiteln (Video) und Text-Alternative (beide). */
export function abspieler(m) {
  const typ = m.datei?.typ;
  const quelle = h('source', { src: dateiUrl(m.datei.name), type: m.datei.mime });
  let spieler;
  if (typ === 'video') {
    const spuren = ['de', 'en'].filter((s) => m.untertitel?.[s]).map((s) => h('track', { kind: 'captions', srclang: s,
      label: s === 'de' ? 'Deutsch' : 'English', src: `/api/o/untertitel/${encodeURIComponent(m.slug)}/${s}.vtt`, default: s === sprache() || undefined }));
    spieler = h('video', { controls: true, preload: 'metadata', playsinline: true, width: m.datei.breite ?? undefined, height: m.datei.hoehe ?? undefined,
      'aria-label': LT(m.titel) }, quelle, spuren);
  } else {
    spieler = h('audio', { controls: true, preload: 'metadata', 'aria-label': LT(m.titel) }, quelle);
  }
  return h('figure', { class: `abspieler abspieler-${typ}` },
    spieler,
    h('figcaption', {}, L(m.titel, 'span', { class: 'abbildung-titel' }), ' ', nachweis(m)),
    m.beschreibung ? h('details', { class: 'transkript' }, h('summary', {}, T('transkript')), textBloecke(LT(m.beschreibung))) : null);
}

export function pdfLink(m, downloads) {
  if (!m?.datei) return null;
  const kb = Math.max(1, Math.round(m.datei.bytes / 1024));
  const groesse = kb > 1024 ? `${(kb / 1024).toLocaleString(sprache(), { maximumFractionDigits: 1 })} MB` : `${kb} KB`;
  const erlaubt = downloads && m.download;
  return h('a', { class: 'knopf knopf-zweit', href: dateiUrl(m.datei.name) + (erlaubt ? '?download=1' : ''), ...(erlaubt ? { download: '' } : { target: '_blank', rel: 'noopener' }) },
    erlaubt ? T('pdfLaden') : T('pdfAnsehen'), h('span', { class: 'klein' }, ` (PDF, ${groesse})`));
}
