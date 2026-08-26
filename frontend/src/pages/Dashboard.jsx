import { useState, useEffect } from 'react';
import { DriveIcon } from '../components/icons';

export default function Dashboard() {
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch('http://localhost:8000/api/drives')
      .then(res => res.json())
      .then(data => {
        setDrives(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch drives', err);
        setError(true);
        setLoading(false);
      });
  }, []);

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const fillClass = (percent) => percent > 90 ? 'danger' : percent > 75 ? 'warning' : '';

  return (
    <div>
      <div className="page-header">
        <h1>Drives</h1>
        <p>Local storage overview. Pick a drive and start a scan to see what's using space.</p>
      </div>

      {loading && (
        <div className="status-line" style={{ maxWidth: 340 }}>
          <span className="spinner" />
          <span className="status-line-text">Reading drive list…</span>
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
        <div className="flex-col" style={{ gap: 'var(--spacing-lg)' }}>
          {drives.map(drive => (
            <div key={drive.mountpoint} className="card">
              <div className="flex-row justify-between mb-2">
                <div className="flex-row" style={{ gap: 'var(--spacing-md)' }}>
                  <div className="list-row-icon">
                    <DriveIcon width={16} height={16} />
                  </div>
                  <div>
                    <h3 style={{ marginBottom: 1 }}>{drive.device}</h3>
                    <span className="list-row-subtitle">{drive.fstype} · {drive.mountpoint}</span>
                  </div>
                </div>
                <span className="font-mono" style={{ color: 'var(--color-text-secondary)' }}>
                  {formatBytes(drive.free)} free of {formatBytes(drive.total)}
                </span>
              </div>

              <div className="progress-track" style={{ marginTop: 'var(--spacing-md)' }}>
                <div
                  className={`progress-fill ${fillClass(drive.percent)}`}
                  style={{ '--fill': drive.percent / 100 }}
                />
              </div>

              <div className="flex-row justify-between" style={{ marginTop: 'var(--spacing-sm)' }}>
                <span className="stat-label" style={{ margin: 0 }}>{drive.percent}% used</span>
                <span className="stat-label" style={{ margin: 0 }}>{formatBytes(drive.used)} used</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
