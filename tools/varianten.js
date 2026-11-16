// Liest inhalte/medien/masse.tsv (von tools/medien.sh) und schreibt inhalte/medien/varianten.json für die Erstbefüllung.
import { readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
const dir = 'inhalte/medien';
const v = {};
for (const f of readdirSync(`${dir}/original`)) v[f] = { datei: `original/${f}` };
for (const zeile of readFileSync(`${dir}/masse.tsv`, 'utf8').trim().split('\n').filter(Boolean)) {
  const [f, b, h] = zeile.split(/\s+/);
  const s = f.replace(/\.[^.]+$/, '');
  // Angabe je echter Breite: ein 685 px breites Bild hat die Fassungen 480 und 685 (Datei -960, nicht vergrößert)
  const breite = Number(b);
  const varianten = {};
  for (const w of [480, 960, 1600]) {
    if (w < breite) varianten[w] = `${s}-${w}.webp`;
    else { varianten[breite] = `${s}-${w}.webp`; break; }
  }
  v[f] = { datei: `original/${f}`, breite: Number(b), hoehe: Number(h), varianten };
}
writeFileSync(`${dir}/varianten.json`, JSON.stringify(v, null, 1) + '\n');
unlinkSync(`${dir}/masse.tsv`);
console.log(`${Object.keys(v).length} Medien, davon ${Object.values(v).filter((x) => x.varianten).length} Bilder mit WebP-Fassungen`);
