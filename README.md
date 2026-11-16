# Hofwissen

**Eine Wissensplattform, die Forschung über Nutztiere für alle verständlich macht: Ausstellungen zu
wissenschaftlichen Veröffentlichungen, mit Bildern, Grafiken zum Anklicken und kleinen Rätseln, auf Deutsch und
Englisch. Fachleute pflegen alles selbst, ohne zu programmieren. Das läuft heute – ansehen, ausprobieren,
nachprüfen.**

![Startseite: Tierarten Rind, Schwein, Geflügel mit Fotos, darunter die fünf Ausstellungen](medien/start.png)

<sub>Startseite am Rechner. Alle Bilder auf dieser Seite sind Bildschirmfotos einer laufenden Installation vom
16.11.2026 (Version 0.1.0).</sub>

## Was Sie brauchen → läuft hier schon

| Was Sie brauchen | läuft hier schon |
|---|---|
| Inhalte in drei Ebenen | Themenkategorie → Themenschwerpunkt → Ausstellung; anlegen, umbenennen, sortieren, deaktivieren in der Redaktion, nichts davon steht im Code. Heute: 3 Kategorien, 5 Schwerpunkte, 5 Ausstellungen |
| Echte Forschung, belegt | jede Ausstellung fasst eine begutachtete Open-Access-Publikation zusammen (Titel, Autorinnen und Autoren, Datum, Kurzbeschreibung, Schlagwörter, DOI, Lizenz); jede Aussage ist mit einem wörtlichen Zitat aus der Quelle belegt, 153 Zitate mit Fundstelle ([Belege](inhalte/BELEGE.md)) |
| Suchen, filtern, sortieren | Volltextsuche mit Wortanfängen und Umlauten; Filter nach Tierart, Themengebiet und Schlagwort mit Trefferzahlen; Sortierung nach Relevanz, Aktualität oder Titel; auf dem Telefon bedienbar |
| Bilder, Ton, Video, PDF | jedes Medium mit Urheber und Lizenz; Bilder in drei Größen (WebP) mit festen Maßen; Video mit Untertiteln, Audio und Video mit Beschreibung als Text; Herunterladen je Datei und insgesamt abschaltbar |
| Interaktive Infografiken | Bild mit anklickbaren Punkten (Magen eines Wiederkäuers) und Balkendiagramm aus einer Tabelle (Atmung bei Hitze); beide in der Redaktion pflegbar, beide mit Textfassung |
| Quiz und Rätsel | alle fünf Formen: Quiz, Mehrfachauswahl, Richtig/Falsch, Bilderrätsel, Zuordnung; Rückmeldung sofort, in Worten und Zeichen, mit Erklärung aus der Quelle |
| Spielerisch, aber nie eine Hürde | Entdeckerpass mit Stempeln und Abzeichen; jeder Inhalt ist ohne Rätsel erreichbar; der Fortschritt bleibt im Browser, gespeichert nur auf Wunsch |
| Redaktion ohne Programmierung | Formulare für jede Art von Inhalt, Deutsch und Englisch nebeneinander; „Prüfen“ nennt Fehler in Worten; Vorschau vor dem Veröffentlichen; jede Speicherung eine Version, alte Versionen wiederherstellbar; Medienverwaltung |
| Rollen und mehrere Personen | Autorin/Autor (Entwürfe), Redaktion (veröffentlichen), Administration (Konten, Einstellungen, Protokoll); Protokoll aller sicherheitsrelevanten Ereignisse |
| Deutsch und Englisch | Sprachwechsel bleibt auf derselben Seite, an derselben Stelle, mit denselben Filtern (gemessen: Ausstellung zum Hitzestress, Bildlauf vorher und nachher 2.773 px; Suche mit „Hitze“ und Sortierung bleibt erhalten) |
| Barrierefreiheit | axe-core nach WCAG 2.1 AA: 0 Verstöße in 107 Ansichten (Deutsch und Englisch, Rechner und Telefon, nach jeder Antwort und in der Redaktion); ein Quiz lässt sich nur mit der Tastatur lösen, der Fokus ist bei jedem Schritt sichtbar (Quiz mit 4 Fragen in 50 Tastendrücken gelöst, Fokus in 38 von 38 Schritten sichtbar) |
| Statistik, datensparsam | Aufrufe, beliebte Themen, Rätsel begonnen und gelöst, Erfolgsquote, Lesezeit in Stufen, Sprache; ohne Cookies, ohne IP-Adresse, nur Tagessummen; jede Zählung abschaltbar |
| Schnell und schlank | Startseite beim ersten Aufruf 363 KB am Rechner und 296 KB am Telefon; Layoutverschiebung höchstens 0,05 (gut: unter 0,1); simuliert: 50 gleichzeitige Abrufe 20 Sekunden lang, 1.912 Antworten je Sekunde, 0 Fehler, 95 % schneller als 32 ms (alles auf einem Rechner) |
| Geprüfte Qualität | 54 von 54 automatischen Tests; alle fünf Rätselarten je richtig und falsch beantwortet; Redaktion mit Rollen, Vorschau, Veröffentlichen und Zurückholen im Browser durchgespielt |
| Offen und übergabefähig | Quellcode AGPL-3.0, keine Fremdbibliotheken, eine Datenbankdatei, Dokumentation auf Deutsch ([Architektur](docs/ARCHITEKTUR.md), [Redaktionshandbuch](docs/REDAKTION.md)) |

Jede Zahl stammt aus dem Messlauf vom 16.11.2026 ([Messprotokoll](nachweis/PROTOKOLL.md), Rohdaten
[`nachweis/messwerte.json`](nachweis/messwerte.json)). Alle Personen im Messlauf sind simuliert: ein Skript steuert
den Browser und die Last.

## So sieht es aus

![Ausstellung „Wenn es der Kuh zu heiß wird“: Titel, Foto eines Baumes mit Rindern im Schatten, Einleitung, Kernaussagen und die Publikation mit DOI](medien/ausstellung.png)

<sub>Eine Ausstellung: oben die Zusammenfassung, rechts die Publikation mit allen Angaben.</sub>

![Bilderrätsel mit Rückmeldung: richtige Antwort grün markiert, Erklärung darunter](medien/bilderraetsel.png)

<sub>Bilderrätsel nach der Antwort: Zeichen, Wort und Erklärung, nicht nur Farbe.</sub>

![Redaktion: Formular eines Quiz mit Frage und Antworten auf Deutsch und Englisch, rechts die Vorschau zum Ausprobieren](medien/redaktion-quiz.png)

<sub>Redaktion: Ein Quiz ändern, rechts sofort die Vorschau. Diese Rolle (Autorin) darf speichern, aber nicht veröffentlichen.</sub>

<p>
<img src="medien/telefon-ausstellung.png" width="260" alt="Die Ausstellung zum Hitzestress auf dem Telefon">
<img src="medien/telefon-suche-en.png" width="260" alt="Die Suche auf Englisch auf dem Telefon mit Filtern">
</p>

<sub>Auf dem Telefon: Ausstellung und Suche (Englisch).</sub>

## In zwei Minuten selbst prüfen

Mit [Docker Desktop](https://www.docker.com/products/docker-desktop/):

```bash
git clone https://github.com/panoherbe/hofwissen.git
cd hofwissen
docker compose up -d --build
```

Dann http://localhost:8080/de/ öffnen. Redaktion: http://localhost:8080/redaktion, Konten **admin**, **redaktion**
oder **autor**, Passwort **vorfuehrung-2026**. Zum Ausprobieren: als „autor“ unter „Interaktive Elemente“ ein Quiz
öffnen, eine Frage ändern, „Speichern“; dann als „redaktion“ „Vorschau öffnen“ und „Veröffentlichen“; unter
„Versionen“ den alten Stand zurückholen.

Messlauf selbst wiederholen (Tests, Browser, Barrierefreiheit, Last; etwa fünf Minuten):

```bash
docker compose -p hofwissen-nachweis -f compose.nachweis.yaml up --build --abort-on-container-exit --exit-code-from messung
docker compose -p hofwissen-nachweis -f compose.nachweis.yaml down -v
```

## Was Sie heute schon prüfen können

- **Die Inhalte stimmen.** Jede Aussage einer Ausstellung steht in der genannten Publikation; [BELEGE.md](inhalte/BELEGE.md)
  zitiert sie wörtlich mit Fundstelle, [QUELLEN.md](inhalte/QUELLEN.md) nennt Lizenz und Prüfweg jeder Datei.
- **Die Redaktion braucht keinen Code.** Kategorien, Schwerpunkte, Ausstellungen, Publikationen, Medien, Rätsel,
  Grafiken und Seiten sind Formulare. Das Inhaltsmodell steht an einer Stelle (`src/shared/modell.js`).
- **Die Messung ist wiederholbar.** Ein Befehl startet App, Browser und Messlauf und schreibt das Protokoll neu.

## Was der Prototyp noch nicht ist

- **Ein Prototyp, kein Betrieb.** Er ist am 16.11.2026 entstanden und läuft auf einem einzelnen Rechner. Mit einer
  Redaktion und mit Besucherinnen und Besuchern ist er noch nicht erprobt.
- **Barrierefreiheit nur automatisch geprüft.** axe-core findet nicht jeden Fehler; ein Test mit Bildschirmlesern
  und ein BITV-Test stehen aus. Gemessen ist nur Chrome; Firefox, Safari und Edge sind nicht geprüft.
- **Medien:** Hochgeladene Bilder werden nicht automatisch verkleinert (die Erstbefüllung schon, mit
  `tools/medien.sh`). Untertitel werden als Text im Formular gepflegt.
- **Anmeldung:** eigene Konten mit Passwort; ein Anschluss an ein zentrales Anmeldesystem fehlt.
- **Inhalte:** fünf Ausstellungen als Beispiel. Die Texte sind Zusammenfassungen; sie ersetzen keine fachliche
  Abnahme durch die Autorinnen und Autoren der Publikationen.

Ein Auftrag ergänzt: Feinkonzept mit der Redaktion, Gestaltung nach dem Erscheinungsbild der Einrichtung, Test mit
Bildschirmlesern und in allen vier Browsern, Lasttest mit abgestimmten Zielwerten, Betrieb über HTTPS in einem
Rechenzentrum in Deutschland, Handbücher und Schulung.

## Für Ihre IT

| | |
|---|---|
| Server | Node.js 24, nur Bordmittel (`node:http`, `node:sqlite`, `node:crypto`), keine Abhängigkeiten |
| Daten | eine SQLite-Datei (WAL), Volltextsuche FTS5; Dateien mit Prüfsumme im Namen |
| Oberfläche | HTML, CSS, JavaScript-Module ohne Build-Schritt; Schriften Source Serif 4 und Source Sans 3 (OFL) |
| Sicherheit | Content-Security-Policy ohne Inline-Skripte, scrypt-Passwörter, HttpOnly-/SameSite-Cookies, Bremse, Protokoll |
| Betrieb | `docker compose up -d`; Daten im Volume `daten`; Gesundheitsprüfung `/api/gesundheit` |
| Einstellungen | `HW_DEMO` (Vorführkonten), `HW_DEMO_PASSWORT`, `HW_SICHERE_COOKIES=1` hinter HTTPS, `PORT`, `HW_DATEN` |
| Tests | `docker compose run --rm test` |
| Aufbau | [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md) |

## Lizenz

Quellcode: AGPL-3.0-only (Datei `LICENSE`), vom ersten Commit an. Auftraggeber erhalten im Auftrag die vertraglich
vereinbarten Rechte. Inhalte: Die Texte der Ausstellungen fassen Publikationen unter CC BY 4.0 zusammen; die
Texte der Grafik zum Magen stützen sich auf Wikipedia (CC BY-SA 4.0); Bilder, Ton und Video tragen ihre eigene
Lizenz (CC0, gemeinfrei, CC BY-SA), genannt an jedem Medium und in [QUELLEN.md](inhalte/QUELLEN.md). Schriften:
SIL Open Font License 1.1.

Kontakt: [panoherbe.com](https://www.panoherbe.com) · Panagiotis Herbe
