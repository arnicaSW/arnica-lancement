// Génère le SQL de la table « libelles » (codes → libellés français) à partir de src/content.ts.
// À relancer après avoir modifié les options des formulaires, puis exécuter le résultat
// dans Supabase (SQL Editor). Usage : node scripts/generate-libelles.mjs > libelles.sql
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'arnica-'));
const out = join(dir, 'content.cjs');
await build({ entryPoints: [new URL('../src/content.ts', import.meta.url).pathname], bundle: true, format: 'cjs', platform: 'node', outfile: out, logLevel: 'error' });
const c = createRequire(import.meta.url)(out);
rmSync(dir, { recursive: true, force: true });

const rows = [];
const add = (q, opts) => (opts || []).forEach((o) => rows.push([q, o.value ?? o.id, o.label]));
for (const step of c.survey.steps) for (const q of step.questions) { add(q.id, q.options); if (q.noneOption) add(q.id, [q.noneOption]); }
add('usedAids', c.survey.steps.flatMap((s) => s.questions).find((q) => q.id === 'knownAids').options);
for (let n = 1; n <= 5; n++) rows.push(['satisfaction', String(n), `${n} / 5`]);
add('interest_profession', c.form.professions);
add('interest_establishment', c.form.establishmentTypes);
add('categories', c.categories.items);

const esc = (s) => String(s).replace(/'/g, "''").replace(/ /g, ' ');
const uniq = new Map(rows.map((r) => [`${r[0]}|${r[1]}`, r]));
console.log(
  'insert into public.libelles (question, code, libelle) values\n' +
    [...uniq.values()].map((r) => `  ('${esc(r[0])}', '${esc(r[1])}', '${esc(r[2])}')`).join(',\n') +
    '\non conflict (question, code) do update set libelle = excluded.libelle;',
);
