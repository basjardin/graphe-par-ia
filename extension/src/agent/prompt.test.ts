import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readProject } from '../project/read';
import { blockPrompt } from './prompt';

const EXT = resolve(__dirname, '../..');
const project = readProject(resolve(__dirname, '../../../exemples/wildgenes'))?.project;

describe('blockPrompt', () => {
  it('donne la demande, le bloc, ses fichiers et la vérification', () => {
    if (!project) throw new Error('wildgenes illisible');
    const text = blockPrompt(EXT, project, 'root', 'mix', 'Ajoute un message dans le journal') ?? '';
    expect(text).toContain('Ajoute un message dans le journal');
    expect(text).toContain('Titre : Intercepteur');
    expect(text).toContain('SaplingBlockMixin.java');
    expect(text).toMatch(/node ".*\/dist\/check\.js"/);
    expect(text).not.toMatch(/\{\{\w+\}\}/);
  });

  it('bloc inconnu : rien', () => {
    if (!project) throw new Error('wildgenes illisible');
    expect(blockPrompt(EXT, project, 'root', 'nulle-part', 'x')).toBeNull();
  });
});
