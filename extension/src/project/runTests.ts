// Lance les commandes de test d'un projet (Node seulement) et note les résultats dans .docia/results.json.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { resultsSchema, type Results, type TestDef, type TestResult } from '../core/format';
import { dociaDir } from './read';

const TAIL = 2000; // on garde la fin de la sortie : c'est là qu'est l'erreur
export const TEST_TIMEOUT_MS = 180_000;

// Une commande : code 0 = réussi, autre code = échec, impossible à lancer ou trop longue = erreur.
export function runCommand(dir: string, cmd: string, timeoutMs = TEST_TIMEOUT_MS, signal?: AbortSignal): Promise<Omit<TestResult, 'at'>> {
  const start = Date.now();
  return new Promise(resolve => {
    let out = '';
    let why: string | null = null;
    const proc = spawn(cmd, { cwd: dir, shell: true, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
      detached: process.platform !== 'win32' }); // Linux / Mac : groupe à part, pour tout arrêter d'un coup
    const stop = (reason: string): void => {
      why ??= reason;
      // Tuer aussi les programmes lancés par le shell : arbre de processus sous Windows, groupe ailleurs.
      if (!proc.pid) return;
      if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(proc.pid), '/t', '/f'], { windowsHide: true });
      else try { process.kill(-proc.pid, 'SIGKILL'); } catch { proc.kill('SIGKILL'); }
    };
    const timer = setTimeout(() => stop(`Trop long : arrêté après ${Math.round(timeoutMs / 1000)} s.`), timeoutMs);
    signal?.addEventListener('abort', () => stop('Annulé.'));
    const take = (d: Buffer): void => { out = (out + d.toString('utf8')).slice(-TAIL); };
    proc.stdout.on('data', take);
    proc.stderr.on('data', take);
    const end = (state: TestResult['state'], extra = ''): void => {
      clearTimeout(timer);
      resolve({ state, ms: Date.now() - start, output: `${extra}${out}`.trim().slice(-TAIL) || undefined });
    };
    proc.on('error', e => end('error', `Impossible de lancer : ${e.message}\n`));
    proc.on('close', code => end(why ? 'error' : code === 0 ? 'pass' : 'fail', why ? `${why}\n` : ''));
  });
}

export function readResults(dir: string): Results {
  try {
    const r = resultsSchema.safeParse(JSON.parse(readFileSync(join(dociaDir(dir), 'results.json'), 'utf8')));
    if (r.success) return r.data;
  } catch { /* pas encore de résultats */ }
  return { results: {} };
}

// Ajoute des résultats à ceux déjà notés.
export function writeResults(dir: string, add: Record<string, TestResult>): void {
  const all: Results = { results: { ...readResults(dir).results, ...add } };
  mkdirSync(dociaDir(dir), { recursive: true });
  writeFileSync(join(dociaDir(dir), 'results.json'), `${JSON.stringify(all, null, 2)}\n`);
}

export interface RunHooks { onStart?: (t: TestDef, index: number, total: number) => void; onDone?: () => void; signal?: AbortSignal }

// Un test après l'autre (pas de conflit de ports) ; chaque résultat est noté tout de suite.
export async function runTests(dir: string, defs: TestDef[], hooks: RunHooks = {}): Promise<Record<string, TestResult>> {
  const done: Record<string, TestResult> = {};
  for (const [i, t] of defs.entries()) {
    if (hooks.signal?.aborted) break;
    hooks.onStart?.(t, i, defs.length);
    const r = await runCommand(dir, t.run, TEST_TIMEOUT_MS, hooks.signal);
    done[t.id] = { ...r, at: new Date().toISOString() };
    writeResults(dir, { [t.id]: done[t.id] as TestResult });
    hooks.onDone?.();
  }
  return done;
}
