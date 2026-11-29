import { cpSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { todoList } from '../core/model';
import { markRead } from '../core/review';
import { ProjectStore } from './store';

// Copie temporaire de wildgenes : les tests n'écrivent jamais dans l'exemple.
function copy(): string {
  const dir = mkdtempSync(join(tmpdir(), 'docia-store-'));
  cpSync(resolve(__dirname, '../../../exemples/wildgenes/.docia'), join(dir, '.docia'), { recursive: true });
  return dir;
}

const MIXIN = 'src/main/java/fr/commandbrine/wildgenes/wildgenes/mixin/SaplingBlockMixin.java';

describe('ProjectStore', () => {
  it('un fichier modifié rend son bloc « à relire », puis relu', () => {
    const store = copy();
    const s = new ProjectStore(store);
    let changes = 0;
    s.onChange(() => { changes++; });
    expect(s.touched(MIXIN, 'modifié par l’agent')).toEqual(['root:mix']);
    expect(changes).toBe(1);
    const review = JSON.parse(readFileSync(join(store, '.docia', 'review.json'), 'utf8'));
    expect(review.nodes['root:mix']).toMatchObject({ state: 'warn', why: 'modifié par l’agent', files: [MIXIN] });
    expect(todoList(s.checked?.project ?? never()).map(t => t.id)).toEqual(['mix']);
    s.updateReview(r => markRead(r, ['root:mix']));
    expect(todoList(s.checked?.project ?? never())).toEqual([]);
  });

  it('ne suit pas .docia, .git ni les dossiers ignorés', () => {
    const s = new ProjectStore(copy());
    expect(s.touched('.docia/levels/root.json', 'x')).toEqual([]);
    expect(s.touched('build/out.jar', 'x')).toEqual([]);
    expect(s.tracked('src/a.java')).toBe(true);
  });

  it('chemin relatif avec des /', () => {
    const s = new ProjectStore(copy());
    expect(s.rel(join(s.dir, 'src', 'a.ts'))).toBe('src/a.ts');
    expect(s.rel(join(s.dir, '..', 'ailleurs.ts'))).toBeNull();
  });
});

function never(): never { throw new Error('projet absent'); }
