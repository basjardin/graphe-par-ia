// Tests des conseils « à compléter » de docia check (carte incomplète).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkProject } from '../tools/lib/checks.mjs';

test('gros fichier sans vue de détail, bloc de détail sans path : signalés ; petit fichier : non', () => {
  const dir = mkdtempSync(join(tmpdir(), 'docia-advice-'));
  try {
    mkdirSync(join(dir, '.docia', 'levels'), { recursive: true });
    writeFileSync(join(dir, 'gros.py'), 'x = 1\n'.repeat(80));
    writeFileSync(join(dir, 'petit.py'), 'x = 1\n');
    writeFileSync(join(dir, '.docia', 'docia.json'), '{"root": "root"}');
    writeFileSync(join(dir, '.docia', 'levels', 'root.json'), JSON.stringify({ title: 'R', layout: 'graph', nodes: {
      gros: { t: 'Gros', role: 'r', path: 'gros.py' }, petit: { t: 'Petit', role: 'r', path: 'petit.py', child: 'd' } } }));
    writeFileSync(join(dir, '.docia', 'levels', 'd.json'), JSON.stringify({ title: 'D', layout: 'file', flowW: 200, sideW: 100,
      flow: ['a'], nodes: { a: { t: 'A', role: 'r' } } }));
    const { errors, advice } = checkProject(dir);
    assert.deepEqual(errors, []);
    assert.equal(advice.length, 2);
    assert.match(advice.join('\n'), /root:gros « Gros » : 80 lignes sans vue de détail/);
    assert.match(advice.join('\n'), /d:a « A » : pas de « path »/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
