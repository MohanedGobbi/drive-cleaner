import { useState, useEffect, useMemo } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import { useActionExecutor } from '../hooks/useActionExecutor';
import { formatBytes } from '../components/FolderTree';
import ConfirmModal from '../components/ConfirmModal';
import { AppsIcon, TrashIcon, InboxIcon } from '../components/icons';

export default function Apps() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [pendingApp, setPendingApp] = useState(null);
  const [launched, setLaunched] = useState(new Set());

  const { sendMessage, messages } = useWebSocket('ws://localhost:8000/ws');
  const executor = useActionExecutor(sendMessage, messages);

  const loadApps = () => {
    setLoading(true);
    setError(false);
    fetch('http://localhost:8000/api/apps')
      .then(res => res.json())
      .then(data => {
        setApps(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch apps', err);
        setError(true);
        setLoading(false);
      });
  };

  useEffect(loadApps, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter(a => a.name.toLowerCase().includes(q) || (a.publisher || '').toLowerCase().includes(q));
  }, [apps, query]);

  const totalSize = apps.reduce((sum, a) => sum + a.estimated_size, 0);

  const confirmUninstall = () => {
    executor.run(
      { action: 'uninstall_app', uninstall_command: pendingApp.uninstall_command, app_name: pendingApp.name },
      () => {
        setLaunched(prev => new Set(prev).add(pendingApp.name));
        setPendingApp(null);
      }
    );
  };

  return (
    <div>
      <div className="page-header">
        <h1>Apps</h1>
        <p>Installed applications, largest first. Uninstalling runs the app's own uninstaller, same as Windows Settings.</p>
      </div>

      {loading && (
        <div className="status-line" style={{ maxWidth: 340 }}>
          <span className="spinner" />
          <span className="status-line-text">Reading installed apps…</span>
        </div>
      )}

      {!loading && error && (
        <div className="card">
          <div className="empty-state" style={{ padding: 0 }}>
            <div className="empty-state-title">Couldn't reach the backend</div>
            <div className="empty-state-detail">Make sure the Drive Cleaner service is running, then reload.</div>
          </div>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="card" style={{ marginBottom: 'var(--spacing-xl)' }}>
            <div className="flex-row justify-between">
              <div>
                <div className="stat-figure">{apps.length}</div>
                <div className="stat-label">Installed apps found</div>
              </div>
              <div>
                <div className="stat-figure">{formatBytes(totalSize)}</div>
                <div className="stat-label">Estimated total size</div>
              </div>
              <button className="secondary" onClick={loadApps}>Refresh</button>
            </div>
          </div>

          <div className="flex-row mb-2">
            <input
              type="text"
              aria-label="Search installed apps"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search apps or publisher…"
              style={{ flex: 1 }}
            />
          </div>

          {filtered.length === 0 ? (
            <div className="card empty-state">
              <InboxIcon />
              <div className="empty-state-title">No apps match</div>
              <div className="empty-state-detail">Try a different search term.</div>
            </div>
          ) : (
            <div className="list-group">
              {filtered.map(app => (
                <div key={app.name} className="list-row">
                  <div className="list-row-icon">
                    <AppsIcon width={15} height={15} />
                  </div>
                  <div className="list-row-body">
                    <div className="list-row-title">{app.name}</div>
                    <div className="list-row-subtitle">
                      {[app.publisher, app.version].filter(Boolean).join(' · ') || app.install_location || 'Unknown publisher'}
                    </div>
                  </div>
                  <span className="list-row-meta">{app.estimated_size ? formatBytes(app.estimated_size) : '—'}</span>
                  {launched.has(app.name) ? (
                    <span className="pill neutral">Uninstaller launched</span>
                  ) : (
                    <button
                      className="danger"
                      style={{ fontSize: '0.75rem', padding: '5px 10px' }}
                      onClick={() => { executor.reset(); setPendingApp(app); }}
                    >
                      <TrashIcon /> Uninstall
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {pendingApp && (
        <ConfirmModal
          title={`Uninstall ${pendingApp.name}?`}
          body="This launches the app's own uninstaller in a separate window — it may ask its own questions or take a moment to finish. This isn't a Recycle Bin action; once it completes, the app is gone."
          confirmLabel="Uninstall"
          danger
          busy={executor.busy}
          progressText={executor.progressText}
          error={executor.error}
          onConfirm={confirmUninstall}
          onCancel={() => { if (!executor.busy) setPendingApp(null); }}
        />
      )}
    </div>
  );
}
