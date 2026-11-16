// Nutzungsstatistik ohne Cookies und ohne Personenbezug: Der Browser meldet nur „Ausstellung X aufgerufen“, „Quiz Y
// mit Ergebnis richtig beendet“, „etwa 1–3 Minuten gelesen“. Gespeichert werden Summen je Tag; keine IP-Adresse,
// keine Gerätekennung, kein Suchbegriff. Jede Zählung lässt sich in der Administration einzeln abschalten.

export const ZAEHLUNGEN = {
  aufruf: { label: 'Seitenaufrufe je Ausstellung und Seite', werte: ['-'] },
  interaktion: { label: 'Nutzung und Ergebnis der interaktiven Elemente', werte: ['begonnen', 'richtig', 'teilweise', 'falsch'] },
  verweildauer: { label: 'Lesezeit je Ausstellung in Stufen (unter 30 s, 30 s–3 min, über 3 min)', werte: ['kurz', 'mittel', 'lang'] },
  suche: { label: 'Anzahl der Suchen (ohne Suchbegriff)', werte: ['-'] },
  sprache: { label: 'gewählte Sprache je Aufruf', werte: ['de', 'en'] },
};

export function erstelleStatistik(db) {
  const einstellung = (k, standard) => db.prepare('SELECT wert FROM einstellung WHERE schluessel = ?').get(k)?.wert ?? standard;
  const an = (art) => einstellung(`statistik.${art}`, '1') === '1';
  const plus = db.prepare(`INSERT INTO zaehler (tag, art, ziel, wert, anzahl) VALUES (?, ?, ?, ?, 1)
    ON CONFLICT (tag, art, ziel, wert) DO UPDATE SET anzahl = anzahl + 1`);

  /** Zählt ein Ereignis, wenn diese Zählung eingeschaltet ist und das Ereignis bekannt ist. */
  function zaehle(art, ziel, wert = '-', tag = new Date().toISOString().slice(0, 10)) {
    const z = ZAEHLUNGEN[art];
    if (!z || !an(art) || !z.werte.includes(wert)) return false;
    if (typeof ziel !== 'string' || !/^[a-z0-9-]{0,60}$/.test(ziel)) return false;
    plus.run(tag, art, ziel, wert);
    return true;
  }

  function konfiguration() {
    return {
      zaehlungen: Object.entries(ZAEHLUNGEN).map(([art, z]) => ({ art, label: z.label, an: an(art) })),
      aufbewahrungTage: Number(einstellung('statistik.aufbewahrung_tage', '400')),
      nieGespeichert: ['IP-Adressen', 'Cookies oder Gerätekennungen', 'Suchbegriffe', 'Namen oder Konten der Besucherinnen und Besucher'],
    };
  }

  function raeumeAuf(jetzt = new Date()) {
    const tage = Number(einstellung('statistik.aufbewahrung_tage', '400'));
    const grenze = new Date(jetzt.getTime() - tage * 86400000).toISOString().slice(0, 10);
    return db.prepare('DELETE FROM zaehler WHERE tag < ?').run(grenze).changes;
  }

  /** Auswertung für die Redaktion: Summen über einen Zeitraum. */
  function auswertung(tage = 30, jetzt = new Date()) {
    const ab = new Date(jetzt.getTime() - (tage - 1) * 86400000).toISOString().slice(0, 10);
    const q = (sql, ...p) => db.prepare(sql).all(ab, ...p);
    const aufrufeJeTag = q(`SELECT tag, sum(anzahl) AS n FROM zaehler WHERE tag >= ? AND art = 'aufruf' GROUP BY tag ORDER BY tag`);
    const beliebt = q(`SELECT ziel, sum(anzahl) AS n FROM zaehler WHERE tag >= ? AND art = 'aufruf' AND ziel != '' GROUP BY ziel ORDER BY n DESC LIMIT 10`);
    const inter = q(`SELECT ziel, wert, sum(anzahl) AS n FROM zaehler WHERE tag >= ? AND art = 'interaktion' GROUP BY ziel, wert`);
    const jeInteraktion = {};
    for (const z of inter) (jeInteraktion[z.ziel] ??= { begonnen: 0, richtig: 0, teilweise: 0, falsch: 0 })[z.wert] = z.n;
    const verweil = q(`SELECT ziel, wert, sum(anzahl) AS n FROM zaehler WHERE tag >= ? AND art = 'verweildauer' GROUP BY ziel, wert`);
    const jeVerweil = {};
    for (const z of verweil) (jeVerweil[z.ziel] ??= { kurz: 0, mittel: 0, lang: 0 })[z.wert] = z.n;
    const summe = (art) => q(`SELECT coalesce(sum(anzahl), 0) AS n FROM zaehler WHERE tag >= ? AND art = ?`, art)[0].n;
    const sprachen = Object.fromEntries(q(`SELECT wert, sum(anzahl) AS n FROM zaehler WHERE tag >= ? AND art = 'sprache' GROUP BY wert`).map((z) => [z.wert, z.n]));
    return {
      zeitraum: { ab, bis: jetzt.toISOString().slice(0, 10), tage },
      summen: { aufrufe: summe('aufruf'), suchen: summe('suche'), interaktionen: summe('interaktion') },
      aufrufeJeTag, beliebt,
      interaktionen: Object.entries(jeInteraktion).map(([ziel, w]) => {
        const fertig = w.richtig + w.teilweise + w.falsch;
        return { ziel, ...w, fertig, erfolgsquote: fertig ? w.richtig / fertig : null };
      }).sort((a, b) => b.begonnen - a.begonnen),
      verweildauer: jeVerweil,
      sprachen,
      konfiguration: konfiguration(),
    };
  }

  return { zaehle, konfiguration, auswertung, raeumeAuf, an };
}
