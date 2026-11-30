// Construit la carte : Claude travaille, l'extension vérifie (format + couverture), Claude reprend ce qui manque.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { checkAll } from '../project/checkAll';
import { runClaude, type RunOptions } from './run';
import { writeSkeleton } from '../project/skeleton';
import { fill } from './templates';

const ROUNDS = 3;
const EXPLORE_STEP = 'Explore le projet : point d\'entrée, fichiers principaux, qui appelle qui.';
const SKELETON_STEP = 'Lis `.docia/squelette.md` (fait par un script : tous les fichiers, leurs déclarations, les liens entre dossiers). '
  + 'Il te donne la vue d\'ensemble pour presque rien.\n'
  + '   - Pour détailler un dossier, ouvre son fichier `.docia/squelette/<dossier>.md`, pas les fichiers de code un par un.\n'
  + '   - Ouvre un vrai fichier de code seulement si le squelette ne suffit pas à comprendre son rôle. Ne lis pas tout le projet : c\'est lent et cher.';
const MARK ='## Carte du projet (.docia)';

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

// request : correction demandée sur la carte existante ; redo : on repart de zéro.
export interface BuildOptions extends RunOptions { request?: string; redo?: boolean; skeleton?: boolean }

// Efface l'ancienne carte (vues et notes « à relire ») avant de la refaire.
function wipe(dir: string): void {
  const levels = join(dir, '.docia', 'levels');
  for (const f of readdirSync(levels)) if (f.endsWith('.json')) rmSync(join(levels, f));
  rmSync(join(dir, '.docia', 'review.json'), { force: true });
}

export async function buildMap(extPath: string, o: BuildOptions): Promise<BuildResult> {
  prepare(o.dir, extPath);
  if (o.redo) wipe(o.dir);
  const withSkeleton = o.skeleton === true; // désactivé par défaut : plus cher que l'exploration de Claude (mesuré sur CodeIgniter)
  // Squelette à jour avant chaque construction (tous les fichiers lus par script, sans IA).
  if (withSkeleton) { o.onStep('Le script lit tous les fichiers…'); writeSkeleton(o.dir); }
  const base = fill(extPath, 'carte.md', { explorer: withSkeleton ? SKELETON_STEP : EXPLORE_STEP });
  const todo = (items: string[]): string => `La carte .docia n'est pas finie. Il reste :\n${items.map(l => `- ${l}`).join('\n')}\n\n`
    + `Complète-la en suivant ces consignes :\n\n${base}`;
  // Carte déjà là : Claude reçoit tout de suite ce qu'il faut corriger.
  const hasViews = readdirSync(join(o.dir, '.docia', 'levels')).some(f => f.endsWith('.json'));
  const before = checkAll(o.dir);
  let left: string[] = hasViews ? [...before.errors.map(e => `ERREUR ${e}`), ...before.advice] : [];
  let prompt = left.length ? todo(left) : base;
  if (o.request) {
    // Correction : Claude garde la carte et ne change que ce qui est demandé.
    const known = left.length ? `\nProblèmes déjà connus :\n${left.map(l => `- ${l}`).join('\n')}` : '';
    prompt = `La carte .docia existe déjà. L'utilisateur demande de la corriger :\n« ${o.request} »\n\nChange seulement ce qu'il faut, garde le reste tel quel.${known}\n\nConsignes de la carte :\n\n${base}`;
  }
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
