import { useState } from 'react';
import { NotificationsView } from './components/NotificationsView';
import { LogsView } from './components/LogsView';

type TabKey = 'notifications' | 'logs';

export const App = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('notifications');

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="app-header-main">
          <div className="brand">
            <div className="brand-logo">
              <span style={{ fontWeight: 700, letterSpacing: '0.08em', fontSize: '0.8rem' }}>
                BNC
              </span>
            </div>
            <div className="brand-text">
              <span className="brand-title">Panel de Notificaciones</span>
              <span className="brand-subtitle">BNC Push Notificaciones</span>
            </div>
          </div>
          <div className="env-pill">
            <span className="env-label">API base</span>
            <span className="env-value">
              {import.meta.env.VITE_API_BASE_URL || 'No configurada'}
            </span>
          </div>
        </div>
        <nav className="tabs">
          <button
            className={`tab ${activeTab === 'notifications' ? 'tab--active' : ''}`}
            onClick={() => setActiveTab('notifications')}
          >
            Transacciones
          </button>
          <button
            className={`tab ${activeTab === 'logs' ? 'tab--active' : ''}`}
            onClick={() => setActiveTab('logs')}
          >
            Logs
          </button>
        </nav>
      </header>

      <main className="app-main">
        {activeTab === 'notifications' ? <NotificationsView /> : <LogsView />}
      </main>

      <footer className="app-footer">
        <span>© {new Date().getFullYear()} BNC · Plataforma de notificaciones</span>
      </footer>
    </div>
  );
};

