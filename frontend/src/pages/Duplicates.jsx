import { useState } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import { useActionExecutor } from '../hooks/useActionExecutor';
import { formatBytes } from '../components/FolderTree';
import ConfirmModal from '../components/ConfirmModal';
import { DuplicatesIcon, CheckIcon, InboxIcon, TrashIcon } from '../components/icons';

export default function Duplicates() {
  const [path, setPath] = useState('C:\\Users');
  const [scanning, setScanning] = useState(false);
  const [duplicates, setDuplicates] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [confirming, setConfirming] = useState(false);

  const { status, messages, sendMessage, clearMessages } = useWebSocket('ws://localhost:8000/ws');
  const executor = useActionExecutor(sendMessage, messages);

  const handleScan = () => {
    if (status !== 'connected') return;
    clearMessages();
    setScanning(true);
    setDuplicates(null);
    setSelected(new Set());
    sendMessage({ action: 'find_duplicates', path });
  };

  const latestProgress = messages.filter(m => m.type === 'duplicate_progress').pop();
  const completeMsg = messages.find(m => m.type === 'duplicates_complete');

  if (completeMsg && scanning) {
    setScanning(false);
    setDuplicates(completeMsg.duplicates);
  }

  const formatDate = (ts) => new Date(ts * 1000).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

  const totalSavings = duplicates
    ? duplicates.reduce((sum, g) => sum + g.size_per_file * (g.files.length - 1), 0)
    : 0;

  const toggleSelect = (filePath) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(filePath)) next.delete(filePath); else next.add(filePath);
      return next;
    });
  };

  const selectOlderCopies = (group) => {
    const sorted = [...group.files].sort((a, b) => b.modified_date - a.modified_date);
    setSelected(prev => {
      const next = new Set(prev);
      sorted.slice(1).forEach(f => next.add(f.path));
      return next;
    });
  };

  const selectedPaths = [...selected];
  const selectedSize = selectedPaths.reduce((sum, p) => {
    const group = duplicates?.find(g => g.files.some(f => f.path === p));
    return sum + (group?.size_per_file || 0);
  }, 0);

  const confirmDelete = () => {
    executor.run({ action: 'batch_delete', source_paths: selectedPaths }, () => {
      // Optimistically drop deleted files from local results rather than re-running
      // the (slow) duplicate search from scratch.
      setDuplicates(prev => prev
        .map(g => ({ ...g, files: g.files.filter(f => !selected.has(f.path)) }))
        .filter(g => g.files.length > 1));
      setSelected(new Set());
      setConfirming(false);
    });
  };

  return (
    <div>
      <div className="page-header">
        <h1>Duplicate Finder</h1>
        <p>Files that are byte-for-byte identical, verified by content hash — not just name or size.</p>
      </div>

      <div className="card">
        <div className="flex-row">
          <input
            type="text"
            aria-label="Folder path to search for duplicates"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            placeholder="C:\Users\yourname"
            style={{ flex: 1 }}
            disabled={scanning}
          />
          <button className="primary" onClick={handleScan} disabled={scanning || status !== 'connected'}>
            <DuplicatesIcon width={14} height={14} />
            {scanning ? 'Searching…' : 'Find Duplicates'}
          </button>
        </div>
      </div>

      {scanning && (
        <div className="status-line mt-4">
          <span className="spinner" />
          <span className="status-line-text">{latestProgress?.status || 'Starting…'}</span>
          <span className="font-mono" style={{ color: 'var(--color-text-secondary)', flexShrink: 0 }}>
            {latestProgress ? `${latestProgress.count.toLocaleString()} checked` : ''}
          </span>
        </div>
      )}

      {duplicates && (
        <div className="mt-6">
          {duplicates.length === 0 ? (
            <div className="card empty-state">
              <InboxIcon />
              <div className="empty-state-title">No duplicates found</div>
              <div className="empty-state-detail">Nothing over the minimum size threshold has an identical twin in this folder.</div>
            </div>
          ) : (
            <>
              <div className="flex-row justify-between" style={{ marginBottom: 'var(--spacing-xl)' }}>
                <div>
                  <div className="stat-figure" style={{ color: 'var(--color-accent)' }}>{formatBytes(totalSavings)}</div>
                  <div className="stat-label">Recoverable across {duplicates.length} duplicate {duplicates.length === 1 ? 'group' : 'groups'}</div>
                </div>
              </div>

              {selected.size > 0 && (
                <div className="selection-toolbar">
                  <span className="selection-toolbar-label">{selected.size} file{selected.size > 1 ? 's' : ''} selected · {formatBytes(selectedSize)}</span>
                  <button className="danger" onClick={() => setConfirming(true)}>
                    <TrashIcon /> Delete
                  </button>
                  <button className="ghost" onClick={() => setSelected(new Set())}>Clear</button>
                </div>
              )}

              <div className="flex-col" style={{ gap: 'var(--spacing-lg)' }}>
                {duplicates.map(group => {
                  const sorted = [...group.files].sort((a, b) => b.modified_date - a.modified_date);
                  return (
                    <div key={group.hash} className="list-group">
                      <div className="list-row" style={{ backgroundColor: 'var(--color-bg-subtle)' }}>
                        <div className="list-row-body">
                          <div className="list-row-title">{sorted.length} copies · {formatBytes(group.size_per_file)} each</div>
                          <div className="list-row-subtitle font-mono">hash {group.hash.substring(0, 10)}…</div>
                        </div>
                        <button className="ghost" style={{ fontSize: '0.75rem', padding: '4px 10px' }} onClick={() => selectOlderCopies(group)}>
                          Select older copies
                        </button>
                        <span className="pill accent">Save {formatBytes(group.size_per_file * (sorted.length - 1))}</span>
                      </div>
                      {sorted.map((f, i) => (
                        <div key={f.path} className="list-row">
                          <input
                            type="checkbox"
                            checked={selected.has(f.path)}
                            onChange={() => toggleSelect(f.path)}
                            aria-label={`Select ${f.path}`}
                          />
                          <div className="list-row-body">
                            <div className="list-row-title font-mono" style={{ fontWeight: 400 }}>{f.path}</div>
                            <div className="list-row-subtitle">Modified {formatDate(f.modified_date)}</div>
                          </div>
                          {i === 0 && (
                            <span className="pill success">
                              <CheckIcon />
                              Newest copy
                            </span>
                          )}
                          <button className="icon-button danger" title={`Delete ${f.path}`} aria-label={`Delete ${f.path}`} onClick={() => { setSelected(new Set([f.path])); setConfirming(true); }}>
                            <TrashIcon />
                          </button>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {confirming && (
        <ConfirmModal
          title="Delete permanently?"
          body={`${selectedPaths.length} file${selectedPaths.length > 1 ? 's' : ''} will be sent to the Recycle Bin — recoverable until it's emptied.`}
          items={selectedPaths}
          confirmLabel="Delete"
          danger
          busy={executor.busy}
          progressText={executor.progressText}
          error={executor.error}
          onConfirm={confirmDelete}
          onCancel={() => { if (!executor.busy) setConfirming(false); }}
        />
      )}
    </div>
  );
}
