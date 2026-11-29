// Trouve l'exécutable de Claude Code, même s'il n'est pas dans le PATH du terminal.
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';

const NAMES = process.platform === 'win32' ? ['claude.exe', 'claude.cmd', 'claude'] : ['claude'];

// [[findClaude]]
// Ordre : variable CLAUDE_BIN, PATH, puis les dossiers d'installation habituels.
export function findClaude() {
  if (process.env.CLAUDE_BIN && existsSync(process.env.CLAUDE_BIN)) return process.env.CLAUDE_BIN;
  const home = homedir();
  const dirs = [
    ...(process.env.PATH || process.env.Path || '').split(delimiter).filter(Boolean),
    join(home, '.local', 'bin'),                       // installation native
    join(home, '.claude', 'local'),                    // ancienne installation locale
    process.env.APPDATA && join(process.env.APPDATA, 'npm'), // npm sous Windows
    '/usr/local/bin', '/opt/homebrew/bin',
  ].filter(Boolean);
  for (const d of dirs) for (const n of NAMES) if (existsSync(join(d, n))) return join(d, n);
  return null;
}

// [[spawnOptions]]
// Options de lancement : un .cmd (npm sous Windows) doit passer par le shell.
export function spawnOptions(bin) {
  return /\.cmd$/i.test(bin) ? { shell: true } : {};
}
