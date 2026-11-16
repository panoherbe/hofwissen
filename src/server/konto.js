// Konten, Rollen und Sitzungen der Redaktion. Passwörter nur als scrypt-Hash mit Salz; Sitzungen sind Zufallstoken
// im HttpOnly-Cookie, gespeichert wird nur ihr SHA-256-Hash. Die Öffentlichkeit braucht kein Konto.

import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const COOKIE = 'hw_sitzung';
export const SITZUNG_STUNDEN = 12;

// So wenig Rechte wie möglich: jede Rolle bekommt nur, was sie für ihre Arbeit braucht.
export const ROLLEN = {
  autor: { label: 'Autorin/Autor', rechte: ['lesen', 'bearbeiten', 'medien'] },
  redaktion: { label: 'Redaktion', rechte: ['lesen', 'bearbeiten', 'medien', 'veroeffentlichen', 'loeschen', 'wiederherstellen', 'statistik'] },
  admin: { label: 'Administration', rechte: ['lesen', 'bearbeiten', 'medien', 'veroeffentlichen', 'loeschen', 'wiederherstellen', 'statistik', 'nutzer', 'einstellungen', 'protokoll'] },
};

export const darf = (nutzer, recht) => Boolean(nutzer && ROLLEN[nutzer.rolle]?.rechte.includes(recht));

export const hash = (text) => createHash('sha256').update(text).digest('hex');
export const token = () => randomBytes(32).toString('base64url');

export function pwHash(passwort) {
  const salz = randomBytes(16);
  const h = scryptSync(String(passwort), salz, 32, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salz.toString('base64')}$${h.toString('base64')}`;
}

export function pwPruefe(passwort, gespeichert) {
  const [verf, salz, h] = String(gespeichert).split('$');
  if (verf !== 'scrypt' || !salz || !h) return false;
  const soll = Buffer.from(h, 'base64');
  const ist = scryptSync(String(passwort), Buffer.from(salz, 'base64'), soll.length, { N: 16384, r: 8, p: 1 });
  return timingSafeEqual(soll, ist);
}

/** Mindestregel für Passwörter, in Worten, die man versteht. */
export function pwRegel(passwort) {
  const p = String(passwort ?? '');
  if (p.length < 12) return 'Das Passwort braucht mindestens 12 Zeichen.';
  if (/^(.)\1+$/.test(p)) return 'Das Passwort darf nicht aus einem einzigen Zeichen bestehen.';
  return null;
}

export function leseCookies(header = '') {
  const out = {};
  for (const teil of header.split(';')) {
    const i = teil.indexOf('=');
    if (i > 0) out[teil.slice(0, i).trim()] = decodeURIComponent(teil.slice(i + 1).trim());
  }
  return out;
}

export function cookieKopf(wert, maxAlterSek, sicher) {
  return `${COOKIE}=${wert}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAlterSek}${sicher ? '; Secure' : ''}`;
}

/** Bremse gegen das Durchprobieren von Passwörtern: höchstens `max` Fehlversuche je Absender und Viertelstunde. */
export function bremse(max = 10) {
  const fenster = new Map();
  const eintrag = (k) => {
    const slot = Math.floor(Date.now() / 900000);
    let e = fenster.get(k);
    if (!e || e.slot !== slot) {
      if (fenster.size > 10000) fenster.clear();
      e = { slot, n: 0 };
      fenster.set(k, e);
    }
    return e;
  };
  return { erlaubt: (k) => eintrag(k).n < max, fehlschlag: (k) => { eintrag(k).n++; } };
}
