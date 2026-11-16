// Entdeckerpass: Stempel für besuchte Ausstellungen und gelöste Rätsel. Der Stand liegt im Speicher der Seite; nur
// wenn die Person zustimmt, merkt ihn der Browser (localStorage). Nichts davon geht an den Server, und kein Inhalt
// hängt vom Pass ab.

const SCHLUESSEL = 'hofwissen.pass.v1';
const stand = { besucht: new Set(), geloest: new Set(), gemerkt: false };
const hoerer = new Set();

try {
  const roh = globalThis.localStorage?.getItem(SCHLUESSEL);
  if (roh) {
    const d = JSON.parse(roh);
    stand.besucht = new Set(d.besucht ?? []);
    stand.geloest = new Set(d.geloest ?? []);
    stand.gemerkt = true;
  }
} catch { /* Speicher nicht verfügbar: dann eben nur im Speicher der Seite */ }

function sichere() {
  if (stand.gemerkt) {
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify({ besucht: [...stand.besucht], geloest: [...stand.geloest] })); } catch { /* egal */ }
  }
  for (const f of hoerer) f(stand);
}

export const pass = {
  stand,
  beiAenderung: (f) => { hoerer.add(f); return () => hoerer.delete(f); },
  besuche(slug) { if (!stand.besucht.has(slug)) { stand.besucht.add(slug); sichere(); return true; } return false; },
  loese(slug) { if (!stand.geloest.has(slug)) { stand.geloest.add(slug); sichere(); return true; } return false; },
  merken() { stand.gemerkt = true; sichere(); },
  loeschen() {
    stand.besucht.clear(); stand.geloest.clear(); stand.gemerkt = false;
    try { localStorage.removeItem(SCHLUESSEL); } catch { /* egal */ }
    sichere();
  },
  anzahl: () => stand.besucht.size + stand.geloest.size,
};
