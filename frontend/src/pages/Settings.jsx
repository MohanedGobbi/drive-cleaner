import { KeyIcon, ScanIcon, SettingsIcon } from '../components/icons';

function SettingsRow({ icon: Icon, title, description, control }) {
  return (
    <div className="list-row">
      <div className="list-row-icon">
        <Icon width={16} height={16} />
      </div>
      <div className="list-row-body">
        <div className="list-row-title" style={{ whiteSpace: 'normal' }}>{title}</div>
        <div className="list-row-subtitle" style={{ whiteSpace: 'normal' }}>{description}</div>
      </div>
      {control}
    </div>
  );
}

export default function Settings() {
  return (
    <div>
      <div className="page-header">
        <h1>Settings</h1>
        <p>Configuration is read from the backend's <code>.env</code> file at startup.</p>
      </div>

      <div className="flex-col" style={{ gap: 'var(--spacing-xl)' }}>
        <div>
          <div className="list-group-header">AI Recommendations</div>
          <div className="list-group">
            <SettingsRow
              icon={KeyIcon}
              title="Gemini API key"
              description="Set GEMINI_API_KEY in backend/.env and restart the backend to enable AI-suggested move/delete recommendations."
              control={<span className="pill neutral">Set via .env</span>}
            />
          </div>
        </div>

        <div>
          <div className="list-group-header">Scanner</div>
          <div className="list-group">
            <SettingsRow
              icon={ScanIcon}
              title="Max scan depth"
              description="How many folder levels deep a scan walks before stopping."
              control={<span className="font-mono" style={{ color: 'var(--color-text-secondary)' }}>6 levels</span>}
            />
            <SettingsRow
              icon={SettingsIcon}
              title="Excluded paths"
              description="System folders skipped entirely during scans and duplicate searches."
              control={<span className="font-mono" style={{ color: 'var(--color-text-secondary)', fontSize: '0.75rem' }}>C:\Windows, Program Files</span>}
            />
          </div>
        </div>

        <div>
          <div className="list-group-header">Appearance</div>
          <div className="list-group">
            <SettingsRow
              icon={SettingsIcon}
              title="Theme"
              description="Drive Cleaner follows your Windows light or dark setting automatically."
              control={<span className="pill neutral">System</span>}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
