# Hofwissen

**Forschung über Nutztiere als kleine Ausstellungen im Browser: Jede Ausstellung erzählt eine wissenschaftliche
Studie in einfachen Worten, mit Bildern, Grafiken zum Anklicken und kleinen Rätseln, auf Deutsch und Englisch. Die
Redaktion pflegt alles selbst, ohne zu programmieren. Ein offener Prototyp, der heute läuft und den Sie mit Docker
selbst starten können.**

![Rundgang durch Hofwissen in sechs Szenen: die Startseite, eine Ausstellung mit ihrer Studie, eine Grafik zum Anklicken, ein Bilderrätsel mit Erklärung, die Suche auf Deutsch und Englisch, die Redaktion mit Formular und Vorschau](medien/rundgang.gif)

<sub>Rundgang: 69 Sekunden, sechs Szenen, ohne Ton; aufgenommen am 16.11.2026 in einer frischen Installation
(Version 0.1.0). Die Änderung in der Redaktion ist eine Vorführung in dieser Installation. Bewegtes Bild oben: 3,4 MB.
[Video herunterladen (MP4, 2,6 MB)](https://github.com/panoherbe/hofwissen/raw/main/medien/rundgang.mp4)
· Text des Rundgangs weiter unten. Fotos und Zeichnung in den Ausstellungen: Wikimedia Commons, Urheber und Lizenz je
Datei in [QUELLEN.md](inhalte/QUELLEN.md).</sub>

**Für wen:** Forschungseinrichtungen, Museen und Redaktionen, die Ergebnisse aus der Wissenschaft für Schulklassen,
Studierende, Presse und alle Neugierigen aufbereiten wollen. Die fünf Beispiel-Ausstellungen handeln von Rindern,
Schweinen und Hühnern; Themen, Texte und Rätsel stehen in der Redaktion, nicht im Code.

<p align="center">
  <img src="medien/rundgang-2-publikation.png" width="49%" alt="Eine Ausstellung zum Hitzestress bei Milchkühen; rechts der Kasten „Die Publikation“ mit Autorinnen und Autoren, Datum, Zeitschrift, Schlagwörtern, Lizenz CC BY 4.0 und dem Link mit DOI">
  <img src="medien/rundgang-3-grafik.png" width="49%" alt="Grafik zum Anklicken: der Magen eines Wiederkäuers mit fünf nummerierten Punkten, Punkt 4 gewählt, rechts die Erklärung zum Blättermagen">
  <img src="medien/rundgang-4-raetsel.png" width="49%" alt="Bilderrätsel nach der Antwort: „Richtig!“ mit Häkchen und einer Erklärung, warum die Kuh wiederkäut">
  <img src="medien/rundgang-6-redaktion.png" width="49%" alt="Redaktion: ein Quiz im Formular mit Deutsch und Englisch nebeneinander, rechts die Vorschau, oben „Geändert · Version 3“">
</p>

<sub>Bilder aus dem Rundgang vom 16.11.2026: Ausstellung mit Studie, Grafik, Rätsel, Redaktion.</sub>

## Was die Plattform kann, läuft hier schon

Kurz: Jede Zeile ist umgesetzt und läuft. Jede Zahl stammt aus dem Messlauf vom 16.11.2026
([Messprotokoll](nachweis/PROTOKOLL.md), Rohdaten [`nachweis/messwerte.json`](nachweis/messwerte.json)). Alle
Personen im Messlauf sind simuliert: Ein Skript klickt im Browser und schickt die Last.

| Was Sie brauchen | Läuft hier schon | Gemessen am 16.11.2026 |
|---|---|---|
| Inhalte in drei Ebenen | Tierart (Kategorie) → Thema (Schwerpunkt) → Ausstellung; anlegen, umbenennen, sortieren, abschalten in der Redaktion, nichts davon steht im Code | heute 3 Kategorien, 5 Schwerpunkte, 5 Ausstellungen |
| Forschung, die stimmt | jede Ausstellung fasst eine begutachtete, frei lizenzierte Übersichtsarbeit zusammen: Titel, Autorinnen und Autoren, Datum, Kurzbeschreibung, Schlagwörter, DOI, Lizenz | 101 Belege mit 153 wörtlichen Zitaten aus den Quellen ([BELEGE.md](inhalte/BELEGE.md)) |
| Bilder, Ton, Video, PDF | jedes Medium mit Urheber und Lizenz; Bilder in drei Größen mit festen Maßen; Video mit Untertiteln; Audio und Video auch als Text beschrieben; Herunterladen je Datei abschaltbar | Layout springt beim Laden kaum: höchstens 0,05 auf Startseite und Ausstellung (gut ist unter 0,1) |
| Grafiken zum Anklicken | Bild mit nummerierten Punkten (Magen eines Wiederkäuers) und Balkendiagramm aus einer Tabelle (Atmung bei Hitze); beide in der Redaktion pflegbar, beide auch als Text | – |
| Rätsel mit Erklärung | fünf Formen: Quiz, Mehrfachauswahl, Richtig/Falsch, Bilderrätsel, Zuordnung; Rückmeldung sofort, in Zeichen und Worten, mit Erklärung aus der Quelle | alle fünf je richtig und falsch beantwortet, Rückmeldung jedes Mal wie erwartet |
| Spielerisch, nie Pflicht | Entdeckerpass mit Stempeln; jeder Inhalt ist auch ohne Rätsel erreichbar; der Fortschritt bleibt im Browser | – |
| Redaktion ohne Programmierung | Formulare für jede Art von Inhalt, Deutsch und Englisch nebeneinander; „Prüfen“ nennt Fehler in Worten; Vorschau vor dem Veröffentlichen; jede Speicherung eine Version, alte Versionen zurückholbar | im Browser durchgespielt: Autorin speichert, darf nicht veröffentlichen; Redaktion prüft in der Vorschau, veröffentlicht, holt den alten Stand zurück |
| Rollen und Protokoll | Autorin/Autor (Entwürfe), Redaktion (veröffentlichen), Administration (Konten, Einstellungen); Protokoll aller sicherheitsrelevanten Ereignisse | 7 Protokolleinträge im durchgespielten Ablauf |
| Deutsch und Englisch | der Sprachwechsel bleibt auf derselben Seite, an derselben Stelle, mit derselben Suche | Ausstellung zum Hitzestress: Bildlauf vorher und nachher 2.773 px |
| Barrierefreiheit | Tastatur, sichtbarer Fokus, Alternativtexte, Untertitel, Textfassungen der Grafiken, Kontraste | 0 von axe-core 4.10.2 gefundene Verstöße (WCAG 2.1 AA) in 107 Ansichten; Quiz mit 4 Fragen nur mit der Tastatur in 50 Tastendrücken gelöst, Fokus in 38 von 38 Schritten sichtbar |
| Statistik ohne Cookies | Aufrufe, beliebte Themen, Rätsel begonnen und gelöst, Lesezeit in Stufen, Sprache; ohne Cookies, ohne IP-Adresse, nur Summen je Tag; jede Zählung abschaltbar | – |
| Schnell und schlank | keine Fremdbibliotheken, Seiten ohne Build-Schritt | Startseite beim ersten Aufruf 363 KB am Rechner, 296 KB am Telefon; simuliert: 50 gleichzeitige Abrufe 20 s lang, 1.912 Antworten je Sekunde, 0 Fehler, 95 % in höchstens 31,4 ms (alles auf einem Rechner) |
| Geprüfte Qualität | automatische Tests, Browser-Prüflauf mit einem Befehl wiederholbar | 54 von 54 Tests bestanden |

## In zwei Minuten selbst prüfen

Kurz: Eine Online-Vorführung gibt es nicht; die Plattform startet mit einem Befehl auf Ihrem Rechner.

Mit [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows, macOS oder Linux):

```bash
git clone https://github.com/panoherbe/hofwissen.git
cd hofwissen
docker compose up -d --build
```

Dann http://localhost:8080/de/ öffnen. Die Redaktion liegt unter http://localhost:8080/redaktion: Konten **admin**,
**redaktion** oder **autor**, Passwort **vorfuehrung-2026** (nur für diese Vorführung; für einen echten Einsatz
abschalten, siehe „Für Ihre IT“).

Zum Ausprobieren: als „autor“ unter „Interaktive Elemente“ ein Quiz öffnen, eine Frage ändern, „Speichern“. Dann als
„redaktion“ in der Vorschau ansehen, „Veröffentlichen“, und unter „Versionen“ den alten Stand zurückholen.

Den ganzen Messlauf wiederholen (Tests, Browser, Barrierefreiheit, Last; etwa fünf Minuten):

```bash
docker compose -p hofwissen-nachweis -f compose.nachweis.yaml up --build --abort-on-container-exit --exit-code-from messung
docker compose -p hofwissen-nachweis -f compose.nachweis.yaml down -v
```

## Was Sie heute schon prüfen können

Kurz: Inhalte, Redaktion und Messung liegen offen.

- **Die Inhalte stimmen.** Jede Aussage einer Ausstellung steht in der genannten Studie: [BELEGE.md](inhalte/BELEGE.md)
  zitiert sie wörtlich mit Fundstelle, [QUELLEN.md](inhalte/QUELLEN.md) nennt Lizenz und Prüfweg jeder Datei.
- **Die Redaktion braucht keinen Code.** Kategorien, Schwerpunkte, Ausstellungen, Publikationen, Medien, Rätsel,
  Grafiken und Seiten sind Formulare ([Redaktionshandbuch](docs/REDAKTION.md)).
- **Die Messung ist wiederholbar.** Ein Befehl startet App, Browser und Messlauf und schreibt das Protokoll neu.

## Text des Rundgangs

<details>
<summary>Die Sätze im Video (aufklappen)</summary>

Sechs Szenen. Oben rechts steht die ganze Zeit: github.com/panoherbe/hofwissen.

| ab | Satz (klein darunter) | Was man sieht |
|---|---|---|
| 0:00 | Forschung über Nutztiere, für alle verständlich. | die Startseite, dann die Liste aller Ausstellungen; eine wird gewählt |
| 0:06 | Jede Ausstellung erzählt eine Studie. *(Mit Autorinnen und Autoren, DOI und Lizenz; jede Aussage ist belegt.)* | die Ausstellung „Wenn es der Kuh zu heiß wird“, dann der Kasten „Die Publikation“ mit Lizenz und DOI |
| 0:16 | Grafiken zum Anklicken. *(Jeder Punkt erklärt einen Teil; alles gibt es auch als Text.)* | der Magen eines Wiederkäuers; Punkt 2 (Pansen) und Punkt 4 (Blättermagen) werden angeklickt |
| 0:27 | Kleine Rätsel, mit Erklärung aus der Studie. *(Freiwillig: Alle Inhalte sind auch ohne Rätsel erreichbar.)* | ein Bilderrätsel: „Sie käut wieder“ gewählt, „Antwort prüfen“, „Richtig!“ mit Erklärung |
| 0:37 | Suchen, auf Deutsch und Englisch. *(ab 0:44: Der Sprachwechsel bleibt auf derselben Seite, mit derselben Suche.)* | Suche nach „Methan“, ein Treffer; Wechsel auf Englisch, derselbe Treffer |
| 0:52 | Die Redaktion pflegt alles, ohne Programmierung. *(Formulare auf Deutsch und Englisch, rechts die Vorschau; ab 1:01: Jede Speicherung ist eine Version; öffentlich wird es erst nach Freigabe.)* | ein Quiz im Formular: die erste Frage wird geändert, die Vorschau zeigt es sofort; „Speichern“, oben „Geändert · Version 3“ |

</details>

## Was der Prototyp noch nicht ist

Kurz: Ein laufender, geprüfter Anfang; für den Betrieb kommen die üblichen Schritte dazu.

- **Ein Prototyp, kein Betrieb.** Er läuft auf einem einzelnen Rechner; mit einer echten Redaktion und mit Publikum ist
  er noch nicht erprobt.
- **Barrierefreiheit automatisch geprüft.** axe-core findet nicht jeden Fehler; ein Test mit Bildschirmlesern und ein
  BITV-Test gehören zum nächsten Schritt. Gemessen ist Chrome; Firefox, Safari und Edge sind der nächste Prüfschritt.
- **Medien:** Die Erstbefüllung liegt in drei Bildgrößen vor (`tools/medien.sh`); neu hochgeladene Bilder bleiben in
  ihrer Originalgröße. Untertitel werden als Text im Formular gepflegt.
- **Anmeldung:** eigene Konten mit Passwort. Ein zentrales Anmeldesystem (SAML oder OpenID Connect) wird bei Bedarf
  angeschlossen; das betrifft nur die Anmeldung ([Architektur](docs/ARCHITEKTUR.md)).
- **Inhalte:** fünf Beispiel-Ausstellungen. Die Texte sind Zusammenfassungen und ersetzen keine fachliche Abnahme durch
  die Autorinnen und Autoren der Studien.

Für einen Einsatz kommen dazu: Feinkonzept mit der Redaktion, Gestaltung im Erscheinungsbild der Einrichtung, Test mit
Bildschirmlesern und in allen gängigen Browsern, Lasttest mit abgestimmten Zielwerten, Betrieb über HTTPS in einem
Rechenzentrum in Deutschland, Handbücher und Schulung.

## Kontakt

Projektseite mit Video: [panoherbe.com/projekte/hofwissen](https://www.panoherbe.com/projekte/hofwissen) ·
[panoherbe.com](https://www.panoherbe.com) · Panagiotis Herbe

---

## Für Ihre IT

Kurz: ein kleiner Node.js-Server ohne Fremdbibliotheken, eine SQLite-Datei, ein Container.

| | |
|---|---|
| Server | Node.js 24, nur Bordmittel (`node:http`, `node:sqlite`, `node:crypto`), keine Abhängigkeiten |
| Daten | eine SQLite-Datei (WAL), Volltextsuche FTS5; Dateien mit Prüfsumme im Namen |
| Oberfläche | HTML, CSS, JavaScript-Module ohne Build-Schritt; Schriften Source Serif 4 und Source Sans 3 (OFL) |
| Sicherheit | Content-Security-Policy ohne Inline-Skripte, scrypt-Passwörter, HttpOnly-/SameSite-Cookies, Bremse gegen Durchprobieren, Protokoll |
| Betrieb | `docker compose up -d`; Daten im Volume `daten`; Gesundheitsprüfung `/api/gesundheit` |
| Einstellungen | `HW_DEMO` (Vorführkonten, `0` schaltet sie ab), `HW_DEMO_PASSWORT`, `HW_SICHERE_COOKIES=1` hinter HTTPS, `PORT`, `HW_DATEN` |
| Tests | `docker compose run --rm test` |
| Aufbau | [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md), Redaktion: [docs/REDAKTION.md](docs/REDAKTION.md) |
| Nachweise | Messlauf vom 16.11.2026, 13:35 Uhr, Version 0.1.0 ([PROTOKOLL.md](nachweis/PROTOKOLL.md)); danach wurden nur Kommentare, Dokumentation und der Name eines Bildes geändert, die 54 Tests liefen am selben Tag erneut grün ([Testlauf](nachweis/tests-2026-11-16-veroeffentlichung.txt)) |
| Rundgang | aufgenommen mit Playwright (Chromium) in einer frischen Installation; Haltezeiten nach Lesetempo (höchstens 14 Zeichen je Sekunde) |

## Lizenz

Quellcode: GNU AGPL-3.0-only ([`LICENSE`](LICENSE)), vom ersten Commit an. Auftraggeber erhalten im Auftrag die
vertraglich vereinbarten Rechte.

Inhalte: Die Texte der Ausstellungen fassen Studien unter CC BY 4.0 zusammen; die Texte der Grafik zum Magen stützen
sich auf Wikipedia (CC BY-SA 4.0). Bilder, Ton und Video aus Wikimedia Commons und das PDF der Studie tragen ihre
eigene Lizenz (gemeinfrei, CC0, CC BY 4.0, CC BY-SA 2.0, 3.0 oder 4.0), genannt an jedem Medium und in
[QUELLEN.md](inhalte/QUELLEN.md). Rundgang und Bilder in `medien/` zeigen diese Fotos mit ihrer eigenen Lizenz.
Schriften: SIL Open Font License 1.1.

© 2026 Panagiotis Herbe
