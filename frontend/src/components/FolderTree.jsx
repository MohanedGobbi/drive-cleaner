import { useState } from 'react';
import { FolderIcon, ChevronRightIcon, ArrowUpRightIcon, TrashIcon, MoveIcon } from './icons';

const MOVABLE = new Set(['games', 'media', 'dev_project']);
const DELETABLE = new Set(['dev_dependencies', 'junk']);

export function categoryPill(category) {
  if (MOVABLE.has(category)) {
    return { variant: 'accent', label: 'Movable', Icon: ArrowUpRightIcon };
  }
  if (DELETABLE.has(category)) {
    return { variant: 'danger', label: 'Safe to remove', Icon: TrashIcon };
  }
  return null;
}

export function isReclaimable(category) {
  return MOVABLE.has(category) || DELETABLE.has(category);
}

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function FolderRow({ node, depth, selected, onToggle, onDelete, onMove }) {
  const [expanded, setExpanded] = useState(false);
  const children = (node.children || [])
    .filter(c => c.size >= 1048576)
    .sort((a, b) => b.size - a.size);
  const hasChildren = children.length > 0;
  const pill = categoryPill(node.category);
  const isSelected = selected.has(node.path);

  return (
    <>
      <div
        className={`list-row ${hasChildren ? 'interactive' : ''}`}
        style={{ paddingLeft: `calc(var(--spacing-lg) + ${depth * 20}px)`, cursor: hasChildren ? 'pointer' : 'default' }}
        onClick={() => hasChildren && setExpanded(e => !e)}
      >
        <input
          type="checkbox"
          checked={isSelected}
          onClick={(e) => e.stopPropagation()}
          onChange={() => onToggle(node.path)}
          aria-label={`Select ${node.name}`}
        />
        <span className={`list-row-chevron ${expanded ? 'expanded' : ''}`} style={{ visibility: hasChildren ? 'visible' : 'hidden' }}>
          <ChevronRightIcon />
        </span>
        <div className="list-row-icon" style={{ width: 26, height: 26 }}>
          <FolderIcon width={14} height={14} />
        </div>
        <div className="list-row-body">
          <div className="list-row-title">{node.name}</div>
          <div className="list-row-subtitle">{node.file_count.toLocaleString()} files</div>
        </div>
        {pill && (
          <span className={`pill ${pill.variant}`}>
            <pill.Icon />
            {pill.label}
          </span>
        )}
        <span className="list-row-meta">{formatBytes(node.size)}</span>
        <div className="row-actions">
          <button className="icon-button" title={`Move ${node.name}`} aria-label={`Move ${node.name}`} onClick={(e) => { e.stopPropagation(); onMove(node); }}>
            <MoveIcon />
          </button>
          <button className="icon-button danger" title={`Delete ${node.name}`} aria-label={`Delete ${node.name}`} onClick={(e) => { e.stopPropagation(); onDelete(node); }}>
            <TrashIcon />
          </button>
        </div>
      </div>
      {expanded && children.map(child => (
        <FolderRow key={child.path} node={child} depth={depth + 1} selected={selected} onToggle={onToggle} onDelete={onDelete} onMove={onMove} />
      ))}
    </>
  );
}

export default function FolderTree({ nodes, selected = new Set(), onToggle = () => {}, onDelete = () => {}, onMove = () => {} }) {
  const sorted = [...nodes].sort((a, b) => b.size - a.size);
  return (
    <div className="list-group">
      {sorted.map(node => (
        <FolderRow key={node.path} node={node} depth={0} selected={selected} onToggle={onToggle} onDelete={onDelete} onMove={onMove} />
      ))}
    </div>
  );
}
