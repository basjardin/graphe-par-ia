import { describe, expect, it } from 'vitest';
import { indexFiles, resolveImport } from './links';
import { outlineOf } from './outline';
import { buildSkeleton } from './skeleton';

describe('outlineOf', () => {
  it('PHP : classes, méthodes publiques, imports, commentaire', () => {
    const o = outlineOf('system/HTTP/Request.php', `<?php
/**
 * This file is part of Foo.
 */
namespace Foo\\HTTP;
use Foo\\Config\\App;
use function strlen;
/** Représente une requête reçue par le serveur. */
class Request extends Message {
    public function getHeader() {}
    private function secret() {}
    public static function make() {}
}`);
    expect(o.imports).toEqual(['Foo\\Config\\App']);
    expect(o.symbols.map(s => s.name)).toEqual(['Request', 'getHeader', 'make']);
    expect(o.doc).toBe('Représente une requête reçue par le serveur.');
  });

  it('TypeScript, Python, Rust, Go : imports et déclarations', () => {
    expect(outlineOf('a.ts', "import { x } from './b';\nexport function run() {}\nexport class Box {}\n").symbols.map(s => s.name)).toEqual(['run', 'Box']);
    const py = outlineOf('m.py', 'from .outils import f\nimport os\nclass A:\n    def go(self): pass\n    def _hidden(self): pass\n');
    expect(py.imports).toEqual(['.outils', 'os']);
    expect(py.symbols.map(s => s.name)).toEqual(['A', 'go']);
    expect(outlineOf('x.rs', 'use crate::net::Server;\npub fn start() {}\nfn private() {}\npub struct S;\n').symbols.map(s => s.name)).toEqual(['start', 'S']);
    expect(outlineOf('g.go', 'import (\n\t"fmt"\n\t"app/store"\n)\nfunc Run() {}\nfunc helper() {}\n').imports).toEqual(['app/store']);
  });

  it('langage inconnu : rien d’inventé', () => {
    expect(outlineOf('notes.txt', 'bonjour')).toMatchObject({ lang: '', imports: [], symbols: [], doc: '' });
  });
});

describe('resolveImport', () => {
  const files = ['system/HTTP/Request.php', 'system/Config/App.php', 'tests/system/HTTP/Request.php', 'src/a/b.ts', 'src/a/c/index.ts', 'pkg/outils.py'];
  const ix = indexFiles(files);
  it('nom qualifié : retire le début jusqu’à trouver, écarte les tests', () => {
    expect(resolveImport('system/Config/App.php', 'Foo\\HTTP\\Request', ix, true)).toBe('system/HTTP/Request.php');
  });
  it('relatif JS, dossier avec index, Python relatif', () => {
    expect(resolveImport('src/a/x.ts', './b', ix, false)).toBe('src/a/b.ts');
    expect(resolveImport('src/a/x.ts', './c', ix, false)).toBe('src/a/c/index.ts');
    expect(resolveImport('pkg/main.py', '.outils', ix, false)).toBe('pkg/outils.py');
  });
  it('paquet externe : pas de lien inventé', () => {
    expect(resolveImport('src/a/x.ts', 'react', ix, false)).toBeNull();
    expect(resolveImport('src/a/x.ts', 'react-dom/client', ix, false)).toBeNull();
  });
});

describe('buildSkeleton', () => {
  const mk = (path: string, text: string) => ({ path, outline: outlineOf(path, text) });
  it('index court + un fichier de détails par dossier, avec les liens', () => {
    const sk = buildSkeleton([
      mk('app/main.ts', "import { run } from '../lib/run';\n// Point d'entrée du programme.\nexport function main() {}\n"),
      mk('lib/run.ts', 'export function run() {}\n'),
      mk('README.md', '# titre'),
    ]);
    expect(sk.index).toContain('3 fichiers');
    expect(sk.index).toContain('app → lib : 1');
    expect(sk.index).toContain('squelette/lib.md');
    expect(sk.parts.get('app.md')).toContain('main.ts');
    expect(sk.parts.get('app.md')).toContain('→ run.ts');
    expect(sk.parts.get('lib.md')).toContain('utilisé par : app (1)');
  });
  it('index réduit si le budget est dépassé', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ path: `d${i}/f.ts`, outline: outlineOf('f.ts', `export function f${i}() {}\n`) }));
    const small = buildSkeleton(many, 1500).index;
    expect(small.length).toBeLessThan(buildSkeleton(many).index.length);
  });
});
