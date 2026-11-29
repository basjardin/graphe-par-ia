// Panneau de droite : détails du bloc ou de la flèche sélectionné, avec les actions (zoomer, code, relu).
import { File, Folder, Rows3, Check, AlertTriangle } from 'lucide-react';
import { kindOf, stateOf, hasChild } from '@core/model.js';
import { notedFiles } from '@core/review.js';
import { state } from '@core/state.js';
import { filesOf, fileSub, sumCount, fileLabel } from '@core/files.js';
import { baseName } from '@core/util.js';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

const LABELS = { ok: 'Relu', warn: 'Modifié, à relire', bad: 'Problème', ext: 'Externe' };
const BADGE = { ok: 'secondary', warn: 'outline', bad: 'destructive', ext: 'outline' };
const KIND_ICON = { file: File, folder: Folder, part: Rows3 };

function Section({ title, children }) {
  return <div className="mt-4"><h3 className="mb-1.5 text-xs font-semibold text-foreground">{title}</h3>{children}</div>;
}

// [[noteText]]
// « Signalé le 29/11 à 14:02 : raison » à partir de l'état enregistré dans review.json.
function noteText(note) {
  const d = note.at ? new Date(note.at) : null;
  const when = d && !isNaN(d) ? `le ${d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} à ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : '';
  return ['Signalé', when].filter(Boolean).join(' ') + (note.why ? ' : ' + note.why : '');
}

// [[EdgeDetails]]
function EdgeDetails({ lvl, edge }) {
  const from = lvl.nodes[edge.from], to = lvl.nodes[edge.to];
  return <>
    <h2 className="text-base font-semibold">{from?.t} → {to?.t}</h2>
    {edge.text && <p className="mt-1 text-sm text-muted-foreground">« {edge.text} »</p>}
    <Section title="Comment ils communiquent"><p className="how text-sm">{edge.how}</p></Section>
  </>;
}

// [[NodeDetails]]
function NodeDetails({ lid, id, lvl, onAct, onFile }) {
  const n = lvl.nodes[id], st = stateOf(n), k = kindOf(n);
  const fs = k === 'ext' ? [] : filesOf(lid, id);
  const Icon = KIND_ICON[k];
  // Groupe « à relire » dont rien à l'intérieur ne l'est : le fichier modifié n'a pas de bloc à lui.
  const files = st === 'warn' && hasChild(n) ? notedFiles(n) : null;
  const inside = hasChild(n) && Object.values(state.LEVELS[n.child].nodes).some(c => ['warn', 'bad'].includes(stateOf(c)));
  const what = fs.length > 1 ? `${sumCount(fs)} fichiers` : k === 'part' ? (n.path ? `Partie du fichier ${baseName(n.path)}` : 'Partie')
    : k === 'folder' ? `Dossier ${baseName(n.path)}` : n.path ? `Fichier ${baseName(n.path)}` : '';
  return <>
    <div className="flex items-start gap-2 pr-6">
      <h2 className="text-base font-semibold leading-snug">{n.t}</h2>
      <Badge variant={BADGE[st]} className={cn('ml-auto shrink-0', st === 'warn' && 'border-amber-500 text-amber-600 dark:text-amber-400')}>{LABELS[st]}</Badge>
    </div>
    {k !== 'ext' && what && <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">{Icon && <Icon className="size-3.5" />}{what}</div>}
    {n.note && st !== 'ok' && <p className="mt-2 text-xs text-muted-foreground">{noteText(n.note)}</p>}
    {files && files.size > 0 && (
      <Section title="Fichiers modifiés à relire">
        <ul className="space-y-0.5">{[...files].map(f => (
          <li key={f}><button type="button" data-file={f} className="block w-full truncate text-left font-mono text-xs text-primary hover:underline" onClick={() => onFile(f)}>{f}</button></li>))}</ul>
      </Section>
    )}
    {st === 'warn' && hasChild(n) && !inside && !(files && files.size) && (
      <p className="mt-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1.5 text-xs text-amber-700 dark:text-amber-300">
        Rien à relire à l'intérieur : le fichier modifié n'avait pas encore de bloc à lui. Tu peux marquer relu.
      </p>
    )}
    <p className="mt-3 text-sm leading-relaxed">{n.role}</p>

    {(fs.length > 1 || (fs.length === 1 && fs[0].p !== n.path)) && (
      <Section title={`Fichiers · ${fileSub(fs).s}${fileSub(fs).lc ? ' · ' + fileSub(fs).lc : ''}`}>
        <ul className="space-y-0.5">{fs.map(f => (
          <li key={f.p} className="flex justify-between gap-2 text-xs">
            <button type="button" data-file={f.p} className="truncate font-mono text-primary hover:underline" onClick={() => onFile(f.p)}>{fileLabel(f)}</button>
            <span className="shrink-0 text-muted-foreground">{f.count ? f.count + ' fichiers' : f.n + ' l.'}</span>
          </li>))}</ul>
      </Section>
    )}
    {n.usedBy && <Section title="Utilisé dans"><ul className="space-y-0.5">{n.usedBy.map(u => <li key={u}><code className="text-xs">{lvl.nodes[u]?.t}</code></li>)}</ul></Section>}
    {st === 'ext' && n.sends && <div className="mt-3 space-y-1 text-sm text-muted-foreground"><div>→ {n.sends}</div><div>← {n.gets}</div></div>}
    {st !== 'ext' && n.uses && <Section title="Outils utilisés"><ul className="divide-y">{n.uses.map(([name, w]) => (
      <li key={name} className="py-1.5"><code className="block text-xs">{name}</code><span className="text-xs text-muted-foreground">{w}</span></li>))}</ul></Section>}
    {st !== 'ext' && !n.uses && n.names && <Section title="Dans le code"><ul>{n.names.map(x => <li key={x}><code className="text-xs">{x}</code></li>)}</ul></Section>}
    {st !== 'ext' && n.review && (
      <Section title={`Avis sur le code · ${n.review.verdict === 'ok' ? 'Correct' : 'À surveiller'}`}>
        <ul className="space-y-1 text-sm">
          {(n.review.good || []).map(g => <li key={g} className="flex gap-1.5"><Check className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />{g}</li>)}
          {(n.review.watch || []).map(w => <li key={w} className="flex gap-1.5"><AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber-500" />{w}</li>)}
        </ul>
        <p className="mt-2 text-[11px] text-muted-foreground">Avis écrit par une IA : à vérifier avec le code.</p>
      </Section>
    )}
    {st !== 'ext' && (
      <div className="mt-5 flex flex-wrap gap-2">
        {hasChild(n) && <Button size="sm" data-act="zoom" onClick={() => onAct('zoom')}>Zoomer dedans</Button>}
        {n.path && <Button size="sm" variant="outline" data-act="code" onClick={() => onAct('code')}>Voir le code</Button>}
        {st !== 'ok' && <Button size="sm" variant="outline" data-act="read" onClick={() => onAct('read')}>Marquer relu</Button>}
      </div>
    )}
    <p className="mt-3 text-[11px] text-muted-foreground">{hasChild(n) ? 'Double-clic : zoomer dans ce bloc.' : 'Double-clic : voir le code.'}</p>
  </>;
}

// [[Details]]
export function Details({ lid, lvl, selected, edge, onAct, onFile }) {
  const empty = !(selected && lvl?.nodes[selected]) && !edge;
  return (
    <div id="panel" className="flex h-full flex-col bg-sidebar">
      <div className="border-b px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Détails</div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="relative p-4">
          {empty && <p className="text-sm text-muted-foreground">Clique sur un bloc, ou sur le texte d’une flèche, pour voir ses détails.</p>}
          {edge && <EdgeDetails lvl={lvl} edge={edge} />}
          {!edge && selected && lvl?.nodes[selected] && <NodeDetails lid={lid} id={selected} lvl={lvl} onAct={onAct} onFile={onFile} />}
        </div>
      </ScrollArea>
    </div>
  );
}
