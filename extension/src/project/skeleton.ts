// Écrit .docia/squelette.md : lecture de tous les fichiers par script, l'IA n'a plus à les ouvrir un par un.
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { outlineOf } from '../core/outline';
import { langOf } from '../core/outlineRules';
import { buildSkeleton, type Entry } from '../core/skeleton';
import { listFiles } from './listFiles';
import { readProject } from './read';

const MAX_BYTES = 1_000_000;

export interface SkeletonInfo { files: number; chars: number; parts: number; ms: number }

export function writeSkeleton(dir: string): SkeletonInfo {
  const start = Date.now();
  const ignore = readProject(dir)?.project.config.ignore ?? [];
  const entries: Entry[] = listFiles(dir, ignore).map(path => {
    let text = '';
    try {
      const abs = join(dir, path);
      if (langOf(path) && statSync(abs).size <= MAX_BYTES) text = readFileSync(abs, 'utf8');
    } catch { /* fichier illisible : il reste dans la liste, sans détails */ }
    return { path, outline: outlineOf(path, text) };
  });
  const sk = buildSkeleton(entries);
  const parts = join(dir, '.docia', 'squelette');
  rmSync(parts, { recursive: true, force: true });
  mkdirSync(parts, { recursive: true });
  writeFileSync(join(dir, '.docia', 'squelette.md'), sk.index);
  for (const [name, text] of sk.parts) writeFileSync(join(parts, name), text);
  return { files: entries.length, chars: sk.index.length, parts: sk.parts.size, ms: Date.now() - start };
}
