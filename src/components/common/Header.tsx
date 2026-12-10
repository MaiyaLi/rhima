import React from 'react';
import { useApp } from '../../context/AppContext';
import { Logo } from './Logo';
import { Search, Moon, Sun, Lock, Plus, Settings } from 'lucide-react';

const TAB_TITLES: Record<string, string> = {
  home: 'Home',
  money: 'Money',
  items: 'Items',
  inventory: 'Items',
  records: 'Records',
  borrow_lend: 'Borrow & Lend',
  people: 'People',
  documents: 'Documents',
  calendar: 'Calendar',
  reports: 'Reports',
  settings: 'Settings'
};

export const Header: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    isDarkMode,
    toggleTheme,
    setIsGlobalSearchOpen,
    openActionModalWith,
    settings,
    lockApp
  } = useApp();

  return (
    <header className="sticky top-0 z-30 bg-[#F5F4EC]/95 dark:bg-[#211E27]/95 backdrop-blur-md border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10 transition-colors">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 md:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Brand / Title */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <Logo size="sm" />
          <div className="hidden xs:block sm:block h-4 w-px bg-[#303B33]/20 dark:bg-[#F5F4EC]/20 shrink-0" />
          <h1 className="text-xs sm:text-base font-semibold text-[#303B33] dark:text-[#F5F4EC] truncate min-w-0">
            {TAB_TITLES[activeTab] || 'Rhima'}
          </h1>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Universal Search trigger */}
          <button
            onClick={() => setIsGlobalSearchOpen(true)}
            aria-label="Universal Search"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#303B33]/80 dark:text-[#F5F4EC]/80 hover:bg-[#456B57]/10 dark:hover:bg-[#456B57]/20 transition-colors active:scale-95"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Theme Switcher */}
          <button
            onClick={toggleTheme}
            aria-label="Toggle Theme"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#303B33]/80 dark:text-[#F5F4EC]/80 hover:bg-[#456B57]/10 dark:hover:bg-[#456B57]/20 transition-colors active:scale-95"
          >
            {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#456B57]" />}
          </button>

          {/* PIN Lock button if enabled */}
          {settings.pin_enabled && (
            <button
              onClick={lockApp}
              title="Lock Application"
              aria-label="Lock Application"
              className="w-9 h-9 flex items-center justify-center rounded-lg text-[#303B33]/80 dark:text-[#F5F4EC]/80 hover:bg-amber-500/10 text-amber-700 dark:text-amber-400 transition-colors active:scale-95"
            >
              <Lock className="w-4 h-4" />
            </button>
          )}

          {/* Settings button */}
          <button
            onClick={() => setActiveTab(activeTab === 'settings' ? 'home' : 'settings')}
            title="Settings & Preferences"
            aria-label="Settings & Preferences"
            className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors active:scale-95 ${
              activeTab === 'settings'
                ? 'bg-[#456B57] text-[#F5F4EC]'
                : 'text-[#303B33]/80 dark:text-[#F5F4EC]/80 hover:bg-[#456B57]/10 dark:hover:bg-[#456B57]/20'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Header Quick Add Button (Desktop visible) */}
          <button
            onClick={() => openActionModalWith()}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#456B57] hover:bg-[#385746] text-[#F5F4EC] text-xs font-medium shadow-sm transition-colors active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Record</span>
          </button>
        </div>
      </div>
    </header>
  );
};
