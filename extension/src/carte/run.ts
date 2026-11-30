// Un passage de Claude Code sans fenêtre (claude -p) : consigne sur l'entrée, étapes lues dans le flux JSON.
import { spawn } from 'node:child_process';
import { basename } from 'node:path';
import { needsShell } from './claudeBin';

export interface RunOptions {
  dir: string;
  bin: string;
  preArgs?: string[]; // tests : script qui imite Claude
  onStep: (text: string) => void;
  onUsage?: (u: Usage) => void; // coût d'un passage (pour comparer les méthodes)
  signal?: AbortSignal;
}

export interface Usage { costUsd: number; inputTokens: number; outputTokens: number; cachedTokens: number; turns: number }
interface ToolUse { type: string; name: string; input?: Record<string, unknown> }
interface StreamEvent {
  type?: string; subtype?: string; is_error?: boolean; message?: { content?: ToolUse[] };
  total_cost_usd?: number; num_turns?: number;
  usage?: { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number };
}

// Phrase courte pour chaque action de Claude.
export function describeTool(t: ToolUse): string {
  const i = t.input ?? {};
  const f = String(i.file_path ?? i.path ?? '');
  const name = f ? basename(f) : '';
  if (t.name === 'Read') return `lit ${name}`;
  if (t.name === 'Write' || t.name === 'Edit') return `écrit ${name}`;
  if (t.name === 'Glob' || t.name === 'Grep') return 'cherche dans les fichiers';
  if (t.name === 'Bash') return /check\.js/.test(String(i.command ?? '')) ? 'vérifie la carte' : 'lance une commande';
  return t.name;
}

const ARGS = ['-p', '--output-format', 'stream-json', '--verbose', '--permission-mode', 'acceptEdits',
  '--allowedTools', 'Read', 'Glob', 'Grep', 'Edit', 'Write', 'Bash(node:*)'];

export function runClaude(prompt: string, o: RunOptions): Promise<{ ok: boolean; error?: string }> {
  if (o.signal?.aborted) return Promise.resolve({ ok: false, error: 'annulé' });
  return new Promise(resolve => {
    const shell = needsShell(o.bin);
    const proc = spawn(shell && o.bin.includes(' ') ? `"${o.bin}"` : o.bin, [...(o.preArgs ?? []), ...ARGS],
      { cwd: o.dir, stdio: ['pipe', 'pipe', 'pipe'], shell });
    const stop = (): void => { proc.kill(); };
    o.signal?.addEventListener('abort', stop);
    let ok = false;
    let buf = '';
    let err = '';
    proc.on('error', e => resolve({ ok: false, error: e.message }));
    proc.stdin.end(prompt);
    // Flux JSON ligne par ligne : une étape par outil utilisé, puis le résultat final.
    proc.stdout.on('data', (chunk: Buffer) => {
      buf += chunk.toString('utf8');
      let nl: number;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl);
        buf = buf.slice(nl + 1);
        let ev: StreamEvent;
        try { ev = JSON.parse(line) as StreamEvent; } catch { continue; }
        if (ev.type === 'assistant') for (const c of ev.message?.content ?? []) if (c.type === 'tool_use') o.onStep(describeTool(c));
        if (ev.type === 'result') {
          ok = ev.subtype === 'success' && !ev.is_error;
          const u = ev.usage;
          o.onUsage?.({ costUsd: ev.total_cost_usd ?? 0, inputTokens: u?.input_tokens ?? 0, outputTokens: u?.output_tokens ?? 0,
            cachedTokens: (u?.cache_read_input_tokens ?? 0) + (u?.cache_creation_input_tokens ?? 0), turns: ev.num_turns ?? 0 });
        }
      }
    });
    proc.stderr.on('data', (d: Buffer) => { err = (err + d.toString('utf8')).slice(-2000); });
    proc.on('close', () => {
      o.signal?.removeEventListener('abort', stop);
      const last = err.trim().split('\n').pop() ?? '';
      if (o.signal?.aborted) resolve({ ok: false, error: 'annulé' });
      else resolve(ok ? { ok } : { ok, error: `Claude s'est arrêté avant la fin${last ? ` : ${last}` : ''}` });
    });
  });
}
