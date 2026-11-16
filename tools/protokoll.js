// Schreibt nachweis/PROTOKOLL.md aus nachweis/messwerte.json (dem Messlauf von test/e2e/nachweis.js).
//   docker run --rm -v "$PWD:/app" -w /app node:24-alpine node tools/protokoll.js
import { readFileSync, writeFileSync } from 'node:fs';

const m = JSON.parse(readFileSync('nachweis/messwerte.json', 'utf8'));
const z = (x, n = 0) => Number(x).toLocaleString('de-DE', { maximumFractionDigits: n, minimumFractionDigits: n });
const zeit = new Date(m.zeitpunkt).toLocaleString('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const ans = m.barrierefreiheit.ansichten;
const mitVerstoss = Object.entries(ans).filter(([, a]) => a.verstoesse.length);
const L = [];
L.push(`# Messprotokoll`, '', `Messlauf vom ${zeit} Uhr (deutsche Zeit), Version ${JSON.parse(readFileSync('package.json', 'utf8')).version}. ` +
  `Erzeugt von \`test/e2e/nachweis.js\` über \`compose.nachweis.yaml\`; Rohdaten in [\`messwerte.json\`](messwerte.json), Bilder in [\`bilder/\`](bilder/).`, '',
  `**${m.hinweis}** Umgebung: ${m.umgebung.browser}, Node.js ${m.umgebung.node}, ${m.umgebung.axe}. Alles lief in Containern auf einem Rechner.`, '');
L.push('## Ergebnis auf einen Blick', '', '| Was | Ergebnis |', '|---|---|');
if (m.tests) L.push(`| Automatische Tests | ${m.tests.bestanden} von ${m.tests.gesamt} bestanden, ${m.tests.fehlgeschlagen} fehlgeschlagen (${z(m.tests.dauerMs / 1000, 1)} s) |`);
L.push(`| Barrierefreiheit (axe-core, ${m.umgebung.axeRegeln}) | ${m.barrierefreiheit.zusammenfassung.ohneVerstoss} von ${m.barrierefreiheit.zusammenfassung.ansichten} Ansichten ohne Verstoß, ${m.barrierefreiheit.zusammenfassung.verstoesse} Verstöße |`);
if (m.tastatur.quiz) L.push(`| Nur Tastatur | Quiz mit ${m.tastatur.fragen} Fragen von oben bis zum Ergebnis in ${m.tastatur.tastendrueckeGesamt} Tastendrücken; Ergebnis „${m.tastatur.ergebnis}“; Rückmeldung in einer Ansage-Region: ${m.tastatur.rueckmeldungAngesagt ? 'ja' : 'nein'} |`);
if (m.fokus.tabSchritte) L.push(`| Sichtbarer Fokus | bei ${m.fokus.sichtbarerFokus} von ${m.fokus.tabSchritte} Tab-Schritten (Umriss mindestens 2 px) |`);
const sw = m.sprachwechsel;
if (sw.ausstellung) L.push(`| Sprachwechsel Ausstellung | ${sw.ausstellung.vorher} → ${sw.ausstellung.nachher}, Bildlauf ${sw.ausstellung.scrollVorher} → ${sw.ausstellung.scrollNachher} px, Fokus auf dem Umschalter: ${sw.ausstellung.fokusAufUmschalter ? 'ja' : 'nein'} |`);
if (sw.suche) L.push(`| Sprachwechsel Suche | ${sw.suche.adresse}, Suchfeld „${sw.suche.suchfeld}“, Sortierung „${sw.suche.sortierung}“ erhalten |`);
L.push(`| Layoutverschiebung (CLS) | ${Object.entries(m.layout).map(([k, v]) => `${k}: ${z(v, 3)}`).join(' · ')} (gut: unter 0,1) |`);
const ld = Object.entries(m.laden).filter(([k]) => k !== 'hinweis');
L.push(`| Übertragene Daten beim ersten Aufruf | ${ld.map(([k, v]) => `${k}: ${v.uebertragenKB} KB in ${v.anfragen} Anfragen`).join(' · ')} |`);
L.push(`| Alle Interaktionsformen | ${m.interaktionen.typen?.join(', ')}; je richtig und falsch beantwortet, Rückmeldung wie die Auswertungsregel: ${m.interaktionen.stimmig ? 'ja, in allen Fällen' : 'NEIN'} |`);
const r = m.redaktion;
if (r.versionen) L.push(`| Redaktion | Autorin ändert ein Quiz (Vorschau im Formular: ${r.vorschauImEditor ? 'ja' : 'nein'}), darf nicht veröffentlichen (Knopf sichtbar: ${r.autorSiehtVeroeffentlichen ? 'ja' : 'nein'}), öffentlich bleibt der alte Stand (${r.oeffentlichNochAlt ? 'ja' : 'nein'}); Pflichtfeld leer → „${r.fehlermeldung}“, Feld markiert (${r.feldMarkiert ? 'ja' : 'nein'}); Redaktion sieht den Entwurf in der Vorschau (${r.vorschauZeigtEntwurf ? 'ja' : 'nein'}), veröffentlicht (öffentlich neu: ${r.nachVeroeffentlichenOeffentlich ? 'ja' : 'nein'}), holt den alten Stand zurück (${r.wiederhergestellt ? 'ja' : 'nein'}); ${r.versionen} Versionen, ${r.protokollEintraege} Protokolleinträge |`);
L.push(`| Last (simuliert) | ${m.last.beschreibung}: ${z(m.last.anfragen)} Anfragen, ${z(m.last.jeSekunde)} je Sekunde, ${m.last.fehler} Fehler; Antwortzeit Median ${z(m.last.medianMs, 1)} ms, 95 % unter ${z(m.last.p95Ms, 1)} ms, 99 % unter ${z(m.last.p99Ms, 1)} ms |`);
L.push('', `Hinweise: ${m.laden.hinweis} ${m.barrierefreiheit.zusammenfassung.hinweis} Die Last lief im selben Rechner wie die App; sie zeigt, dass nichts klemmt, nicht die Leistung eines Rechenzentrums.`, '');
L.push('## Umfang', '', `${m.umfang.kategorien} Kategorien, ${m.umfang.schwerpunkte} Themenschwerpunkte, ${m.umfang.ausstellungen} Ausstellungen.`, '');
L.push('## Barrierefreiheit je Ansicht', '', '| Ansicht | Verstöße | bestandene Regeln |', '|---|---:|---:|');
for (const [k, a] of Object.entries(ans)) L.push(`| ${k} | ${a.verstoesse.length} | ${a.bestanden} |`);
if (mitVerstoss.length) { L.push('', '### Verstöße'); for (const [k, a] of mitVerstoss) L.push(`- ${k}: ${a.verstoesse.map((v) => `${v.id} (${v.stellen}×, z. B. \`${v.beispiel}\`)`).join('; ')}`); }
L.push('', '## Interaktionen im Einzelnen', '', '| Form | Element | Antwort | erwartet | angezeigt |', '|---|---|---|---|---|');
for (const [typ, liste] of Object.entries(m.interaktionen.je ?? {})) for (const x of liste) L.push(`| ${typ} | ${x.element} | ${x.antwort} | ${x.erwartet} | ${x.angezeigt} |`);
L.push('', '## Infografiken', '');
for (const [k, v] of Object.entries(m.infografik)) L.push(`- ${k} (${v.typ}, Ausstellung ${v.ausstellung}, ${v.punkte} Punkte/Werte): nach Klick auf den zweiten Punkt „${v.textNachKlick.replace(/\s+/g, ' ')} …“`);
if (m.fehler.length) L.push('', '## Fehler im Lauf', '', ...m.fehler.map((f) => `- ${f.split('\n')[0]}`));
writeFileSync('nachweis/PROTOKOLL.md', `${L.join('\n')}\n`);
console.log('nachweis/PROTOKOLL.md geschrieben');
