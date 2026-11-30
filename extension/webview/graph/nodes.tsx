// Dessins des blocs et des zones du schéma.
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { BlockNode as BlockNodeT, ZoneNode as ZoneNodeT } from './flow';

const KIND_LABEL = { file: 'fichier', folder: 'dossier', part: 'partie', ext: 'externe' } as const;
const STATE_LABEL = { ok: '', warn: 'à relire', bad: 'problème', ext: '' } as const;

// Poignées invisibles : React Flow en a besoin pour accrocher les flèches.
function Handles() {
  return <>
    <Handle type="target" position={Position.Top} className="handle" />
    <Handle type="source" position={Position.Bottom} className="handle" />
  </>;
}

export function BlockNode({ data, selected }: NodeProps<BlockNodeT>) {
  // Menu clic droit de VS Code : il reçoit ce contexte.
  const ctx = JSON.stringify({ webviewSection: 'block', view: data.view, id: data.id, preventDefaultContextMenuItems: true });
  const cls = ['block', `state-${data.state}`, data.group ? 'group' : '', selected ? 'selected' : '', data.focus ? 'focus' : ''];
  return (
    <div className={cls.filter(Boolean).join(' ')} data-node={data.id} data-state={data.state} data-vscode-context={ctx}>
      <Handles />
      <div className="block-top">
        <span>{data.group && data.kind === 'part' ? 'groupe' : KIND_LABEL[data.kind]}{data.group ? ' · ouvrir ›' : ''}</span>
        {STATE_LABEL[data.state] && <span className="badge">{STATE_LABEL[data.state]}</span>}
      </div>
      <div className="block-title" title={data.title}>{data.title}</div>
      <div className={data.kind === 'ext' ? 'block-sub' : 'block-sub mono'} title={data.sub}>{data.sub}</div>
    </div>
  );
}

export function ZoneNode() {
  return <div className="zone" />;
}

// Titre d'une zone, fond opaque : posé au-dessus des flèches.
export function ZoneLabelNode({ data }: NodeProps<ZoneNodeT>) {
  return <div className="zone-label">{data.label}</div>;
}

export const nodeTypes = { block: BlockNode, zone: ZoneNode, zoneLabel: ZoneLabelNode };
