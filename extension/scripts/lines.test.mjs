import { describe, expect, it } from 'vitest';
import { MAX_LINES, countLines, tooLong } from './lines.mjs';

describe('lines', () => {
  it('compte les lignes, avec ou sans retour final', () => {
    expect(countLines('a\nb\n')).toBe(2);
    expect(countLines('a\nb')).toBe(2);
  });

  it('signale seulement les fichiers trop longs', () => {
    const files = { court: 'x\n', long: 'x\n'.repeat(MAX_LINES + 1) };
    expect(tooLong(Object.keys(files), p => files[p])).toEqual([{ path: 'long', lines: MAX_LINES + 1 }]);
  });
});
