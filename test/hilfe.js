// Startet die App mit den Testdaten in einem frischen Verzeichnis und liefert eine kleine Sitzung je Person.

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { erstelleApp } from '../src/server/app.js';

const HIER = dirname(fileURLToPath(import.meta.url));
export const PW = 'test-passwort-123';

export async function starteTestApp(mehr = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'hofwissen-'));
  const app = erstelleApp({
    datenbank: join(dir, 'db.sqlite'), dateien: join(dir, 'dateien'),
    inhalt: resolve(HIER, 'fixtur/inhalt.json'), medien: resolve(HIER, 'fixtur/medien'),
    konten: [
      { name: 'admin', anzeige: 'Admin', rolle: 'admin', passwort: PW },
      { name: 'redaktion', anzeige: 'Redaktion', rolle: 'redaktion', passwort: PW },
      { name: 'autor', anzeige: 'Autorin', rolle: 'autor', passwort: PW },
    ],
    version: 'test', log: { error: () => {} }, ...mehr,
  });
  await new Promise((ok) => app.server.listen(0, '127.0.0.1', ok));
  const basis = `http://127.0.0.1:${app.server.address().port}`;
  return {
    app, basis,
    sitzung: (name) => sitzung(basis, name),
    anfrage: (methode, pfad, daten, kopf = {}) => roh(basis, methode, pfad, daten, kopf),
    ende: async () => { await app.schliesse(); rmSync(dir, { recursive: true, force: true }); },
  };
}

async function roh(basis, methode, pfad, daten, kopf = {}) {
  const r = await fetch(basis + pfad, { method: methode, headers: { ...(daten !== undefined && !(daten instanceof Uint8Array) ? { 'Content-Type': 'application/json' } : {}), ...kopf },
    body: daten === undefined ? undefined : daten instanceof Uint8Array ? daten : JSON.stringify(daten) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* kein JSON */ }
  return { status: r.status, json, text, kopf: r.headers };
}

async function sitzung(basis, name) {
  let cookie = '';
  const a = await fetch(`${basis}/api/r/anmelden`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, passwort: PW }) });
  if (a.status !== 200) throw new Error(`Anmeldung ${name}: ${a.status}`);
  cookie = a.headers.get('set-cookie').split(';')[0];
  return (methode, pfad, daten, kopf = {}) => roh(basis, methode, pfad, daten, { Cookie: cookie, ...kopf });
}
