// Nachweis-Messung im echten Browser (Chrome headless über CDP) und unter Last. Jede Person in diesem Lauf wird von
// diesem Skript gesteuert, ist also simuliert. Schreibt nachweis/messwerte.json, nachweis/bilder/*.png und die
// Bilder für die README (medien/). Aufruf über compose.nachweis.yaml.
//
// Gemessen wird: Barrierefreiheit mit axe-core (WCAG 2.0/2.1 A und AA) auf jeder Ansicht in Deutsch und Englisch,
// am Rechner und am Telefon, auch nach dem Antworten; Bedienung nur mit der Tastatur; sichtbarer Fokus;
// Sprachwechsel ohne Kontextverlust; Layoutverschiebung (CLS); Ladezeiten und übertragene Daten; alle fünf
// Interaktionsformen richtig und falsch beantwortet; der Redaktionsablauf mit drei Rollen; eine Last mit simulierten
// Abrufen.

import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { Cdp } from './cdp.js';
import { werteAus } from '../../src/shared/auswertung.js';

const APP = process.env.APP_URL ?? 'http://hofwissen:8080';
const PW = process.env.DEMO_PASSWORT ?? 'nachweis-passwort';
const AUSGABE = process.env.AUSGABE ?? 'nachweis';
const MEDIEN = process.env.MEDIEN ?? 'medien';
const AXE_URL = 'https://cdn.jsdelivr.net/npm/axe-core@4.10.2/axe.min.js';
const LAST_SEK = Number(process.env.LAST_SEKUNDEN ?? 20);
const LAST_PARALLEL = Number(process.env.LAST_PARALLEL ?? 50);
mkdirSync(`${AUSGABE}/bilder`, { recursive: true });
mkdirSync(MEDIEN, { recursive: true });

const m = { zeitpunkt: new Date().toISOString(), app: APP, hinweis: 'Alle Personen in diesem Lauf sind simuliert (vom Skript gesteuert).',
  umgebung: {}, tests: null, barrierefreiheit: { ansichten: {} }, tastatur: {}, fokus: {}, sprachwechsel: {}, layout: {}, laden: {},
  interaktionen: {}, infografik: {}, redaktion: {}, last: {}, fehler: [] };

if (process.env.TESTS_DATEI) {
  try {
    const tap = readFileSync(process.env.TESTS_DATEI, 'utf8');
    const zahl = (n) => Number(new RegExp(`^# ${n} (\\d+)`, 'm').exec(tap)?.[1] ?? NaN);
    m.tests = { bestanden: zahl('pass'), gesamt: zahl('tests'), fehlgeschlagen: zahl('fail'), dauerMs: Math.round(zahl('duration_ms')) };
  } catch (e) { m.tests = { fehler: e.message }; }
}

const axeQuelle = await (await fetch(AXE_URL)).text();
m.umgebung.axe = `axe-core ${/axe v([\d.]+)/.exec(axeQuelle)?.[1] ?? '?'} (${AXE_URL})`;
m.umgebung.axeRegeln = 'wcag2a, wcag2aa, wcag21a, wcag21aa';
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

const seite = await Cdp.neueSeite();
m.umgebung.browser = seite.version.Browser;
m.umgebung.node = process.version;
await seite.sende('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

async function geraet(art) {
  if (art === 'telefon') await seite.sende('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  else await seite.sende('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
}

async function axe(name) {
  await warte(250);
  if (!(await seite.werte('typeof axe !== "undefined"'))) await seite.werte(`${axeQuelle};true`);
  const r = await seite.werte(`axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })
    .then((r) => ({ verstoesse: r.violations.map((v) => ({ id: v.id, auswirkung: v.impact, stellen: v.nodes.length, beispiel: v.nodes[0]?.target?.join(' ') })), bestanden: r.passes.length, unvollstaendig: r.incomplete.map((v) => v.id) }))`);
  m.barrierefreiheit.ansichten[name] = r;
  if (r.verstoesse.length) console.log(`  axe ${name}: ${JSON.stringify(r.verstoesse)}`);
}

async function oeffne(pfad, bereit = 'document.querySelector("main h1")') {
  await seite.gehe(APP + pfad);
  await seite.warte(bereit, 15000);
  await warte(200);
}

async function foto(name, ganz = true) {
  // Ganzseitige Bilder: verzögert geladene Bilder vorher laden, sonst bleiben sie auf dem Bild leer
  await seite.werte(`Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.complete ? 0 : new Promise((ok) => { i.onload = i.onerror = ok; setTimeout(ok, 3000); }); })).then(() => true)`);
  await warte(150);
  writeFileSync(`${AUSGABE}/bilder/${name}.png`, await seite.bild({ ganz }));
}

/** Bild für die README: 1280 px breit, doppelte Pixeldichte, sichtbarer Ausschnitt. */
async function scharf(datei, { breite = 1280, hoehe = 860, telefon = false } = {}) {
  await seite.sende('Emulation.setDeviceMetricsOverride', telefon ? { width: 390, height: 844, deviceScaleFactor: 3, mobile: true } : { width: breite, height: hoehe, deviceScaleFactor: 2, mobile: false });
  await seite.werte(`document.documentElement.style.scrollbarWidth = 'none'; document.getElementById('meldung')?.classList.remove('sichtbar'); true`);
  await warte(500);
  writeFileSync(`${MEDIEN}/${datei}`, await seite.bild({ ganz: false }));
  await seite.werte(`document.documentElement.style.scrollbarWidth = ''; true`);
  await geraet(telefon ? 'telefon' : 'rechner');
}

/** Nur ein Element, doppelte Pixeldichte (Ausschnitte für Dokumentation und Website). */
async function ausschnitt(sel, datei, rand = 12) {
  await seite.sende('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 2, mobile: false });
  await scrolle(sel, 'center');
  await warte(500);
  const r = await seite.werte(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; })()`);
  const { data } = await seite.sende('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true,
    clip: { x: Math.max(0, r.x - rand), y: Math.max(0, r.y - rand), width: r.w + 2 * rand, height: r.h + 2 * rand, scale: 1 } });
  writeFileSync(`${MEDIEN}/${datei}`, Buffer.from(data, 'base64'));
  await geraet('rechner');
}

const scrolle = (sel, block = 'start') => seite.werte(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); el.scrollIntoView({ block: '${block}' }); return true; })()`);

const TASTEN = { Tab: { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }, Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' },
  Leer: { key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: ' ' }, Runter: { key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 } };
let tastendruecke = 0;
async function taste(name) {
  tastendruecke++;
  const t = TASTEN[name];
  await seite.sende('Input.dispatchKeyEvent', { type: 'keyDown', ...t });
  await seite.sende('Input.dispatchKeyEvent', { type: 'keyUp', ...t, text: undefined });
  await warte(80);
}
const FOKUS_SICHTBAR = `(() => { const el = document.activeElement; if (!el || el === document.body) return false;
  const s = (x) => x && getComputedStyle(x).outlineStyle !== 'none' && parseFloat(getComputedStyle(x).outlineWidth) >= 2;
  return s(el) || s(el.closest('.option')); })()`;

const api = async (pfad) => (await fetch(APP + pfad)).json();
const struktur = await api('/api/o/struktur');
const ausstellungen = struktur.kategorien.flatMap((k) => k.schwerpunkte.flatMap((s) => s.ausstellungen.map((a) => ({ ...a, kat: k.slug, sp: s.slug }))));
m.umfang = { kategorien: struktur.kategorien.length, schwerpunkte: struktur.kategorien.reduce((n, k) => n + k.schwerpunkte.length, 0), ausstellungen: ausstellungen.length };

try {
  // --- 1. Jede Ansicht: axe, Deutsch und Englisch, Rechner und Telefon ----------------------------------------------
  const ansichten = [['/', 'start'], ...struktur.kategorien.map((k) => [`/thema/${k.slug}`, `kategorie-${k.slug}`]),
    ...struktur.kategorien.flatMap((k) => k.schwerpunkte.map((s) => [`/thema/${k.slug}/${s.slug}`, `schwerpunkt-${s.slug}`])),
    ...ausstellungen.map((a) => [`/ausstellung/${a.slug}`, `ausstellung-${a.slug}`]),
    ['/suche', 'suche'], ['/suche?q=Hitze', 'suche-hitze'], [`/suche?kategorie=${struktur.kategorien[0].slug}&sortierung=aktualitaet`, 'suche-filter'],
    ['/pass', 'pass'], ...struktur.seiten.map((s) => [`/seite/${s.slug}`, `seite-${s.slug}`])];
  for (const art of ['rechner', 'telefon']) {
    await geraet(art);
    for (const sprache of ['de', 'en']) {
      for (const [pfad, name] of ansichten) {
        await oeffne(`/${sprache}${pfad}`);
        await axe(`${art}-${sprache}-${name}`);
        if (sprache === 'de') await foto(`${art}-${name}`);
      }
    }
  }

  // --- 2. Alle fünf Interaktionsformen, richtig und falsch, mit axe im Zustand nach der Rückmeldung -----------------
  await geraet('rechner');
  const typenGesehen = {};
  for (const a of ausstellungen) {
    const daten = await api(`/api/o/ausstellung/${a.slug}`);
    for (const el of daten.interaktionen) {
      for (const richtig of [true, false]) {
        await oeffne(`/de/ausstellung/${a.slug}`);
        const sel = `[data-interaktion="${el.slug}"]`;
        const { angezeigt, erwartet } = await beantworte(sel, el, richtig);
        (typenGesehen[el.typ] ??= []).push({ element: el.slug, antwort: richtig ? 'richtig gewählt' : 'falsch gewählt', erwartet, angezeigt });
        if (!m.barrierefreiheit.ansichten[`rueckmeldung-${el.typ}-${richtig ? 'richtig' : 'falsch'}`]) {
          await axe(`rueckmeldung-${el.typ}-${richtig ? 'richtig' : 'falsch'}`);
          await scrolle(sel, 'center');
          await foto(`rueckmeldung-${el.typ}-${richtig ? 'richtig' : 'falsch'}`, false);
        }
      }
    }
  }
  m.interaktionen = { je: typenGesehen, typen: Object.keys(typenGesehen).sort(),
    stimmig: Object.values(typenGesehen).flat().every((x) => x.erwartet === x.angezeigt) };

  // --- 3. Nur Tastatur: von oben bis zum fertigen Quiz -------------------------------------------------------------
  const mitQuiz = ausstellungen.find((a) => a.interaktionen) && (await Promise.all(ausstellungen.map((a) => api(`/api/o/ausstellung/${a.slug}`)))).find((d) => d.interaktionen.some((i) => i.typ === 'quiz'));
  if (mitQuiz) {
    const q = mitQuiz.interaktionen.find((i) => i.typ === 'quiz');
    await oeffne(`/de/ausstellung/${mitQuiz.slug}`);
    await seite.werte('document.activeElement?.blur(); window.scrollTo(0, 0); true');
    tastendruecke = 0;
    let tabs = 0;
    let fokusOk = 0;
    const inQuiz = `Boolean(document.activeElement?.closest('[data-interaktion="${q.slug}"]'))`;
    while (!(await seite.werte(inQuiz)) && tabs < 300) {
      await taste('Tab'); tabs++;
      if (await seite.werte(FOKUS_SICHTBAR)) fokusOk++;
    }
    const startTabs = tabs;
    for (const [i, frage] of q.fragen.entries()) {
      const richtig = frage.optionen.findIndex((o) => o.richtig);
      await taste('Leer');
      for (let k = 0; k < richtig; k++) await taste('Runter');
      await taste('Tab'); tabs++;
      if (await seite.werte(FOKUS_SICHTBAR)) fokusOk++;
      await taste('Enter');
      await seite.warte(`document.querySelector('[data-interaktion="${q.slug}"] .rueckmeldung')`);
      await taste('Tab'); tabs++;
      if (await seite.werte(FOKUS_SICHTBAR)) fokusOk++;
      await taste('Enter');
      if (i < q.fragen.length - 1) { await warte(150); await taste('Tab'); tabs++; if (await seite.werte(FOKUS_SICHTBAR)) fokusOk++; }
    }
    await warte(200);
    const ergebnis = await seite.werte(`document.querySelector('[data-interaktion="${q.slug}"] .rueckmeldung')?.innerText ?? ''`);
    const live = await seite.werte(`Boolean(document.querySelector('[data-interaktion="${q.slug}"] [aria-live]'))`);
    m.tastatur = { ausstellung: mitQuiz.slug, quiz: q.slug, fragen: q.fragen.length, tabBisZumQuiz: startTabs, tastendrueckeGesamt: tastendruecke,
      ergebnis: ergebnis.replace(/\s+/g, ' ').trim(), rueckmeldungAngesagt: live };
    m.fokus = { tabSchritte: tabs, sichtbarerFokus: fokusOk };
    await scrolle(`[data-interaktion="${q.slug}"]`, 'center');
    await foto('tastatur-quiz-ergebnis', false);
  }

  // --- 4. Sprachwechsel hält den Kontext ---------------------------------------------------------------------------
  {
    const a = ausstellungen[0];
    await oeffne(`/de/ausstellung/${a.slug}`);
    await scrolle('.mitmachen');
    const yVor = await seite.werte('Math.round(scrollY)');
    await seite.werte(`document.querySelector('[data-sprachwahl]').click(); true`);
    await seite.warte(`location.pathname.startsWith('/en/') && document.documentElement.lang === 'en' && document.querySelector('main h1')`);
    await warte(300);
    const nach = await seite.werte(`({ pfad: location.pathname, y: Math.round(scrollY), fokus: document.activeElement?.dataset?.sprachwahl ?? null, h2: document.querySelector('.mitmachen h2')?.textContent })`);
    m.sprachwechsel.ausstellung = { vorher: `/de/ausstellung/${a.slug}`, nachher: nach.pfad, scrollVorher: yVor, scrollNachher: nach.y, fokusAufUmschalter: nach.fokus === 'de', ueberschrift: nach.h2 };
    await oeffne(`/de/suche?q=Hitze&sortierung=aktualitaet`);
    await seite.werte(`document.querySelector('[data-sprachwahl]').click(); true`);
    await seite.warte(`location.pathname === '/en/suche'`);
    await warte(400);
    m.sprachwechsel.suche = await seite.werte(`({ adresse: location.pathname + location.search, suchfeld: document.querySelector('#suche-q')?.value, sortierung: document.querySelector('#f-sortierung')?.value })`);
  }

  // --- 5. Layoutverschiebung, Ladezeit, übertragene Daten (lokal, ohne Drosselung) -----------------------------------
  for (const art of ['rechner', 'telefon']) {
    await geraet(art);
    await seite.sende('Network.enable');
    await seite.sende('Network.setCacheDisabled', { cacheDisabled: true });
    for (const [pfad, name] of [['/de/', 'start'], [`/de/ausstellung/${ausstellungen[0].slug}`, 'ausstellung']]) {
      await seite.werte(`true`);
      await seite.gehe(APP + pfad);
      await seite.warte('document.querySelector("main h1")');
      await warte(1500);
      const r = await seite.werte(`new Promise((ok) => {
        let cls = 0;
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => {
          const n = performance.getEntriesByType('navigation')[0];
          const res = performance.getEntriesByType('resource');
          const lcp = performance.getEntriesByType('largest-contentful-paint').at(-1);
          ok({ cls: Math.round(cls * 1000) / 1000, domFertigMs: Math.round(n.domContentLoadedEventEnd), geladenMs: Math.round(n.loadEventEnd),
            uebertragenKB: Math.round((n.transferSize + res.reduce((s, x) => s + (x.transferSize || 0), 0)) / 1024), anfragen: res.length + 1 });
        }, 300);
      })`);
      m.layout[`${art}-${name}`] = r.cls;
      m.laden[`${art}-${name}`] = r;
    }
    await seite.sende('Network.setCacheDisabled', { cacheDisabled: false });
  }
  m.laden.hinweis = 'Lokal im Container gemessen, ohne Netz-Drosselung; zeigt Datenmengen und Layout, nicht die Ladezeit im Internet.';

  // --- 6. Infografik: Punkt wählen zeigt den Text ---------------------------------------------------------------------
  await geraet('rechner');
  for (const a of ausstellungen) {
    const d = await api(`/api/o/ausstellung/${a.slug}`);
    if (!d.infografik) continue;
    await oeffne(`/de/ausstellung/${a.slug}`);
    const knopf = d.infografik.typ === 'hotspot' ? '.hotspot-punkt' : '.balken-zeile';
    await seite.werte(`document.querySelectorAll('${knopf}')[1]?.click(); true`);
    await warte(200);
    const text = await seite.werte(`document.querySelector('.hotspot-panel, .balken-panel')?.innerText ?? ''`);
    m.infografik[d.infografik.slug] = { typ: d.infografik.typ, ausstellung: a.slug, punkte: (d.infografik.punkte ?? d.infografik.werte).length, textNachKlick: text.slice(0, 80) };
    await axe(`infografik-${d.infografik.typ}`);
    await scrolle('.infografik');
    await scharf(`infografik-${d.infografik.typ}.png`, { hoehe: 760 });
  }

  // --- 7. Redaktion: Autorin ändert ein Quiz, Redaktion prüft in der Vorschau und veröffentlicht --------------------
  if (mitQuiz) {
    const q = mitQuiz.interaktionen.find((i) => i.typ === 'quiz');
    const anmelden = async (name) => {
      await seite.sende('Network.clearBrowserCookies');
      await seite.gehe(`${APP}/redaktion`);
      await seite.warte(`document.querySelector('#an-name')`);
      await axe('redaktion-anmeldung');
      await seite.werte(`document.querySelector('#an-name').value = '${name}'; document.querySelector('#an-pw').value = ${JSON.stringify(PW)}; document.querySelector('.anmeldung').requestSubmit(); true`);
      await seite.warte(`document.querySelector('.r-nav')`);
    };
    const r = {};
    await anmelden('autor');
    await axe('redaktion-uebersicht');
    await seite.gehe(`${APP}/redaktion/interaktion`);
    await seite.warte(`document.querySelector('.r-tabelle')`);
    await axe('redaktion-liste');
    await seite.gehe(`${APP}/redaktion/interaktion/${q.slug}`);
    await seite.warte(`document.querySelector('[data-pfad="fragen.0.frage.de"]')`);
    await warte(500);
    await axe('redaktion-editor');
    const neueFrage = `${q.fragen[0].frage.de.replace(/\s*\(geprüft\)$/, '')} (geprüft)`;
    await seite.werte(`(() => { const f = document.querySelector('[data-pfad="fragen.0.frage.de"]'); f.value = ${JSON.stringify(neueFrage)}; f.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    await warte(400);
    r.vorschauImEditor = await seite.werte(`document.querySelector('.r-vorschau')?.innerText.includes(${JSON.stringify(neueFrage)})`);
    await scharf('redaktion-quiz.png', { hoehe: 900 });
    r.autorSiehtVeroeffentlichen = await seite.werte(`[...document.querySelectorAll('.r-aktionen button')].some((b) => b.textContent === 'Veröffentlichen')`);
    await seite.werte(`[...document.querySelectorAll('.r-aktionen button')].find((b) => b.textContent === 'Speichern').click(); true`);
    await seite.warte(`document.querySelector('.r-stand .status-geaendert')`);
    r.gespeichertAlsEntwurf = true;
    r.oeffentlichNochAlt = (await api(`/api/o/ausstellung/${mitQuiz.slug}`)).interaktionen.find((i) => i.slug === q.slug).fragen[0].frage.de !== neueFrage;
    // Leeres Pflichtfeld: Meldung am Feld und oben
    await seite.werte(`(() => { const f = document.querySelector('[data-pfad="titel.de"]'); f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    await seite.werte(`[...document.querySelectorAll('.r-aktionen button')].find((b) => b.textContent === 'Prüfen').click(); true`);
    await seite.warte(`!document.querySelector('.fehlerliste').hidden`);
    r.fehlermeldung = await seite.werte(`document.querySelector('.fehlerliste li')?.innerText`);
    r.feldMarkiert = await seite.werte(`document.querySelector('[data-pfad="titel.de"]').getAttribute('aria-invalid') === 'true'`);
    await axe('redaktion-editor-fehler');
    await seite.werte('window.onbeforeunload = null; true');

    await anmelden('redaktion');
    await seite.gehe(`${APP}/de/ausstellung/${mitQuiz.slug}?vorschau=1`);
    await seite.warte(`document.querySelector('.vorschau-band') && document.querySelector('main h1')`);
    r.vorschauZeigtEntwurf = await seite.werte(`document.body.innerText.includes(${JSON.stringify(neueFrage)})`);
    await axe('vorschau-ausstellung');
    await seite.gehe(`${APP}/redaktion/interaktion/${q.slug}`);
    await seite.warte(`document.querySelector('.r-versionen')`);
    await seite.werte(`[...document.querySelectorAll('.r-aktionen button')].find((b) => b.textContent === 'Veröffentlichen').click(); true`);
    await seite.warte(`document.querySelector('.r-stand .status-veroeffentlicht')`);
    r.nachVeroeffentlichenOeffentlich = (await api(`/api/o/ausstellung/${mitQuiz.slug}`)).interaktionen.find((i) => i.slug === q.slug).fragen[0].frage.de === neueFrage;
    r.versionen = await seite.werte(`document.querySelectorAll('.r-versionen li').length`);
    await scrolle('.r-versionen');
    await scharf('redaktion-versionen.png', { hoehe: 900 });
    // Wieder auf den Ausgangsstand: ältere Version zurückholen und veröffentlichen
    await seite.werte(`[...document.querySelectorAll('.r-versionen button')].at(-1)?.click(); true`);
    await seite.warte(`document.querySelector('.r-stand .status-geaendert')`);
    await seite.werte(`[...document.querySelectorAll('.r-aktionen button')].find((b) => b.textContent === 'Veröffentlichen').click(); true`);
    await seite.warte(`document.querySelector('.r-stand .status-veroeffentlicht')`);
    r.wiederhergestellt = (await api(`/api/o/ausstellung/${mitQuiz.slug}`)).interaktionen.find((i) => i.slug === q.slug).fragen[0].frage.de === q.fragen[0].frage.de;
    await seite.gehe(`${APP}/redaktion/statistik`);
    await seite.warte(`document.querySelector('.r-tabelle')`);
    await axe('redaktion-statistik');
    await scharf('redaktion-statistik.png', { hoehe: 900 });

    await anmelden('admin');
    for (const [p, name] of [['konten', 'konten'], ['einstellungen', 'einstellungen'], ['protokoll', 'protokoll'], ['medium', 'medien']]) {
      await seite.gehe(`${APP}/redaktion/${p}`);
      await seite.warte(`document.querySelector('.r-haupt h1')`);
      await warte(300);
      await axe(`redaktion-${name}`);
      if (name === 'medien') await scharf('redaktion-medien.png', { hoehe: 800 });
    }
    r.protokollEintraege = await (async () => { await seite.gehe(`${APP}/redaktion/protokoll`); await seite.warte(`document.querySelector('.r-tabelle')`); return seite.werte(`document.querySelectorAll('.r-tabelle tbody tr').length`); })();
    m.redaktion = r;
  }

  // --- 8. Bilder für die README ----------------------------------------------------------------------------------------
  await geraet('rechner');
  await oeffne('/de/');
  await scharf('start.png', { hoehe: 860 });
  const erste = ausstellungen[0];
  await oeffne(`/de/ausstellung/${erste.slug}`);
  await scharf('ausstellung.png', { hoehe: 860 });
  // Quiz mit Rückmeldung
  const d0 = (await Promise.all(ausstellungen.map((a) => api(`/api/o/ausstellung/${a.slug}`))));
  const mitBild = d0.find((d) => d.interaktionen.some((i) => i.typ === 'bilderraetsel'));
  if (mitBild) {
    const el = mitBild.interaktionen.find((i) => i.typ === 'bilderraetsel');
    await oeffne(`/de/ausstellung/${mitBild.slug}`);
    await beantworte(`[data-interaktion="${el.slug}"]`, el, true);
    await scrolle(`[data-interaktion="${el.slug}"]`, 'center');
    await scharf('bilderraetsel.png', { hoehe: 760 });
    await ausschnitt(`[data-interaktion="${el.slug}"]`, 'bilderraetsel-ausschnitt.png');
  }
  const mitZu = d0.find((d) => d.interaktionen.some((i) => i.typ === 'zuordnung'));
  if (mitZu) {
    const el = mitZu.interaktionen.find((i) => i.typ === 'zuordnung');
    await oeffne(`/de/ausstellung/${mitZu.slug}`);
    await beantworte(`[data-interaktion="${el.slug}"]`, el, false);
    await scrolle(`[data-interaktion="${el.slug}"]`, 'center');
    await scharf('zuordnung.png', { hoehe: 800 });
  }
  await geraet('telefon');
  await oeffne(`/de/ausstellung/${erste.slug}`);
  await scharf('telefon-ausstellung.png', { telefon: true });
  await oeffne('/en/suche?q=heat');
  await scharf('telefon-suche-en.png', { telefon: true });
} catch (e) {
  m.fehler.push(String(e.stack ?? e));
  console.error(e);
}

// --- 9. Last: simulierte gleichzeitige Abrufe -------------------------------------------------------------------------
{
  const pfade = ['/api/o/struktur', ...ausstellungen.map((a) => `/api/o/ausstellung/${a.slug}`), '/api/o/suche?q=Hitze', '/api/o/suche?q=Huhn&sortierung=aktualitaet', '/de/'];
  const zeiten = [];
  let fehler = 0;
  const ende = Date.now() + LAST_SEK * 1000;
  let i = 0;
  await Promise.all(Array.from({ length: LAST_PARALLEL }, async () => {
    while (Date.now() < ende) {
      const p = pfade[i++ % pfade.length];
      const t0 = performance.now();
      try { const r = await fetch(APP + p); await r.arrayBuffer(); if (!r.ok) fehler++; } catch { fehler++; }
      zeiten.push(performance.now() - t0);
    }
  }));
  zeiten.sort((a, b) => a - b);
  const q = (x) => Math.round(zeiten[Math.floor(x * (zeiten.length - 1))] * 10) / 10;
  m.last = { simuliert: true, beschreibung: `${LAST_PARALLEL} gleichzeitige simulierte Abrufe ohne Pause, ${LAST_SEK} s, gemischt: Struktur, alle Ausstellungen, Suchen, Startseite`,
    anfragen: zeiten.length, jeSekunde: Math.round(zeiten.length / LAST_SEK), fehler, medianMs: q(0.5), p95Ms: q(0.95), p99Ms: q(0.99) };
}

// --- Zusammenfassung --------------------------------------------------------------------------------------------------
const ans = Object.values(m.barrierefreiheit.ansichten);
m.barrierefreiheit.zusammenfassung = { ansichten: ans.length, ohneVerstoss: ans.filter((a) => !a.verstoesse.length).length,
  verstoesse: ans.reduce((n, a) => n + a.verstoesse.length, 0), hinweis: 'Automatische Prüfung; ersetzt keine Prüfung mit Bildschirmlesern und keinen BITV-Test.' };
writeFileSync(`${AUSGABE}/messwerte.json`, `${JSON.stringify(m, null, 2)}\n`);
console.log(JSON.stringify({ tests: m.tests, axe: m.barrierefreiheit.zusammenfassung, tastatur: m.tastatur, fokus: m.fokus, sprachwechsel: m.sprachwechsel,
  layout: m.layout, interaktionen: m.interaktionen.stimmig, redaktion: m.redaktion, last: m.last, fehler: m.fehler.length }, null, 1));
process.exit(m.fehler.length ? 1 : 0);

// --- Antworten wie eine Person -----------------------------------------------------------------------------------------
// Wählt die richtigen oder falschen Antworten über die Oberfläche und vergleicht die angezeigte Rückmeldung mit der
// Auswertungsregel (shared/auswertung.js) für genau diese Antwort.
async function beantworte(sel, el, richtig) {
  const klick = (js) => seite.werte(`(() => { const box = document.querySelector('${sel}'); ${js}; return true; })()`);
  const pruefen = async () => { await klick(`box.querySelector('button[type=submit]').click()`); await warte(150); };
  const waehle = async (i) => klick(`box.querySelectorAll('input[type=radio], input[type=checkbox]')[${i}].click()`);
  const ri = (opts) => opts.findIndex((o) => o.richtig);
  const fi = (opts) => opts.findIndex((o) => !o.richtig);
  let antwort;
  if (el.typ === 'quiz') {
    antwort = el.fragen.map((f) => (richtig ? ri(f.optionen) : fi(f.optionen)));
    for (const a of antwort) {
      await waehle(a);
      await pruefen();
      await klick(`[...box.querySelectorAll('button')].find((b) => b.type === 'button').click()`);
      await warte(150);
    }
  } else if (el.typ === 'mehrfach') {
    antwort = richtig ? el.optionen.map((o, i) => (o.richtig ? i : -1)).filter((i) => i >= 0) : [fi(el.optionen)];
    for (const i of antwort) await waehle(i);
    await pruefen();
  } else if (el.typ === 'richtigfalsch') {
    antwort = el.aussagen.map((a) => (richtig ? Boolean(a.richtig) : !a.richtig));
    for (const [i, a] of antwort.entries()) await waehle(i * 2 + (a ? 0 : 1));
    await pruefen();
  } else if (el.typ === 'bilderraetsel') {
    antwort = richtig ? ri(el.optionen) : fi(el.optionen);
    await waehle(antwort);
    await pruefen();
  } else if (el.typ === 'zuordnung') {
    antwort = el.paare.map((_, i) => (richtig ? i : (i + 1) % el.paare.length));
    await klick(`box.querySelectorAll('select').forEach((s, i) => { s.value = String(${JSON.stringify(antwort)}[i]); s.dispatchEvent(new Event('change')); })`);
    await pruefen();
  }
  const angezeigt = await seite.werte(`(() => { const alle = document.querySelectorAll('${sel} .rueckmeldung'); const x = alle[alle.length - 1]; return x ? (x.className.match(/rueckmeldung-(richtig|teilweise|falsch)/) ?? [])[1] : null; })()`);
  return { angezeigt, erwartet: werteAus(el, antwort).stufe };
}
