# Architektur

**Kurz:** Ein kleiner Node.js-Server ohne Fremdbibliotheken, eine SQLite-Datei, eine Weboberfläche ohne Build-Schritt.
Inhalte sind Dokumente mit Versionen; ein gemeinsames Inhaltsmodell beschreibt, welche Felder es gibt, und daraus
entstehen sowohl die Prüfung im Server als auch die Formulare der Redaktion.

```
 Browser                                  Server (Node.js 24, nur Bordmittel)              Daten
 ───────                                  ─────────────────────────────────              ─────
 /de/…, /en/…  öffentliche Seiten   ──►   /api/o/   Struktur, Ausstellung, Suche,     ──►  SQLite (eine Datei)
   app.js, interaktionen.js,               Untertitel, Zählung (ohne Cookie)                eintrag  (Entwurf + öffentlich)
   infografik.js, pass.js                                                                   version  (jede Speicherung)
 /redaktion    Redaktionsbereich    ──►   /api/r/   nur angemeldet, Rechte je Rolle          nutzer, sitzung, protokoll
   redaktion.js, formular.js               Speichern, Prüfen, Veröffentlichen,              einstellung, zaehler
                                           Versionen, Dateien, Konten, Statistik            suchindex (FTS5)
                    gemeinsam: shared/modell.js (Inhaltsmodell, Prüfung)                  Dateien: daten/dateien/
                               shared/auswertung.js (Rätsel auswerten)
```

## Inhaltsstruktur

| Ebene | Art | pflegbar |
|---|---|---|
| 1 | Themenkategorie (z. B. Rind) | anlegen, ändern, Reihenfolge, deaktivieren |
| 2 | Themenschwerpunkt (z. B. Hitzestress), gehört zu einer Kategorie | ebenso |
| 3 | Ausstellung: Zusammenfassung einer Publikation mit Medien, Infografik, Rätseln, Schlagwörtern, verwandten Ausstellungen | ebenso, dazu Vorschau und Versionen |
| – | Publikation: Titel, Autorinnen und Autoren, Datum, Kurzbeschreibung, Schlagwörter, Link/DOI, Lizenz, PDF, Medien | ebenso |
| – | Medium (Bild, Audio, Video, PDF) mit Alternativtext, Text-Alternative, Untertiteln, Urheber, Lizenz, Download ja/nein | ebenso |
| – | Interaktives Element: Quiz, Mehrfachauswahl, Richtig/Falsch, Bilderrätsel, Zuordnung | ebenso, Vorschau im Formular |
| – | Infografik: Bild mit anklickbaren Punkten oder Balkendiagramm aus einer Tabelle | ebenso, Punkte per Klick ins Bild setzen |
| – | Seite (Über, Barrierefreiheit, Datenschutz) | ebenso |

Keine Kategorie, kein Schwerpunkt und kein Feldname steht im Code der Oberfläche. Eine weitere Ebene (z. B. Kapitel
innerhalb einer Ausstellung) wäre ein neuer Eintrag in `src/shared/modell.js`.

## Veröffentlichen und Versionen

Jede Speicherung ist eine neue Version mit Person, Zeit und Notiz. Öffentlich sichtbar ist nur, was ausdrücklich
veröffentlicht wurde; eine Änderung danach ist zunächst ein Entwurf („Geändert“). Die Vorschau zeigt den Entwurf mit
allen verknüpften Entwürfen, nur angemeldet. Eine alte Version zurückholen erzeugt eine neue Version; nichts wird
überschrieben. Veröffentlichen verlangt, dass alles, worauf der Eintrag verweist, schon veröffentlicht ist; löschen
geht nur, wenn nichts mehr auf den Eintrag verweist.

## Rollen (jede Rolle nur mit den Rechten, die sie braucht)

| Recht | Autorin/Autor | Redaktion | Administration |
|---|---|---|---|
| lesen, bearbeiten, Medien hochladen | ja | ja | ja |
| veröffentlichen, zurückziehen, löschen, Versionen wiederherstellen | – | ja | ja |
| Statistik sehen | – | ja | ja |
| Konten verwalten, Einstellungen ändern, Protokoll lesen | – | – | ja |

Passwörter als scrypt-Hash, Sitzungen als Zufallstoken im HttpOnly-Cookie (SameSite=Strict), Bremse gegen
Durchprobieren, Protokoll der Anmeldungen, Fehlversuche, Veröffentlichungen, Löschungen, Konten und Einstellungen.
Ein späterer Anschluss an ein zentrales Anmeldesystem (SAML/OIDC) betrifft nur `src/server/konto.js` und die Anmeldung.

## Suche

Volltext über SQLite FTS5 (Titel zehnfach, Schlagwörter vierfach gewichtet, Umlaute ohne Akzente, Wortanfänge),
Filter nach Tierart, Themengebiet und Schlagwort mit Trefferzahlen je Wert, Sortierung nach Relevanz (BM25),
Aktualität (Datum der Publikation, neueste zuerst) oder Titel. Der Index wird bei jedem Veröffentlichen neu gebaut.

## Statistik

Der Browser meldet Ereignisse ohne Cookie und ohne Kennung (`sendBeacon`); gespeichert werden nur Summen je Tag und
Ereignis (Tabelle `zaehler`: Tag, Art, Ziel, Wert, Anzahl). Keine IP-Adresse, kein Suchbegriff. Jede Zählung ist in
der Administration abschaltbar, die Aufbewahrung einstellbar (Standard 400 Tage).

## Medien

Bilder der Erstbefüllung werden mit `tools/medien.sh` in WebP mit 480, 960 und 1600 px Breite umgewandelt und mit
`srcset` und festen Maßen ausgeliefert (keine Layoutsprünge). Dateien tragen eine Prüfsumme im Namen und werden ein
Jahr zwischengespeichert; Audio und Video unterstützen Range-Anfragen. Herunterladen ist global und je Medium
abschaltbar. Hochgeladene Bilder werden im Prototyp nicht verkleinert (Grenze siehe README).

## Sicherheit

Content-Security-Policy ohne Inline-Skripte, `nosniff`, keine Referrer, Rahmen verboten; Inhalte werden nie als
HTML eingefügt; Änderungen nur als JSON (Schutz gegen fremde Formulare zusätzlich zum SameSite-Cookie); Pfade der
Dateien geprüft. HTTPS übernimmt der vorgeschaltete Webserver; dann `HW_SICHERE_COOKIES=1`.
