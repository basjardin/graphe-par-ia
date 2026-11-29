// Onglet de code : fichier, dossier ou image du projet, avec les lignes du bloc et celles à relire surlignées.
import { useEffect, useRef, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { ICONS } from '@core/constants.js';
import { nativePath, stateOf } from '@core/model.js';
import { fixMojibake, parseSections, nodeRanges, changedRanges, highlight, inRanges } from '@core/sections.js';
import { baseName, isDir } from '@core/util.js';
import { api, loadText } from '@/lib/api.js';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// [[useContent]]
// Contenu à montrer : liste de dossier, image ou texte (rechargé quand le fichier change sur le disque).
function useContent(path, version) {
  const [content, setContent] = useState({ loading: true });
  useEffect(() => {
    let alive = true;
    const set = c => alive && setContent(c);
    if (isDir(path)) api.list(path).then(items => set({ items })).catch(e => set({ error: e.message }));
    else if (/\.(png|jpe?g|gif|webp|svg)$/i.test(path)) set({ image: '/code/' + encodeURI(path) });
    else loadText(path).then(t => set({ lines: fixMojibake(t).replace(/\r\n/g, '\n').split('\n') })).catch(e => set({ error: e.message }));
    return () => { alive = false; };
  }, [path, version]);
  return content;
}

// [[CodeView]]
export function CodeView({ path, node, version, onOpenPath, onRead }) {
  const c = useContent(path, version);
  const body = useRef(null);
  const [copied, setCopied] = useState(false);
  const own = node && node.path === path;
  const sections = c.lines ? parseSections(c.lines) : {};
  const mine = own && c.lines ? nodeRanges(node, sections, c.lines) : [];
  const changed = c.lines ? changedRanges(path, sections, c.lines) : [];

  // Fait défiler jusqu'à la première ligne du bloc.
  useEffect(() => {
    const first = body.current?.querySelector('.ln.mine');
    if (first) body.current.scrollTop = Math.max(0, first.offsetTop - 80);
  }, [c.lines, node]);

  return (
    <div id="code" className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b px-3 py-1.5">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{node && own ? node.t : baseName(path)}</div>
          <div className="truncate text-[11px] text-muted-foreground" dir="rtl">{path}</div>
        </div>
        {mine.length > 0 && <span className="rounded bg-primary/15 px-2 py-0.5 text-[11px]">Ce bloc</span>}
        {changed.length > 0 && <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[11px] text-amber-700 dark:text-amber-300">À relire</span>}
        <Button size="sm" variant="ghost" data-act="copy" onClick={() => navigator.clipboard.writeText(nativePath(path)).then(() => setCopied(true))}>
          {copied ? <Check /> : <Copy />}{copied ? 'Copié' : 'Chemin'}
        </Button>
        {own && stateOf(node) !== 'ok' && stateOf(node) !== 'ext' && <Button size="sm" variant="outline" data-act="read" onClick={onRead}>Marquer relu</Button>}
      </div>
      <div ref={body} className="min-h-0 flex-1 overflow-auto">
        {c.error && <p className="p-4 text-sm text-muted-foreground">Impossible de lire ce fichier ({c.error}).</p>}
        {c.image && <div className="flex justify-center bg-muted p-6"><img src={c.image} alt={baseName(path)} className="max-w-full [image-rendering:pixelated]" /></div>}
        {c.items && <ul className="p-2">{c.items.map(it => (
          <li key={it.name}><button type="button" data-open={path.replace(/\/$/, '') + '/' + it.name} onClick={() => onOpenPath(path.replace(/\/$/, '') + '/' + it.name)}
            className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-accent">
            <svg className="size-3 fill-none stroke-current" viewBox="0 0 10 10" dangerouslySetInnerHTML={{ __html: it.dir ? ICONS.folder : ICONS.file }} />{it.name}
          </button></li>))}</ul>}
        {c.lines && (
          <div className="min-w-max py-1.5 font-mono text-[12.5px] leading-[1.6] [font-variant-ligatures:none]">
            {c.lines.map((l, i) => (
              <div key={i} className={cn('ln flex border-l-[3px] border-transparent', inRanges(i, mine) && 'mine border-primary bg-primary/10',
                inRanges(i, changed) && 'chg border-amber-500 bg-amber-500/15')}>
                <span className="w-12 shrink-0 select-none pr-3 text-right text-muted-foreground">{i + 1}</span>
                <span className="docia-code whitespace-pre pr-4" dangerouslySetInnerHTML={{ __html: highlight(l) || ' ' }} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
