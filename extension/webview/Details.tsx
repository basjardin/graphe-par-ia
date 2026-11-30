// Panneau de droite : ce que fait le bloc (ou la flèche) choisi, et les actions possibles.
import type { ReactNode } from 'react';
import type { DocNode, Link } from '../src/core/format';
import type { State } from '../src/core/model';
import type { ReviewEntry } from '../src/core/format';

interface BlockProps {
  node: DocNode; state: State; note: ReviewEntry | undefined; tests: ReactNode;
  onOpenCode: () => void; onOpenView: () => void; onRead: () => void; onAsk: () => void; onCreateTests: () => void; onClose: () => void;
}

const List = ({ title, items }: { title: string; items: string[] }) => items.length ? (
  <section><h3>{title}</h3><ul>{items.map(i => <li key={i}>{i}</li>)}</ul></section>
) : null;

export function BlockDetails({ node, state, note, tests, onOpenCode, onOpenView, onRead, onAsk, onCreateTests, onClose }: BlockProps) {
  const files = [node.path, ...(node.files ?? [])].filter((f): f is string => !!f);
  return (
    <aside className="details" data-details="block">
      <header><h2>{node.t}</h2><button type="button" className="icon" title="Fermer" onClick={onClose}>×</button></header>
      {node.s && <div className="mono muted">{node.s}</div>}
      <p className="role">{node.role}</p>
      {(state === 'warn' || state === 'bad') && (
        <div className={`note note-${state}`}>
          <strong>{state === 'warn' ? 'À relire' : 'Problème'}</strong>{note?.why ? ` : ${note.why}` : ''}
          {note?.files?.length ? <ul className="mono">{note.files.map(f => <li key={f}>{f}</li>)}</ul> : null}
        </div>
      )}
      {node.sends && <section><h3>Envoie</h3><p>{node.sends}</p></section>}
      {node.gets && <section><h3>Attend</h3><p>{node.gets}</p></section>}
      <List title="Outils utilisés" items={(node.uses ?? []).map(([n, why]) => `${n} : ${why}`)} />
      {node.review && <>
        <List title="Bien fait" items={node.review.good ?? []} />
        <List title="À surveiller" items={node.review.watch ?? []} />
      </>}
      {tests}
      {files.length > 0 && <section><h3>Fichiers</h3><ul className="mono">{files.map(f => <li key={f}>{f}</li>)}</ul></section>}
      <div className="actions">
        {node.child && <button type="button" onClick={onOpenView}>Ouvrir le détail</button>}
        {node.path && <button type="button" onClick={onOpenCode}>Voir le code</button>}
        {(state === 'warn' || state === 'bad') && <button type="button" onClick={onRead}>Marquer relu</button>}
        {node.state !== 'ext' && node.path && <button type="button" className="secondary" onClick={onCreateTests}>Créer des tests…</button>}
        {node.state !== 'ext' && <button type="button" className="secondary" onClick={onAsk}>Demander à l'agent…</button>}
      </div>
    </aside>
  );
}

export function LinkDetails({ link, from, to, onClose }: { link: Link; from: string; to: string; onClose: () => void }) {
  return (
    <aside className="details" data-details="link">
      <header><h2>{from} → {to}</h2><button type="button" className="icon" title="Fermer" onClick={onClose}>×</button></header>
      {link.text && <div className="muted">{link.text}</div>}
      <p className="role">{link.how}</p>
    </aside>
  );
}
