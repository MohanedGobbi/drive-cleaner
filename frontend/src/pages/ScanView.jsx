import { useState } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import FolderTree, { formatBytes, isReclaimable } from '../components/FolderTree';
import { ScanIcon, InboxIcon } from '../components/icons';

export default function ScanView() {
  const [path, setPath] = useState('C:\\');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);

  const { status, messages, sendMessage, clearMessages } = useWebSocket('ws://localhost:8000/ws');

  const handleScan = () => {
    if (status !== 'connected') return;
    clearMessages();
    setScanning(true);
    setScanResult(null);
    sendMessage({ action: 'scan', path });
  };

  const latestProgress = messages.filter(m => m.status === 'scanning').pop();
  const scanCompleteMsg = messages.find(m => m.type === 'scan_complete');

  if (scanCompleteMsg && scanning) {
    setScanning(false);
    setScanResult(scanCompleteMsg.tree);
  }

  const topLevel = scanResult
    ? [...(scanResult.children || [])].filter(c => c.size >= 1048576).sort((a, b) => b.size - a.size)
    : [];

  const reclaimable = topLevel
    .filter(c => isReclaimable(c.category))
    .reduce((sum, c) => sum + c.size, 0);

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

          {topLevel.length > 0 ? (
            <FolderTree nodes={topLevel} />
          ) : (
            <div className="card empty-state">
              <InboxIcon />
              <div className="empty-state-title">Nothing over 1 MB here</div>
              <div className="empty-state-detail">This folder is already lean, or everything in it is small individual files.</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
