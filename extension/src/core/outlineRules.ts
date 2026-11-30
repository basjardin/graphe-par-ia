// Règles par langage (expressions régulières) : imports et déclarations. Simples exprès, pas de vrai parseur.
export interface Rule { re: RegExp; kind?: 'fn' | 'type' | 'val' }
export interface Lang { imports: RegExp[]; symbols: Rule[]; classPerFile: boolean }

const MODS = '(?:(?:public|protected|internal|abstract|final|sealed|static|data|open|partial|readonly)\\s+)*';

const js: Lang = {
  classPerFile: false,
  imports: [/\bfrom\s+['"](?<i>[^'"\n]+)['"]/g, /\brequire\(\s*['"](?<i>[^'"\n]+)['"]\s*\)/g, /^\s*import\s+['"](?<i>[^'"\n]+)['"]/gm],
  symbols: [
    { re: /^\s*export\s+(?:default\s+)?(?:declare\s+)?(?:abstract\s+)?(?:async\s+)?(?<k>function|class|interface|type|enum|const|let)\*?\s+(?<n>\w+)/gm },
    { re: /^(?:async\s+)?(?<k>function|class)\*?\s+(?<n>\w+)/gm },
  ],
};

const php: Lang = {
  classPerFile: true,
  imports: [
    /^\s*use\s+(?!function\b|const\b)(?<i>[\w\\]+)(?:\s+as\s+\w+)?\s*[;,]/gm,
    /\b(?:require|include)(?:_once)?\s*\(?\s*['"](?<i>[^'"\n]+\.php)['"]/g,
  ],
  symbols: [
    { re: /^\s*(?:(?:abstract|final|readonly)\s+)*(?<k>class|interface|trait|enum)\s+(?<n>\w+)/gm },
    { re: /^\s*(?:(?:public|static|final|abstract)\s+)*function\s+&?(?<n>\w+)/gm, kind: 'fn' },
  ],
};

const python: Lang = {
  classPerFile: false,
  imports: [/^\s*from\s+(?<i>\.*[\w.]*)\s+import\b/gm, /^\s*import\s+(?<i>[\w.]+)/gm],
  symbols: [
    { re: /^(?<k>class)\s+(?<n>[A-Za-z]\w*)/gm },
    { re: /^(?: {0,4})(?:async\s+)?def\s+(?<n>[A-Za-z]\w*)/gm, kind: 'fn' },
  ],
};

const jvm: Lang = {
  classPerFile: true,
  imports: [/^\s*(?:import|using)\s+(?:static\s+)?(?<i>[\w.]+)\s*;?/gm],
  symbols: [
    { re: new RegExp(`^\\s*${MODS}(?<k>class|interface|enum|record|object|struct)\\s+(?<n>\\w+)`, 'gm') },
    { re: /^\s*public\s+(?:static\s+|final\s+|abstract\s+|override\s+|async\s+)*[\w<>[\],.? ]+?\s+(?<n>\w+)\s*\(/gm, kind: 'fn' },
    { re: /^\s*(?:(?:public|override|suspend|internal)\s+)*fun\s+(?:<[^>]*>\s*)?(?:[\w.]+\.)?(?<n>\w+)\s*\(/gm, kind: 'fn' },
  ],
};

const rust: Lang = {
  classPerFile: false,
  imports: [/^\s*(?:pub\s+)?use\s+(?<i>[\w:]+)/gm, /^\s*(?:pub\s+)?mod\s+(?<i>\w+)\s*;/gm],
  symbols: [{ re: /^\s*pub(?:\([\w: ]+\))?\s+(?:async\s+|unsafe\s+|const\s+)*(?<k>fn|struct|enum|trait|type|mod)\s+(?<n>\w+)/gm }],
};

const go: Lang = {
  classPerFile: false,
  imports: [/^\s*import\s+(?:\w+\s+)?"(?<i>[^"\n]+)"/gm, /^\t(?:\w+\s+)?"(?<i>[\w.-]+(?:\/[\w.-]+)+)"\s*$/gm],
  symbols: [
    { re: /^func\s+(?:\([^)]*\)\s*)?(?<n>[A-Z]\w*)/gm, kind: 'fn' },
    { re: /^type\s+(?<n>[A-Z]\w*)/gm, kind: 'type' },
  ],
};

const ruby: Lang = {
  classPerFile: true,
  imports: [/^\s*require(?:_relative)?\s+['"](?<i>[^'"\n]+)['"]/gm],
  symbols: [
    { re: /^\s*(?<k>class|module)\s+(?<n>[\w:]+)/gm },
    { re: /^\s*def\s+(?:self\.)?(?<n>[a-z]\w*[?!]?)/gm, kind: 'fn' },
  ],
};

const c: Lang = {
  classPerFile: false,
  imports: [/^\s*#\s*include\s+"(?<i>[^"\n]+)"/gm],
  symbols: [{ re: /^\s*(?<k>class|struct)\s+(?<n>\w+)/gm }],
};

const BY_EXT: Record<string, [string, Lang]> = {
  js: ['js', js], jsx: ['js', js], mjs: ['js', js], cjs: ['js', js], ts: ['ts', js], tsx: ['ts', js], vue: ['js', js], svelte: ['js', js],
  php: ['php', php], py: ['python', python], java: ['java', jvm], kt: ['kotlin', jvm], scala: ['scala', jvm], cs: ['c#', jvm],
  rs: ['rust', rust], go: ['go', go], rb: ['ruby', ruby], c: ['c', c], h: ['c', c], cpp: ['c++', c], hpp: ['c++', c], cc: ['c++', c],
};

export function langOf(path: string): { name: string; rules: Lang } | null {
  const hit = BY_EXT[path.slice(path.lastIndexOf('.') + 1).toLowerCase()];
  return hit ? { name: hit[0], rules: hit[1] } : null;
}
