// Projet ouvert : carte lue sur disque, avancement de la construction, écriture de review.json.
// Sans VS Code : testable sous Node.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { ownersOf, sectionsOf } from '../core/files';
import { reviewSchema, type Review } from '../core/format';
import type { Snapshot } from '../core/messages';
import { nodeKey } from '../core/model';
import { markTouched } from '../core/review';
import type { Checked } from '../core/validate';
import { dociaDir, readProject } from './read';

// Dossiers jamais suivis.
const SKIP = ['.git/', '.docia/', '.claude/', 'node_modules/', '__pycache__/', '.vscode/'];

export class ProjectStore {
  checked: Checked | null = null;
  building: string | null = null;
  private listeners: (() => void)[] = [];

  constructor(readonly dir: string) { this.reload(); }

  onChange(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => { this.listeners = this.listeners.filter(l => l !== fn); };
  }

  private emit(): void { for (const l of this.listeners) l(); }

  reload(): void { this.checked = readProject(this.dir); this.emit(); }

  setBuilding(text: string | null): void { this.building = text; this.emit(); }

  snapshot(): Snapshot {
    return { project: this.checked?.project ?? null, errors: this.checked?.errors ?? [],
      warnings: this.checked?.warnings ?? [], building: this.building };
  }

  // Chemin relatif au projet, avec des « / » (null : hors du projet).
  rel(abs: string): string | null {
    const r = relative(this.dir, abs);
    if (!r || r.startsWith('..')) return null;
    return r.split(sep).join('/');
  }

  // Faut-il suivre ce fichier ? (hors .docia, .git, dossiers ignorés de docia.json…)
  tracked(rel: string): boolean {
    const ignore = this.checked?.project.config.ignore ?? [];
    return ![...SKIP, ...ignore].some(p => rel === p.replace(/\/$/, '') || rel.startsWith(p.endsWith('/') ? p : `${p}/`));
  }

  // Lit review.json à jour, le modifie, l'écrit, recharge.
  updateReview(fn: (r: Review) => Review): void {
    const path = join(dociaDir(this.dir), 'review.json');
    let current: Review = { nodes: {} };
    try {
      const parsed = reviewSchema.safeParse(JSON.parse(readFileSync(path, 'utf8')));
      if (parsed.success) current = parsed.data;
    } catch { /* pas encore de review.json */ }
    mkdirSync(dociaDir(this.dir), { recursive: true });
    writeFileSync(path, `${JSON.stringify(fn(current), null, 2)}\n`);
    this.reload();
  }

  // Fichier modifié : ses blocs passent « à relire ». Renvoie les clés touchées.
  touched(rel: string, why: string): string[] {
    const p = this.checked?.project;
    // Pendant la construction de la carte, l'IA n'ajoute que des repères [[id]] : rien à relire.
    if (!p || this.building || !this.tracked(rel)) return [];
    const keys = [...ownersOf(p, rel), ...sectionsOf(p, rel)].map(o => nodeKey(o.view, o.id));
    if (keys.length) this.updateReview(r => markTouched(r, keys, why, [rel]));
    return keys;
  }
}
