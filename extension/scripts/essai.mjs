// Ouvre un VS Code de test (téléchargé une fois dans .vscode-test/) avec l'extension : npm run essai [-- <dossier>]
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { downloadAndUnzipVSCode } from '@vscode/test-electron';

const tmp = mkdtempSync(join(tmpdir(), 'docia-essai-'));
let project = process.argv[2] ? resolve(process.argv[2]) : '';
if (!project) {
  // Sans dossier donné : copie de wildgenes, l'exemple n'est jamais modifié.
  project = join(tmp, 'wildgenes');
  cpSync(resolve('../exemples/wildgenes'), project, { recursive: true });
}
const exe = await downloadAndUnzipVSCode();
console.log(`Ouverture de VS Code sur ${project}`);
spawn(exe, [project, '--extensionDevelopmentPath', resolve('.'), '--user-data-dir', join(tmp, 'user'),
  '--extensions-dir', join(tmp, 'ext'), '--disable-extensions', '--skip-welcome', '--skip-release-notes'],
{ detached: true, stdio: 'ignore' }).unref();
