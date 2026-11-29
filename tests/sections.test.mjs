// Tests de lecture du code : sections [[id]], lignes d'un bloc, coloration.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSections, nodeRanges, highlight, fixMojibake } from '../app/js/sections.js';

const JAVA = `package a;
import x.Y;
import x.Z;

public class A {
    // ==========
    // [[first]] Première partie
    void f() {
        g();
    }

    // [[second]]
    void g() {}
}
`.split('\n');

// [[t1]]
test('parseSections : imports implicites, bannière ==== incluse, fin sans accolade du parent', () => {
  const s = parseSections(JAVA);
  assert.deepEqual(s.imports, [[1, 2]]);
  assert.deepEqual(s.first, [[5, 9]]);
  assert.deepEqual(s.second, [[11, 12]]);
});

// [[t2]]
test('nodeRanges : sections du bloc + lignes qui citent son identifiant', () => {
  const s = parseSections(JAVA);
  assert.deepEqual(nodeRanges({ sections: ['second'] }, s, JAVA), [[11, 12]]);
  assert.deepEqual(nodeRanges({ ident: 'g' }, s, JAVA), [[8, 8], [12, 12]]);
});

// [[t3]]
test('highlight échappe le HTML et colore les mots-clés', () => {
  assert.equal(highlight('return a < b;'), '<span class="k">return</span> a &lt; b;');
  assert.match(highlight('// [[tag]]'), /<span class="tag">tag<\/span>/);
});

// [[t4]]
test('fixMojibake répare un UTF-8 lu en Latin-1', () => {
  assert.equal(fixMojibake('dÃ©sert'), 'désert');
  assert.equal(fixMojibake('déjà bon'), 'déjà bon');
});
