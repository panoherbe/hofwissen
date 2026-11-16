// Kleine Bausteine der Oberfläche. Inhalte der Redaktion werden nie als HTML eingefügt, sondern als Text-Knoten:
// Ein Eintrag kann so kein Skript in die Seite bringen.

/** Element erzeugen: h('button', { class: 'knopf', onclick }, 'Text', kindElement) */
export function h(tag, attrs = {}, ...kinder) {
  const el = tag === 'svg' || attrs?.svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (k === 'svg' || v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.setAttribute('class', v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  for (const kind of kinder.flat(Infinity)) {
    if (kind === undefined || kind === null || kind === false) continue;
    el.append(kind instanceof Node ? kind : document.createTextNode(String(kind)));
  }
  return el;
}

/** Fließtext mit **fett** und Absätzen (Leerzeile); alles andere bleibt Text. */
export function textBloecke(text, attrs = {}) {
  if (!text) return [];
  return String(text).split(/\n{2,}/).map((absatz) => h('p', attrs, absatz.split('\n').flatMap((zeile, i) => [
    i > 0 ? h('br') : null,
    ...zeile.split(/(\*\*[^*]+\*\*)/).map((teil) => (/^\*\*[^*]+\*\*$/.test(teil) ? h('strong', {}, teil.slice(2, -2)) : teil)),
  ])));
}

export const bewegung = () => !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Kurze Meldung für Bildschirmleser und als sichtbarer Hinweis unten. */
export function melde(text, art = 'info') {
  let box = document.getElementById('meldung');
  if (!box) {
    box = h('div', { id: 'meldung', class: 'meldung', role: 'status', 'aria-live': 'polite' });
    document.body.append(box);
  }
  box.className = `meldung meldung-${art} sichtbar`;
  box.textContent = text;
  clearTimeout(melde.timer);
  melde.timer = setTimeout(() => box.classList.remove('sichtbar'), 4500);
}

/** Nur für Bildschirmleser ansagen. */
export function sage(text) {
  let box = document.getElementById('ansage');
  if (!box) {
    box = h('div', { id: 'ansage', class: 'nur-vorlesen', role: 'status', 'aria-live': 'polite' });
    document.body.append(box);
  }
  box.textContent = '';
  setTimeout(() => { box.textContent = text; }, 30);
}

export function leere(el, ...neu) {
  el.replaceChildren(...neu.flat(Infinity).filter(Boolean));
  return el;
}

/** Fokus auf ein Element (z. B. die neue Überschrift), ohne dass es dauerhaft im Tab-Ablauf steht. */
export function fokus(el, scroll = true) {
  if (!el) return;
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: !scroll });
}

let zaehlerId = 0;
export const neueId = (praefix = 'id') => `${praefix}-${++zaehlerId}`;

export async function api(methode, pfad, daten) {
  const antwort = await fetch(pfad, {
    method: methode,
    headers: daten === undefined ? {} : { 'Content-Type': 'application/json' },
    body: daten === undefined ? undefined : JSON.stringify(daten),
    credentials: 'same-origin',
  });
  const text = await antwort.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }
  if (!antwort.ok) {
    const e = new Error(json?.fehler ?? `Fehler ${antwort.status}`);
    e.status = antwort.status;
    e.daten = json;
    throw e;
  }
  return json;
}
