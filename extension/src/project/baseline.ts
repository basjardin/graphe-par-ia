// Version acceptée de chaque fichier : la dernière que l'humain a acceptée, sinon celle du dernier commit git,
// sinon rien (fichier nouveau : tout est à vérifier). Les versions acceptées sont gardées hors du projet.
import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export class Baselines {
  constructor(private readonly projectDir: string, private readonly storeDir: string) {
    mkdirSync(storeDir, { recursive: true });
  }

  private file(rel: string): string { return join(this.storeDir, `${encodeURIComponent(rel)}.txt`); }

  // Version de référence d'un fichier (chemin relatif avec /).
  async before(rel: string): Promise<string> {
    try { return readFileSync(this.file(rel), 'utf8'); } catch { /* jamais acceptée : on regarde git */ }
    return new Promise(resolve => {
      execFile('git', ['show', `HEAD:${rel}`], { cwd: this.projectDir, maxBuffer: 32 * 1024 * 1024, windowsHide: true },
        (err, stdout) => resolve(err ? '' : stdout));
    });
  }

  // L'humain accepte ce contenu : il devient la référence.
  accept(rel: string, content: string): void { writeFileSync(this.file(rel), content); }

  forget(rel: string): void { rmSync(this.file(rel), { force: true }); }
}
