import { useState, useMemo } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import { useActionExecutor } from '../hooks/useActionExecutor';
import FolderTree, { formatBytes, isReclaimable } from '../components/FolderTree';
import ConfirmModal from '../components/ConfirmModal';
import { ScanIcon, InboxIcon, MoveIcon, TrashIcon } from '../components/icons';

export default function ScanView() {
  const [path, setPath] = useState('C:\\');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [pendingAction, setPendingAction] = useState(null); // { type: 'delete' | 'move', paths, target? }

  const { status, messages, sendMessage, clearMessages } = useWebSocket('ws://localhost:8000/ws');
  const executor = useActionExecutor(sendMessage, messages);

  const handleScan = () => {
    if (status !== 'connected') return;
    clearMessages();
    setScanning(true);
    setScanResult(null);
    setSelected(new Set());
    sendMessage({ action: 'scan', path });
  };

  const latestProgress = messages.filter(m => m.status === 'scanning').pop();
  const scanCompleteMsg = messages.find(m => m.type === 'scan_complete');

  if (scanCompleteMsg && scanning) {
    setScanning(false);
    setScanResult(scanCompleteMsg.tree);
  }

  const pathToNode = useMemo(() => {
    const map = new Map();
    const walk = (node) => {
      map.set(node.path, node);
      (node.children || []).forEach(walk);
    };
    if (scanResult) walk(scanResult);
    return map;
  }, [scanResult]);

  const topLevel = scanResult
    ? [...(scanResult.children || [])].filter(c => c.size >= 1048576).sort((a, b) => b.size - a.size)
    : [];

  const reclaimable = topLevel
    .filter(c => isReclaimable(c.category))
    .reduce((sum, c) => sum + c.size, 0);

  const selectedPaths = [...selected];
  const selectedSize = selectedPaths.reduce((sum, p) => sum + (pathToNode.get(p)?.size || 0), 0);

  const toggleSelect = (nodePath) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(nodePath)) next.delete(nodePath); else next.add(nodePath);
      return next;
    });
  };

  const openDelete = (paths) => { executor.reset(); setPendingAction({ type: 'delete', paths }); };
  const openMove = (paths) => { executor.reset(); setPendingAction({ type: 'move', paths, target: '' }); };

  const closeModal = () => { if (!executor.busy) setPendingAction(null); };

  const confirmAction = () => {
    if (!pendingAction) return;
    const { type, paths, target } = pendingAction;
    const request = type === 'delete'
      ? (paths.length > 1 ? { action: 'batch_delete', source_paths: paths } : { action: 'delete', source_path: paths[0] })
      : (paths.length > 1
        ? { action: 'batch_move', source_paths: paths, target_path: target }
        : { action: 'move', source_path: paths[0], target_path: target });

    executor.run(request, () => {
      setPendingAction(null);
      setSelected(new Set());
      handleScan();
    });
  };

  return (
    <div>
      <div className="page-header">
        <h1>Scan Drive</h1>
        <p>Walk a folder tree to see what's using space, grouped and flagged by category.</p>
      </div>

      <div className="card">
        <div className="flex-row">
          <input
            type="text"
            aria-label="Folder path to scan"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            placeholder="C:\Users\yourname"
            style={{ flex: 1 }}
            disabled={scanning}
          />
          <button className="primary" onClick={handleScan} disabled={scanning || status !== 'connected'}>
            <ScanIcon width={14} height={14} />
            {scanning ? 'Scanning…' : 'Start Scan'}
          </button>
        </div>
      </div>

      {scanning && (
        <div className="status-line mt-4">
          <span className="spinner" />
          <span className="status-line-text">{latestProgress?.current_path || 'Starting…'}</span>
          <span className="font-mono" style={{ color: 'var(--color-text-secondary)', flexShrink: 0 }}>
            {latestProgress ? `${latestProgress.scanned_folders.toLocaleString()} folders` : ''}
          </span>
        </div>
      )}

      {scanResult && (
        <div className="mt-6">
          <div className="flex-row" style={{ gap: 'var(--spacing-2xl)', marginBottom: 'var(--spacing-xl)' }}>
            <div>
              <div className="stat-figure">{formatBytes(scanResult.size)}</div>
              <div className="stat-label">Total in {scanResult.path}</div>
            </div>
            <div>
              <div className="stat-figure" style={{ color: reclaimable > 0 ? 'var(--color-accent)' : 'var(--color-text)' }}>
                {formatBytes(reclaimable)}
              </div>
              <div className="stat-label">Flagged movable or safe to remove</div>
            </div>
          </div>

          {selected.size > 0 && (
            <div className="selection-toolbar">
              <span className="selection-toolbar-label">{selected.size} selected · {formatBytes(selectedSize)}</span>
              <button className="secondary" onClick={() => openMove(selectedPaths)}>
                <MoveIcon /> Move
              </button>
              <button className="danger" onClick={() => openDelete(selectedPaths)}>
                <TrashIcon /> Delete
              </button>
              <button className="ghost" onClick={() => setSelected(new Set())}>Clear</button>
            </div>
          )}

          {topLevel.length > 0 ? (
            <FolderTree
              nodes={topLevel}
              selected={selected}
              onToggle={toggleSelect}
              onDelete={(node) => openDelete([node.path])}
              onMove={(node) => openMove([node.path])}
            />
          ) : (
            <div className="card empty-state">
              <InboxIcon />
              <div className="empty-state-title">Nothing over 1 MB here</div>
              <div className="empty-state-detail">This folder is already lean, or everything in it is small individual files.</div>
            </div>
          )}
        </div>
      )}

      {pendingAction && (
        <ConfirmModal
          title={pendingAction.type === 'delete' ? 'Delete permanently?' : 'Move to another location?'}
          body={
            pendingAction.type === 'delete'
              ? `${pendingAction.paths.length} item${pendingAction.paths.length > 1 ? 's' : ''} will be sent to the Recycle Bin — recoverable until it's emptied.`
              : `${pendingAction.paths.length} item${pendingAction.paths.length > 1 ? 's' : ''} will be relocated to the folder below. A junction is left behind at the original path, so shortcuts and installs keep working.`
          }
          items={pendingAction.paths}
          confirmLabel={pendingAction.type === 'delete' ? 'Delete' : 'Move'}
          danger={pendingAction.type === 'delete'}
          busy={executor.busy}
          progressText={executor.progressText}
          error={executor.error}
          confirmDisabled={pendingAction.type === 'move' && !pendingAction.target.trim()}
          onConfirm={confirmAction}
          onCancel={closeModal}
        >
          {pendingAction.type === 'move' && (
            <input
              type="text"
              aria-label="Destination folder"
              placeholder="D:\Games"
              value={pendingAction.target}
              onChange={(e) => setPendingAction(prev => ({ ...prev, target: e.target.value }))}
              style={{ width: '100%' }}
              disabled={executor.busy}
            />
          )}
        </ConfirmModal>
      )}
    </div>
  );
}
