import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { db } from '../db/database';
import { AppSettings } from '../types/database';

export type NavTab =
  | 'home'
  | 'money'
  | 'items'
  | 'records'
  | 'settings'
  | 'inventory'
  | 'borrow_lend'
  | 'people'
  | 'documents'
  | 'calendar'
  | 'reports';

export type RecordsSubTab =
  | 'borrow_lend'
  | 'people'
  | 'documents'
  | 'calendar'
  | 'reports';

export type ActionModalType =
  | 'item'
  | 'money'
  | 'payment'
  | 'borrow'
  | 'lend'
  | 'person'
  | 'document'
  | null;

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}

interface AppContextType {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  recordsSubTab: RecordsSubTab;
  setRecordsSubTab: (subTab: RecordsSubTab) => void;
  isActionModalOpen: boolean;
  actionModalInitialType: ActionModalType;
  openActionModalWith: (type?: ActionModalType) => void;
  closeActionModal: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  isGlobalSearchOpen: boolean;
  setIsGlobalSearchOpen: (open: boolean) => void;
  settings: AppSettings;
  updateSettings: (updates: Partial<AppSettings>) => void;
  isDarkMode: boolean;
  toggleTheme: () => void;
  isLocked: boolean;
  unlockWithPin: (pin: string) => boolean;
  lockApp: () => void;
  toasts: ToastMessage[];
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
  refreshTrigger: number;
  triggerRefresh: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTabRaw] = useState<NavTab>('home');
  const [recordsSubTab, setRecordsSubTab] = useState<RecordsSubTab>('borrow_lend');

  const setActiveTab = useCallback((tab: NavTab) => {
    if (tab === 'inventory') {
      setActiveTabRaw('items');
    } else if (
      tab === 'borrow_lend' ||
      tab === 'people' ||
      tab === 'documents' ||
      tab === 'calendar' ||
      tab === 'reports'
    ) {
      setRecordsSubTab(tab as RecordsSubTab);
      setActiveTabRaw('records');
    } else {
      setActiveTabRaw(tab);
    }
  }, []);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [actionModalInitialType, setActionModalInitialType] = useState<ActionModalType>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isLocked, setIsLocked] = useState(false);

  // Load initial settings
  const [settings, setSettings] = useState<AppSettings>(() => db.getSettings());

  // Listen to DB changes
  useEffect(() => {
    db.init().then(() => {
      setSettings(db.getSettings());
      setRefreshTrigger((prev) => prev + 1);
    });

    const unsubscribe = db.subscribe(() => {
      setSettings(db.getSettings());
      setRefreshTrigger((prev) => prev + 1);
    });
    return unsubscribe;
  }, []);

  // Theme resolution
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);

  const isDarkMode =
    settings.theme === 'dark' || (settings.theme === 'system' && systemPrefersDark);

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Lock status on launch if enabled
  useEffect(() => {
    if (settings.pin_enabled && settings.pin_hash) {
      setIsLocked(true);
    }
  }, [settings.pin_enabled, settings.pin_hash]);

  const toggleTheme = useCallback(() => {
    const nextTheme: AppSettings['theme'] = isDarkMode ? 'light' : 'dark';
    db.updateSettings({ theme: nextTheme });
  }, [isDarkMode]);

  const updateSettings = useCallback((updates: Partial<AppSettings>) => {
    db.updateSettings(updates);
  }, []);

  const openActionModalWith = useCallback((type?: ActionModalType) => {
    setActionModalInitialType(type || null);
    setIsActionModalOpen(true);
  }, []);

  const closeActionModal = useCallback(() => {
    setIsActionModalOpen(false);
    setActionModalInitialType(null);
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = 'toast_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const triggerRefresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  const unlockWithPin = useCallback(
    (pin: string): boolean => {
      if (!settings.pin_hash || settings.pin_hash === pin) {
        setIsLocked(false);
        showToast('Application unlocked', 'success');
        return true;
      }
      showToast('Incorrect PIN code', 'error');
      return false;
    },
    [settings.pin_hash, showToast]
  );

  const lockApp = useCallback(() => {
    if (settings.pin_enabled) {
      setIsLocked(true);
    }
  }, [settings.pin_enabled]);

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        recordsSubTab,
        setRecordsSubTab,
        isActionModalOpen,
        actionModalInitialType,
        openActionModalWith,
        closeActionModal,
        searchQuery,
        setSearchQuery,
        isGlobalSearchOpen,
        setIsGlobalSearchOpen,
        settings,
        updateSettings,
        isDarkMode,
        toggleTheme,
        isLocked,
        unlockWithPin,
        lockApp,
        toasts,
        showToast,
        refreshTrigger,
        triggerRefresh
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
