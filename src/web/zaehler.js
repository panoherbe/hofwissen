// Meldet Ereignisse für die Nutzungsstatistik: ohne Cookie, ohne Kennung, gebündelt mit sendBeacon. Was gezählt wird,
// entscheidet der Server (in der Administration abschaltbar).

const schlange = [];
let timer = null;

export function zaehle(art, ziel = '', wert = '-') {
  schlange.push({ art, ziel, wert });
  clearTimeout(timer);
  timer = setTimeout(senden, 1500);
}

export function senden() {
  if (!schlange.length) return;
  const daten = JSON.stringify(schlange.splice(0, 20));
  if (!navigator.sendBeacon?.('/api/o/zaehle', new Blob([daten], { type: 'text/plain' }))) {
    fetch('/api/o/zaehle', { method: 'POST', body: daten, keepalive: true }).catch(() => {});
  }
}

// Lesezeit einer Ausstellung in drei groben Stufen; endet beim Verlassen der Seite oder wenn der Tab verborgen wird
let lesen = null;
export function beginneLesen(slug) {
  endeLesen();
  lesen = { slug, ab: Date.now() };
}
export function endeLesen() {
  if (!lesen) return;
  const ms = Date.now() - lesen.ab;
  zaehle('verweildauer', lesen.slug, ms < 30000 ? 'kurz' : ms < 180000 ? 'mittel' : 'lang');
  lesen = null;
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { endeLesen(); senden(); }
});
