// HTTP-Server: öffentliche Seiten, Dateien der Medienverwaltung, die JSON-Schnittstelle der Öffentlichkeit (/api/o/)
// und der Redaktion (/api/r/, nur angemeldet und nach Rolle). Nur Node.js-Bordmittel, keine Fremdbibliotheken.

import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, resolve, extname, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

import { oeffne } from './db.js';
import { erstelleInhalte } from './inhalt.js';
import { erstelleStatistik } from './statistik.js';
import { HttpFehler } from './fehler.js';
import { ROLLEN, COOKIE, SITZUNG_STUNDEN, darf, hash, token, pwHash, pwPruefe, pwRegel, leseCookies, cookieKopf, bremse } from './konto.js';
import { ARTEN, pruefe, MEDIENTYPEN } from '../shared/modell.js';

const HIER = dirname(fileURLToPath(import.meta.url));
const WEB = resolve(HIER, '../web');
const SHARED = resolve(HIER, '../shared');
const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon' };
const MAX_JSON = 1024 * 1024;
const MAX_DATEI = 25 * 1024 * 1024;

export const KOPFZEILEN = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; media-src 'self'; style-src 'self'; script-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

export function erstelleApp(cfg) {
  const db = oeffne(cfg.datenbank);
  const log = cfg.log ?? console;
  const inhalte = erstelleInhalte(db, { dateien: cfg.dateien });
  const statistik = erstelleStatistik(db);
  const fehlversuche = bremse(cfg.maxFehlversuche ?? 10);
  const jetzt = () => new Date().toISOString();

  // Erste Konten aus der Konfiguration (nur, wenn es sie noch nicht gibt)
  for (const k of cfg.konten ?? []) {
    if (!db.prepare('SELECT 1 FROM nutzer WHERE name = ?').get(k.name)) {
      db.prepare('INSERT INTO nutzer (name, anzeige, rolle, pw_hash, erstellt) VALUES (?, ?, ?, ?, ?)').run(k.name, k.anzeige, k.rolle, pwHash(k.passwort), jetzt());
    }
  }
  const befuellt = cfg.inhalt ? inhalte.erstbefuellung(cfg.inhalt, cfg.medien) : { neu: 0 };
  inhalte.baueIndex();
  statistik.raeumeAuf();
  const aufraeumen = setInterval(() => {
    statistik.raeumeAuf();
    db.prepare('DELETE FROM sitzung WHERE ablauf < ?').run(jetzt());
  }, 6 * 3600 * 1000);
  aufraeumen.unref();

  // --- Hilfen -------------------------------------------------------------------------------------------------------

  function json(res, status, daten, kopf = {}) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...KOPFZEILEN, ...kopf });
    res.end(JSON.stringify(daten));
  }

  async function koerper(req, max = MAX_JSON) {
    const teile = [];
    let n = 0;
    for await (const t of req) {
      n += t.length;
      if (n > max) throw new HttpFehler(413, `Anfrage zu groß (höchstens ${Math.round(max / 1048576)} MB)`);
      teile.push(t);
    }
    return Buffer.concat(teile);
  }

  async function jsonKoerper(req) {
    if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) throw new HttpFehler(415, 'Erwartet wird application/json');
    try {
      return JSON.parse((await koerper(req)).toString('utf8') || '{}');
    } catch (e) {
      if (e instanceof HttpFehler) throw e;
      throw new HttpFehler(400, 'JSON nicht lesbar');
    }
  }

  function wer(req) {
    const t = leseCookies(req.headers.cookie)[COOKIE];
    if (!t) return null;
    const n = db.prepare(`SELECT n.id, n.name, n.anzeige, n.rolle, n.gesperrt FROM sitzung s JOIN nutzer n ON n.id = s.nutzer_id
                          WHERE s.token_hash = ? AND s.ablauf > ?`).get(hash(t), jetzt());
    if (!n || n.gesperrt) return null;
    return n;
  }

  function verlange(nutzer, recht) {
    if (!nutzer) throw new HttpFehler(401, 'Bitte anmelden');
    if (!darf(nutzer, recht)) throw new HttpFehler(403, `Ihre Rolle (${ROLLEN[nutzer.rolle].label}) darf das nicht`);
  }

  function protokolliere(nutzer, aktion, ziel = null, details = null) {
    db.prepare('INSERT INTO protokoll (zeit, akteur, rolle, aktion, ziel, details) VALUES (?, ?, ?, ?, ?, ?)')
      .run(jetzt(), nutzer?.name ?? 'unbekannt', nutzer?.rolle ?? '-', aktion, ziel, details === null ? null : JSON.stringify(details));
  }

  // Statische Dateien: aus dem Speicher, mit ETag und gzip
  const cache = new Map();
  function statisch(req, res, wurzel, rel, kopf = {}) {
    const pfad = resolve(wurzel, '.' + rel);
    if (!pfad.startsWith(wurzel + sep) || !existsSync(pfad) || !statSync(pfad).isFile()) return false;
    let e = cache.get(pfad);
    const mtime = statSync(pfad).mtimeMs;
    if (!e || e.mtime !== mtime) {
      const roh = readFileSync(pfad);
      const typ = TYPEN[extname(pfad)] ?? 'application/octet-stream';
      e = { mtime, roh, gz: /^(text|application\/json|image\/svg)/.test(typ) ? gzipSync(roh) : null, typ,
        etag: `"${createHash('sha1').update(roh).digest('base64url').slice(0, 16)}"` };
      cache.set(pfad, e);
    }
    if (req.headers['if-none-match'] === e.etag) {
      res.writeHead(304, { ETag: e.etag, ...KOPFZEILEN });
      res.end();
      return true;
    }
    const gz = e.gz && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
    const lange = extname(pfad) === '.woff2';
    res.writeHead(200, { 'Content-Type': e.typ, ETag: e.etag, 'Cache-Control': lange ? 'public, max-age=31536000, immutable' : 'no-cache',
      ...(gz ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : {}), ...KOPFZEILEN, ...kopf });
    res.end(gz ? e.gz : e.roh);
    return true;
  }

  /** Dateien der Medienverwaltung: unveränderlich (Name enthält die Prüfsumme), mit Range für Audio und Video. */
  function datei(req, res, name, url) {
    if (!/^[a-z0-9-]+(\.[a-z0-9]+)$/.test(name)) throw new HttpFehler(404, 'Datei nicht gefunden');
    const basis = name.replace(/-\d{2,4}\.webp$/, '');
    const zeile = db.prepare('SELECT * FROM datei WHERE name = ? OR name LIKE ?').get(name, `${basis}.%`);
    const pfad = join(cfg.dateien, name);
    if (!zeile || !existsSync(pfad)) throw new HttpFehler(404, 'Datei nicht gefunden');
    const mime = name.endsWith('.webp') ? 'image/webp' : zeile.mime;
    const herunterladen = url.searchParams.get('download') === '1';
    if (herunterladen && !downloadErlaubt(zeile.name)) throw new HttpFehler(403, 'Diese Datei ist nicht zum Herunterladen freigegeben');
    const groesse = statSync(pfad).size;
    const kopf = { 'Content-Type': mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'Accept-Ranges': 'bytes',
      'Content-Disposition': `${herunterladen ? 'attachment' : 'inline'}; filename="${zeile.original.replace(/[^\w.-]/g, '_')}"`, ...KOPFZEILEN };
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
    if (range && (range[1] || range[2])) {
      const start = range[1] ? Number(range[1]) : Math.max(0, groesse - Number(range[2]));
      const ende = range[1] && range[2] ? Math.min(Number(range[2]), groesse - 1) : groesse - 1;
      if (start >= groesse || start > ende) { res.writeHead(416, { 'Content-Range': `bytes */${groesse}`, ...KOPFZEILEN }); res.end(); return; }
      res.writeHead(206, { ...kopf, 'Content-Range': `bytes ${start}-${ende}/${groesse}`, 'Content-Length': ende - start + 1 });
      createReadStream(pfad, { start, end: ende }).pipe(res);
      return;
    }
    res.writeHead(200, { ...kopf, 'Content-Length': groesse });
    if (req.method === 'HEAD') { res.end(); return; }
    createReadStream(pfad).pipe(res);
  }

  /** Restriktive Downloadbereitstellung: global abschaltbar, sonst je Medium (Feld „Herunterladen erlauben“). */
  function downloadErlaubt(dateiname) {
    if ((db.prepare("SELECT wert FROM einstellung WHERE schluessel = 'downloads'").get()?.wert ?? '1') !== '1') return false;
    for (const z of db.prepare("SELECT veroeffentlicht FROM eintrag WHERE art = 'medium' AND veroeffentlicht IS NOT NULL").all()) {
      const m = JSON.parse(z.veroeffentlicht);
      if (m.datei === dateiname && m.download) return true;
    }
    return false;
  }

  const sprache = (url) => (url.searchParams.get('sprache') === 'en' ? 'en' : 'de');

  // --- Routen -------------------------------------------------------------------------------------------------------

  async function route(req, res, url) {
    const p = url.pathname;
    const m = req.method;
    const nutzer = p.startsWith('/api/r/') || url.searchParams.get('vorschau') === '1' ? wer(req) : null;

    // Öffentlich
    if (m === 'GET' && p === '/api/gesundheit') return { ok: true, version: cfg.version };
    if (m === 'GET' && p === '/api/o/struktur') {
      const vorschau = url.searchParams.get('vorschau') === '1' && darf(nutzer, 'lesen');
      return { ...inhalte.struktur(vorschau), downloads: downloadsAn(), vorschau };
    }
    let r;
    if (m === 'GET' && (r = /^\/api\/o\/ausstellung\/([a-z0-9-]+)$/.exec(p))) {
      const vorschau = url.searchParams.get('vorschau') === '1';
      if (vorschau) verlange(nutzer, 'lesen');
      return inhalte.ausstellung(r[1], vorschau);
    }
    if (m === 'GET' && (r = /^\/api\/o\/seite\/([a-z0-9-]+)$/.exec(p))) return inhalte.seite(r[1], url.searchParams.get('vorschau') === '1' && darf(nutzer, 'lesen'));
    if (m === 'GET' && p === '/api/o/suche') {
      return inhalte.suche({ q: url.searchParams.get('q') ?? '', sprache: sprache(url), kategorie: url.searchParams.get('kategorie') ?? '',
        schwerpunkt: url.searchParams.get('schwerpunkt') ?? '', schlagwort: url.searchParams.get('schlagwort') ?? '',
        sortierung: url.searchParams.get('sortierung') || 'relevanz' });
    }
    if (m === 'POST' && p === '/api/o/zaehle') {
      // sendBeacon schickt text/plain; mehrere Ereignisse in einer Anfrage, höchstens 20
      let liste;
      try { liste = JSON.parse((await koerper(req, 8192)).toString('utf8')); } catch { throw new HttpFehler(400, 'nicht lesbar'); }
      if (!Array.isArray(liste)) liste = [liste];
      let n = 0;
      for (const e of liste.slice(0, 20)) if (e && statistik.zaehle(String(e.art), String(e.ziel ?? ''), String(e.wert ?? '-'))) n++;
      return { gezaehlt: n };
    }
    if (m === 'GET' && p === '/api/o/statistik-hinweis') return statistik.konfiguration();
    if (m === 'GET' && (r = /^\/api\/o\/untertitel\/([a-z0-9-]+)\/(de|en)\.vtt$/.exec(p))) {
      const md = inhalte.medium(r[1], false);
      const vtt = md?.untertitel?.[r[2]];
      if (!vtt) throw new HttpFehler(404, 'Keine Untertitel');
      return mitText(vtt.startsWith('WEBVTT') ? vtt : `WEBVTT\n\n${vtt}`, 'text/vtt; charset=utf-8');
    }

    // Redaktion: Anmeldung
    if (m === 'POST' && p === '/api/r/anmelden') {
      const absender = req.socket.remoteAddress ?? '-';
      if (!fehlversuche.erlaubt(absender)) throw new HttpFehler(429, 'Zu viele Fehlversuche. Bitte in einer Viertelstunde erneut versuchen.');
      const { name, passwort } = await jsonKoerper(req);
      const n = db.prepare('SELECT * FROM nutzer WHERE name = ?').get(String(name ?? '').trim().toLowerCase());
      if (!n || n.gesperrt || !pwPruefe(passwort, n.pw_hash)) {
        fehlversuche.fehlschlag(absender);
        protokolliere({ name: String(name ?? '').slice(0, 40), rolle: '-' }, 'Anmeldung fehlgeschlagen');
        throw new HttpFehler(401, 'Name oder Passwort stimmt nicht');
      }
      const t = token();
      db.prepare('INSERT INTO sitzung (token_hash, nutzer_id, ablauf) VALUES (?, ?, ?)').run(hash(t), n.id, new Date(Date.now() + SITZUNG_STUNDEN * 3600000).toISOString());
      db.prepare('UPDATE nutzer SET zuletzt = ? WHERE id = ?').run(jetzt(), n.id);
      protokolliere(n, 'angemeldet');
      return mitKopf({ name: n.name, anzeige: n.anzeige, rolle: n.rolle, rechte: ROLLEN[n.rolle].rechte }, { 'Set-Cookie': cookieKopf(t, SITZUNG_STUNDEN * 3600, cfg.sichereCookies) });
    }
    if (m === 'POST' && p === '/api/r/abmelden') {
      const t = leseCookies(req.headers.cookie)[COOKIE];
      if (t) db.prepare('DELETE FROM sitzung WHERE token_hash = ?').run(hash(t));
      if (nutzer) protokolliere(nutzer, 'abgemeldet');
      return mitKopf({ ok: true }, { 'Set-Cookie': cookieKopf('', 0, cfg.sichereCookies) });
    }
    if (m === 'GET' && p === '/api/r/ich') {
      if (!nutzer) throw new HttpFehler(401, 'Bitte anmelden');
      return { name: nutzer.name, anzeige: nutzer.anzeige, rolle: nutzer.rolle, rechte: ROLLEN[nutzer.rolle].rechte, rollen: ROLLEN };
    }

    // Ab hier nur angemeldet; schreibende Anfragen brauchen JSON oder die Kopfzeile X-Dateiname (Schutz gegen
    // fremde Formulare, zusätzlich zum SameSite-Cookie)
    if (p.startsWith('/api/r/')) {
      if (!nutzer) throw new HttpFehler(401, 'Bitte anmelden');
      return redaktion(req, url, nutzer);
    }
    return undefined;
  }

  function downloadsAn() {
    return (db.prepare("SELECT wert FROM einstellung WHERE schluessel = 'downloads'").get()?.wert ?? '1') === '1';
  }

  async function redaktion(req, url, nutzer) {
    const p = url.pathname;
    const m = req.method;
    let r;
    if (m === 'GET' && (r = /^\/api\/r\/eintraege\/([a-z]+)$/.exec(p))) { verlange(nutzer, 'lesen'); return inhalte.liste(r[1]); }
    if ((r = /^\/api\/r\/eintrag\/([a-z]+)\/([a-z0-9-]+)(?:\/(veroeffentlichen|zurueckziehen|wiederherstellen|version\/(\d+)))?$/.exec(p))) {
      const [, art, slug, aktion, nr] = r;
      if (m === 'GET' && !aktion) { verlange(nutzer, 'lesen'); return inhalte.hole(art, slug); }
      if (m === 'GET' && nr) { verlange(nutzer, 'lesen'); return inhalte.version(art, slug, Number(nr)); }
      if (m === 'PUT' && !aktion) {
        verlange(nutzer, 'bearbeiten');
        const { doc, notiz } = await jsonKoerper(req);
        const neu = !inhalte.gibt(art, slug);
        const v = inhalte.speichere(art, slug, doc, nutzer.name, typeof notiz === 'string' ? notiz.slice(0, 200) : null);
        protokolliere(nutzer, neu ? 'angelegt' : 'gespeichert', `${art}/${slug}`, { version: v.version });
        return inhalte.hole(art, slug);
      }
      if (m === 'POST' && aktion === 'veroeffentlichen') {
        verlange(nutzer, 'veroeffentlichen');
        const e = inhalte.veroeffentliche(art, slug, nutzer.name);
        protokolliere(nutzer, 'veröffentlicht', `${art}/${slug}`, { version: e.version });
        return e;
      }
      if (m === 'POST' && aktion === 'zurueckziehen') {
        verlange(nutzer, 'veroeffentlichen');
        const e = inhalte.zurueckziehen(art, slug, nutzer.name);
        protokolliere(nutzer, 'zurückgezogen', `${art}/${slug}`);
        return e;
      }
      if (m === 'POST' && aktion === 'wiederherstellen') {
        verlange(nutzer, 'wiederherstellen');
        const { nr: v } = await jsonKoerper(req);
        const e = inhalte.wiederherstellen(art, slug, Number(v), nutzer.name);
        protokolliere(nutzer, 'Version wiederhergestellt', `${art}/${slug}`, { aus: Number(v), neu: e.version });
        return e;
      }
      if (m === 'DELETE' && !aktion) {
        verlange(nutzer, 'loeschen');
        inhalte.loesche(art, slug);
        protokolliere(nutzer, 'gelöscht', `${art}/${slug}`);
        return { ok: true };
      }
    }
    if (m === 'POST' && (r = /^\/api\/r\/pruefe\/([a-z]+)$/.exec(p))) {
      verlange(nutzer, 'lesen');
      if (!ARTEN[r[1]]) throw new HttpFehler(404, 'Unbekannte Art');
      const { doc } = await jsonKoerper(req);
      return { fehler: pruefe(r[1], doc, inhalte.gibt) };
    }
    if (m === 'POST' && p === '/api/r/datei') {
      verlange(nutzer, 'medien');
      const name = decodeURIComponent(String(req.headers['x-dateiname'] ?? ''));
      const mime = String(req.headers['content-type'] ?? '').split(';')[0].trim();
      if (!name) throw new HttpFehler(400, 'Dateiname fehlt (Kopfzeile X-Dateiname)');
      if (!MEDIENTYPEN[mime]) throw new HttpFehler(415, 'Dieses Dateiformat wird nicht unterstützt (Bilder: JPEG, PNG, WebP; Audio: OGG, MP3, WAV; Video: WebM, MP4; PDF)');
      const info = inhalte.legeDateiAb(await koerper(req, MAX_DATEI), name, mime);
      protokolliere(nutzer, 'Datei hochgeladen', info.name, { bytes: info.bytes });
      return info;
    }
    if (m === 'GET' && p === '/api/r/statistik') {
      verlange(nutzer, 'statistik');
      return statistik.auswertung(Math.min(400, Math.max(1, Number(url.searchParams.get('tage') ?? 30))));
    }
    if (p === '/api/r/einstellungen') {
      if (m === 'GET') { verlange(nutzer, 'statistik'); return { ...statistik.konfiguration(), downloads: downloadsAn() }; }
      if (m === 'PUT') {
        verlange(nutzer, 'einstellungen');
        const d = await jsonKoerper(req);
        const setze = db.prepare('INSERT INTO einstellung (schluessel, wert) VALUES (?, ?) ON CONFLICT (schluessel) DO UPDATE SET wert = excluded.wert');
        for (const z of d.zaehlungen ?? []) if (statistik.konfiguration().zaehlungen.some((x) => x.art === z.art)) setze.run(`statistik.${z.art}`, z.an ? '1' : '0');
        if (d.aufbewahrungTage !== undefined) {
          const t = Number(d.aufbewahrungTage);
          if (!Number.isInteger(t) || t < 1 || t > 3650) throw new HttpFehler(422, 'Aufbewahrung: 1 bis 3650 Tage');
          setze.run('statistik.aufbewahrung_tage', String(t));
        }
        if (d.downloads !== undefined) setze.run('downloads', d.downloads ? '1' : '0');
        protokolliere(nutzer, 'Einstellungen geändert', null, d);
        return { ...statistik.konfiguration(), downloads: downloadsAn() };
      }
    }
    if (p === '/api/r/nutzer') {
      verlange(nutzer, 'nutzer');
      if (m === 'GET') return db.prepare('SELECT id, name, anzeige, rolle, gesperrt, erstellt, zuletzt FROM nutzer ORDER BY name').all();
      if (m === 'POST') {
        const d = await jsonKoerper(req);
        const name = String(d.name ?? '').trim().toLowerCase();
        if (!/^[a-z0-9._-]{3,40}$/.test(name)) throw new HttpFehler(422, 'Name: 3 bis 40 Zeichen, Kleinbuchstaben, Ziffern, Punkt, Bindestrich');
        if (!ROLLEN[d.rolle]) throw new HttpFehler(422, 'Bitte eine Rolle wählen');
        const regel = pwRegel(d.passwort);
        if (regel) throw new HttpFehler(422, regel);
        if (db.prepare('SELECT 1 FROM nutzer WHERE name = ?').get(name)) throw new HttpFehler(409, 'Diesen Namen gibt es schon');
        db.prepare('INSERT INTO nutzer (name, anzeige, rolle, pw_hash, erstellt) VALUES (?, ?, ?, ?, ?)').run(name, String(d.anzeige || name).slice(0, 80), d.rolle, pwHash(d.passwort), jetzt());
        protokolliere(nutzer, 'Konto angelegt', name, { rolle: d.rolle });
        return db.prepare('SELECT id, name, anzeige, rolle, gesperrt, erstellt, zuletzt FROM nutzer WHERE name = ?').get(name);
      }
    }
    if ((r = /^\/api\/r\/nutzer\/(\d+)$/.exec(p)) && m === 'PATCH') {
      verlange(nutzer, 'nutzer');
      const d = await jsonKoerper(req);
      const ziel = db.prepare('SELECT * FROM nutzer WHERE id = ?').get(Number(r[1]));
      if (!ziel) throw new HttpFehler(404, 'Konto nicht gefunden');
      if (ziel.id === nutzer.id && (d.gesperrt || (d.rolle && d.rolle !== 'admin'))) throw new HttpFehler(409, 'Das eigene Konto kann man nicht sperren oder herabstufen');
      if (d.rolle !== undefined) { if (!ROLLEN[d.rolle]) throw new HttpFehler(422, 'Unbekannte Rolle'); db.prepare('UPDATE nutzer SET rolle = ? WHERE id = ?').run(d.rolle, ziel.id); }
      if (d.gesperrt !== undefined) {
        db.prepare('UPDATE nutzer SET gesperrt = ? WHERE id = ?').run(d.gesperrt ? 1 : 0, ziel.id);
        if (d.gesperrt) db.prepare('DELETE FROM sitzung WHERE nutzer_id = ?').run(ziel.id);
      }
      if (d.passwort !== undefined) {
        const regel = pwRegel(d.passwort);
        if (regel) throw new HttpFehler(422, regel);
        db.prepare('UPDATE nutzer SET pw_hash = ? WHERE id = ?').run(pwHash(d.passwort), ziel.id);
      }
      protokolliere(nutzer, 'Konto geändert', ziel.name, { rolle: d.rolle, gesperrt: d.gesperrt, passwort: d.passwort !== undefined ? 'neu gesetzt' : undefined });
      return db.prepare('SELECT id, name, anzeige, rolle, gesperrt, erstellt, zuletzt FROM nutzer WHERE id = ?').get(ziel.id);
    }
    if (m === 'GET' && p === '/api/r/protokoll') {
      verlange(nutzer, 'protokoll');
      return db.prepare('SELECT * FROM protokoll ORDER BY id DESC LIMIT 200').all();
    }
    throw new HttpFehler(404, 'Unbekannte Adresse');
  }

  class MitKopf { constructor(daten, kopf) { this.daten = daten; this.kopf = kopf; } }
  const mitKopf = (d, k) => new MitKopf(d, k);
  class MitText { constructor(text, typ) { this.text = text; this.typ = typ; } }
  const mitText = (t, typ) => new MitText(t, typ);

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    try {
      if (url.pathname.startsWith('/api/')) {
        const erg = await route(req, res, url);
        if (erg === undefined) throw new HttpFehler(404, 'Unbekannte Adresse');
        if (erg instanceof MitKopf) return json(res, 200, erg.daten, erg.kopf);
        if (erg instanceof MitText) { res.writeHead(200, { 'Content-Type': erg.typ, 'Cache-Control': 'no-cache', ...KOPFZEILEN }); return void res.end(erg.text); }
        return json(res, 200, erg);
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpFehler(405, 'Nicht erlaubt');
      let r;
      if ((r = /^\/dateien\/([^/]+)$/.exec(url.pathname))) return datei(req, res, r[1], url);
      if (url.pathname === '/') { res.writeHead(302, { Location: '/de/', ...KOPFZEILEN }); res.end(); return; }
      if (/^\/(de|en)(\/.*)?$/.test(url.pathname)) return void statisch(req, res, WEB, '/index.html');
      if (/^\/redaktion(\/.*)?$/.test(url.pathname)) return void statisch(req, res, WEB, '/redaktion.html', { 'X-Robots-Tag': 'noindex' });
      if (url.pathname.startsWith('/shared/') && statisch(req, res, SHARED, url.pathname.slice('/shared'.length))) return;
      if (statisch(req, res, WEB, url.pathname)) return;
      throw new HttpFehler(404, 'Seite nicht gefunden');
    } catch (e) {
      if (e instanceof HttpFehler) return json(res, e.status, { fehler: e.message, ...(e.daten ?? {}) });
      log.error?.(e);
      return json(res, 500, { fehler: 'Interner Fehler' });
    }
  });

  return { server, db, inhalte, statistik, befuellt, schliesse: () => new Promise((ok) => { clearInterval(aufraeumen); server.close(() => { db.close(); ok(); }); }) };
}
