// Plan d'un fichier source, sans IA : imports, déclarations, première phrase de commentaire.
import { langOf, type Rule } from './outlineRules';

export interface Sym { kind: 'fn' | 'type' | 'val'; name: string }
export interface Outline { lang: string; classPerFile: boolean; lines: number; imports: string[]; symbols: Sym[]; doc: string }

const MAX_TEXT = 200_000;
const FN = new Set(['function', 'fn', 'def', 'func', 'fun']);
const VAL = new Set(['const', 'let', 'val']);
const NOT_DOC = /licen[cs]e|copyright|\(c\)|all rights|@\w+|\[\[|^[-=*#/\s]*$|^<\?php|eslint|prettier|use strict|coding[:=]|^(include|define|ifndef|pragma)\b|this file is part of|for the full|source code|distributed with|^(class|interface|trait)\s+\w+\.?$/i;

function kindOf(rule: Rule, k: string | undefined): Sym['kind'] {
  if (rule.kind) return rule.kind;
  if (k && FN.has(k)) return 'fn';
  return k && VAL.has(k) ? 'val' : 'type';
}

function symbolsOf(text: string, rules: Rule[]): Sym[] {
  const seen = new Set<string>();
  const out: Sym[] = [];
  for (const rule of rules) {
    for (const m of text.matchAll(rule.re)) {
      const name = m.groups?.n;
      if (!name || name.startsWith('__') || seen.has(name)) continue;
      seen.add(name);
      out.push({ kind: kindOf(rule, m.groups?.k), name });
    }
  }
  return out;
}

// Premier commentaire utile dans les 40 premières lignes (licences et réglages sautés).
export function firstDoc(text: string): string {
  for (const raw of text.split('\n', 80)) {
    const m = /^(?:\/\*\*?|\/\/+|#+|"""|'''|\*|--|<!--)\s*(.*)$/.exec(raw.trim());
    if (!m) continue;
    const t = (m[1] ?? '').replace(/(\*\/|"""|'''|-->)\s*$/, '').trim();
    if (t.length >= 12 && !NOT_DOC.test(t)) return t.slice(0, 110);
  }
  return '';
}

export function outlineOf(path: string, text: string): Outline {
  const lines = text.split('\n').length;
  const lang = langOf(path);
  if (!lang) return { lang: '', classPerFile: false, lines, imports: [], symbols: [], doc: '' };
  const body = text.length > MAX_TEXT ? text.slice(0, MAX_TEXT) : text;
  const imports = new Set<string>();
  for (const re of lang.rules.imports) for (const m of body.matchAll(re)) if (m.groups?.i) imports.add(m.groups.i);
  return {
    lang: lang.name, classPerFile: lang.rules.classPerFile, lines,
    imports: [...imports].slice(0, 80), symbols: symbolsOf(body, lang.rules.symbols), doc: firstDoc(body),
  };
}
