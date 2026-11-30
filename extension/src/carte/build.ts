// Construit la carte : Claude travaille, l'extension vérifie (format + couverture), Claude reprend ce qui manque.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { checkAll } from '../project/checkAll';
import { runClaude, type RunOptions } from './run';
import { fill } from './templates';

const ROUNDS = 3;
const MARK = '## Carte du projet (.docia)';

// Prépare le projet : dossier .docia, réglages, consignes dans CLAUDE.md (une seule fois).
export function prepare(dir: string, extPath: string): void {
  mkdirSync(join(dir, '.docia', 'levels'), { recursive: true });
  const cfg = join(dir, '.docia', 'docia.json');
  if (!existsSync(cfg)) writeFileSync(cfg, `${JSON.stringify({ name: basename(dir), ignore: ['CLAUDE.md'] }, null, 2)}\n`);
  const md = join(dir, 'CLAUDE.md');
  const old = existsSync(md) ? readFileSync(md, 'utf8') : '';
  if (!old.includes(MARK)) writeFileSync(md, `${old ? `${old.trimEnd()}\n\n` : ''}${fill(extPath, 'claude-section.md')}`);
}

export interface BuildResult { ok: boolean; message: string; left: string[] }

export async function buildMap(extPath: string, o: RunOptions): Promise<BuildResult> {
  prepare(o.dir, extPath);
  const base = fill(extPath, 'carte.md');
  const todo = (items: string[]): string => `La carte .docia n'est pas finie. Il reste :\n${items.map(l => `- ${l}`).join('\n')}\n\n`
    + `Complète-la en suivant ces consignes :\n\n${base}`;
  // Carte déjà là : Claude reçoit tout de suite ce qu'il faut corriger.
  const hasViews = readdirSync(join(o.dir, '.docia', 'levels')).some(f => f.endsWith('.json'));
  const before = checkAll(o.dir);
  let left: string[] = hasViews ? [...before.errors.map(e => `ERREUR ${e}`), ...before.advice] : [];
  let prompt = left.length ? todo(left) : base;
  for (let round = 1; round <= ROUNDS; round++) {
    o.onStep(round === 1 ? 'L’IA lit le projet…' : `Tour ${round} : ${left.length} point(s) à compléter`);
    const r = await runClaude(prompt, o);
    if (!r.ok) return { ok: false, message: r.error === 'annulé' ? 'Construction annulée.' : `Échec : ${r.error ?? ''}`, left };
    // Vérification indépendante de Claude.
    const rep = checkAll(o.dir);
    left = [...rep.errors.map(e => `ERREUR ${e}`), ...rep.advice];
    if (!left.length) return { ok: true, message: 'Schéma terminé.', left };
    prompt = todo(left);
  }
  return { ok: false, message: `Schéma incomplet après ${ROUNDS} tours : ${left.length} point(s) restent.`, left };
}
