// Öffentliche Seiten: Start, Kategorie, Themenschwerpunkt, Ausstellung, Suche, Entdeckerpass, Seite. Adressen tragen
// die Sprache vorn (/de/…, /en/…); der Sprachwechsel bleibt auf derselben Seite, mit denselben Filtern und an
// derselben Stelle.

import { h, leere, textBloecke, fokus, api, melde, sage } from './ui.js';
import { T, L, LT, setzeSprache, sprache, datumText, uebersetzt } from './i18n.js';
import { bild, abbildung, abspieler, pdfLink, nachweis } from './medien.js';
import { infografik } from './infografik.js';
import { interaktion } from './interaktionen.js';
import { pass } from './pass.js';
import { zaehle, beginneLesen, endeLesen, senden } from './zaehler.js';

const kopf = document.getElementById('kopf');
const haupt = document.getElementById('inhalt');
const fuss = document.getElementById('fuss');
const AKZENTE = ['akzent-1', 'akzent-2', 'akzent-3', 'akzent-4', 'akzent-5', 'akzent-6'];
let struktur = null;
let strukturSprache = null;
let erstesRendern = true;

const vorschau = () => new URLSearchParams(location.search).get('vorschau') === '1';
const pfadOhneSprache = () => location.pathname.replace(/^\/(de|en)(?=\/|$)/, '') || '/';
const link = (pfad, s = sprache()) => `/${s}${pfad.startsWith('/') ? pfad : `/${pfad}`}${vorschau() ? (pfad.includes('?') ? '&' : '?') + 'vorschau=1' : ''}`;

async function ladeStruktur() {
  if (!struktur || strukturSprache !== vorschau()) {
    struktur = await api('GET', `/api/o/struktur${vorschau() ? '?vorschau=1' : ''}`);
    strukturSprache = vorschau();
  }
  return struktur;
}

function akzentVon(katSlug) {
  const i = struktur.kategorien.findIndex((k) => k.slug === katSlug);
  return AKZENTE[(i < 0 ? 0 : i) % AKZENTE.length];
}
function finde(schwerpunktSlug) {
  for (const k of struktur.kategorien) for (const s of k.schwerpunkte) if (s.slug === schwerpunktSlug) return { k, s };
  return {};
}
const alleAusstellungen = () => struktur.kategorien.flatMap((k) => k.schwerpunkte.flatMap((s) => s.ausstellungen.map((a) => ({ ...a, k, s }))));

// --- Rahmen ---------------------------------------------------------------------------------------------------------

function zeichneRahmen() {
  const andere = sprache() === 'de' ? 'en' : 'de';
  const hier = pfadOhneSprache();
  const ziel = `/${andere}${hier}${location.search}${location.hash}`;
  const n = pass.anzahl();
  leere(kopf,
    h('a', { class: 'springen', href: '#inhalt' }, T('springen')),
    vorschau() ? h('div', { class: 'vorschau-band', role: 'note' }, h('strong', {}, T('vorschau')), ' ', h('a', { href: '/redaktion' }, T('vorschauSchliessen'))) : null,
    h('div', { class: 'kopf-innen' },
      h('a', { class: 'marke', href: link('/') },
        h('span', { class: 'marke-zeichen', 'aria-hidden': 'true' }, markenzeichen()),
        h('span', { class: 'marke-text' }, h('span', { class: 'marke-name' }, T('marke')), h('span', { class: 'marke-zusatz' }, T('markeZusatz')))),
      h('nav', { class: 'hauptnav', 'aria-label': sprache() === 'de' ? 'Hauptnavigation' : 'Main navigation' },
        h('ul', {},
          h('li', {}, h('a', { href: link('/#themen') }, T('navThemen'))),
          h('li', {}, h('a', { href: link('/suche'), 'aria-current': hier === '/suche' ? 'page' : undefined }, T('navSuche'))),
          h('li', {}, h('a', { href: link('/pass'), 'aria-current': hier === '/pass' ? 'page' : undefined }, T('navPass'),
            n ? h('span', { class: 'zaehlmarke' }, h('span', { class: 'nur-vorlesen' }, ': '), String(n)) : null)))),
      h('a', { class: 'sprachwahl', href: ziel, hreflang: andere, lang: andere, 'data-sprachwahl': andere, title: T('spracheHinweis') },
        h('span', { 'aria-hidden': 'true' }, T('spracheAndereKurz')), h('span', { class: 'sprachwahl-lang' }, T('spracheAndere')))));
  leere(fuss,
    h('div', { class: 'fuss-innen' },
      h('p', { class: 'fuss-marke' }, T('marke')),
      h('p', {}, T('fussText')),
      h('p', { class: 'klein' }, T('statistikHinweis')),
      h('ul', { class: 'fuss-links' },
        (struktur?.seiten ?? []).filter((s) => s.fusszeile).map((s) => h('li', {}, h('a', { href: link(`/seite/${s.slug}`) }, LT(s.titel)))),
        h('li', {}, h('a', { href: '/redaktion' }, T('redaktion'))))));
}

function markenzeichen() {
  // Halm und Hofzeichen als einfache Linie
  return h('svg', { viewBox: '0 0 32 32', width: 32, height: 32, focusable: 'false' },
    h('path', { svg: true, d: 'M4 28h24M8 28V14l8-6 8 6v14M13 28v-7h6v7', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
    h('path', { svg: true, d: 'M16 8V3m0 0c2 0 3 1 3 2', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }));
}

function pfadleiste(teile) {
  return h('nav', { class: 'pfad', 'aria-label': T('pfad') },
    h('ol', {}, teile.map(([text, href], i) => h('li', {}, href && i < teile.length - 1 ? h('a', { href }, text) : h('span', { 'aria-current': 'page' }, text)))));
}

function titel(...teile) {
  document.title = [...teile.filter(Boolean), T('marke')].join(' · ');
}

// --- Seiten ---------------------------------------------------------------------------------------------------------

function sucheFormular(q = '', gross = false) {
  return h('form', { class: `suchfeld ${gross ? 'suchfeld-gross' : ''}`, role: 'search', action: link('/suche'), onsubmit: (e) => {
    e.preventDefault();
    const wert = e.target.querySelector('input').value.trim();
    gehe(link(`/suche${wert ? `?q=${encodeURIComponent(wert)}` : ''}`));
  } },
    h('label', { for: gross ? 'suche-start' : 'suche-q', class: 'suchfeld-label' }, T('sucheLabel')),
    h('div', { class: 'suchfeld-zeile' },
      h('input', { id: gross ? 'suche-start' : 'suche-q', type: 'search', name: 'q', value: q, placeholder: T('suchePlatz'), autocomplete: 'off' }),
      h('button', { type: 'submit', class: 'knopf' }, T('sucheKnopf'))));
}

function ausstellungKarte(a, nr = null) {
  const { k, s } = a.k ? a : finde(a.schwerpunkt);
  return h('li', { class: `karte ${akzentVon(k?.slug)}` },
    h('a', { class: 'karte-link', href: link(`/ausstellung/${a.slug}`) },
      a.bild ? h('div', { class: 'karte-bild', style: a.bild.datei?.breite ? { aspectRatio: '3 / 2' } : undefined }, bild(a.bild, { groessen: '(min-width: 900px) 33vw, 100vw' })) : null,
      h('div', { class: 'karte-text' },
        h('p', { class: 'kicker' }, nr !== null ? h('span', { class: 'nr' }, String(nr).padStart(2, '0')) : null, nr !== null ? ' ' : '', k ? LT(k.titel) : '', s ? ` · ${LT(s.titel)}` : ''),
        L(a.titel, 'h3', { class: 'karte-titel' }),
        a.untertitel ? L(a.untertitel, 'p', { class: 'karte-unter' }) : null,
        h('p', { class: 'karte-merkmale' },
          a.datum ? h('span', {}, `${T('datum')} ${datumText(a.datum).replace(/^\d+\.\s?/, '')}`) : null,
          a.infografik ? h('span', {}, T('mitGrafik')) : null,
          a.interaktionen ? h('span', {}, T('mitRaetseln', a.interaktionen)) : null,
          pass.stand.besucht.has(a.slug) ? h('span', { class: 'gesehen' }, `✓ ${T('besucht')}`) : null))));
}

function seiteStart() {
  titel(T('startTitel'));
  const alle = alleAusstellungen();
  return [
    h('section', { class: 'start-kopf' },
      h('div', { class: 'start-text' },
        h('p', { class: 'kicker' }, T('startKicker')),
        h('h1', {}, T('startTitel')),
        h('p', { class: 'lead' }, T('startText')),
        sucheFormular('', true)),
      h('div', { class: 'start-zahlen', 'aria-hidden': 'true' },
        h('p', {}, h('span', { class: 'gross' }, String(struktur.kategorien.length)), T('tierarten')),
        h('p', {}, h('span', { class: 'gross' }, String(alle.length)), T('ausstellungen')),
        h('p', {}, h('span', { class: 'gross' }, String(alle.reduce((n, a) => n + a.interaktionen, 0))), sprache() === 'de' ? 'Rätsel' : 'puzzles'))),
    h('section', { id: 'themen', class: 'abschnitt', 'aria-labelledby': 'themen-t' },
      h('h2', { id: 'themen-t' }, T('tierarten')),
      h('ul', { class: 'kategorien' }, struktur.kategorien.map((k) => {
        const n = k.schwerpunkte.reduce((x, s) => x + s.ausstellungen.length, 0);
        return h('li', { class: `kategorie ${akzentVon(k.slug)}` },
          k.bild ? h('div', { class: 'kategorie-bild' }, bild(k.bild, { groessen: '(min-width: 900px) 33vw, 100vw' })) : null,
          h('div', { class: 'kategorie-text' },
            h('h3', {}, h('a', { href: link(`/thema/${k.slug}`) }, LT(k.titel))),
            k.beschreibung ? L(k.beschreibung, 'p') : null,
            h('p', { class: 'klein' }, T('anzahlAusstellungen', n)),
            h('ul', { class: 'schwerpunkt-links' }, k.schwerpunkte.map((s) => h('li', {}, h('a', { href: link(`/thema/${k.slug}/${s.slug}`) }, LT(s.titel)))))));
      }))),
    h('section', { class: 'abschnitt', 'aria-labelledby': 'alle-t' },
      h('h2', { id: 'alle-t' }, T('alleAusstellungen')),
      h('ol', { class: 'karten' }, alle.map((a, i) => ausstellungKarte(a, i + 1)))),
    h('section', { class: 'abschnitt pass-hinweis', 'aria-labelledby': 'pass-t' },
      h('div', {}, h('h2', { id: 'pass-t' }, T('startPassTitel')), h('p', {}, T('startPassText'))),
      h('a', { class: 'knopf', href: link('/pass') }, T('zumPass'))),
  ];
}

function seiteKategorie(katSlug) {
  const k = struktur.kategorien.find((x) => x.slug === katSlug);
  if (!k) return null;
  titel(LT(k.titel));
  return h('div', { class: akzentVon(k.slug) },
    pfadleiste([[T('start'), link('/')], [LT(k.titel)]]),
    h('header', { class: 'seiten-kopf mit-bild' },
      h('div', {}, h('p', { class: 'kicker' }, T('tierarten')), L(k.titel, 'h1'), k.beschreibung ? L(k.beschreibung, 'p', { class: 'lead' }) : null),
      k.bild ? abbildung(k.bild, { groessen: '(min-width: 900px) 40vw, 100vw', laden: 'eager' }) : null),
    k.schwerpunkte.map((s) => h('section', { class: 'abschnitt', 'aria-labelledby': `sp-${s.slug}` },
      h('h2', { id: `sp-${s.slug}` }, h('a', { href: link(`/thema/${k.slug}/${s.slug}`) }, LT(s.titel))),
      s.kurz ? L(s.kurz, 'p', { class: 'lead-klein' }) : null,
      h('ol', { class: 'karten' }, s.ausstellungen.map((a) => ausstellungKarte({ ...a, k, s }))))));
}

function seiteSchwerpunkt(katSlug, spSlug) {
  const k = struktur.kategorien.find((x) => x.slug === katSlug);
  const s = k?.schwerpunkte.find((x) => x.slug === spSlug);
  if (!s) return null;
  titel(LT(s.titel), LT(k.titel));
  return h('div', { class: akzentVon(k.slug) },
    pfadleiste([[T('start'), link('/')], [LT(k.titel), link(`/thema/${k.slug}`)], [LT(s.titel)]]),
    h('header', { class: 'seiten-kopf' }, h('p', { class: 'kicker' }, `${T('schwerpunkte')} · ${LT(k.titel)}`), L(s.titel, 'h1'), s.kurz ? L(s.kurz, 'p', { class: 'lead' }) : null),
    h('section', { class: 'abschnitt', 'aria-label': T('ausstellungen') }, h('ol', { class: 'karten' }, s.ausstellungen.map((a) => ausstellungKarte({ ...a, k, s })))));
}

async function seiteAusstellung(slug) {
  let a;
  try {
    a = await api('GET', `/api/o/ausstellung/${encodeURIComponent(slug)}${vorschau() ? '?vorschau=1' : ''}`);
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
  titel(LT(a.titel), a.kategorie ? LT(a.kategorie.titel) : null);
  if (!vorschau()) {
    zaehle('aufruf', a.slug);
    beginneLesen(a.slug);
    if (pass.besuche(a.slug)) zeichneRahmen();
  }
  const akz = akzentVon(a.kategorie?.slug);
  const pub = a.publikation;
  const [titelbild, ...weitere] = a.medien;
  // Bilder, die ein Rätsel zeigt, nicht noch einmal mit Titel in der Galerie (der Titel verriete die Lösung)
  const inRaetseln = new Set(a.interaktionen.map((i) => i.medium?.slug).filter(Boolean));
  const bilder = weitere.filter((m) => m.datei?.typ === 'bild' && !inRaetseln.has(m.slug));
  const spieler = weitere.filter((m) => ['audio', 'video'].includes(m.datei?.typ));
  const kurzQuelle = pub ? `${pub.autoren?.[0] ?? ''}${pub.autoren?.length > 1 ? (sprache() === 'de' ? ' und weitere' : ' et al.') : ''} (${String(pub.datum).slice(0, 4)}), ${pub.zeitschrift ?? ''}` : '';
  const sw = (liste) => (liste?.[sprache()]?.length ? liste[sprache()] : liste?.de ?? []);

  return h('article', { class: `ausstellung ${akz}` },
    pfadleiste([[T('start'), link('/')], [LT(a.kategorie?.titel), link(`/thema/${a.kategorie?.slug}`)],
      [LT(a.schwerpunkt?.titel), link(`/thema/${a.kategorie?.slug}/${a.schwerpunkt?.slug}`)], [LT(a.titel)]]),
    h('header', { class: 'ausstellung-kopf' },
      h('p', { class: 'kicker' }, `${T('ausstellung')} · ${LT(a.schwerpunkt?.titel)}`),
      L(a.titel, 'h1'),
      a.untertitel ? L(a.untertitel, 'p', { class: 'untertitel' }) : null,
      pub ? h('p', { class: 'grundlage-kurz' }, `${T('grundlage')}: `, h('a', { href: '#publikation' }, kurzQuelle)) : null),
    titelbild?.datei?.typ === 'bild' ? abbildung(titelbild, { groessen: '(min-width: 1200px) 1100px, 100vw', laden: 'eager',
      // Breite Fotos füllen das Band; kleine Bilder und Hochformate werden ganz gezeigt, nicht beschnitten
      klasse: titelbild.datei.breite >= 1200 && titelbild.datei.breite > titelbild.datei.hoehe ? 'titelbild' : 'titelbild titelbild-ganz' }) : null,
    h('div', { class: 'ausstellung-spalten' },
      h('div', { class: 'ausstellung-haupt' },
        h('div', { class: 'lead' }, uebersetzt(a.einleitung) || sprache() === 'de' ? textBloecke(LT(a.einleitung)) : textBloecke(LT(a.einleitung), { lang: 'de' })),
        h('section', { 'aria-labelledby': 'kern-t' },
          h('h2', { id: 'kern-t' }, T('kernaussagen')),
          h('ol', { class: 'kernaussagen' }, (uebersetzt(a.kernaussagen) ? a.kernaussagen[sprache()] : a.kernaussagen.de).map((k) => h('li', {}, k)))),
        a.bedeutung ? h('section', { 'aria-labelledby': 'bed-t' }, h('h2', { id: 'bed-t' }, T('bedeutung')), textBloecke(LT(a.bedeutung))) : null),
      pub ? h('aside', { class: 'publikation', id: 'publikation', 'aria-labelledby': 'pub-t' },
        h('h2', { id: 'pub-t', class: 'kicker-titel' }, T('publikation')),
        h('p', { class: 'pub-titel', lang: 'en' }, pub.titel),
        h('dl', {},
          h('dt', {}, T('autoren')), h('dd', {}, (pub.autoren ?? []).join(', ')),
          h('dt', {}, T('datum')), h('dd', {}, datumText(pub.datum)),
          pub.zeitschrift ? [h('dt', {}, T('zeitschrift')), h('dd', {}, pub.zeitschrift)] : null,
          h('dt', {}, T('kurzbeschreibung')), L(pub.kurzbeschreibung, 'dd'),
          sw(pub.schlagwoerter).length ? [h('dt', {}, T('schlagwoerter')), h('dd', {}, h('ul', { class: 'schlagwoerter' },
            sw(pub.schlagwoerter).map((w) => h('li', {}, h('a', { href: link(`/suche?schlagwort=${encodeURIComponent(w)}`) }, w)))))] : null,
          pub.lizenz ? [h('dt', {}, T('lizenz')), h('dd', {}, pub.lizenz_url ? h('a', { href: pub.lizenz_url, rel: 'license noopener', target: '_blank' }, pub.lizenz) : pub.lizenz)] : null),
        h('p', { class: 'pub-knoepfe' },
          h('a', { class: 'knopf', href: pub.url, rel: 'noopener', target: '_blank' }, T('zurPublikation'), pub.doi ? h('span', { class: 'klein' }, ` (DOI ${pub.doi})`) : null),
          pub.pdf ? pdfLink(pub.pdf, struktur.downloads) : null)) : null),
    a.infografik ? infografik(a.infografik) : null,
    a.interaktionen.length ? h('section', { class: 'mitmachen', 'aria-labelledby': 'mit-t' },
      h('h2', { id: 'mit-t' }, T('mitmachen')),
      h('p', { class: 'lead-klein' }, T('mitmachenText')),
      h('div', { class: 'aufgaben' }, a.interaktionen.map((el) => interaktion(el, (ereignis) => {
        if (vorschau()) return;
        zaehle('interaktion', el.slug, ereignis);
        if (ereignis === 'richtig' && pass.loese(el.slug)) { zeichneRahmen(); sage(T('stempelBekommen')); }
      })))) : null,
    bilder.length || spieler.length ? h('section', { class: 'medien', 'aria-labelledby': 'med-t' },
      h('h2', { id: 'med-t' }, T('medien')),
      bilder.length ? h('div', { class: 'galerie' }, bilder.map((m) => abbildung(m, { groessen: '(min-width: 900px) 50vw, 100vw' }))) : null,
      spieler.map((m) => abspieler(m))) : null,
    a.verwandt.length ? h('section', { class: 'abschnitt', 'aria-labelledby': 'ver-t' },
      h('h2', { id: 'ver-t' }, T('verwandt')), h('ol', { class: 'karten' }, a.verwandt.map((x) => ausstellungKarte(x)))) : null);
}

async function seiteSuche() {
  const p = new URLSearchParams(location.search);
  const q = p.get('q') ?? '';
  const filter = { kategorie: p.get('kategorie') ?? '', schwerpunkt: p.get('schwerpunkt') ?? '', schlagwort: p.get('schlagwort') ?? '', sortierung: p.get('sortierung') ?? 'relevanz' };
  const erg = await api('GET', `/api/o/suche?${new URLSearchParams({ q, sprache: sprache(), ...filter })}`);
  titel(q ? `${T('sucheTitel')}: ${q}` : T('sucheTitel'));
  zaehle('suche', '');
  const setze = (aenderung) => {
    const neu = new URLSearchParams(location.search);
    for (const [k, v] of Object.entries(aenderung)) v ? neu.set(k, v) : neu.delete(k);
    neu.delete('vorschau');
    gehe(link(`/suche${neu.toString() ? `?${neu}` : ''}`), { ersetzen: true, fokusAuf: aenderung.__fokus });
  };
  const sp = struktur.kategorien.flatMap((k) => k.schwerpunkte.map((s) => ({ ...s, k })));
  const auswahl = (id, label, wert, optionen, feld) => h('div', { class: 'filter-feld' },
    h('label', { for: id }, label),
    h('select', { id, onchange: (e) => setze({ [feld]: e.target.value, ...(feld === 'kategorie' ? { schwerpunkt: '' } : {}), __fokus: id }) },
      optionen.map(([w, t]) => h('option', { value: w, selected: w === wert || undefined }, t))));
  const anzahlFilter = ['kategorie', 'schwerpunkt', 'schlagwort'].filter((k) => filter[k]).length;
  return [
    h('header', { class: 'seiten-kopf' }, h('h1', {}, T('sucheTitel')), sucheFormular(q)),
    h('div', { class: 'suche-raster' },
      h('details', { class: 'filter', open: anzahlFilter || matchMedia('(min-width: 900px)').matches || undefined },
        h('summary', {}, T('filter'), anzahlFilter ? ` (${anzahlFilter})` : ''),
        h('div', { class: 'filter-felder' },
          auswahl('f-kategorie', T('tierart'), filter.kategorie, [['', T('alle')], ...struktur.kategorien.map((k) => [k.slug, `${LT(k.titel)} (${erg.facetten.kategorie[k.slug] ?? 0})`])], 'kategorie'),
          auswahl('f-schwerpunkt', T('themengebiet'), filter.schwerpunkt, [['', T('alle')], ...sp.filter((s) => !filter.kategorie || s.k.slug === filter.kategorie)
            .map((s) => [s.slug, `${LT(s.titel)} (${erg.facetten.schwerpunkt[s.slug] ?? 0})`])], 'schwerpunkt'),
          auswahl('f-schlagwort', T('schlagwort'), filter.schlagwort, [['', T('alle')], ...erg.schlagwoerter.map((w) => [w, w])], 'schlagwort'),
          auswahl('f-sortierung', T('sortierung'), filter.sortierung, [['relevanz', T('sortRelevanz')], ['aktualitaet', T('sortAktualitaet')], ['titel', T('sortTitel')]], 'sortierung'),
          anzahlFilter ? h('button', { type: 'button', class: 'knopf knopf-zweit', onclick: () => setze({ kategorie: '', schwerpunkt: '', schlagwort: '', __fokus: 'suche-q' }) }, T('filterZuruecksetzen')) : null)),
      h('section', { class: 'ergebnisse', 'aria-labelledby': 'erg-t' },
        h('h2', { id: 'erg-t', class: 'ergebnis-zahl', 'aria-live': 'polite' }, T('treffer', erg.anzahl)),
        erg.anzahl ? h('ol', { class: 'karten karten-liste' }, erg.treffer.map((a) => ausstellungKarte(a))) : h('p', {}, T('keineTreffer')))),
  ];
}

function seitePass() {
  titel(T('passTitel'));
  const alle = alleAusstellungen();
  const besucht = alle.filter((a) => pass.stand.besucht.has(a.slug)).length;
  const raetselGesamt = alle.reduce((n, a) => n + a.interaktionen, 0);
  const geloest = pass.stand.geloest.size;
  const katBesucht = struktur.kategorien.filter((k) => k.schwerpunkte.some((s) => s.ausstellungen.some((a) => pass.stand.besucht.has(a.slug))));
  const abz = T('abz');
  const abzeichen = [
    ['erste', besucht >= 1], ['raetsel', geloest >= 3], ['tierarten', katBesucht.length === struktur.kategorien.length && struktur.kategorien.length > 0],
    ['alles', besucht === alle.length && geloest >= raetselGesamt && alle.length > 0],
  ];
  const speichern = h('div', { class: 'pass-speichern' },
    pass.stand.gemerkt ? h('p', {}, T('passGespeichert')) : h('p', {}, T('passSpeichernFrage')),
    h('p', { class: 'knopfreihe' },
      pass.stand.gemerkt ? null : h('button', { type: 'button', class: 'knopf knopf-zweit', onclick: () => { pass.merken(); melde(T('passGespeichert')); zeige(); } }, T('passSpeichern')),
      pass.anzahl() || pass.stand.gemerkt ? h('button', { type: 'button', class: 'knopf knopf-leise', onclick: () => { pass.loeschen(); melde(T('passGeloescht')); zeichneRahmen(); zeige(); } }, T('passLoeschen')) : null));
  return [
    h('header', { class: 'seiten-kopf' }, h('p', { class: 'kicker' }, T('navPass')), h('h1', {}, T('passTitel')), h('p', { class: 'lead' }, T('passText'))),
    h('div', { class: 'pass-zahlen' },
      h('p', {}, h('span', { class: 'gross' }, T('fortschritt', besucht, alle.length)), T('ausstellungenBesucht')),
      h('p', {}, h('span', { class: 'gross' }, T('fortschritt', geloest, raetselGesamt)), T('raetselGeloest'))),
    h('section', { class: 'abschnitt', 'aria-labelledby': 'abz-t' }, h('h2', { id: 'abz-t' }, T('abzeichen')),
      h('ul', { class: 'abzeichen' }, abzeichen.map(([k, ok]) => h('li', { class: ok ? 'erreicht' : 'offen' },
        h('span', { class: 'abzeichen-marke', 'aria-hidden': 'true' }, ok ? '★' : '☆'),
        h('strong', {}, abz[k][0]), h('span', {}, abz[k][1]), h('span', { class: 'nur-vorlesen' }, ok ? '' : `, ${T('offen')}`))))),
    struktur.kategorien.map((k) => h('section', { class: `abschnitt ${akzentVon(k.slug)}`, 'aria-labelledby': `pk-${k.slug}` },
      h('h2', { id: `pk-${k.slug}` }, LT(k.titel)),
      h('ul', { class: 'stempel' }, k.schwerpunkte.flatMap((s) => s.ausstellungen).map((a) => {
        const ok = pass.stand.besucht.has(a.slug);
        return h('li', { class: ok ? 'gestempelt' : 'offen' },
          h('span', { class: 'stempel-marke', 'aria-hidden': 'true' }, ok ? '✓' : ''),
          h('a', { href: link(`/ausstellung/${a.slug}`) }, LT(a.titel)), h('span', { class: 'stempel-status' }, ok ? T('besucht') : T('offen')));
      })))),
    speichern,
  ];
}

async function seiteSeite(slug) {
  let s;
  try { s = await api('GET', `/api/o/seite/${encodeURIComponent(slug)}${vorschau() ? '?vorschau=1' : ''}`); } catch (e) { if (e.status === 404) return null; throw e; }
  titel(LT(s.titel));
  zaehle('aufruf', s.slug);
  return h('article', { class: 'textseite' }, pfadleiste([[T('start'), link('/')], [LT(s.titel)]]), L(s.titel, 'h1'),
    h('div', { class: 'fliesstext' }, uebersetzt(s.text) || sprache() === 'de' ? textBloecke(LT(s.text)) : textBloecke(LT(s.text), { lang: 'de' })));
}

function nichtGefunden() {
  titel(T('nichtGefunden'));
  return h('div', { class: 'seiten-kopf' }, h('h1', {}, T('nichtGefunden')), h('p', {}, h('a', { class: 'knopf', href: link('/') }, T('zurStartseite'))));
}

// --- Ablauf ---------------------------------------------------------------------------------------------------------

async function zeige({ fokusAuf, scrollY } = {}) {
  const m = /^\/(de|en)(\/.*)?$/.exec(location.pathname);
  if (!m) { location.replace('/de/'); return; }
  setzeSprache(m[1]);
  endeLesen();
  if (!struktur) zeichneRahmen(); // Kopfzeile sofort, damit beim ersten Laden nichts verrutscht
  await ladeStruktur();
  zeichneRahmen();
  const pfad = pfadOhneSprache().replace(/\/$/, '') || '/';
  let r;
  let inhalt;
  try {
    if (pfad === '/') { inhalt = seiteStart(); zaehle('aufruf', 'start'); }
    else if ((r = /^\/thema\/([a-z0-9-]+)$/.exec(pfad))) inhalt = seiteKategorie(r[1]);
    else if ((r = /^\/thema\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(pfad))) inhalt = seiteSchwerpunkt(r[1], r[2]);
    else if ((r = /^\/ausstellung\/([a-z0-9-]+)$/.exec(pfad))) inhalt = await seiteAusstellung(r[1]);
    else if (pfad === '/suche') inhalt = await seiteSuche();
    else if (pfad === '/pass') inhalt = seitePass();
    else if ((r = /^\/seite\/([a-z0-9-]+)$/.exec(pfad))) inhalt = await seiteSeite(r[1]);
    if (!vorschau()) zaehle('sprache', '', sprache());
  } catch (e) {
    console.error(e);
    inhalt = h('div', { class: 'seiten-kopf' }, h('h1', {}, T('fehler')));
  }
  leere(haupt, inhalt ?? nichtGefunden());
  if (scrollY !== undefined) window.scrollTo(0, scrollY);
  else if (location.hash.length > 1) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  else if (!erstesRendern) window.scrollTo(0, 0);
  if (fokusAuf) fokus(document.getElementById(fokusAuf) ?? document.querySelector(`[${fokusAuf}]`), false);
  else if (!erstesRendern) fokus(haupt.querySelector('h1'), false);
  erstesRendern = false;
}

export function gehe(ziel, { ersetzen = false, fokusAuf } = {}) {
  history[ersetzen ? 'replaceState' : 'pushState']({}, '', ziel);
  zeige({ fokusAuf });
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute('download')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || !/^\/(de|en)(\/|$)/.test(url.pathname)) return;
  e.preventDefault();
  if (url.pathname === location.pathname && url.search === location.search && url.hash) {
    history.pushState({}, '', url.href);
    document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView();
    return;
  }
  // Sprachwechsel: dieselbe Seite, dieselbe Stelle, Fokus wieder auf dem Umschalter
  if (a.dataset.sprachwahl) {
    history.pushState({}, '', url.href);
    return void zeige({ scrollY: window.scrollY, fokusAuf: 'data-sprachwahl' });
  }
  gehe(url.pathname + url.search + url.hash);
});
window.addEventListener('popstate', () => zeige());
window.addEventListener('pagehide', () => { endeLesen(); senden(); });

zeige().catch((e) => { console.error(e); leere(haupt, h('p', {}, T('fehler'))); });
