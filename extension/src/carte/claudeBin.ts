// Trouve l'exécutable de Claude Code, même s'il n'est pas dans le PATH de VS Code.
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';

const NAMES = process.platform === 'win32' ? ['claude.exe', 'claude.cmd', 'claude'] : ['claude'];

// Ordre : variable CLAUDE_BIN, PATH, puis les dossiers d'installation habituels.
export function findClaude(): string | null {
  const env = process.env.CLAUDE_BIN;
  if (env && existsSync(env)) return env;
  const home = homedir();
  const dirs = [
    ...(process.env.PATH ?? process.env.Path ?? '').split(delimiter).filter(Boolean),
    join(home, '.local', 'bin'),
    join(home, '.claude', 'local'),
    ...(process.env.APPDATA ? [join(process.env.APPDATA, 'npm')] : []),
    '/usr/local/bin', '/opt/homebrew/bin',
  ];
  for (const d of dirs) for (const n of NAMES) if (existsSync(join(d, n))) return join(d, n);
  return null;
}

// Un .cmd (npm sous Windows) doit passer par le shell.
export const needsShell = (bin: string): boolean => /\.cmd$/i.test(bin);
