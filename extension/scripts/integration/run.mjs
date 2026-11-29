// Tests dans un vrai VS Code (téléchargé une fois dans .vscode-test/) sur une copie de wildgenes.
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runTests } from '@vscode/test-electron';

const ext = resolve('.');
const workspace = join(mkdtempSync(join(tmpdir(), 'docia-vscode-')), 'wildgenes');
cpSync(resolve('../exemples/wildgenes'), workspace, { recursive: true });

try {
  await runTests({
    extensionDevelopmentPath: ext,
    extensionTestsPath: resolve('scripts/integration/suite.cjs'),
    launchArgs: [workspace, '--disable-extensions', '--skip-welcome', '--skip-release-notes'],
  });
  console.log('VS Code : OK');
} catch (e) {
  console.error('VS Code : ÉCHEC', e instanceof Error ? e.message : e);
  process.exit(1);
}
