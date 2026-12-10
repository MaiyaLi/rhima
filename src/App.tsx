/**
 * Rhima: Complete Personal Recordkeeping Application
 * Private, offline-first personal system to manage possessions, money, borrowing, lending, and documents.
 */

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/common/Header';
import { BottomNav } from './components/common/BottomNav';
import { ActionModal } from './components/common/ActionModal';
import { GlobalSearchModal } from './components/common/GlobalSearchModal';
import { PinLockModal } from './components/common/PinLockModal';

// Views
import { DashboardView } from './components/dashboard/DashboardView';
import { MoneyView } from './components/money/MoneyView';
import { InventoryView } from './components/inventory/InventoryView';
import { RecordsHubView } from './components/records/RecordsHubView';
import { SettingsView } from './components/settings/SettingsView';

const MainContent: React.FC = () => {
  const { activeTab, toasts } = useApp();

  return (
    <div className="min-h-screen bg-[#F5F4EC] dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] flex flex-col font-body transition-colors">
      {/* Top Application Bar */}
      <Header />

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-4 md:px-6 pt-3 sm:pt-4 pb-24 sm:pb-20 md:pb-8 min-w-0 overflow-x-hidden">
        {activeTab === 'home' && <DashboardView />}
        {activeTab === 'money' && <MoneyView />}
        {(activeTab === 'items' || activeTab === 'inventory') && <InventoryView />}
        {(activeTab === 'records' ||
          activeTab === 'borrow_lend' ||
          activeTab === 'people' ||
          activeTab === 'documents' ||
          activeTab === 'calendar' ||
          activeTab === 'reports') && <RecordsHubView />}
        {activeTab === 'settings' && <SettingsView />}
      </main>

      {/* Bottom Tab Bar & Desktop Sub-bar */}
      <BottomNav />

      {/* Central Quick Add Action Sheet & Sub-modals */}
      <ActionModal />

      {/* Universal Search Overlay */}
      <GlobalSearchModal />

      {/* Security PIN Lock Barrier */}
      <PinLockModal />

      {/* Toast Notification Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-1.5 w-[calc(100vw-24px)] max-w-sm px-2 pointer-events-none pb-safe">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`p-3 rounded-xl shadow-lg border text-xs font-medium backdrop-blur-md pointer-events-auto transition-all animate-in fade-in slide-in-from-bottom-2 break-words ${
                toast.type === 'error'
                  ? 'bg-rose-900/90 text-white border-rose-700'
                  : toast.type === 'info'
                  ? 'bg-[#302A37]/95 text-white border-white/20'
                  : 'bg-[#456B57]/95 text-[#F5F4EC] border-[#A8BDA5]/30'
              }`}
            >
              {toast.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}
