// Compile l'extension (dist/extension.js, Node) et le panneau Schéma (dist/webview.js + .css, navigateur).
import { context } from 'esbuild';

const watch = process.argv.includes('--watch');
const common = { bundle: true, sourcemap: true, logLevel: 'info' };
const contexts = await Promise.all([
  context({ ...common, entryPoints: ['src/extension.ts'], platform: 'node', format: 'cjs', target: 'node20',
    outfile: 'dist/extension.js', external: ['vscode'] }),
  // Outil de vérification que l'IA lance pendant qu'elle écrit la carte.
  context({ ...common, entryPoints: ['src/cli/check.ts'], platform: 'node', format: 'cjs', target: 'node20', outfile: 'dist/check.js' }),
  context({ ...common, entryPoints: { webview: 'webview/main.tsx' }, platform: 'browser', format: 'iife', target: 'es2022',
    outdir: 'dist', jsx: 'automatic', minify: !watch, define: { 'process.env.NODE_ENV': watch ? '"development"' : '"production"' } }),
]);
if (watch) await Promise.all(contexts.map(c => c.watch()));
else for (const c of contexts) { await c.rebuild(); await c.dispose(); }
