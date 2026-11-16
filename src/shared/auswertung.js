// Auswertung der interaktiven Elemente, gleich für Browser und Tests. Eine Antwort ist immer eine einfache Struktur:
//   quiz:          [Index der gewählten Antwort je Frage]
//   mehrfach:      [Indizes aller angekreuzten Antworten]
//   richtigfalsch: [true/false je Aussage]
//   bilderraetsel: Index der gewählten Antwort
//   zuordnung:     [Index des gewählten Ziels je Begriff]
// Ergebnis: { punkte, max, stufe: 'richtig' | 'teilweise' | 'falsch', je: [{ richtig, erwartet }] }

export function stufe(punkte, max) {
  if (max > 0 && punkte >= max) return 'richtig';
  return punkte > 0 ? 'teilweise' : 'falsch';
}

export function werteAus(el, antwort) {
  switch (el.typ) {
    case 'quiz': {
      const je = el.fragen.map((q, i) => {
        const erwartet = q.optionen.findIndex((o) => o.richtig);
        return { richtig: antwort?.[i] === erwartet, erwartet };
      });
      return ergebnis(je);
    }
    case 'mehrfach': {
      // Jede Antwort zählt einzeln: richtig angekreuzt oder richtig frei gelassen
      const gewaehlt = new Set(antwort ?? []);
      const je = el.optionen.map((o, i) => ({ richtig: gewaehlt.has(i) === Boolean(o.richtig), erwartet: Boolean(o.richtig) }));
      return ergebnis(je);
    }
    case 'richtigfalsch': {
      const je = el.aussagen.map((a, i) => ({ richtig: antwort?.[i] === Boolean(a.richtig), erwartet: Boolean(a.richtig) }));
      return ergebnis(je);
    }
    case 'bilderraetsel': {
      const erwartet = el.optionen.findIndex((o) => o.richtig);
      return ergebnis([{ richtig: antwort === erwartet, erwartet }]);
    }
    case 'zuordnung': {
      const je = el.paare.map((_, i) => ({ richtig: antwort?.[i] === i, erwartet: i }));
      return ergebnis(je);
    }
    default:
      throw new Error(`Unbekannte Art: ${el.typ}`);
  }
}

function ergebnis(je) {
  const punkte = je.filter((x) => x.richtig).length;
  return { punkte, max: je.length, stufe: stufe(punkte, je.length), je };
}

/** Reihenfolge der Ziele einer Zuordnung, gemischt, aber für denselben Text immer gleich (kein Zufall im Test). */
export function mischung(n, salz = '') {
  const idx = [...Array(n).keys()];
  let h = 2166136261;
  for (const c of String(salz)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  for (let i = n - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    const j = h % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  // Nie die Ausgangsreihenfolge zeigen, sonst wäre die Lösung abzulesen
  if (n > 1 && idx.every((v, i) => v === i)) idx.push(idx.shift());
  return idx;
}
