import { useState } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import { formatBytes } from '../components/FolderTree';
import { DuplicatesIcon, CheckIcon, InboxIcon } from '../components/icons';

export default function Duplicates() {
  const [path, setPath] = useState('C:\\Users');
  const [scanning, setScanning] = useState(false);
  const [duplicates, setDuplicates] = useState(null);

  const { status, messages, sendMessage, clearMessages } = useWebSocket('ws://localhost:8000/ws');

  const handleScan = () => {
    if (status !== 'connected') return;
    clearMessages();
    setScanning(true);
    setDuplicates(null);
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
              <div style={{ marginBottom: 'var(--spacing-xl)' }}>
                <div className="stat-figure" style={{ color: 'var(--color-accent)' }}>{formatBytes(totalSavings)}</div>
                <div className="stat-label">Recoverable across {duplicates.length} duplicate {duplicates.length === 1 ? 'group' : 'groups'}</div>
              </div>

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
                        <span className="pill accent">Save {formatBytes(group.size_per_file * (sorted.length - 1))}</span>
                      </div>
                      {sorted.map((f, i) => (
                        <div key={f.path} className="list-row">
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
    </div>
  );
}
