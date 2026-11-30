import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Baselines } from './baseline';

const temp = (name: string) => mkdtempSync(join(tmpdir(), `docia-${name}-`));

describe('Baselines', () => {
  it('sans git ni version acceptée : vide', async () => {
    const b = new Baselines(temp('projet'), temp('base'));
    expect(await b.before('a.txt')).toBe('');
  });

  it('prend le dernier commit, puis la version acceptée', async () => {
    const dir = temp('git');
    const git = (...args: string[]) => execFileSync('git', args, { cwd: dir });
    git('init', '-q');
    git('config', 'user.email', 'test@exemple.fr');
    git('config', 'user.name', 'Test');
    writeFileSync(join(dir, 'a.txt'), 'commit\n');
    git('add', '.');
    git('commit', '-qm', 'départ');
    writeFileSync(join(dir, 'a.txt'), 'modifié par l’agent\n');
    const b = new Baselines(dir, temp('base'));
    expect(await b.before('a.txt')).toBe('commit\n');
    b.accept('a.txt', 'accepté\n');
    expect(await b.before('a.txt')).toBe('accepté\n');
    b.forget('a.txt');
    expect(await b.before('a.txt')).toBe('commit\n');
  });
});
