// Tests dans un vrai VS Code (téléchargé une fois dans .vscode-test/) sur une copie de wildgenes.
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { downloadAndUnzipVSCode } from '@vscode/test-electron';

const ext = resolve('.');
const workspace = join(mkdtempSync(join(tmpdir(), 'docia-vscode-')), 'wildgenes');
cpSync(resolve('../exemples/wildgenes'), workspace, { recursive: true });
// Projet sous git : la version acceptée de départ = le dernier commit.
const git = (...args) => execFileSync('git', args, { cwd: workspace });
git('init', '-q');
git('-c', 'user.email=test@exemple.fr', '-c', 'user.name=Test', 'add', '.');
git('-c', 'user.email=test@exemple.fr', '-c', 'user.name=Test', 'commit', '-qm', 'départ');

// VS Code est lancé caché (windowsHide) : aucune fenêtre ne s'ouvre devant la personne qui travaille.
const exe = await downloadAndUnzipVSCode();
const store = resolve('.vscode-test');
const args = [workspace, '--disable-extensions', '--skip-welcome', '--skip-release-notes', '--no-sandbox', '--disable-gpu-sandbox',
  '--disable-updates', '--no-cached-data', '--disable-workspace-trust',
  `--extensionTestsPath=${resolve('scripts/integration/suite.cjs')}`, `--extensionDevelopmentPath=${ext}`,
  `--user-data-dir=${join(store, 'user-data')}`, `--extensions-dir=${join(store, 'extensions')}`];
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
const code = await new Promise(done => {
  const child = spawn(exe, args, { env, windowsHide: true, stdio: 'inherit' });
  child.on('error', () => done(1));
  child.on('close', c => done(c ?? 1));
});
if (code === 0) console.log('VS Code : OK');
else { console.error(`VS Code : ÉCHEC (code ${code})`); process.exit(1); }
