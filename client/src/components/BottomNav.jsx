import { FileText, Home, Receipt, Users } from 'lucide-react';
import { t } from '../utils/i18n.js';

export function BottomNav({ activeTab, onSelectTab, lang }) {
  const tabs = [
    { id: 'home', label: t(lang, 'navHome'), icon: Home },
    { id: 'payments', label: t(lang, 'navWhoPaid'), icon: Users },
    { id: 'expenses', label: t(lang, 'navExpenses'), icon: Receipt },
    { id: 'reports', label: t(lang, 'navReports'), icon: FileText },
  ];

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            className={`nav-item-btn ${isActive ? 'active' : ''}`}
            onClick={() => onSelectTab(tab.id)}
          >
            <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
