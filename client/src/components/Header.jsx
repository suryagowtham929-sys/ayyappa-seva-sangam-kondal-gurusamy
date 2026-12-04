import { Languages, RefreshCw } from 'lucide-react';
import { t } from '../utils/i18n.js';

export function Header({ lang, isAdmin, onToggleLang, onRefresh, refreshing }) {
  return (
    <header className="app-header">
      <div className="header-brand-row">
        <div className="brand-emblem">
          <img
            src="/logo.png"
            alt="AYYAPPA SEVA SANGAM KONDAL GURUSAMY"
            className="brand-logo-img"
          />
        </div>

        <div className="brand-text-wrap">
          <h1 className="brand-title">{t(lang, 'appName')}</h1>
          <div className="brand-subtitle-row">
            <span
              style={{
                fontSize: '10px',
                fontWeight: 800,
                letterSpacing: '0.06em',
                padding: '2px 8px',
                borderRadius: '999px',
                background: isAdmin ? 'rgba(16, 185, 129, 0.25)' : 'rgba(255, 255, 255, 0.16)',
                border: isAdmin
                  ? '1px solid rgba(110, 231, 183, 0.5)'
                  : '1px solid rgba(255, 255, 255, 0.28)',
                color: '#fffbeb',
              }}
            >
              {isAdmin ? t(lang, 'roleAdminBadge') : t(lang, 'roleViewerBadge')}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="trip-pill-btn"
          style={{ padding: '6px 10px', flexShrink: 0 }}
          onClick={onToggleLang}
          aria-label="Switch language between Tamil and English"
        >
          <Languages size={14} />
          <span>{t(lang, 'switchLangBtn')}</span>
        </button>

        <button
          type="button"
          className={`refresh-icon-btn ${refreshing ? 'spinning' : ''}`}
          onClick={onRefresh}
          aria-label={t(lang, 'refreshAria')}
          title={t(lang, 'refreshAria')}
        >
          <RefreshCw size={16} />
        </button>
      </div>
    </header>
  );
}
