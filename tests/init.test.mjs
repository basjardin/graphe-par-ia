// Tests de « docia init » : carte de départ valide, hook et consignes ajoutés une seule fois.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { initProject } from '../tools/lib/init.mjs';
import { checkProject } from '../tools/lib/checks.mjs';
import { isStarter, isBuilding } from '../tools/lib/carte.mjs';

// [[t1]]
test('init sur un projet existant : carte valide, réglages Claude gardés, rien en double', () => {
  const dir = mkdtempSync(join(tmpdir(), 'docia-init-'));
  try {
    mkdirSync(join(dir, 'src'));
    writeFileSync(join(dir, 'src', 'a.py'), 'x\n');
    mkdirSync(join(dir, '.claude'));
    writeFileSync(join(dir, '.claude', 'settings.json'), JSON.stringify({ model: 'x' }));
    writeFileSync(join(dir, 'CLAUDE.md'), '# Projet\n');

    initProject(dir);
    initProject(dir);

    assert.deepEqual(checkProject(dir).errors, []);
    assert.ok(isStarter(dir), 'carte de départ : docia open la fera construire');
    assert.ok(!isBuilding(dir));
    const settings = JSON.parse(readFileSync(join(dir, '.claude', 'settings.json'), 'utf8'));
    assert.equal(settings.model, 'x', 'réglages existants gardés');
    assert.equal(settings.hooks.PostToolUse.length, 1, 'hook ajouté une seule fois');
    const md = readFileSync(join(dir, 'CLAUDE.md'), 'utf8');
    assert.ok(md.startsWith('# Projet'));
    assert.equal(md.split('## Carte du projet (.docia)').length, 2, 'consignes ajoutées une seule fois');
    assert.ok(!md.includes('{{'), 'plus de {{...}} à remplacer');
    const skill = readFileSync(join(dir, '.claude', 'skills', 'docia-carte', 'SKILL.md'), 'utf8');
    assert.match(skill, /^---\nname: docia-carte\n/);
    assert.ok(!skill.includes('{{'), 'commande /docia-carte remplie');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
