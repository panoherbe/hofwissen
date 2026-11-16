// Formulare der Redaktion, erzeugt aus dem Inhaltsmodell (shared/modell.js). Jede Eingabe schreibt sofort in den
// Arbeitsstand; Fehlermeldungen der Prüfung landen am Feld (aria-invalid, aria-describedby) und in einer Liste oben.

import { h, leere, neueId } from './ui.js';
import { felder as felderVon, ARTEN } from '../shared/modell.js';

const SPR = [['de', 'Deutsch'], ['en', 'English']];

/** Wert an einem Pfad wie "fragen.0.optionen.1.text.de" lesen oder setzen. */
export function lies(obj, pfad) {
  return pfad.split('.').reduce((o, k) => (o === undefined || o === null ? undefined : o[k]), obj);
}
export function setze(obj, pfad, wert) {
  const teile = pfad.split('.');
  let o = obj;
  teile.slice(0, -1).forEach((k, i) => {
    if (o[k] === undefined || o[k] === null) o[k] = /^\d+$/.test(teile[i + 1]) ? [] : {};
    o = o[k];
  });
  const letzter = teile.at(-1);
  if (wert === undefined) delete o[letzter]; else o[letzter] = wert;
}

/**
 * Baut das Formular. kontext: { art, doc (wird verändert), optionen(art, filter) → [{slug, titel}],
 * hochladen(file) → Promise<dateiInfo>, aenderung(), neuZeichnen() }
 */
export function formular(kontext) {
  const { art, doc } = kontext;
  const wurzel = h('div', { class: 'formular' });
  for (const f of felderVon(art, doc)) wurzel.append(feld(f, f.name, kontext));
  return wurzel;
}

function beschriftung(f, id, zusatz = '') {
  return h('label', { for: id, class: 'feld-label' }, f.label, zusatz ? h('span', { class: 'feld-sprache' }, ` ${zusatz}`) : null, f.pflicht && zusatz !== 'English' ? h('span', { class: 'pflicht', title: 'Pflichtfeld' }, ' *') : null);
}

const fehlerPlatz = (pfad) => h('p', { class: 'feld-fehler', id: `fehler-${pfad.replace(/\./g, '_')}`, 'data-fehler-fuer': pfad, hidden: true });

function eingabe(tag, attrs, pfad, kontext, lesen, schreiben) {
  const id = neueId('f');
  const el = h(tag, { id, 'data-pfad': pfad, 'aria-describedby': `fehler-${pfad.replace(/\./g, '_')}`, ...attrs });
  const w = lies(kontext.doc, pfad);
  lesen(el, w);
  el.addEventListener(tag === 'select' || attrs.type === 'checkbox' ? 'change' : 'input', () => { schreiben(el); kontext.aenderung(pfad); });
  return { el, id };
}

function textfeld(f, pfad, kontext, mehrzeilig) {
  const zeilen = SPR.map(([s, name]) => {
    const p = `${pfad}.${s}`;
    const { el, id } = eingabe(mehrzeilig ? 'textarea' : 'input', mehrzeilig ? { rows: mehrzeilig } : { type: 'text' }, p, kontext,
      (e, w) => { e.value = w ?? ''; }, (e) => setze(kontext.doc, p, e.value === '' ? undefined : e.value));
    return h('div', { class: 'feld-sprachspalte', lang: s }, beschriftung(f, id, name), el, fehlerPlatz(p));
  });
  return h('div', { class: 'feld feld-zweisprachig' }, zeilen);
}

function feld(f, pfad, kontext) {
  switch (f.typ) {
    case 'text': return textfeld(f, pfad, kontext, 0);
    case 'langtext': return textfeld(f, pfad, kontext, f.name === 'untertitel' ? 8 : 5);
    case 'zeilen': case 'schlagwoerter': {
      const trenn = f.typ === 'zeilen' ? '\n' : ', ';
      return h('div', { class: 'feld feld-zweisprachig' }, SPR.map(([s, name]) => {
        const p = `${pfad}.${s}`;
        const { el, id } = eingabe(f.typ === 'zeilen' ? 'textarea' : 'input', f.typ === 'zeilen' ? { rows: 6 } : { type: 'text' }, p, kontext,
          (e, w) => { e.value = (w ?? []).join(trenn); },
          (e) => {
            const liste = e.value.split(f.typ === 'zeilen' ? /\n/ : /,/).map((x) => x.trim()).filter(Boolean);
            setze(kontext.doc, p, liste.length ? liste : undefined);
          });
        return h('div', { class: 'feld-sprachspalte', lang: s }, beschriftung(f, id, name), el, fehlerPlatz(p));
      }));
    }
    case 'einzeilig': case 'url': case 'datum': {
      const { el, id } = eingabe('input', { type: f.typ === 'url' ? 'url' : f.typ === 'datum' ? 'date' : 'text' }, pfad, kontext,
        (e, w) => { e.value = w ?? ''; }, (e) => setze(kontext.doc, pfad, e.value.trim() === '' ? undefined : e.value.trim()));
      return h('div', { class: 'feld' }, beschriftung(f, id), el, fehlerPlatz(pfad));
    }
    case 'zeilenEinfach': {
      const { el, id } = eingabe('textarea', { rows: 3 }, pfad, kontext, (e, w) => { e.value = (w ?? []).join('\n'); },
        (e) => { const l = e.value.split('\n').map((x) => x.trim()).filter(Boolean); setze(kontext.doc, pfad, l.length ? l : undefined); });
      return h('div', { class: 'feld' }, beschriftung(f, id), el, fehlerPlatz(pfad));
    }
    case 'zahl': {
      const { el, id } = eingabe('input', { type: 'number', step: 'any', min: f.min, max: f.max, inputmode: 'decimal' }, pfad, kontext,
        (e, w) => { e.value = w ?? ''; }, (e) => setze(kontext.doc, pfad, e.value === '' ? undefined : Number(e.value)));
      return h('div', { class: 'feld feld-schmal' }, beschriftung(f, id), el, fehlerPlatz(pfad));
    }
    case 'bool': {
      const { el, id } = eingabe('input', { type: 'checkbox' }, pfad, kontext, (e, w) => { e.checked = Boolean(w); }, (e) => setze(kontext.doc, pfad, e.checked));
      return h('div', { class: 'feld feld-haken' }, el, h('label', { for: id }, f.label), fehlerPlatz(pfad));
    }
    case 'auswahl': {
      const typen = ARTEN[kontext.art].typen;
      const { el, id } = eingabe('select', {}, pfad, kontext, (e, w) => {
        e.append(h('option', { value: '' }, '– bitte wählen –'), ...f.werte.map((v) => h('option', { value: v, selected: v === w || undefined }, typen?.[v]?.label ?? v)));
      }, (e) => { setze(kontext.doc, pfad, e.value || undefined); kontext.neuZeichnen(); });
      return h('div', { class: 'feld' }, beschriftung(f, id), el, fehlerPlatz(pfad));
    }
    case 'ref': {
      const { el, id } = eingabe('select', {}, pfad, kontext, (e, w) => {
        e.append(h('option', { value: '' }, '– keine Auswahl –'), ...kontext.optionen(f.art, f.filter).map((o) => h('option', { value: o.slug, selected: o.slug === w || undefined }, `${o.titel} (${o.slug})`)));
      }, (e) => { setze(kontext.doc, pfad, e.value || undefined); if (f.name === 'medium') kontext.neuZeichnen(); });
      return h('div', { class: 'feld' }, beschriftung(f, id), el, fehlerPlatz(pfad));
    }
    case 'refs': return refs(f, pfad, kontext);
    case 'liste': return liste(f, pfad, kontext);
    case 'datei': return dateifeld(f, pfad, kontext);
    default: return h('p', {}, `Feldtyp ${f.typ} fehlt`);
  }
}

function refs(f, pfad, kontext) {
  const box = h('fieldset', { class: 'feld feld-refs', 'data-pfad': pfad });
  const zeichne = () => {
    const werte = lies(kontext.doc, pfad) ?? [];
    const alle = kontext.optionen(f.art, f.filter);
    const titel = (s) => alle.find((o) => o.slug === s)?.titel ?? s;
    const auswahlId = neueId('f');
    const verschiebe = (i, d) => { const w = [...werte]; [w[i], w[i + d]] = [w[i + d], w[i]]; setze(kontext.doc, pfad, w); kontext.aenderung(pfad); zeichne(); };
    leere(box,
      h('legend', { class: 'feld-label' }, f.label),
      werte.length ? h('ol', { class: 'refs-liste' }, werte.map((s, i) => h('li', {},
        h('span', {}, titel(s), h('span', { class: 'klein' }, ` (${s})`)),
        h('span', { class: 'mini-knoepfe' },
          h('button', { type: 'button', class: 'mini', disabled: i === 0 || undefined, 'aria-label': `${titel(s)} nach oben`, onclick: () => verschiebe(i, -1) }, '↑'),
          h('button', { type: 'button', class: 'mini', disabled: i === werte.length - 1 || undefined, 'aria-label': `${titel(s)} nach unten`, onclick: () => verschiebe(i, 1) }, '↓'),
          h('button', { type: 'button', class: 'mini', 'aria-label': `${titel(s)} entfernen`, onclick: () => { const w = werte.filter((_, j) => j !== i); setze(kontext.doc, pfad, w.length ? w : undefined); kontext.aenderung(pfad); zeichne(); } }, '×'))))) : h('p', { class: 'klein' }, 'Noch nichts ausgewählt.'),
      h('div', { class: 'refs-neu' },
        h('label', { for: auswahlId, class: 'nur-vorlesen' }, `${f.label}: hinzufügen`),
        h('select', { id: auswahlId, onchange: (e) => { if (!e.target.value) return; setze(kontext.doc, pfad, [...werte, e.target.value]); kontext.aenderung(pfad); zeichne(); box.querySelector('select')?.focus(); } },
          h('option', { value: '' }, '+ hinzufügen …'), alle.filter((o) => !werte.includes(o.slug) && !(kontext.art === f.art && o.slug === kontext.slug)).map((o) => h('option', { value: o.slug }, `${o.titel} (${o.slug})`)))),
      fehlerPlatz(pfad));
  };
  zeichne();
  return box;
}

function liste(f, pfad, kontext) {
  const box = h('fieldset', { class: 'feld feld-liste', 'data-pfad': pfad });
  const zeichne = () => {
    const werte = lies(kontext.doc, pfad) ?? [];
    const verschiebe = (i, d) => { const w = [...werte]; [w[i], w[i + d]] = [w[i + d], w[i]]; setze(kontext.doc, pfad, w); kontext.aenderung(pfad); zeichne(); };
    leere(box,
      h('legend', { class: 'feld-label' }, f.label, h('span', { class: 'klein' }, ` (${werte.length}${f.max ? ` von höchstens ${f.max}` : ''})`)),
      extraWerkzeug(f, pfad, kontext, zeichne),
      werte.map((_, i) => h('fieldset', { class: 'listen-eintrag' },
        h('legend', {}, `${f.einzeln} ${i + 1}`),
        h('div', { class: 'mini-knoepfe oben-rechts' },
          h('button', { type: 'button', class: 'mini', disabled: i === 0 || undefined, 'aria-label': `${f.einzeln} ${i + 1} nach oben`, onclick: () => verschiebe(i, -1) }, '↑'),
          h('button', { type: 'button', class: 'mini', disabled: i === werte.length - 1 || undefined, 'aria-label': `${f.einzeln} ${i + 1} nach unten`, onclick: () => verschiebe(i, 1) }, '↓'),
          h('button', { type: 'button', class: 'mini', 'aria-label': `${f.einzeln} ${i + 1} entfernen`, onclick: () => { setze(kontext.doc, pfad, werte.filter((_, j) => j !== i)); kontext.aenderung(pfad); zeichne(); } }, '×')),
        f.felder.map((u) => feld(u, `${pfad}.${i}.${u.name}`, kontext)))),
      f.max && werte.length >= f.max ? null : h('button', { type: 'button', class: 'knopf knopf-zweit knopf-klein', onclick: () => {
        const neu = vorlageFuer(f);
        setze(kontext.doc, pfad, [...werte, neu]);
        kontext.aenderung(pfad);
        zeichne();
        box.querySelectorAll('.listen-eintrag')[werte.length]?.querySelector('input, textarea, select')?.focus();
      } }, `+ ${f.einzeln} hinzufügen`),
      fehlerPlatz(pfad));
  };
  zeichne();
  return box;
}

/** Leerer Listeneintrag; Antwortlisten beginnen mit zwei Antworten. */
export function vorlageFuer(f) {
  const o = {};
  for (const u of f.felder) {
    if (u.typ === 'liste' && u.min) o[u.name] = Array.from({ length: u.min }, () => vorlageFuer(u));
    if (u.typ === 'bool') o[u.name] = false;
    if (u.typ === 'zahl' && u.pflicht) o[u.name] = 50;
  }
  return o;
}

/** Für Hotspot-Punkte: ins Bild klicken setzt x und y des gewählten Punktes. */
function extraWerkzeug(f, pfad, kontext, zeichneListe) {
  if (!(kontext.art === 'infografik' && kontext.doc.typ === 'hotspot' && f.name === 'punkte' && kontext.doc.medium)) return null;
  const m = kontext.bildVon?.(kontext.doc.medium);
  if (!m) return null;
  const punkte = lies(kontext.doc, pfad) ?? [];
  const wahlId = neueId('f');
  const wahl = h('select', { id: wahlId }, punkte.map((p, i) => h('option', { value: String(i) }, `Punkt ${i + 1}${p.titel?.de ? `: ${p.titel.de}` : ''}`)));
  const flaeche = h('div', { class: 'hotspot-bild setzen', style: { aspectRatio: m.breite ? `${m.breite} / ${m.hoehe}` : undefined } },
    h('img', { src: m.src, alt: '' }),
    punkte.map((p, i) => h('span', { class: 'hotspot-punkt statisch', style: { left: `${p.x}%`, top: `${p.y}%` }, 'aria-hidden': 'true' }, String(i + 1))));
  flaeche.addEventListener('click', (e) => {
    const r = flaeche.getBoundingClientRect();
    const i = Number(wahl.value);
    if (!punkte[i]) return;
    punkte[i].x = Math.round(((e.clientX - r.left) / r.width) * 1000) / 10;
    punkte[i].y = Math.round(((e.clientY - r.top) / r.height) * 1000) / 10;
    kontext.aenderung(`${pfad}.${i}.x`);
    zeichneListe();
  });
  return h('div', { class: 'hotspot-werkzeug' },
    h('p', { class: 'klein' }, 'Punkt wählen und dann ins Bild klicken; x und y unten werden gesetzt. Ohne Maus: die Zahlen direkt eintragen.'),
    punkte.length ? h('p', {}, h('label', { for: wahlId }, 'Punkt: '), wahl) : null,
    flaeche);
}

function dateifeld(f, pfad, kontext) {
  const id = neueId('f');
  const info = h('div', { class: 'datei-info' });
  const zeigeInfo = () => {
    const d = kontext.dateiVon?.(lies(kontext.doc, pfad));
    leere(info, d ? [
      d.typ === 'bild' ? h('img', { src: `/dateien/${d.varianten?.[480] ?? d.name}`, alt: '', class: 'datei-vorschau' }) : null,
      h('p', { class: 'klein' }, `${d.original} · ${d.mime} · ${Math.round(d.bytes / 1024)} KB${d.breite ? ` · ${d.breite} × ${d.hoehe} px` : ''}`),
    ] : h('p', { class: 'klein' }, 'Noch keine Datei.'));
  };
  const el = h('input', { type: 'file', id, 'data-pfad': pfad, accept: 'image/jpeg,image/png,image/webp,audio/ogg,audio/mpeg,audio/wav,video/webm,video/mp4,application/pdf', 'aria-describedby': `fehler-${pfad}` });
  el.addEventListener('change', async () => {
    const datei = el.files?.[0];
    if (!datei) return;
    try {
      const d = await kontext.hochladen(datei);
      setze(kontext.doc, pfad, d.name);
      kontext.aenderung(pfad);
      zeigeInfo();
    } catch (e) {
      const p = box.querySelector('.feld-fehler');
      p.hidden = false;
      p.textContent = e.message;
    }
  });
  zeigeInfo();
  const box = h('div', { class: 'feld' }, beschriftung(f, id), info, el, fehlerPlatz(pfad));
  return box;
}

/** Fehler der Prüfung an die Felder schreiben; liefert die Liste für oben. */
export function zeigeFehler(wurzel, fehler) {
  for (const p of wurzel.querySelectorAll('.feld-fehler')) { p.hidden = true; p.textContent = ''; }
  for (const el of wurzel.querySelectorAll('[aria-invalid]')) el.removeAttribute('aria-invalid');
  for (const f of fehler) {
    const platz = wurzel.querySelector(`[data-fehler-fuer="${CSS.escape(f.pfad)}"]`) ?? wurzel.querySelector(`[data-fehler-fuer="${CSS.escape(f.pfad.replace(/\.(de|en)$/, ''))}"]`);
    if (platz) { platz.hidden = false; platz.textContent = platz.textContent ? `${platz.textContent} ${f.meldung}` : f.meldung; }
    wurzel.querySelector(`[data-pfad="${CSS.escape(f.pfad)}"]`)?.setAttribute('aria-invalid', 'true');
  }
}
