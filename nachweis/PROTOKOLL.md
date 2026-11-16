# Messprotokoll

Messlauf vom 16.11.2026, 13:35 Uhr (deutsche Zeit), Version 0.1.0. Erzeugt von `test/e2e/nachweis.js` über `compose.nachweis.yaml`; Rohdaten in [`messwerte.json`](messwerte.json), Bilder in [`bilder/`](bilder/).

**Alle Personen in diesem Lauf sind simuliert (vom Skript gesteuert).** Umgebung: Chrome/158.0.8127.18, Node.js v24.22.2, axe-core 4.10.2 (https://cdn.jsdelivr.net/npm/axe-core@4.10.2/axe.min.js). Alles lief in Containern auf einem Rechner.

## Ergebnis auf einen Blick

| Was | Ergebnis |
|---|---|
| Automatische Tests | 54 von 54 bestanden, 0 fehlgeschlagen (1,1 s) |
| Barrierefreiheit (axe-core, wcag2a, wcag2aa, wcag21a, wcag21aa) | 107 von 107 Ansichten ohne Verstoß, 0 Verstöße |
| Nur Tastatur | Quiz mit 4 Fragen von oben bis zum Ergebnis in 50 Tastendrücken; Ergebnis „✓ Richtig! 4 von 4 richtig“; Rückmeldung in einer Ansage-Region: ja |
| Sichtbarer Fokus | bei 38 von 38 Tab-Schritten (Umriss mindestens 2 px) |
| Sprachwechsel Ausstellung | /de/ausstellung/hitzestress-milchkuehe → /en/ausstellung/hitzestress-milchkuehe, Bildlauf 2773 → 2773 px, Fokus auf dem Umschalter: ja |
| Sprachwechsel Suche | /en/suche?q=Hitze&sortierung=aktualitaet, Suchfeld „Hitze“, Sortierung „aktualitaet“ erhalten |
| Layoutverschiebung (CLS) | rechner-start: 0,050 · rechner-ausstellung: 0,050 · telefon-start: 0,000 · telefon-ausstellung: 0,000 (gut: unter 0,1) |
| Übertragene Daten beim ersten Aufruf | rechner-start: 363 KB in 21 Anfragen · rechner-ausstellung: 542 KB in 18 Anfragen · telefon-start: 296 KB in 19 Anfragen · telefon-ausstellung: 171 KB in 17 Anfragen |
| Alle Interaktionsformen | bilderraetsel, mehrfach, quiz, richtigfalsch, zuordnung; je richtig und falsch beantwortet, Rückmeldung wie die Auswertungsregel: ja, in allen Fällen |
| Redaktion | Autorin ändert ein Quiz (Vorschau im Formular: ja), darf nicht veröffentlichen (Knopf sichtbar: nein), öffentlich bleibt der alte Stand (ja); Pflichtfeld leer → „Titel (Deutsch) fehlt“, Feld markiert (ja); Redaktion sieht den Entwurf in der Vorschau (ja), veröffentlicht (öffentlich neu: ja), holt den alten Stand zurück (ja); 4 Versionen, 7 Protokolleinträge |
| Last (simuliert) | 50 gleichzeitige simulierte Abrufe ohne Pause, 20 s, gemischt: Struktur, alle Ausstellungen, Suchen, Startseite: 38.245 Anfragen, 1.912 je Sekunde, 0 Fehler; Antwortzeit Median 24,9 ms, 95 % unter 31,4 ms, 99 % unter 51,6 ms |

Hinweise: Lokal im Container gemessen, ohne Netz-Drosselung; zeigt Datenmengen und Layout, nicht die Ladezeit im Internet. Automatische Prüfung; ersetzt keine Prüfung mit Bildschirmlesern und keinen BITV-Test. Die Last lief im selben Rechner wie die App; sie zeigt, dass nichts klemmt, nicht die Leistung eines Rechenzentrums.

## Umfang

3 Kategorien, 5 Themenschwerpunkte, 5 Ausstellungen.

## Barrierefreiheit je Ansicht

| Ansicht | Verstöße | bestandene Regeln |
|---|---:|---:|
| rechner-de-start | 0 | 28 |
| rechner-de-kategorie-rind | 0 | 22 |
| rechner-de-kategorie-schwein | 0 | 22 |
| rechner-de-kategorie-gefluegel | 0 | 22 |
| rechner-de-schwerpunkt-hitzestress | 0 | 20 |
| rechner-de-schwerpunkt-pansen-methan | 0 | 20 |
| rechner-de-schwerpunkt-schwanzbeissen | 0 | 20 |
| rechner-de-schwerpunkt-federpicken | 0 | 20 |
| rechner-de-schwerpunkt-huehner-kognition | 0 | 20 |
| rechner-de-ausstellung-hitzestress-milchkuehe | 0 | 31 |
| rechner-de-ausstellung-pansen-mikroben-methan | 0 | 32 |
| rechner-de-ausstellung-schwanzbeissen-beschaeftigung | 0 | 27 |
| rechner-de-ausstellung-federpicken-einstreu | 0 | 27 |
| rechner-de-ausstellung-kluge-huehner | 0 | 33 |
| rechner-de-suche | 0 | 30 |
| rechner-de-suche-hitze | 0 | 30 |
| rechner-de-suche-filter | 0 | 30 |
| rechner-de-pass | 0 | 20 |
| rechner-de-seite-ueber | 0 | 17 |
| rechner-de-seite-barrierefreiheit | 0 | 17 |
| rechner-de-seite-datenschutz | 0 | 17 |
| rechner-en-start | 0 | 28 |
| rechner-en-kategorie-rind | 0 | 22 |
| rechner-en-kategorie-schwein | 0 | 22 |
| rechner-en-kategorie-gefluegel | 0 | 22 |
| rechner-en-schwerpunkt-hitzestress | 0 | 20 |
| rechner-en-schwerpunkt-pansen-methan | 0 | 20 |
| rechner-en-schwerpunkt-schwanzbeissen | 0 | 20 |
| rechner-en-schwerpunkt-federpicken | 0 | 20 |
| rechner-en-schwerpunkt-huehner-kognition | 0 | 20 |
| rechner-en-ausstellung-hitzestress-milchkuehe | 0 | 31 |
| rechner-en-ausstellung-pansen-mikroben-methan | 0 | 32 |
| rechner-en-ausstellung-schwanzbeissen-beschaeftigung | 0 | 27 |
| rechner-en-ausstellung-federpicken-einstreu | 0 | 27 |
| rechner-en-ausstellung-kluge-huehner | 0 | 33 |
| rechner-en-suche | 0 | 30 |
| rechner-en-suche-hitze | 0 | 28 |
| rechner-en-suche-filter | 0 | 30 |
| rechner-en-pass | 0 | 20 |
| rechner-en-seite-ueber | 0 | 17 |
| rechner-en-seite-barrierefreiheit | 0 | 17 |
| rechner-en-seite-datenschutz | 0 | 17 |
| telefon-de-start | 0 | 28 |
| telefon-de-kategorie-rind | 0 | 22 |
| telefon-de-kategorie-schwein | 0 | 22 |
| telefon-de-kategorie-gefluegel | 0 | 22 |
| telefon-de-schwerpunkt-hitzestress | 0 | 20 |
| telefon-de-schwerpunkt-pansen-methan | 0 | 20 |
| telefon-de-schwerpunkt-schwanzbeissen | 0 | 20 |
| telefon-de-schwerpunkt-federpicken | 0 | 20 |
| telefon-de-schwerpunkt-huehner-kognition | 0 | 20 |
| telefon-de-ausstellung-hitzestress-milchkuehe | 0 | 31 |
| telefon-de-ausstellung-pansen-mikroben-methan | 0 | 32 |
| telefon-de-ausstellung-schwanzbeissen-beschaeftigung | 0 | 27 |
| telefon-de-ausstellung-federpicken-einstreu | 0 | 27 |
| telefon-de-ausstellung-kluge-huehner | 0 | 33 |
| telefon-de-suche | 0 | 29 |
| telefon-de-suche-hitze | 0 | 29 |
| telefon-de-suche-filter | 0 | 30 |
| telefon-de-pass | 0 | 20 |
| telefon-de-seite-ueber | 0 | 17 |
| telefon-de-seite-barrierefreiheit | 0 | 17 |
| telefon-de-seite-datenschutz | 0 | 17 |
| telefon-en-start | 0 | 28 |
| telefon-en-kategorie-rind | 0 | 22 |
| telefon-en-kategorie-schwein | 0 | 22 |
| telefon-en-kategorie-gefluegel | 0 | 22 |
| telefon-en-schwerpunkt-hitzestress | 0 | 20 |
| telefon-en-schwerpunkt-pansen-methan | 0 | 20 |
| telefon-en-schwerpunkt-schwanzbeissen | 0 | 20 |
| telefon-en-schwerpunkt-federpicken | 0 | 20 |
| telefon-en-schwerpunkt-huehner-kognition | 0 | 20 |
| telefon-en-ausstellung-hitzestress-milchkuehe | 0 | 31 |
| telefon-en-ausstellung-pansen-mikroben-methan | 0 | 32 |
| telefon-en-ausstellung-schwanzbeissen-beschaeftigung | 0 | 27 |
| telefon-en-ausstellung-federpicken-einstreu | 0 | 27 |
| telefon-en-ausstellung-kluge-huehner | 0 | 33 |
| telefon-en-suche | 0 | 29 |
| telefon-en-suche-hitze | 0 | 27 |
| telefon-en-suche-filter | 0 | 30 |
| telefon-en-pass | 0 | 20 |
| telefon-en-seite-ueber | 0 | 17 |
| telefon-en-seite-barrierefreiheit | 0 | 17 |
| telefon-en-seite-datenschutz | 0 | 17 |
| rueckmeldung-quiz-richtig | 0 | 31 |
| rueckmeldung-quiz-falsch | 0 | 31 |
| rueckmeldung-richtigfalsch-richtig | 0 | 31 |
| rueckmeldung-richtigfalsch-falsch | 0 | 31 |
| rueckmeldung-bilderraetsel-richtig | 0 | 32 |
| rueckmeldung-bilderraetsel-falsch | 0 | 32 |
| rueckmeldung-zuordnung-richtig | 0 | 32 |
| rueckmeldung-zuordnung-falsch | 0 | 32 |
| rueckmeldung-mehrfach-richtig | 0 | 30 |
| rueckmeldung-mehrfach-falsch | 0 | 27 |
| infografik-balken | 0 | 31 |
| infografik-hotspot | 0 | 32 |
| redaktion-anmeldung | 0 | 19 |
| redaktion-uebersicht | 0 | 20 |
| redaktion-liste | 0 | 19 |
| redaktion-editor | 0 | 23 |
| redaktion-editor-fehler | 0 | 27 |
| vorschau-ausstellung | 0 | 31 |
| redaktion-statistik | 0 | 25 |
| redaktion-konten | 0 | 24 |
| redaktion-einstellungen | 0 | 20 |
| redaktion-protokoll | 0 | 19 |
| redaktion-medien | 0 | 21 |

## Interaktionen im Einzelnen

| Form | Element | Antwort | erwartet | angezeigt |
|---|---|---|---|---|
| quiz | quiz-hitzestress | richtig gewählt | richtig | richtig |
| quiz | quiz-hitzestress | falsch gewählt | falsch | falsch |
| quiz | quiz-schwanzbeissen | richtig gewählt | richtig | richtig |
| quiz | quiz-schwanzbeissen | falsch gewählt | falsch | falsch |
| quiz | quiz-huehner | richtig gewählt | richtig | richtig |
| quiz | quiz-huehner | falsch gewählt | falsch | falsch |
| richtigfalsch | richtigfalsch-hitzestress | richtig gewählt | richtig | richtig |
| richtigfalsch | richtigfalsch-hitzestress | falsch gewählt | falsch | falsch |
| richtigfalsch | richtigfalsch-federpicken | richtig gewählt | richtig | richtig |
| richtigfalsch | richtigfalsch-federpicken | falsch gewählt | falsch | falsch |
| bilderraetsel | bilderraetsel-wiederkaeuen | richtig gewählt | richtig | richtig |
| bilderraetsel | bilderraetsel-wiederkaeuen | falsch gewählt | falsch | falsch |
| bilderraetsel | bilderraetsel-gefieder | richtig gewählt | richtig | richtig |
| bilderraetsel | bilderraetsel-gefieder | falsch gewählt | falsch | falsch |
| zuordnung | zuordnung-pansenmikroben | richtig gewählt | richtig | richtig |
| zuordnung | zuordnung-pansenmikroben | falsch gewählt | falsch | falsch |
| zuordnung | zuordnung-huehner | richtig gewählt | richtig | richtig |
| zuordnung | zuordnung-huehner | falsch gewählt | falsch | falsch |
| mehrfach | mehrfach-beschaeftigung | richtig gewählt | richtig | richtig |
| mehrfach | mehrfach-beschaeftigung | falsch gewählt | teilweise | teilweise |

## Infografiken

- balken-atemfrequenz (balken, Ausstellung hitzestress-milchkuehe, 4 Punkte/Werte): nach Klick auf den zweiten Punkt „Sommer, THI 83,3 (Tunesien) 79,4 Atemzüge pro Minute Dieselbe Studie im Sommer …“
- hotspot-wiederkaeuermagen (hotspot, Ausstellung pansen-mikroben-methan, 5 Punkte/Werte): nach Klick auf den zweiten Punkt „Punkt 2 Pansen Der erste Vormagen und der wichtigste Ort, an dem Mikroben das  …“
