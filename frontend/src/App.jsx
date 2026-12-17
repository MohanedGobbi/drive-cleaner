import { useState } from 'react';
import Dashboard from './pages/Dashboard';
import ScanView from './pages/ScanView';
import Duplicates from './pages/Duplicates';
import Apps from './pages/Apps';
import Settings from './pages/Settings';
import { DriveIcon, ScanIcon, DuplicatesIcon, AppsIcon, SettingsIcon } from './components/icons';
import { useWebSocket } from './hooks/useWebSocket';
import './index.css';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Drives', icon: DriveIcon },
  { id: 'scan', label: 'Scan', icon: ScanIcon },
  { id: 'dupes', label: 'Duplicates', icon: DuplicatesIcon },
  { id: 'apps', label: 'Apps', icon: AppsIcon },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

const STATUS_LABEL = {
  connected: 'Connected to backend',
  connecting: 'Connecting…',
  disconnected: 'Disconnected',
  error: 'Connection error',
};

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const { status } = useWebSocket('ws://localhost:8000/ws');

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'scan': return <ScanView />;
      case 'dupes': return <Duplicates />;
      case 'apps': return <Apps />;
      case 'settings': return <Settings />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="layout-container">
      <nav className="sidebar">
        <div className="sidebar-brand">
          <svg className="sidebar-brand-mark" viewBox="0 0 24 24" fill="none">
            <rect x="2" y="2" width="20" height="20" rx="5" fill="var(--color-accent)" />
            <path d="M7 13.5c0-3 2-6.5 5-9 3 2.5 5 6 5 9a5 5 0 0 1-10 0Z" fill="var(--color-bg-elevated)" />
          </svg>
          <span className="sidebar-brand-name">Drive Cleaner</span>
        </div>

        <div className="sidebar-nav">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <a
              key={id}
              href="#"
              className={activeTab === id ? 'active' : ''}
              onClick={(e) => { e.preventDefault(); setActiveTab(id); }}
            >
              <Icon width={17} height={17} />
              {label}
            </a>
          ))}
        </div>

        <div className="sidebar-footer">
          <span className={`status-dot ${status}`} />
          {STATUS_LABEL[status] || status}
        </div>
      </nav>
      <main className="main-content">
        {renderContent()}
      </main>
    </div>
  );
}

export default App;
