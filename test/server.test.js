import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { starteTestApp } from './hilfe.js';

let t;
before(async () => { t = await starteTestApp(); });
after(async () => { await t.ende(); });

test('Erstbefüllung: alle Einträge als Version mit Historie, veröffentlicht', () => {
  assert.ok(t.app.befuellt.neu >= 20);
});

test('Struktur in drei Ebenen: Kategorie → Schwerpunkt → Ausstellung, sortiert', async () => {
  const { json } = await t.anfrage('GET', '/api/o/struktur');
  assert.deepEqual(json.kategorien.map((k) => k.slug), ['rind', 'schwein']);
  const rind = json.kategorien[0];
  assert.deepEqual(rind.schwerpunkte.map((s) => s.slug), ['hitzestress', 'verdauung']);
  assert.equal(rind.schwerpunkte[0].ausstellungen[0].slug, 'hitze-kuehe');
  assert.equal(rind.schwerpunkte[0].ausstellungen[0].interaktionen, 4);
  assert.equal(rind.bild.datei.breite, 60);
});

test('Ausstellung mit aufgelöster Publikation, Medien, Infografik, Interaktionen, Verwandten', async () => {
  const { status, json } = await t.anfrage('GET', '/api/o/ausstellung/hitze-kuehe');
  assert.equal(status, 200);
  assert.equal(json.publikation.titel, 'Heat stress in dairy cows');
  assert.deepEqual(json.publikation.autoren, ['Erika Muster', 'Max Beispiel']);
  assert.equal(json.publikation.pdf.datei.mime, 'application/pdf');
  assert.equal(json.kategorie.slug, 'rind');
  assert.equal(json.infografik.typ, 'balken');
  assert.deepEqual(json.interaktionen.map((i) => i.typ), ['quiz', 'mehrfach', 'richtigfalsch', 'bilderraetsel']);
  assert.equal(json.interaktionen[3].medium.datei.breite, 60);
  assert.equal(json.verwandt[0].slug, 'magen-arbeit');
  assert.equal((await t.anfrage('GET', '/api/o/ausstellung/gibt-es-nicht')).status, 404);
});

test('Suche: Volltext mit Wortanfang und Umlaut, Filter, Trefferzahlen, Sortierung', async () => {
  const s = (q) => t.anfrage('GET', `/api/o/suche?${new URLSearchParams(q)}`).then((r) => r.json);
  assert.deepEqual((await s({ q: 'Kuh' })).treffer.map((a) => a.slug), ['hitze-kuehe']); // Kühe → kuh* (ohne Umlaut)
  assert.deepEqual((await s({ q: 'Mag' })).treffer.map((a) => a.slug), ['magen-arbeit']);
  assert.deepEqual((await s({ q: 'Muster' })).treffer.map((a) => a.slug), ['hitze-kuehe']); // Autorin der Publikation
  assert.deepEqual((await s({ q: 'stomach', sprache: 'en' })).treffer.map((a) => a.slug), ['magen-arbeit']);
  const alle = await s({});
  assert.equal(alle.anzahl, 2);
  assert.deepEqual(alle.facetten.kategorie, { rind: 2 });
  assert.deepEqual((await s({ schwerpunkt: 'verdauung' })).treffer.map((a) => a.slug), ['magen-arbeit']);
  assert.deepEqual((await s({ kategorie: 'schwein' })).anzahl, 0);
  assert.deepEqual((await s({ schlagwort: 'Hitze' })).treffer.map((a) => a.slug), ['hitze-kuehe']);
  assert.deepEqual((await s({ sortierung: 'aktualitaet' })).treffer.map((a) => a.slug), ['hitze-kuehe', 'magen-arbeit']);
  assert.deepEqual((await s({ sortierung: 'titel' })).treffer.map((a) => a.slug), ['magen-arbeit', 'hitze-kuehe']);
  assert.equal((await t.anfrage('GET', '/api/o/suche?sortierung=zufall')).status, 400);
});

test('Redaktion nur nach Anmeldung; falsches Passwort wird abgelehnt und protokolliert', async () => {
  assert.equal((await t.anfrage('GET', '/api/r/eintraege/ausstellung')).status, 401);
  assert.equal((await t.anfrage('POST', '/api/r/anmelden', { name: 'admin', passwort: 'falsch' })).status, 401);
  const admin = await t.sitzung('admin');
  const p = await admin('GET', '/api/r/protokoll');
  assert.ok(p.json.some((z) => z.aktion === 'Anmeldung fehlgeschlagen'));
  assert.ok(p.json.some((z) => z.aktion === 'angemeldet' && z.akteur === 'admin'));
});

test('Rollen: Autorin speichert Entwürfe, darf aber nicht veröffentlichen, löschen oder Konten sehen', async () => {
  const autor = await t.sitzung('autor');
  const e = (await autor('GET', '/api/r/eintrag/ausstellung/hitze-kuehe')).json;
  const neu = { ...e.entwurf, untertitel: { de: 'Neuer Untertitel' } };
  const r = await autor('PUT', '/api/r/eintrag/ausstellung/hitze-kuehe', { doc: neu, notiz: 'Test' });
  assert.equal(r.status, 200);
  assert.equal(r.json.status, 'geaendert');
  assert.equal((await autor('POST', '/api/r/eintrag/ausstellung/hitze-kuehe/veroeffentlichen', {})).status, 403);
  assert.equal((await autor('DELETE', '/api/r/eintrag/ausstellung/hitze-kuehe')).status, 403);
  assert.equal((await autor('GET', '/api/r/nutzer')).status, 403);
  assert.equal((await autor('GET', '/api/r/statistik')).status, 403);
  // Öffentlich gilt weiter die veröffentlichte Fassung
  const pub = (await t.anfrage('GET', '/api/o/ausstellung/hitze-kuehe')).json;
  assert.equal(pub.untertitel.de, 'Hitze im Stall');
  // Vorschau zeigt den Entwurf, aber nur angemeldet
  assert.equal((await t.anfrage('GET', '/api/o/ausstellung/hitze-kuehe?vorschau=1')).status, 401);
  assert.equal((await autor('GET', '/api/o/ausstellung/hitze-kuehe?vorschau=1')).json.untertitel.de, 'Neuer Untertitel');
});

test('Veröffentlichen, Versionen, Wiederherstellen', async () => {
  const red = await t.sitzung('redaktion');
  const vorher = (await red('GET', '/api/r/eintrag/interaktion/quiz-hitze')).json;
  const doc = structuredClone(vorher.entwurf);
  doc.fragen[0].frage.de = 'Geänderte Frage?';
  const gesp = (await red('PUT', '/api/r/eintrag/interaktion/quiz-hitze', { doc })).json;
  assert.equal(gesp.version, vorher.version + 1);
  const ver = (await red('POST', '/api/r/eintrag/interaktion/quiz-hitze/veroeffentlichen', {})).json;
  assert.equal(ver.status, 'veroeffentlicht');
  const a = (await t.anfrage('GET', '/api/o/ausstellung/hitze-kuehe')).json;
  assert.equal(a.interaktionen[0].fragen[0].frage.de, 'Geänderte Frage?');
  // Alte Version zurückholen: wird neuer Entwurf, öffentlich bleibt es bis zum Veröffentlichen
  const alt = ver.versionen.find((v) => v.aktion === 'veroeffentlicht' && v.nr < gesp.version).nr;
  const w = (await red('POST', '/api/r/eintrag/interaktion/quiz-hitze/wiederherstellen', { nr: alt })).json;
  assert.equal(w.entwurf.fragen[0].frage.de, 'Frage 1?');
  assert.equal(w.status, 'geaendert');
  assert.equal(w.versionen[0].aktion, 'wiederhergestellt');
  assert.ok(w.versionen.length >= 5);
});

test('Ungültiger Inhalt wird mit Meldung je Feld abgelehnt', async () => {
  const red = await t.sitzung('redaktion');
  const r = await red('PUT', '/api/r/eintrag/interaktion/quiz-neu', { doc: { typ: 'quiz', titel: { de: 'Neu' }, fragen: [{ frage: { de: 'F' }, optionen: [{ text: { de: 'a' } }, { text: { de: 'b' } }], erklaerung: { de: 'E' } }] } });
  assert.equal(r.status, 422);
  assert.ok(r.json.fehler.some((f) => f.pfad === 'fragen.0.optionen'));
  assert.equal((await red('PUT', '/api/r/eintrag/ausstellung/Gross Schreibung', { doc: {} })).status, 404);
  assert.equal((await red('PUT', '/api/r/eintrag/ausstellung/a', { doc: [] })).status, 422);
});

test('Veröffentlichen verlangt veröffentlichte Verweisziele; Löschen ist geschützt, solange etwas verweist', async () => {
  const red = await t.sitzung('redaktion');
  const ok = await red('PUT', '/api/r/eintrag/schwerpunkt/neu-thema', { doc: { kategorie: 'schwein', titel: { de: 'Neu' }, aktiv: true } });
  assert.equal(ok.status, 200);
  const a = await red('PUT', '/api/r/eintrag/ausstellung/neu-a', { doc: { schwerpunkt: 'neu-thema', publikation: 'pub-magen', titel: { de: 'Neu A' }, einleitung: { de: 'E' }, kernaussagen: { de: ['K'] } } });
  assert.equal(a.status, 200);
  const v = await red('POST', '/api/r/eintrag/ausstellung/neu-a/veroeffentlichen', {});
  assert.equal(v.status, 422);
  assert.match(v.json.fehler, /Zuerst veröffentlichen/);
  assert.equal((await red('DELETE', '/api/r/eintrag/schwerpunkt/neu-thema')).status, 409);
  assert.equal((await red('DELETE', '/api/r/eintrag/ausstellung/neu-a')).status, 200);
  assert.equal((await red('DELETE', '/api/r/eintrag/schwerpunkt/neu-thema')).status, 200);
});

test('Kategorie deaktivieren blendet ihre Ausstellungen aus, ohne etwas zu löschen', async () => {
  const red = await t.sitzung('redaktion');
  const k = (await red('GET', '/api/r/eintrag/kategorie/rind')).json;
  await red('PUT', '/api/r/eintrag/kategorie/rind', { doc: { ...k.entwurf, aktiv: false } });
  await red('POST', '/api/r/eintrag/kategorie/rind/veroeffentlichen', {});
  assert.deepEqual((await t.anfrage('GET', '/api/o/struktur')).json.kategorien.map((x) => x.slug), ['schwein']);
  assert.equal((await t.anfrage('GET', '/api/o/ausstellung/hitze-kuehe')).status, 404);
  assert.equal((await t.anfrage('GET', '/api/o/suche')).json.anzahl, 0);
  await red('PUT', '/api/r/eintrag/kategorie/rind', { doc: { ...k.entwurf, aktiv: true } });
  await red('POST', '/api/r/eintrag/kategorie/rind/veroeffentlichen', {});
  assert.equal((await t.anfrage('GET', '/api/o/struktur')).json.kategorien.length, 2);
});

test('Neue Kategorie ohne Programmierung: anlegen, umsortieren, erscheint öffentlich', async () => {
  const red = await t.sitzung('redaktion');
  await red('PUT', '/api/r/eintrag/kategorie/gefluegel', { doc: { titel: { de: 'Geflügel', en: 'Poultry' }, aktiv: true, sortierung: 1 } });
  assert.equal((await t.anfrage('GET', '/api/o/struktur')).json.kategorien.length, 2); // noch Entwurf
  await red('POST', '/api/r/eintrag/kategorie/gefluegel/veroeffentlichen', {});
  assert.deepEqual((await t.anfrage('GET', '/api/o/struktur')).json.kategorien.map((x) => x.slug), ['gefluegel', 'rind', 'schwein']);
});

test('Medien: Hochladen nur mit Recht, Maße aus der Datei, unbekannte Formate abgelehnt', async () => {
  const autor = await t.sitzung('autor');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAEklEQVR4nGP4z8DAwMDAxMDAAAAh9AMBHh3xRgAAAABJRU5ErkJggg==', 'base64');
  const r = await autor('POST', '/api/r/datei', new Uint8Array(png), { 'Content-Type': 'image/png', 'X-Dateiname': 'test%20bild.png' });
  assert.equal(r.status, 200);
  assert.deepEqual([r.json.breite, r.json.hoehe, r.json.typ], [3, 2, 'bild']);
  assert.equal((await autor('POST', '/api/r/datei', new Uint8Array([1, 2, 3]), { 'Content-Type': 'application/x-msdownload', 'X-Dateiname': 'x.exe' })).status, 415);
  assert.equal((await t.anfrage('POST', '/api/r/datei', new Uint8Array(png), { 'Content-Type': 'image/png', 'X-Dateiname': 'x.png' })).status, 401);
  // Ein Medium ohne Alternativtext wird nicht gespeichert
  const m = await autor('PUT', '/api/r/eintrag/medium/test-bild', { doc: { datei: r.json.name, titel: { de: 'Test' }, urheber: 'U', lizenz: 'CC0' } });
  assert.equal(m.status, 422);
  assert.ok(m.json.fehler.some((f) => f.pfad === 'alt.de'));
});

test('Dateien: unveränderlich zwischenspeicherbar, Range für Audio und Video, Download nur wenn erlaubt', async () => {
  const a = (await t.anfrage('GET', '/api/o/ausstellung/hitze-kuehe')).json;
  const pdf = a.publikation.pdf.datei.name;
  const r = await t.anfrage('GET', `/dateien/${pdf}`, undefined, { Range: 'bytes=0-3' });
  assert.equal(r.status, 206);
  assert.equal(r.text, '%PDF');
  assert.match(r.kopf.get('cache-control'), /immutable/);
  assert.equal((await t.anfrage('GET', `/dateien/${pdf}?download=1`)).status, 200);
  const bild = a.medien[0].datei.name;
  assert.equal((await t.anfrage('GET', `/dateien/${bild}?download=1`)).status, 403); // Bild nicht zum Download freigegeben
  const admin = await t.sitzung('admin');
  await admin('PUT', '/api/r/einstellungen', { downloads: false });
  assert.equal((await t.anfrage('GET', `/dateien/${pdf}?download=1`)).status, 403);
  assert.equal((await t.anfrage('GET', `/dateien/${pdf}`)).status, 200); // ansehen bleibt möglich
  await admin('PUT', '/api/r/einstellungen', { downloads: true });
  assert.equal((await t.anfrage('GET', '/dateien/..%2Fdb.sqlite')).status, 404);
});

test('Statistik: nur bekannte Ereignisse, nur Summen, abschaltbar', async () => {
  const z = (daten) => t.anfrage('POST', '/api/o/zaehle', new Uint8Array(Buffer.from(JSON.stringify(daten))), { 'Content-Type': 'text/plain' });
  assert.equal((await z([{ art: 'aufruf', ziel: 'hitze-kuehe' }, { art: 'aufruf', ziel: 'hitze-kuehe' }, { art: 'interaktion', ziel: 'quiz-hitze', wert: 'begonnen' },
    { art: 'interaktion', ziel: 'quiz-hitze', wert: 'richtig' }, { art: 'verweildauer', ziel: 'hitze-kuehe', wert: 'mittel' }])).json.gezaehlt, 5);
  assert.equal((await z([{ art: 'aufruf', ziel: '<script>' }, { art: 'ip', ziel: '1.2.3.4' }, { art: 'interaktion', ziel: 'x', wert: 'hack' }])).json.gezaehlt, 0);
  const red = await t.sitzung('redaktion');
  const s = (await red('GET', '/api/r/statistik?tage=7')).json;
  assert.equal(s.beliebt[0].ziel, 'hitze-kuehe');
  assert.equal(s.beliebt[0].n, 2);
  const q = s.interaktionen.find((i) => i.ziel === 'quiz-hitze');
  assert.deepEqual([q.begonnen, q.richtig, q.erfolgsquote], [1, 1, 1]);
  assert.ok(s.konfiguration.nieGespeichert.includes('IP-Adressen'));
  // Tabelle enthält keine Spalte für Personen oder Adressen
  const spalten = t.app.db.prepare('PRAGMA table_info(zaehler)').all().map((c) => c.name);
  assert.deepEqual(spalten, ['tag', 'art', 'ziel', 'wert', 'anzahl']);
  assert.equal((await red('PUT', '/api/r/einstellungen', { zaehlungen: [{ art: 'aufruf', an: false }] })).status, 403); // nur Administration
  const admin = await t.sitzung('admin');
  await admin('PUT', '/api/r/einstellungen', { zaehlungen: [{ art: 'aufruf', an: false }] });
  assert.equal((await z([{ art: 'aufruf', ziel: 'hitze-kuehe' }])).json.gezaehlt, 0);
  await admin('PUT', '/api/r/einstellungen', { zaehlungen: [{ art: 'aufruf', an: true }] });
});

test('Konten: anlegen mit Passwortregel, sperren beendet Sitzungen, eigenes Konto geschützt', async () => {
  const admin = await t.sitzung('admin');
  assert.equal((await admin('POST', '/api/r/nutzer', { name: 'neu.person', rolle: 'autor', passwort: 'kurz' })).status, 422);
  const n = (await admin('POST', '/api/r/nutzer', { name: 'neu.person', anzeige: 'Neue Person', rolle: 'autor', passwort: 'ein-langes-passwort' })).json;
  const lauf = await fetch(`${t.basis}/api/r/anmelden`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'neu.person', passwort: 'ein-langes-passwort' }) });
  const cookie = lauf.headers.get('set-cookie').split(';')[0];
  assert.match(lauf.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  assert.equal((await t.anfrage('GET', '/api/r/ich', undefined, { Cookie: cookie })).status, 200);
  await admin('PATCH', `/api/r/nutzer/${n.id}`, { gesperrt: true });
  assert.equal((await t.anfrage('GET', '/api/r/ich', undefined, { Cookie: cookie })).status, 401);
  const ich = (await admin('GET', '/api/r/nutzer')).json.find((x) => x.name === 'admin');
  assert.equal((await admin('PATCH', `/api/r/nutzer/${ich.id}`, { gesperrt: true })).status, 409);
});

test('Sicherheits-Kopfzeilen, nur JSON für Änderungen, Untertitel als WebVTT', async () => {
  const r = await t.anfrage('GET', '/de/');
  assert.equal(r.status, 200);
  assert.match(r.kopf.get('content-security-policy'), /script-src 'self'/);
  assert.equal(r.kopf.get('x-content-type-options'), 'nosniff');
  const red = await t.sitzung('redaktion');
  assert.equal((await red('PUT', '/api/r/eintrag/kategorie/rind', new Uint8Array(Buffer.from('doc=x')), { 'Content-Type': 'application/x-www-form-urlencoded' })).status, 415);
  assert.equal((await t.anfrage('GET', '/api/o/untertitel/kuh-foto/de.vtt')).status, 404);
  assert.equal((await t.anfrage('GET', '/en/ausstellung/hitze-kuehe')).status, 200);
  assert.equal((await t.anfrage('GET', '/redaktion/ausstellung')).kopf.get('x-robots-tag'), 'noindex');
});

test('Bremse: nach den erlaubten Fehlversuchen keine weiteren Versuche', async () => {
  const t2 = await starteTestApp({ maxFehlversuche: 3, inhalt: null });
  try {
    for (let i = 0; i < 3; i++) assert.equal((await t2.anfrage('POST', '/api/r/anmelden', { name: 'admin', passwort: 'x' })).status, 401);
    assert.equal((await t2.anfrage('POST', '/api/r/anmelden', { name: 'admin', passwort: 'test-passwort-123' })).status, 429);
  } finally { await t2.ende(); }
});
