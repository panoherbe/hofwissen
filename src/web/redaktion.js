// Redaktionsbereich: Anmeldung, Übersicht, Listen je Art, Formular mit Prüfung, Vorschau, Versionen; Statistik,
// Konten, Einstellungen und Protokoll je nach Rolle. Alle Texte auf Deutsch.

import { h, leere, api, melde, fokus } from './ui.js';
import { ARTEN, INTERAKTIONSTYPEN, INFOGRAFIKTYPEN, slugAus } from '../shared/modell.js';
import { formular, zeigeFehler, vorlageFuer } from './formular.js';
import { interaktion } from './interaktionen.js';
import { infografik } from './infografik.js';
import { setzeSprache } from './i18n.js';

const wurzel = document.getElementById('redaktion');
const STATUS = { entwurf: ['Entwurf', 'nie veröffentlicht'], veroeffentlicht: ['Veröffentlicht', 'öffentlich, aktuell'], geaendert: ['Geändert', 'öffentlich ist eine ältere Version'] };
const AKTION = { gespeichert: 'gespeichert', veroeffentlicht: 'veröffentlicht', wiederhergestellt: 'wiederhergestellt', zurueckgezogen: 'zurückgezogen' };
const REIHE = ['ausstellung', 'kategorie', 'schwerpunkt', 'publikation', 'interaktion', 'infografik', 'medium', 'seite'];
let ich = null;
const cache = new Map(); // Listen je Art für Auswahlfelder
setzeSprache('de');

const darf = (recht) => ich?.rechte.includes(recht);
const zeit = (iso) => (iso ? new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–');
const statusMarke = (s) => h('span', { class: `status status-${s}`, title: STATUS[s][1] }, STATUS[s][0]);

async function liste(art, neu = false) {
  if (neu || !cache.has(art)) cache.set(art, await api('GET', `/api/r/eintraege/${art}`));
  return cache.get(art);
}

// --- Anmeldung ------------------------------------------------------------------------------------------------------

function anmeldung(meldung = '') {
  document.title = 'Anmelden · Redaktion';
  const fehler = h('p', { class: 'feld-fehler', id: 'anmelde-fehler', role: 'alert', hidden: !meldung || undefined }, meldung);
  const form = h('form', { class: 'anmeldung', 'aria-describedby': 'anmelde-fehler' },
    h('p', { class: 'kicker' }, 'Hofwissen'),
    h('h1', {}, 'Redaktion'),
    h('p', {}, 'Bitte melden Sie sich an. Die öffentliche Seite braucht kein Konto.'),
    h('div', { class: 'feld' }, h('label', { for: 'an-name', class: 'feld-label' }, 'Name'), h('input', { id: 'an-name', name: 'name', autocomplete: 'username', required: true })),
    h('div', { class: 'feld' }, h('label', { for: 'an-pw', class: 'feld-label' }, 'Passwort'), h('input', { id: 'an-pw', name: 'passwort', type: 'password', autocomplete: 'current-password', required: true })),
    fehler,
    h('button', { type: 'submit', class: 'knopf' }, 'Anmelden'),
    h('p', { class: 'klein' }, h('a', { href: '/de/' }, 'Zur öffentlichen Seite')));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      ich = await api('POST', '/api/r/anmelden', { name: form.name.value, passwort: form.passwort.value });
      ich = await api('GET', '/api/r/ich');
      history.replaceState({}, '', location.pathname === '/redaktion' || location.pathname === '/redaktion/' ? '/redaktion/uebersicht' : location.pathname);
      zeige();
    } catch (err) {
      fehler.hidden = false;
      fehler.textContent = err.message;
      form.passwort.value = '';
      form.passwort.setAttribute('aria-invalid', 'true');
      form.passwort.focus();
    }
  });
  leere(wurzel, h('main', { class: 'anmelde-seite', id: 'inhalt' }, form));
  form.name.focus();
}

// --- Rahmen ---------------------------------------------------------------------------------------------------------

function rahmen(aktiv, inhalt) {
  const navLink = (pfad, text, an = true) => (an ? h('li', {}, h('a', { href: `/redaktion/${pfad}`, 'aria-current': aktiv === pfad ? 'page' : undefined }, text)) : null);
  leere(wurzel,
    h('a', { class: 'springen', href: '#inhalt' }, 'Zum Inhalt springen'),
    h('header', { class: 'r-kopf' },
      h('a', { class: 'r-marke', href: '/redaktion/uebersicht' }, h('strong', {}, 'Hofwissen'), ' Redaktion'),
      h('p', { class: 'r-ich' }, `${ich.anzeige} · `, h('span', { class: 'rolle' }, ich.rollen[ich.rolle].label)),
      h('a', { href: '/de/', class: 'r-website', target: '_blank', rel: 'noopener' }, 'Website ansehen'),
      h('button', { type: 'button', class: 'knopf knopf-zweit knopf-klein', onclick: async () => { await api('POST', '/api/r/abmelden', {}); ich = null; history.replaceState({}, '', '/redaktion'); anmeldung(); } }, 'Abmelden')),
    h('div', { class: 'r-raster' },
      h('nav', { class: 'r-nav', 'aria-label': 'Redaktion' },
        h('ul', {}, navLink('uebersicht', 'Übersicht')),
        h('p', { class: 'r-nav-titel' }, 'Inhalte'),
        h('ul', {}, REIHE.map((a) => navLink(a, ARTEN[a].mehrzahl))),
        h('p', { class: 'r-nav-titel' }, 'Verwaltung'),
        h('ul', {}, navLink('statistik', 'Statistik', darf('statistik')), navLink('konten', 'Konten und Rollen', darf('nutzer')),
          navLink('einstellungen', 'Einstellungen', darf('statistik')), navLink('protokoll', 'Protokoll', darf('protokoll')))),
      h('main', { class: 'r-haupt', id: 'inhalt', tabindex: '-1' }, inhalt)));
}

// --- Seiten ---------------------------------------------------------------------------------------------------------

async function uebersicht() {
  const listen = await Promise.all(REIHE.map((a) => liste(a, true)));
  const alle = listen.flatMap((l, i) => l.map((e) => ({ ...e, art: REIHE[i] })));
  const offen = alle.filter((e) => e.status !== 'veroeffentlicht');
  const zuletzt = [...alle].sort((a, b) => b.geaendert.localeCompare(a.geaendert)).slice(0, 8);
  document.title = 'Übersicht · Redaktion';
  return [
    h('h1', {}, 'Übersicht'),
    h('p', { class: 'lead-klein' }, `Angemeldet als ${ich.rollen[ich.rolle].label}. Sie dürfen: ${rechteText(ich.rechte)}.`),
    h('ul', { class: 'r-kacheln' }, REIHE.map((a, i) => h('li', {}, h('a', { href: `/redaktion/${a}` }, h('span', { class: 'gross' }, String(listen[i].length)), ARTEN[a].mehrzahl)))),
    h('section', { 'aria-labelledby': 'offen-t' }, h('h2', { id: 'offen-t' }, 'Noch nicht veröffentlicht'),
      offen.length ? tabelle(['Titel', 'Art', 'Stand', 'Geändert'], offen.map((e) => [h('a', { href: `/redaktion/${e.art}/${e.slug}` }, e.titel), ARTEN[e.art].label, statusMarke(e.status), `${zeit(e.geaendert)}, ${e.geaendert_von}`]))
        : h('p', {}, 'Alles ist veröffentlicht.')),
    h('section', { 'aria-labelledby': 'zul-t' }, h('h2', { id: 'zul-t' }, 'Zuletzt geändert'),
      tabelle(['Titel', 'Art', 'Stand', 'Geändert'], zuletzt.map((e) => [h('a', { href: `/redaktion/${e.art}/${e.slug}` }, e.titel), ARTEN[e.art].label, statusMarke(e.status), `${zeit(e.geaendert)}, ${e.geaendert_von}`]))),
  ];
}

const RECHTE = { lesen: 'lesen', bearbeiten: 'bearbeiten', medien: 'Medien hochladen', veroeffentlichen: 'veröffentlichen', loeschen: 'löschen',
  wiederherstellen: 'Versionen wiederherstellen', statistik: 'Statistik sehen', nutzer: 'Konten verwalten', einstellungen: 'Einstellungen ändern', protokoll: 'Protokoll lesen' };
const rechteText = (r) => r.map((x) => RECHTE[x]).join(', ');

function tabelle(kopf, zeilen, klasse = '') {
  return h('div', { class: 'tabelle-rahmen' }, h('table', { class: `r-tabelle ${klasse}` },
    h('thead', {}, h('tr', {}, kopf.map((k) => h('th', { scope: 'col' }, k)))),
    h('tbody', {}, zeilen.map((z) => h('tr', {}, z.map((c, i) => (i === 0 ? h('th', { scope: 'row' }, c) : h('td', {}, c))))))));
}

async function listenSeite(art) {
  const a = ARTEN[art];
  const eintraege = await liste(art, true);
  document.title = `${a.mehrzahl} · Redaktion`;
  const eltern = art === 'schwerpunkt' ? await liste('kategorie') : art === 'ausstellung' ? await liste('schwerpunkt') : null;
  const elternTitel = (s) => eltern?.find((e) => e.slug === s)?.titel ?? s ?? '–';
  const sortiert = a.felder.some((f) => f.name === 'sortierung') ? [...eintraege].sort((x, y) => (x.sortierung ?? 999) - (y.sortierung ?? 999)) : eintraege;
  const kopf = ['Titel', ...(eltern ? [art === 'schwerpunkt' ? 'Kategorie' : 'Schwerpunkt'] : []), ...(a.typen ? ['Art'] : []), 'Stand', 'Version', 'Geändert',
    ...(a.felder.some((f) => f.name === 'aktiv') ? ['Sichtbar'] : [])];
  const zeilen = sortiert.map((e) => [
    h('a', { href: `/redaktion/${art}/${e.slug}` }, e.titel),
    ...(eltern ? [elternTitel(e.eltern)] : []),
    ...(a.typen ? [a.typen[e.typ]?.label.split(' (')[0] ?? e.typ] : []),
    statusMarke(e.status), String(e.version), `${zeit(e.geaendert)}, ${e.geaendert_von}`,
    ...(a.felder.some((f) => f.name === 'aktiv') ? [e.aktiv ? 'ja' : 'nein (deaktiviert)'] : []),
  ]);
  const neuKnopf = darf('bearbeiten') ? h('button', { type: 'button', class: 'knopf', onclick: () => neuAnlegen(art) }, `${a.label} anlegen`) : null;
  const ebene = a.ebene ? h('p', { class: 'klein' }, `Ebene ${a.ebene} der Inhaltsstruktur (Kategorie → Themenschwerpunkt → Ausstellung).`) : null;
  if (art === 'medium') {
    return [h('div', { class: 'r-titelzeile' }, h('h1', {}, a.mehrzahl), darf('medien') ? hochladenKnopf() : null), ebene,
      h('ul', { class: 'medien-raster' }, eintraege.map((e) => h('li', {}, h('a', { href: `/redaktion/medium/${e.slug}` },
        e.datei?.typ === 'bild' ? h('img', { src: `/dateien/${e.datei.varianten?.[480] ?? e.datei.name}`, alt: '', loading: 'lazy' }) : h('span', { class: 'medien-symbol' }, (e.datei?.typ ?? '?').toUpperCase()),
        h('span', { class: 'medien-name' }, e.titel), h('span', { class: 'klein' }, `${e.datei?.typ ?? ''} · `, statusMarke(e.status)))))),
    ];
  }
  return [h('div', { class: 'r-titelzeile' }, h('h1', {}, a.mehrzahl), neuKnopf), ebene, tabelle(kopf, zeilen)];
}

function hochladenKnopf() {
  const id = 'hochladen-neu';
  const eingabe = h('input', { type: 'file', id, class: 'nur-vorlesen', accept: 'image/jpeg,image/png,image/webp,audio/ogg,audio/mpeg,audio/wav,video/webm,video/mp4,application/pdf' });
  eingabe.addEventListener('change', async () => {
    const f = eingabe.files?.[0];
    if (!f) return;
    try {
      const d = await hochladen(f);
      const titel = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
      neuerEntwurf = { art: 'medium', slug: freierSlug(slugAus(titel), await liste('medium')), doc: { datei: d.name, titel: { de: titel }, download: d.typ === 'pdf' } };
      gehe(`/redaktion/medium/${neuerEntwurf.slug}`);
    } catch (e) { melde(e.message, 'fehler'); }
  });
  return h('div', {}, eingabe, h('label', { for: id, class: 'knopf' }, 'Datei hochladen'));
}

async function hochladen(datei) {
  const r = await fetch('/api/r/datei', { method: 'POST', body: datei, headers: { 'Content-Type': datei.type || 'application/octet-stream', 'X-Dateiname': encodeURIComponent(datei.name) }, credentials: 'same-origin' });
  const j = await r.json();
  if (!r.ok) throw new Error(j.fehler ?? 'Hochladen fehlgeschlagen');
  cache.delete('medium');
  return j;
}

const freierSlug = (basis, liste) => { let s = basis; let i = 2; while (liste.some((e) => e.slug === s)) s = `${basis}-${i++}`; return s; };
let neuerEntwurf = null;

function neuAnlegen(art) {
  const a = ARTEN[art];
  const dialog = h('dialog', { class: 'r-dialog', 'aria-labelledby': 'neu-t' });
  const typen = a.typen ? Object.entries(a.typen) : null;
  const form = h('form', { method: 'dialog' },
    h('h2', { id: 'neu-t' }, `${a.label} anlegen`),
    h('div', { class: 'feld' }, h('label', { for: 'neu-titel', class: 'feld-label' }, 'Titel (Deutsch)'), h('input', { id: 'neu-titel', required: true })),
    h('div', { class: 'feld' }, h('label', { for: 'neu-slug', class: 'feld-label' }, 'Kennung in der Adresse (wird aus dem Titel gebildet)'), h('input', { id: 'neu-slug', pattern: '[a-z0-9][a-z0-9-]*', required: true })),
    typen ? h('fieldset', { class: 'feld' }, h('legend', { class: 'feld-label' }, 'Art'), typen.map(([k, t], i) => h('label', { class: 'option' }, h('input', { type: 'radio', name: 'typ', value: k, checked: i === 0 || undefined }), h('span', {}, t.label)))) : null,
    h('p', { class: 'feld-fehler', id: 'neu-fehler', hidden: true }),
    h('div', { class: 'knopfreihe' }, h('button', { type: 'submit', class: 'knopf', value: 'ok' }, 'Anlegen und bearbeiten'), h('button', { type: 'button', class: 'knopf knopf-zweit', onclick: () => dialog.close() }, 'Abbrechen')));
  const titel = form.querySelector('#neu-titel');
  const slug = form.querySelector('#neu-slug');
  titel.addEventListener('input', () => { if (!slug.dataset.selbst) slug.value = slugAus(titel.value); });
  slug.addEventListener('input', () => { slug.dataset.selbst = '1'; });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const vorhanden = await liste(art, true);
    const fehler = form.querySelector('#neu-fehler');
    if (vorhanden.some((x) => x.slug === slug.value)) { fehler.hidden = false; fehler.textContent = 'Diese Kennung gibt es schon.'; slug.focus(); return; }
    if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(slug.value)) { fehler.hidden = false; fehler.textContent = 'Kennung: nur Kleinbuchstaben, Ziffern und Bindestrich.'; slug.focus(); return; }
    const doc = { titel: { de: titel.value.trim() } };
    if (['kategorie', 'schwerpunkt', 'ausstellung', 'seite'].includes(art)) { doc.aktiv = true; doc.sortierung = (vorhanden.length + 1) * 10; }
    if (typen) {
      doc.typ = form.querySelector('input[name=typ]:checked').value;
      for (const f of a.typen[doc.typ].felder) if (f.typ === 'liste') doc[f.name] = Array.from({ length: f.min ?? 1 }, () => vorlageFuer(f));
      if (doc.typ === 'mehrfach' || doc.typ === 'bilderraetsel') doc.optionen = [vorlageFuer({ felder: [{ name: 'richtig', typ: 'bool' }] }), vorlageFuer({ felder: [{ name: 'richtig', typ: 'bool' }] })];
    }
    neuerEntwurf = { art, slug: slug.value, doc };
    dialog.close();
    dialog.remove();
    gehe(`/redaktion/${art}/${slug.value}`);
  });
  dialog.append(form);
  document.body.append(dialog);
  dialog.showModal();
  titel.focus();
}

async function editorSeite(art, slug) {
  const a = ARTEN[art];
  let e;
  if (neuerEntwurf?.art === art && neuerEntwurf.slug === slug) {
    e = { art, slug, entwurf: neuerEntwurf.doc, status: 'neu', version: 0, versionen: [], verwendetIn: [], neu: true };
  } else {
    e = await api('GET', `/api/r/eintrag/${art}/${slug}`);
  }
  neuerEntwurf = null;
  const arbeit = structuredClone(e.entwurf);
  // Auswahllisten aller Arten, auf die Felder verweisen könnten
  await Promise.all(REIHE.map((x) => liste(x)));
  document.title = `${e.entwurf.titel?.de ?? slug} · ${a.label} · Redaktion`;
  let geaendert = false;
  const fehlerListe = h('div', { class: 'fehlerliste', role: 'alert', tabindex: '-1', hidden: true });
  const stand = h('p', { class: 'r-stand', 'aria-live': 'polite' });
  const formRahmen = h('div', {});
  const vorschauRahmen = h('div', { class: 'r-vorschau' });
  const zeigeStand = () => leere(stand, e.neu ? h('span', { class: 'status status-entwurf' }, 'Neu, noch nicht gespeichert') : statusMarke(e.status),
    e.neu ? '' : ` · Version ${e.version} · geändert ${zeit(e.geaendert)} von ${e.geaendert_von}`, geaendert ? h('strong', { class: 'ungespeichert' }, ' · ungespeicherte Änderungen') : '');
  const kontext = {
    art, slug, doc: arbeit,
    optionen: (zielArt, filter) => (cache.get(zielArt) ?? []).filter((o) => !filter?.typ || o.datei?.typ === filter.typ).map((o) => ({ slug: o.slug, titel: o.titel })),
    hochladen,
    dateiVon: (name) => (cache.get('medium') ?? []).find((m) => m.datei?.name === name)?.datei ?? (name ? { name, original: name, mime: '', bytes: 0, typ: '' } : null),
    bildVon: (mslug) => { const m = (cache.get('medium') ?? []).find((x) => x.slug === mslug)?.datei; return m ? { src: `/dateien/${m.varianten?.[960] ?? m.name}`, breite: m.breite, hoehe: m.hoehe } : null; },
    aenderung: () => { geaendert = true; zeigeStand(); planeVorschau(); },
    neuZeichnen: () => zeichneFormular(),
  };
  const zeichneFormular = () => { leere(formRahmen, formular(kontext)); planeVorschau(); };
  let vt = null;
  const planeVorschau = () => { clearTimeout(vt); vt = setTimeout(zeichneVorschau, 250); };
  const zeichneVorschau = () => {
    if (art === 'interaktion' && INTERAKTIONSTYPEN[arbeit.typ]) {
      try {
        const m = arbeit.medium ? (cache.get('medium') ?? []).find((x) => x.slug === arbeit.medium) : null;
        const el = { ...arbeit, slug, medium: m ? { slug: m.slug, titel: { de: m.titel }, datei: m.datei } : undefined };
        leere(vorschauRahmen, h('h2', {}, 'Vorschau'), h('p', { class: 'klein' }, 'So erscheint das Element in der Ausstellung (noch nicht öffentlich). Probieren Sie es aus.'), interaktion(el));
      } catch { leere(vorschauRahmen, h('h2', {}, 'Vorschau'), h('p', { class: 'klein' }, 'Die Vorschau erscheint, sobald alle Pflichtfelder ausgefüllt sind.')); }
    } else if (art === 'infografik' && INFOGRAFIKTYPEN[arbeit.typ]) {
      try {
        const m = arbeit.medium ? (cache.get('medium') ?? []).find((x) => x.slug === arbeit.medium) : null;
        leere(vorschauRahmen, h('h2', {}, 'Vorschau'), infografik({ ...arbeit, punkte: arbeit.punkte ?? [], werte: arbeit.werte ?? [], medium: m ? { slug: m.slug, datei: m.datei, titel: { de: m.titel } } : null }));
      } catch { leere(vorschauRahmen, h('h2', {}, 'Vorschau'), h('p', { class: 'klein' }, 'Die Vorschau erscheint, sobald alle Pflichtfelder ausgefüllt sind.')); }
    } else leere(vorschauRahmen);
  };

  const pruefe = async () => {
    const { fehler } = await api('POST', `/api/r/pruefe/${art}`, { doc: arbeit });
    zeigeFehler(formRahmen, fehler);
    if (!fehler.length) { fehlerListe.hidden = true; return true; }
    leere(fehlerListe, h('h2', {}, `Bitte ${fehler.length === 1 ? 'ein Feld' : `${fehler.length} Felder`} prüfen`),
      h('ul', {}, fehler.map((f) => h('li', {}, h('a', { href: `#${f.pfad}`, onclick: (ev) => { ev.preventDefault(); const z = formRahmen.querySelector(`[data-pfad="${CSS.escape(f.pfad)}"]`) ?? formRahmen.querySelector(`[data-fehler-fuer="${CSS.escape(f.pfad)}"]`); z?.scrollIntoView({ block: 'center' }); (z?.matches('input,textarea,select') ? z : z?.querySelector?.('input,textarea,select'))?.focus(); } }, f.meldung)))));
    fehlerListe.hidden = false;
    fokus(fehlerListe);
    return false;
  };
  const speichern = async () => {
    if (!(await pruefe())) return;
    const notiz = knoepfe.querySelector('#notiz')?.value || null;
    e = await api('PUT', `/api/r/eintrag/${art}/${slug}`, { doc: arbeit, notiz });
    cache.delete(art);
    await liste(art, true);
    geaendert = false;
    melde(`Gespeichert als Version ${e.version}.`);
    gehe(`/redaktion/${art}/${slug}`, true);
  };
  const aktion = async (was, text) => {
    if (geaendert) { melde('Bitte zuerst speichern.', 'fehler'); return; }
    try {
      e = await api('POST', `/api/r/eintrag/${art}/${slug}/${was}`, {});
      cache.delete(art);
      melde(text);
      gehe(`/redaktion/${art}/${slug}`, true);
    } catch (err) { melde(err.message, 'fehler'); if (err.daten?.fehler) zeigeFehler(formRahmen, err.daten.fehler); }
  };
  const vorschauLink = art === 'ausstellung' ? `/de/ausstellung/${slug}?vorschau=1` : art === 'seite' ? `/de/seite/${slug}?vorschau=1` : null;
  const knoepfe = h('div', { class: 'r-aktionen' },
    darf('bearbeiten') ? h('div', { class: 'feld' }, h('label', { for: 'notiz', class: 'feld-label' }, 'Notiz zur Version (freiwillig)'), h('input', { id: 'notiz', maxlength: 200 })) : null,
    h('div', { class: 'knopfreihe' },
      darf('bearbeiten') ? h('button', { type: 'button', class: 'knopf', onclick: speichern }, 'Speichern') : null,
      h('button', { type: 'button', class: 'knopf knopf-zweit', onclick: pruefe }, 'Prüfen'),
      vorschauLink && !e.neu ? h('a', { class: 'knopf knopf-zweit', href: vorschauLink, target: '_blank', rel: 'noopener' }, 'Vorschau öffnen') : null,
      darf('veroeffentlichen') && !e.neu && e.status !== 'veroeffentlicht' ? h('button', { type: 'button', class: 'knopf knopf-gruen', onclick: () => aktion('veroeffentlichen', 'Veröffentlicht.') }, 'Veröffentlichen') : null,
      darf('veroeffentlichen') && !e.neu && e.status !== 'entwurf' ? h('button', { type: 'button', class: 'knopf knopf-leise', onclick: () => aktion('zurueckziehen', 'Von der Website genommen.') }, 'Zurückziehen') : null,
      darf('loeschen') && !e.neu ? h('button', { type: 'button', class: 'knopf knopf-leise', onclick: async () => {
        if (!confirm(`„${e.entwurf.titel?.de ?? slug}“ endgültig löschen? Die Versionen gehen mit.`)) return;
        try { await api('DELETE', `/api/r/eintrag/${art}/${slug}`); cache.delete(art); melde('Gelöscht.'); gehe(`/redaktion/${art}`); } catch (err) { melde(err.message, 'fehler'); }
      } }, 'Löschen') : null),
    !darf('veroeffentlichen') ? h('p', { class: 'klein' }, 'Ihre Rolle speichert Entwürfe; veröffentlichen kann die Redaktion.') : null);

  const versionen = e.versionen.length ? h('section', { class: 'r-versionen', 'aria-labelledby': 'ver-t' },
    h('h2', { id: 'ver-t' }, 'Versionen'),
    h('ol', { reversed: true }, e.versionen.map((v) => h('li', {},
      h('span', {}, h('strong', {}, `Version ${v.nr}`), ` ${AKTION[v.aktion] ?? v.aktion}`, e.veroeffentlicht_version === v.nr ? h('span', { class: 'status status-veroeffentlicht' }, 'öffentlich') : null),
      h('span', { class: 'klein' }, `${zeit(v.zeit)}, ${v.autor}${v.notiz ? ` – ${v.notiz}` : ''}`),
      darf('wiederherstellen') && v.nr !== e.version ? h('button', { type: 'button', class: 'mini-text', onclick: async () => {
        if (geaendert && !confirm('Ungespeicherte Änderungen gehen verloren. Weiter?')) return;
        e = await api('POST', `/api/r/eintrag/${art}/${slug}/wiederherstellen`, { nr: v.nr });
        cache.delete(art);
        melde(`Version ${v.nr} ist jetzt der Entwurf (Version ${e.version}).`);
        gehe(`/redaktion/${art}/${slug}`, true);
      } }, `Version ${v.nr} wiederherstellen`) : null)))) : null;
  const verwendet = e.verwendetIn?.length ? h('section', { class: 'r-verwendet' }, h('h2', {}, 'Verwendet in'),
    h('ul', {}, e.verwendetIn.map((v) => h('li', {}, h('a', { href: `/redaktion/${v.art}/${v.slug}` }, v.titel), h('span', { class: 'klein' }, ` (${ARTEN[v.art].label})`))))) : null;

  zeigeStand();
  zeichneFormular();
  window.onbeforeunload = () => (geaendert ? true : undefined);
  return [
    h('p', { class: 'r-zurueck' }, h('a', { href: `/redaktion/${art}` }, `← ${a.mehrzahl}`)),
    h('h1', {}, e.entwurf.titel?.de ?? slug, h('span', { class: 'r-art' }, ` ${a.label}${a.typen?.[arbeit.typ] ? `: ${a.typen[arbeit.typ].label.split(' (')[0]}` : ''}`)),
    stand,
    h('p', { class: 'klein' }, `Kennung: ${slug}. Felder mit * sind für Deutsch Pflicht; fehlt Englisch, zeigt die englische Seite den deutschen Text.`),
    fehlerListe,
    h('div', { class: 'r-editor' }, h('div', { class: 'r-formular' }, formRahmen, knoepfe), h('aside', { class: 'r-seite' }, vorschauRahmen, versionen, verwendet)),
  ];
}

async function statistikSeite() {
  const s = await api('GET', '/api/r/statistik?tage=30');
  const titelVon = new Map([...(await liste('ausstellung')), ...(await liste('seite'))].map((e) => [e.slug, e.titel]));
  const inter = new Map((await liste('interaktion')).map((e) => [e.slug, e.titel]));
  const max = Math.max(1, ...s.aufrufeJeTag.map((t) => t.n));
  const pz = (x) => (x === null ? '–' : `${Math.round(x * 100)} %`);
  document.title = 'Statistik · Redaktion';
  return [
    h('h1', {}, 'Statistik'),
    h('p', { class: 'lead-klein' }, `Letzte ${s.zeitraum.tage} Tage (${s.zeitraum.ab} bis ${s.zeitraum.bis}). Nur Summen je Tag, ohne Cookies und ohne Personenbezug.`),
    h('ul', { class: 'r-kacheln' },
      h('li', {}, h('span', { class: 'gross' }, String(s.summen.aufrufe)), 'Seitenaufrufe'),
      h('li', {}, h('span', { class: 'gross' }, String(s.summen.interaktionen)), 'Ereignisse an Rätseln'),
      h('li', {}, h('span', { class: 'gross' }, String(s.summen.suchen)), 'Suchen'),
      h('li', {}, h('span', { class: 'gross' }, `${s.sprachen.de ?? 0} / ${s.sprachen.en ?? 0}`), 'Aufrufe Deutsch / Englisch')),
    h('section', { 'aria-labelledby': 'tag-t' }, h('h2', { id: 'tag-t' }, 'Aufrufe je Tag'),
      s.aufrufeJeTag.length ? h('div', { class: 'r-balken', role: 'img', 'aria-label': `Aufrufe je Tag: ${s.aufrufeJeTag.map((t) => `${t.tag}: ${t.n}`).join(', ')}` },
        s.aufrufeJeTag.map((t) => h('div', { class: 'r-balken-spalte', title: `${t.tag}: ${t.n}` }, h('span', { style: { height: `${(t.n / max) * 100}%` } }), h('small', {}, t.tag.slice(8))))) : h('p', {}, 'Noch keine Aufrufe gezählt.')),
    h('section', { 'aria-labelledby': 'bel-t' }, h('h2', { id: 'bel-t' }, 'Beliebte Themen'),
      tabelle(['Ausstellung oder Seite', 'Aufrufe', 'Lesezeit kurz / mittel / lang'], s.beliebt.map((b) => {
        const v = s.verweildauer[b.ziel];
        return [titelVon.get(b.ziel) ?? (b.ziel === 'start' ? 'Startseite' : b.ziel), String(b.n), v ? `${v.kurz} / ${v.mittel} / ${v.lang}` : '–'];
      }))),
    h('section', { 'aria-labelledby': 'int-t' }, h('h2', { id: 'int-t' }, 'Rätsel und Quiz: Nutzung und Erfolg'),
      tabelle(['Element', 'begonnen', 'beendet', 'ganz richtig', 'Erfolgsquote'], s.interaktionen.map((i) => [inter.get(i.ziel) ?? i.ziel, String(i.begonnen), String(i.fertig), String(i.richtig), pz(i.erfolgsquote)]))),
    konfigurationsKasten(s.konfiguration),
  ];
}

function konfigurationsKasten(k) {
  return h('section', { class: 'r-kasten', 'aria-labelledby': 'konf-t' }, h('h2', { id: 'konf-t' }, 'Was gezählt wird'),
    h('ul', {}, k.zaehlungen.map((z) => h('li', {}, h('strong', {}, z.an ? 'an: ' : 'aus: '), z.label))),
    h('p', {}, `Aufbewahrung der Tagessummen: ${k.aufbewahrungTage} Tage, danach automatisch gelöscht.`),
    h('p', {}, h('strong', {}, 'Nie gespeichert: '), k.nieGespeichert.join(', '), '.'),
    darf('einstellungen') ? h('p', {}, h('a', { href: '/redaktion/einstellungen' }, 'Einstellungen ändern')) : null);
}

async function einstellungenSeite() {
  const k = await api('GET', '/api/r/einstellungen');
  document.title = 'Einstellungen · Redaktion';
  if (!darf('einstellungen')) return [h('h1', {}, 'Einstellungen'), konfigurationsKasten(k), h('p', {}, 'Ändern darf die Administration.')];
  const form = h('form', { class: 'r-formular-schmal' },
    h('fieldset', { class: 'feld' }, h('legend', { class: 'feld-label' }, 'Statistik: was gezählt wird'),
      k.zaehlungen.map((z) => h('div', { class: 'feld-haken' }, h('input', { type: 'checkbox', id: `z-${z.art}`, name: z.art, checked: z.an || undefined }), h('label', { for: `z-${z.art}` }, z.label)))),
    h('div', { class: 'feld feld-schmal' }, h('label', { for: 'aufbewahrung', class: 'feld-label' }, 'Aufbewahrung der Tagessummen (Tage)'), h('input', { id: 'aufbewahrung', type: 'number', min: 1, max: 3650, value: k.aufbewahrungTage })),
    h('fieldset', { class: 'feld' }, h('legend', { class: 'feld-label' }, 'Herunterladen von Dateien'),
      h('div', { class: 'feld-haken' }, h('input', { type: 'checkbox', id: 'downloads', checked: k.downloads || undefined }), h('label', { for: 'downloads' }, 'Herunterladen erlauben (zusätzlich je Medium einstellbar; aus = keine Datei ist zum Herunterladen freigegeben)'))),
    h('button', { type: 'submit', class: 'knopf' }, 'Speichern'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('PUT', '/api/r/einstellungen', { zaehlungen: k.zaehlungen.map((z) => ({ art: z.art, an: form.querySelector(`#z-${z.art}`).checked })),
        aufbewahrungTage: Number(form.querySelector('#aufbewahrung').value), downloads: form.querySelector('#downloads').checked });
      melde('Einstellungen gespeichert.');
    } catch (err) { melde(err.message, 'fehler'); }
  });
  return [h('h1', {}, 'Einstellungen'), form];
}

async function kontenSeite() {
  const nutzer = await api('GET', '/api/r/nutzer');
  document.title = 'Konten · Redaktion';
  const rollen = ich.rollen;
  const aendere = async (n, d, text) => { try { await api('PATCH', `/api/r/nutzer/${n.id}`, d); melde(text); zeige(); } catch (e) { melde(e.message, 'fehler'); } };
  const neu = h('form', { class: 'r-formular-schmal', 'aria-labelledby': 'neu-konto-t' },
    h('h2', { id: 'neu-konto-t' }, 'Konto anlegen'),
    h('div', { class: 'feld' }, h('label', { for: 'k-name', class: 'feld-label' }, 'Anmeldename'), h('input', { id: 'k-name', required: true, autocomplete: 'off' })),
    h('div', { class: 'feld' }, h('label', { for: 'k-anzeige', class: 'feld-label' }, 'Angezeigter Name'), h('input', { id: 'k-anzeige' })),
    h('div', { class: 'feld' }, h('label', { for: 'k-rolle', class: 'feld-label' }, 'Rolle'), h('select', { id: 'k-rolle' }, Object.entries(rollen).map(([k, r]) => h('option', { value: k }, r.label)))),
    h('div', { class: 'feld' }, h('label', { for: 'k-pw', class: 'feld-label' }, 'Erstes Passwort (mindestens 12 Zeichen)'), h('input', { id: 'k-pw', type: 'password', autocomplete: 'new-password', required: true })),
    h('button', { type: 'submit', class: 'knopf' }, 'Anlegen'));
  neu.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('POST', '/api/r/nutzer', { name: neu.querySelector('#k-name').value, anzeige: neu.querySelector('#k-anzeige').value, rolle: neu.querySelector('#k-rolle').value, passwort: neu.querySelector('#k-pw').value });
      melde('Konto angelegt.');
      zeige();
    } catch (err) { melde(err.message, 'fehler'); }
  });
  return [
    h('h1', {}, 'Konten und Rollen'),
    tabelle(['Name', 'Rolle', 'Stand', 'Zuletzt angemeldet', 'Ändern'], nutzer.map((n) => [
      `${n.anzeige} (${n.name})`,
      h('select', { 'aria-label': `Rolle von ${n.name}`, onchange: (e) => aendere(n, { rolle: e.target.value }, 'Rolle geändert.') }, Object.entries(rollen).map(([k, r]) => h('option', { value: k, selected: k === n.rolle || undefined }, r.label))),
      n.gesperrt ? 'gesperrt' : 'aktiv', zeit(n.zuletzt),
      h('button', { type: 'button', class: 'mini-text', onclick: () => aendere(n, { gesperrt: !n.gesperrt }, n.gesperrt ? 'Konto entsperrt.' : 'Konto gesperrt.') }, n.gesperrt ? 'entsperren' : 'sperren'),
    ])),
    h('section', { 'aria-labelledby': 'rechte-t' }, h('h2', { id: 'rechte-t' }, 'Wer darf was'),
      tabelle(['Recht', ...Object.values(rollen).map((r) => r.label)], Object.entries(RECHTE).map(([k, t]) => [t, ...Object.values(rollen).map((r) => (r.rechte.includes(k) ? '✓ ja' : '– nein'))]))),
    neu,
  ];
}

async function protokollSeite() {
  const p = await api('GET', '/api/r/protokoll');
  document.title = 'Protokoll · Redaktion';
  return [h('h1', {}, 'Protokoll'), h('p', { class: 'lead-klein' }, 'Sicherheitsrelevante Ereignisse der Verwaltung: Anmeldungen, Fehlversuche, Veröffentlichen, Löschen, Konten, Einstellungen (die letzten 200).'),
    tabelle(['Zeit', 'Wer', 'Rolle', 'Was', 'Ziel'], p.map((z) => [zeit(z.zeit), z.akteur, ich.rollen[z.rolle]?.label ?? z.rolle, z.aktion, z.ziel ?? '']))];
}

// --- Ablauf ---------------------------------------------------------------------------------------------------------

function gehe(pfad, ersetzen = false) {
  history[ersetzen ? 'replaceState' : 'pushState']({}, '', pfad);
  zeige();
}

async function zeige() {
  window.onbeforeunload = null;
  if (!ich) {
    try { ich = await api('GET', '/api/r/ich'); } catch { return anmeldung(); }
  }
  const teile = location.pathname.replace(/^\/redaktion\/?/, '').split('/').filter(Boolean);
  const [erstes = 'uebersicht', zweites] = teile;
  let inhalt;
  try {
    if (erstes === 'uebersicht') inhalt = await uebersicht();
    else if (ARTEN[erstes] && zweites) inhalt = await editorSeite(erstes, zweites);
    else if (ARTEN[erstes]) inhalt = await listenSeite(erstes);
    else if (erstes === 'statistik') inhalt = await statistikSeite();
    else if (erstes === 'einstellungen') inhalt = await einstellungenSeite();
    else if (erstes === 'konten') inhalt = await kontenSeite();
    else if (erstes === 'protokoll') inhalt = await protokollSeite();
    else inhalt = [h('h1', {}, 'Nicht gefunden')];
  } catch (e) {
    if (e.status === 401) { ich = null; return anmeldung('Bitte erneut anmelden.'); }
    inhalt = [h('h1', {}, 'Das hat nicht geklappt'), h('p', {}, e.message)];
  }
  rahmen(erstes, inhalt);
  fokus(wurzel.querySelector('h1'), false);
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || a.target) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || !url.pathname.startsWith('/redaktion')) return;
  if (window.onbeforeunload && !confirm('Ungespeicherte Änderungen verwerfen?')) { e.preventDefault(); return; }
  e.preventDefault();
  gehe(url.pathname);
});
window.addEventListener('popstate', () => zeige());
zeige();
