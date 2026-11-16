// Datenhaltung mit SQLite (node:sqlite, in Node.js enthalten): eine Datei, leicht zu sichern. Inhalte liegen als
// JSON-Dokumente je Eintrag; jede Speicherung ist eine Version. Der Austausch gegen PostgreSQL bliebe auf diese Datei
// und die SQL-Befehle in inhalt.js beschränkt.

import { DatabaseSync } from 'node:sqlite';

export const SCHEMA = [
  // Version 1
  `CREATE TABLE eintrag (
     art TEXT NOT NULL, slug TEXT NOT NULL,
     entwurf TEXT NOT NULL,                 -- aktueller Stand der Redaktion (JSON)
     veroeffentlicht TEXT,                  -- was die Öffentlichkeit sieht (JSON) oder NULL
     version INTEGER NOT NULL,              -- Nummer der jüngsten Version
     veroeffentlicht_version INTEGER,       -- welche Version öffentlich ist
     erstellt TEXT NOT NULL, geaendert TEXT NOT NULL, geaendert_von TEXT NOT NULL, veroeffentlicht_am TEXT,
     PRIMARY KEY (art, slug));
   CREATE TABLE version (
     art TEXT NOT NULL, slug TEXT NOT NULL, nr INTEGER NOT NULL, json TEXT NOT NULL,
     aktion TEXT NOT NULL, autor TEXT NOT NULL, zeit TEXT NOT NULL, notiz TEXT,
     PRIMARY KEY (art, slug, nr));
   CREATE TABLE datei (
     name TEXT PRIMARY KEY,                 -- Name im Speicher: <sha256-Anfang>.<endung>
     original TEXT NOT NULL, mime TEXT NOT NULL, bytes INTEGER NOT NULL, breite INTEGER, hoehe INTEGER,
     varianten TEXT, erstellt TEXT NOT NULL);
   CREATE TABLE nutzer (
     id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, anzeige TEXT NOT NULL,
     rolle TEXT NOT NULL CHECK (rolle IN ('admin', 'redaktion', 'autor')),
     pw_hash TEXT NOT NULL, gesperrt INTEGER NOT NULL DEFAULT 0, erstellt TEXT NOT NULL, zuletzt TEXT);
   CREATE TABLE sitzung (
     token_hash TEXT PRIMARY KEY, nutzer_id INTEGER NOT NULL REFERENCES nutzer(id) ON DELETE CASCADE, ablauf TEXT NOT NULL);
   CREATE TABLE protokoll (
     id INTEGER PRIMARY KEY, zeit TEXT NOT NULL, akteur TEXT NOT NULL, rolle TEXT NOT NULL, aktion TEXT NOT NULL,
     ziel TEXT, details TEXT);
   CREATE INDEX protokoll_zeit ON protokoll(zeit);
   CREATE TABLE einstellung (schluessel TEXT PRIMARY KEY, wert TEXT NOT NULL);
   -- Statistik nur als Summen je Tag: keine Personen, keine Adressen, keine Kennungen
   CREATE TABLE zaehler (
     tag TEXT NOT NULL, art TEXT NOT NULL, ziel TEXT NOT NULL, wert TEXT NOT NULL, anzahl INTEGER NOT NULL,
     PRIMARY KEY (tag, art, ziel, wert));
   CREATE VIRTUAL TABLE suchindex USING fts5(
     slug UNINDEXED, sprache UNINDEXED, titel, schlagwoerter, text,
     tokenize = 'unicode61 remove_diacritics 2', prefix = '2 3');`,
];

export function oeffne(pfad) {
  const db = new DatabaseSync(pfad);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;');
  db.exec('CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)');
  const aktuell = db.prepare('SELECT max(version) AS v FROM schema_version').get().v ?? 0;
  for (let v = aktuell; v < SCHEMA.length; v++) {
    db.exec('BEGIN');
    try {
      db.exec(SCHEMA[v]);
      db.prepare('INSERT INTO schema_version (version) VALUES (?)').run(v + 1);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
  return db;
}

/** Führt fn in einer Transaktion aus. */
export function transaktion(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
