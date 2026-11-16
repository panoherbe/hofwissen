// Startpunkt: liest die Einstellungen aus Umgebungsvariablen (README, Abschnitt „Einstellungen“).

import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { erstelleApp } from './app.js';

const WURZEL = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const env = process.env;
const daten = resolve(env.HW_DATEN ?? join(WURZEL, 'daten'));
mkdirSync(join(daten, 'dateien'), { recursive: true });
const port = Number(env.PORT ?? 8080);

// Vorführkonten nur, wenn ausdrücklich gewünscht (HW_DEMO=1); für den echten Betrieb legt die Administration Konten an.
const demoPw = env.HW_DEMO_PASSWORT ?? 'vorfuehrung-2026';
const konten = env.HW_DEMO === '1' ? [
  { name: 'admin', anzeige: 'Administration (Vorführung)', rolle: 'admin', passwort: demoPw },
  { name: 'redaktion', anzeige: 'Redaktion (Vorführung)', rolle: 'redaktion', passwort: demoPw },
  { name: 'autor', anzeige: 'Autorin (Vorführung)', rolle: 'autor', passwort: demoPw },
] : [];

const app = erstelleApp({
  datenbank: join(daten, 'hofwissen.sqlite'),
  dateien: join(daten, 'dateien'),
  inhalt: resolve(env.HW_INHALT ?? join(WURZEL, 'inhalte/inhalt.json')),
  medien: resolve(env.HW_MEDIEN ?? join(WURZEL, 'inhalte/medien')),
  konten,
  sichereCookies: env.HW_SICHERE_COOKIES === '1',
  version: JSON.parse(readFileSync(join(WURZEL, 'package.json'), 'utf8')).version,
});

console.log(`Erstbefüllung: ${app.befuellt.neu} Einträge`);
app.server.listen(port, env.HOST ?? '0.0.0.0', () => {
  console.log(`Wissensplattform läuft: http://localhost:${port}/de/  (Redaktion: /redaktion)`);
  if (konten.length) console.log(`Vorführkonten: admin, redaktion, autor (Passwort aus HW_DEMO_PASSWORT)`);
});

for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => app.schliesse().then(() => process.exit(0)));
