// Inhalte: speichern (jede Speicherung eine Version), veröffentlichen, zurückziehen, wiederherstellen, löschen; die
// öffentliche Sicht mit aufgelösten Verweisen; Suche mit Filtern und Sortierung; Dateien der Medienverwaltung.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { ARTEN, pruefe, verweise, slugAus, MEDIENTYPEN } from '../shared/modell.js';
import { transaktion } from './db.js';
import { HttpFehler } from './fehler.js';

const jetzt = () => new Date().toISOString();
const aktiv = (doc) => doc && doc.aktiv !== false;
const ENDUNG = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'audio/ogg': '.ogg', 'audio/mpeg': '.mp3',
  'audio/wav': '.wav', 'audio/x-wav': '.wav', 'video/webm': '.webm', 'video/mp4': '.mp4', 'application/pdf': '.pdf', 'text/vtt': '.vtt' };
export const MIME_AUS_ENDUNG = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.ogg': 'audio/ogg',
  '.oga': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.webm': 'video/webm', '.mp4': 'video/mp4', '.pdf': 'application/pdf', '.vtt': 'text/vtt' };

export function erstelleInhalte(db, { dateien }) {
  mkdirSync(dateien, { recursive: true });
  const st = {
    hole: db.prepare('SELECT * FROM eintrag WHERE art = ? AND slug = ?'),
    alle: db.prepare('SELECT * FROM eintrag WHERE art = ? ORDER BY slug'),
    gibt: db.prepare('SELECT 1 FROM eintrag WHERE art = ? AND slug = ?'),
    neu: db.prepare(`INSERT INTO eintrag (art, slug, entwurf, version, erstellt, geaendert, geaendert_von) VALUES (?, ?, ?, 1, ?, ?, ?)`),
    aendere: db.prepare('UPDATE eintrag SET entwurf = ?, version = ?, geaendert = ?, geaendert_von = ? WHERE art = ? AND slug = ?'),
    version: db.prepare('INSERT INTO version (art, slug, nr, json, aktion, autor, zeit, notiz) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'),
    versionen: db.prepare('SELECT nr, aktion, autor, zeit, notiz FROM version WHERE art = ? AND slug = ? ORDER BY nr DESC'),
    eineVersion: db.prepare('SELECT * FROM version WHERE art = ? AND slug = ? AND nr = ?'),
    oeffentlich: db.prepare('UPDATE eintrag SET veroeffentlicht = ?, veroeffentlicht_version = ?, veroeffentlicht_am = ? WHERE art = ? AND slug = ?'),
    loesche: db.prepare('DELETE FROM eintrag WHERE art = ? AND slug = ?'),
    datei: db.prepare('SELECT * FROM datei WHERE name = ?'),
    neueDatei: db.prepare('INSERT OR IGNORE INTO datei (name, original, mime, bytes, breite, hoehe, varianten, erstellt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'),
  };

  const gibt = (art, slug) => Boolean(st.gibt.get(art, slug));
  const doc = (zeile, feld = 'entwurf') => (zeile?.[feld] ? JSON.parse(zeile[feld]) : null);

  // --- Redaktion ----------------------------------------------------------------------------------------------------

  function status(z) {
    if (!z.veroeffentlicht) return 'entwurf';
    return z.veroeffentlicht_version === z.version ? 'veroeffentlicht' : 'geaendert';
  }

  function liste(art) {
    pruefeArt(art);
    return st.alle.all(art).map((z) => {
      const d = doc(z);
      return { slug: z.slug, titel: d.titel?.de ?? d.titel ?? z.slug, typ: d.typ ?? null, status: status(z), version: z.version,
        geaendert: z.geaendert, geaendert_von: z.geaendert_von, aktiv: aktiv(d), sortierung: d.sortierung ?? null,
        eltern: d.kategorie ?? d.schwerpunkt ?? null, datei: art === 'medium' ? dateiInfo(d.datei) : undefined };
    });
  }

  function hole(art, slug) {
    pruefeArt(art);
    const z = st.hole.get(art, slug);
    if (!z) throw new HttpFehler(404, `${ARTEN[art].label} „${slug}“ gibt es nicht`);
    return { art, slug, entwurf: doc(z), veroeffentlicht: doc(z, 'veroeffentlicht'), status: status(z), version: z.version,
      veroeffentlicht_version: z.veroeffentlicht_version, geaendert: z.geaendert, geaendert_von: z.geaendert_von,
      versionen: st.versionen.all(art, slug), verwendetIn: verwendetIn(art, slug) };
  }

  function verwendetIn(art, slug) {
    const out = [];
    for (const a of Object.keys(ARTEN)) {
      for (const z of st.alle.all(a)) {
        const d = doc(z);
        if (verweise(a, d).some((v) => v.art === art && v.slug === slug)) out.push({ art: a, slug: z.slug, titel: d.titel?.de ?? d.titel ?? z.slug });
      }
    }
    return out;
  }

  /** Speichert einen Stand als neue Version (legt den Eintrag an, wenn es ihn noch nicht gibt). */
  function speichere(art, slug, neu, wer, notiz = null, aktion = 'gespeichert') {
    pruefeArt(art);
    if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(slug)) throw new HttpFehler(400, 'Kennung: nur Kleinbuchstaben, Ziffern und Bindestrich');
    if (art === 'medium') {
      if (!st.datei.get(neu?.datei)) throw new HttpFehler(422, 'Die Datei fehlt', { fehler: [{ pfad: 'datei', meldung: 'Bitte eine Datei hochladen' }] });
      neu = { ...neu, typ: dateiInfo(neu.datei).typ }; // die Art eines Mediums folgt immer aus der Datei
    }
    const fehler = pruefe(art, neu, gibt);
    if (fehler.length) throw new HttpFehler(422, 'Bitte die markierten Felder prüfen', { fehler });
    return transaktion(db, () => {
      const z = st.hole.get(art, slug);
      const json = JSON.stringify(neu);
      const nr = z ? z.version + 1 : 1;
      if (z) st.aendere.run(json, nr, jetzt(), wer, art, slug);
      else st.neu.run(art, slug, json, jetzt(), jetzt(), wer);
      st.version.run(art, slug, nr, json, aktion, wer, jetzt(), notiz);
      return { slug, version: nr };
    });
  }

  function veroeffentliche(art, slug, wer) {
    const e = hole(art, slug);
    const fehler = pruefe(art, e.entwurf, gibt);
    if (fehler.length) throw new HttpFehler(422, 'Vor dem Veröffentlichen bitte die markierten Felder prüfen', { fehler });
    // Was öffentlich auf etwas verweist, darf nicht auf einen nie veröffentlichten Eintrag zeigen
    const offen = verweise(art, e.entwurf).filter((v) => !st.hole.get(v.art, v.slug)?.veroeffentlicht);
    if (offen.length) throw new HttpFehler(422, `Zuerst veröffentlichen: ${offen.map((v) => `${ARTEN[v.art].label} „${v.slug}“`).join(', ')}`, { offen });
    transaktion(db, () => {
      st.oeffentlich.run(JSON.stringify(e.entwurf), e.version, jetzt(), art, slug);
      st.version.run(art, slug, e.version + 1, JSON.stringify(e.entwurf), 'veroeffentlicht', wer, jetzt(), null);
      db.prepare('UPDATE eintrag SET version = ?, veroeffentlicht_version = ? WHERE art = ? AND slug = ?').run(e.version + 1, e.version + 1, art, slug);
    });
    baueIndex();
    return hole(art, slug);
  }

  function zurueckziehen(art, slug, wer) {
    const e = hole(art, slug);
    if (!e.veroeffentlicht) throw new HttpFehler(409, 'Der Eintrag ist nicht veröffentlicht');
    const nutzer = verwendetIn(art, slug).filter((v) => st.hole.get(v.art, v.slug)?.veroeffentlicht);
    if (nutzer.length) throw new HttpFehler(409, `Wird noch öffentlich verwendet in: ${nutzer.map((v) => v.titel).join(', ')}`, { verwendetIn: nutzer });
    transaktion(db, () => {
      st.oeffentlich.run(null, null, null, art, slug);
      st.version.run(art, slug, e.version + 1, JSON.stringify(e.entwurf), 'zurueckgezogen', wer, jetzt(), null);
      db.prepare('UPDATE eintrag SET version = ? WHERE art = ? AND slug = ?').run(e.version + 1, art, slug);
    });
    baueIndex();
    return hole(art, slug);
  }

  function version(art, slug, nr) {
    const v = st.eineVersion.get(art, slug, nr);
    if (!v) throw new HttpFehler(404, `Version ${nr} gibt es nicht`);
    return { ...v, json: JSON.parse(v.json) };
  }

  /** Eine frühere Version wird zum neuen Entwurf (die Historie bleibt vollständig). */
  function wiederherstellen(art, slug, nr, wer) {
    const v = version(art, slug, nr);
    speichere(art, slug, v.json, wer, `aus Version ${nr}`, 'wiederhergestellt');
    return hole(art, slug);
  }

  function loesche(art, slug) {
    hole(art, slug);
    const nutzer = verwendetIn(art, slug);
    if (nutzer.length) throw new HttpFehler(409, `Wird noch verwendet in: ${nutzer.map((v) => v.titel).join(', ')}`, { verwendetIn: nutzer });
    st.loesche.run(art, slug);
    baueIndex();
  }

  function pruefeArt(art) {
    if (!ARTEN[art]) throw new HttpFehler(404, `Unbekannte Art „${art}“`);
  }

  // --- Dateien ------------------------------------------------------------------------------------------------------

  function legeDateiAb(puffer, original, mime, extra = {}) {
    if (!ENDUNG[mime]) throw new HttpFehler(415, 'Dieses Dateiformat wird nicht unterstützt (Bilder: JPEG, PNG, WebP; Audio: OGG, MP3, WAV; Video: WebM, MP4; PDF)');
    const name = `${slugAus(basename(original, extname(original))).slice(0, 40)}-${createHash('sha256').update(puffer).digest('hex').slice(0, 12)}${ENDUNG[mime]}`;
    const masse = mime.startsWith('image/') ? bildmasse(puffer) : null;
    if (mime.startsWith('image/') && !masse) throw new HttpFehler(415, 'Das Bild ist nicht lesbar');
    if (!existsSync(join(dateien, name))) writeFileSync(join(dateien, name), puffer);
    st.neueDatei.run(name, original, mime, puffer.length, masse?.breite ?? extra.breite ?? null, masse?.hoehe ?? extra.hoehe ?? null,
      extra.varianten ? JSON.stringify(extra.varianten) : null, jetzt());
    return dateiInfo(name);
  }

  function dateiInfo(name) {
    const d = name ? st.datei.get(name) : null;
    if (!d) return null;
    return { name: d.name, original: d.original, mime: d.mime, typ: MEDIENTYPEN[d.mime] ?? 'datei', bytes: d.bytes,
      breite: d.breite, hoehe: d.hoehe, varianten: d.varianten ? JSON.parse(d.varianten) : null };
  }

  // --- Öffentliche Sicht -----------------------------------------------------------------------------------------------

  /** Lädt einen Eintrag für die Öffentlichkeit oder (Vorschau) den Entwurf. */
  function sicht(art, slug, vorschau) {
    const z = st.hole.get(art, slug);
    if (!z) return null;
    const d = vorschau ? doc(z) : doc(z, 'veroeffentlicht');
    return d ? { slug, ...d } : null;
  }

  const alleSichtbar = (art, vorschau) => st.alle.all(art).map((z) => sicht(art, z.slug, vorschau)).filter((d) => d && (vorschau || aktiv(d)));
  const sortiert = (liste) => liste.sort((a, b) => (a.sortierung ?? 999) - (b.sortierung ?? 999) || a.slug.localeCompare(b.slug));

  function medium(slug, vorschau) {
    const m = slug ? sicht('medium', slug, vorschau) : null;
    if (!m) return null;
    const { download, ...rest } = m;
    return { ...rest, download: Boolean(download), datei: dateiInfo(m.datei) };
  }

  function kurzfassung(a, vorschau) {
    const pub = sicht('publikation', a.publikation, vorschau);
    return { slug: a.slug, titel: a.titel, untertitel: a.untertitel, schwerpunkt: a.schwerpunkt, schlagwoerter: a.schlagwoerter,
      bild: medium(a.medien?.[0], vorschau), datum: pub?.datum ?? null, interaktionen: (a.interaktionen ?? []).length,
      infografik: Boolean(a.infografik) };
  }

  /** Navigation und Startseite: Kategorien → Schwerpunkte → Ausstellungen (nur aktive und veröffentlichte). */
  function struktur(vorschau = false) {
    const kategorien = sortiert(alleSichtbar('kategorie', vorschau));
    const schwerpunkte = sortiert(alleSichtbar('schwerpunkt', vorschau));
    const ausstellungen = sortiert(alleSichtbar('ausstellung', vorschau));
    const seiten = sortiert(alleSichtbar('seite', vorschau)).map((s) => ({ slug: s.slug, titel: s.titel, fusszeile: Boolean(s.fusszeile) }));
    return {
      kategorien: kategorien.map((k) => ({ slug: k.slug, titel: k.titel, beschreibung: k.beschreibung, bild: medium(k.bild, vorschau),
        schwerpunkte: schwerpunkte.filter((s) => s.kategorie === k.slug).map((s) => ({ slug: s.slug, titel: s.titel, kurz: s.kurz,
          ausstellungen: ausstellungen.filter((a) => a.schwerpunkt === s.slug).map((a) => kurzfassung(a, vorschau)) })) })),
      seiten,
    };
  }

  function ausstellung(slug, vorschau = false) {
    const a = sicht('ausstellung', slug, vorschau);
    if (!a || (!vorschau && !aktiv(a))) throw new HttpFehler(404, 'Diese Ausstellung gibt es nicht (mehr)');
    const sp = sicht('schwerpunkt', a.schwerpunkt, vorschau);
    const kat = sp ? sicht('kategorie', sp.kategorie, vorschau) : null;
    if (!vorschau && (!aktiv(sp) || !aktiv(kat))) throw new HttpFehler(404, 'Diese Ausstellung gibt es nicht (mehr)');
    const pub = sicht('publikation', a.publikation, vorschau);
    const ig = a.infografik ? sicht('infografik', a.infografik, vorschau) : null;
    return {
      ...a,
      vorschau,
      schwerpunkt: sp && { slug: sp.slug, titel: sp.titel, kurz: sp.kurz },
      kategorie: kat && { slug: kat.slug, titel: kat.titel },
      publikation: pub && { ...pub, pdf: medium(pub.pdf, vorschau), medien: (pub.medien ?? []).map((m) => medium(m, vorschau)).filter(Boolean) },
      medien: (a.medien ?? []).map((m) => medium(m, vorschau)).filter(Boolean),
      infografik: ig && { ...ig, medium: medium(ig.medium, vorschau), quelle: quellenText(ig.quelle, vorschau) },
      interaktionen: (a.interaktionen ?? []).map((s) => sicht('interaktion', s, vorschau)).filter(Boolean)
        .map((i) => ({ ...i, medium: i.medium ? medium(i.medium, vorschau) : undefined })),
      verwandt: (a.verwandt ?? []).map((s) => sicht('ausstellung', s, vorschau)).filter((x) => x && aktiv(x)).map((x) => kurzfassung(x, vorschau)),
    };
  }

  /** Verweist die Quelle einer Infografik auf eine Publikation, wird daraus ein kurzes Zitat. */
  function quellenText(q, vorschau) {
    const p = typeof q === 'string' && /^[a-z0-9-]+$/.test(q) ? sicht('publikation', q, vorschau) : null;
    if (!p) return q;
    const a = p.autoren ?? [];
    return `${a[0] ?? ''}${a.length > 2 ? ' et al.' : a.length === 2 ? ` & ${a[1]}` : ''} (${String(p.datum).slice(0, 4)}): ${p.titel}${p.zeitschrift ? `. ${p.zeitschrift}` : ''}`;
  }

  function seite(slug, vorschau = false) {
    const s = sicht('seite', slug, vorschau);
    if (!s || (!vorschau && !aktiv(s))) throw new HttpFehler(404, 'Diese Seite gibt es nicht');
    return s;
  }

  // --- Suche ------------------------------------------------------------------------------------------------------------

  /** Baut den Suchindex aus allen öffentlich sichtbaren Ausstellungen neu (je Sprache eine Zeile). */
  function baueIndex() {
    const s = struktur(false);
    transaktion(db, () => {
      db.exec('DELETE FROM suchindex');
      const neu = db.prepare('INSERT INTO suchindex (slug, sprache, titel, schlagwoerter, text) VALUES (?, ?, ?, ?, ?)');
      for (const k of s.kategorien) for (const sp of k.schwerpunkte) for (const t of sp.ausstellungen) {
        const a = sicht('ausstellung', t.slug, false);
        const pub = sicht('publikation', a.publikation, false);
        for (const sp2 of ['de', 'en']) {
          const w = (f) => (f?.[sp2] ?? f?.de ?? '');
          const zeilen = (f) => (f?.[sp2] ?? f?.de ?? []).join(' ');
          neu.run(a.slug, sp2, `${w(a.titel)} ${w(a.untertitel)}`, `${zeilen(a.schlagwoerter)} ${zeilen(pub?.schlagwoerter)} ${w(sp.titel)} ${w(k.titel)}`,
            [w(a.einleitung), zeilen(a.kernaussagen), w(a.bedeutung), pub?.titel, (pub?.autoren ?? []).join(' '), w(pub?.kurzbeschreibung)].join(' '));
        }
      }
    });
  }

  /** Volltextsuche mit Filtern und Sortierung; liefert Treffer und Trefferzahlen je Filterwert. */
  function suche({ q = '', sprache = 'de', kategorie = '', schwerpunkt = '', schlagwort = '', sortierung = 'relevanz' } = {}) {
    const s = struktur(false);
    const alle = [];
    for (const k of s.kategorien) for (const sp of k.schwerpunkte) for (const t of sp.ausstellungen) alle.push({ ...t, kategorie: k.slug });
    let rang = null;
    const woerter = String(q).normalize('NFC').match(/[\p{L}\p{N}]+/gu) ?? [];
    if (woerter.length) {
      const ausdruck = woerter.slice(0, 8).map((w) => `"${w.replace(/"/g, '')}"*`).join(' AND ');
      rang = new Map(db.prepare('SELECT slug, bm25(suchindex, 0, 0, 10, 4, 1) AS r FROM suchindex WHERE suchindex MATCH ? AND sprache = ? ORDER BY r')
        .all(ausdruck, sprache).map((z) => [z.slug, z.r]));
    }
    const passtText = (a) => !rang || rang.has(a.slug);
    const passtSw = (a) => !schlagwort || (a.schlagwoerter?.[sprache] ?? a.schlagwoerter?.de ?? []).some((w) => w.toLowerCase() === schlagwort.toLowerCase());
    const basis = alle.filter((a) => passtText(a) && passtSw(a));
    const treffer = basis.filter((a) => (!kategorie || a.kategorie === kategorie) && (!schwerpunkt || a.schwerpunkt === schwerpunkt));
    const titel = (a) => a.titel?.[sprache] || a.titel?.de || '';
    const ordnung = {
      relevanz: (a, b) => (rang ? rang.get(a.slug) - rang.get(b.slug) : 0),
      aktualitaet: (a, b) => String(b.datum ?? '').localeCompare(String(a.datum ?? '')),
      titel: (a, b) => titel(a).localeCompare(titel(b), sprache),
    }[sortierung];
    if (!ordnung) throw new HttpFehler(400, 'Sortierung: relevanz, aktualitaet oder titel');
    treffer.sort(ordnung);
    const zaehle = (liste, feld) => Object.fromEntries([...new Set(alle.map((a) => a[feld]))].map((w) => [w, liste.filter((a) => a[feld] === w).length]));
    return {
      treffer,
      anzahl: treffer.length,
      facetten: {
        kategorie: zaehle(basis.filter((a) => !schwerpunkt || a.schwerpunkt === schwerpunkt), 'kategorie'),
        schwerpunkt: zaehle(basis.filter((a) => !kategorie || a.kategorie === kategorie), 'schwerpunkt'),
      },
      schlagwoerter: [...new Set(alle.flatMap((a) => a.schlagwoerter?.[sprache] ?? a.schlagwoerter?.de ?? []))].sort((a, b) => a.localeCompare(b, sprache)),
    };
  }

  // --- Erstbefüllung ------------------------------------------------------------------------------------------------

  /**
   * Übernimmt inhalte/inhalt.json in eine leere Datenbank: alle Einträge als Version 1, veröffentlicht. Medien kommen
   * aus inhalte/medien/ (aufbereitet von tools/medien.sh; varianten.json nennt Größen und WebP-Fassungen).
   */
  function erstbefuellung(pfad, medienDir, wer = 'Erstbefüllung') {
    if (db.prepare('SELECT count(*) AS n FROM eintrag').get().n > 0) return { neu: 0 };
    if (!existsSync(pfad)) return { neu: 0 };
    const quelle = JSON.parse(readFileSync(pfad, 'utf8'));
    const varianten = existsSync(join(medienDir, 'varianten.json')) ? JSON.parse(readFileSync(join(medienDir, 'varianten.json'), 'utf8')) : {};
    const reihen = [['medium', quelle.medien], ['publikation', quelle.publikationen], ['kategorie', quelle.kategorien],
      ['schwerpunkt', quelle.schwerpunkte], ['infografik', quelle.infografiken], ['interaktion', quelle.interaktionen],
      ['ausstellung', quelle.ausstellungen], ['seite', quelle.seiten]];
    let n = 0;
    const offenVerwandt = [];
    for (const [art, liste] of reihen) {
      for (const [i, roh] of (liste ?? []).entries()) {
        const { slug, ...d } = roh;
        if (art === 'medium') {
          const v = varianten[d.datei] ?? {};
          const datei = join(medienDir, v.datei ?? d.datei);
          const mime = MIME_AUS_ENDUNG[extname(datei).toLowerCase()];
          const info = legeDateiAb(readFileSync(datei), d.datei, mime, { breite: v.breite, hoehe: v.hoehe });
          if (v.varianten) {
            const vv = {};
            for (const [w, f] of Object.entries(v.varianten)) {
              const ziel = `${info.name.replace(/\.[a-z0-9]+$/, '')}-${w}.webp`;
              copyFileSync(join(medienDir, f), join(dateien, ziel));
              vv[w] = ziel;
            }
            db.prepare('UPDATE datei SET varianten = ? WHERE name = ?').run(JSON.stringify(vv), info.name);
          }
          d.datei = info.name;
          for (const s of ['de', 'en']) {
            const vtt = d.untertitel?.[s];
            if (vtt && vtt.endsWith('.vtt')) d.untertitel[s] = readFileSync(join(medienDir, varianten[vtt]?.datei ?? vtt), 'utf8');
          }
          d.download = d.download ?? (d.typ === 'pdf');
          delete d.breite; delete d.hoehe;
        }
        if (['kategorie', 'schwerpunkt', 'ausstellung', 'seite'].includes(art)) {
          d.aktiv = d.aktiv ?? true;
          d.sortierung = d.sortierung ?? (i + 1) * 10;
        }
        if (art === 'ausstellung' && d.verwandt) { offenVerwandt.push([slug, d.verwandt]); delete d.verwandt; }
        if (art === 'infografik' && d.quelle && typeof d.quelle !== 'string') d.quelle = String(d.quelle);
        try {
          speichere(art, slug, d, wer, 'Erstbefüllung');
          veroeffentliche(art, slug, wer);
        } catch (e) {
          throw new Error(`Erstbefüllung: ${art} „${slug}“: ${e.message} ${JSON.stringify(e.daten ?? '')}`);
        }
        n++;
      }
    }
    // Verweise zwischen Ausstellungen erst, wenn alle angelegt sind
    for (const [slug, verwandt] of offenVerwandt) {
      const d = hole('ausstellung', slug).entwurf;
      speichere('ausstellung', slug, { ...d, verwandt }, wer, 'Erstbefüllung: verwandte Ausstellungen');
      veroeffentliche('ausstellung', slug, wer);
    }
    baueIndex();
    return { neu: n };
  }

  return { liste, hole, speichere, veroeffentliche, zurueckziehen, version, wiederherstellen, loesche, gibt,
    legeDateiAb, dateiInfo, struktur, ausstellung, seite, suche, baueIndex, erstbefuellung, medium };
}

/** Breite und Höhe aus dem Kopf einer PNG-, JPEG- oder WebP-Datei (ohne Bildbibliothek). */
export function bildmasse(b) {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { breite: b.readUInt32BE(16), hoehe: b.readUInt32BE(20) };
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      const len = b.readUInt16BE(i + 2);
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { hoehe: b.readUInt16BE(i + 5), breite: b.readUInt16BE(i + 7) };
      i += 2 + len;
    }
    return null;
  }
  if (b.length > 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const art = b.toString('ascii', 12, 16);
    if (art === 'VP8 ') return { breite: b.readUInt16LE(26) & 0x3fff, hoehe: b.readUInt16LE(28) & 0x3fff };
    if (art === 'VP8L') { const x = b.readUInt32LE(21); return { breite: (x & 0x3fff) + 1, hoehe: ((x >> 14) & 0x3fff) + 1 }; }
    if (art === 'VP8X') return { breite: 1 + b.readUIntLE(24, 3), hoehe: 1 + b.readUIntLE(27, 3) };
  }
  return null;
}
