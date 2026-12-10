import React from 'react';
import { useApp, NavTab } from '../../context/AppContext';
import {
  Home,
  WalletCards,
  Boxes,
  FolderKanban,
  Plus
} from 'lucide-react';

interface PrimaryTab {
  id: NavTab;
  label: string;
  icon: React.ElementType;
}

const PRIMARY_TABS: PrimaryTab[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'money', label: 'Money', icon: WalletCards },
  { id: 'items', label: 'Items', icon: Boxes },
  { id: 'records', label: 'Records', icon: FolderKanban }
];

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab, openActionModalWith } = useApp();

  // Check if current tab is items (or inventory alias) or records (or any records subtab alias)
  const isItemsActive = activeTab === 'items' || activeTab === 'inventory';
  const isRecordsActive =
    activeTab === 'records' ||
    activeTab === 'borrow_lend' ||
    activeTab === 'people' ||
    activeTab === 'documents' ||
    activeTab === 'calendar' ||
    activeTab === 'reports';

  return (
    <>
      {/* Desktop Navigation Sub-bar */}
      <nav
        aria-label="Desktop Navigation"
        className="hidden md:block bg-[#FCFBF7] dark:bg-[#2A2432] border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10"
      >
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between py-2">
          <div className="flex items-center gap-1.5">
            {PRIMARY_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive =
                tab.id === 'items'
                  ? isItemsActive
                  : tab.id === 'records'
                  ? isRecordsActive
                  : activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 ${
                    isActive
                      ? 'bg-[#456B57] text-[#F5F4EC] shadow-2xs'
                      : 'text-[#303B33]/70 dark:text-[#F5F4EC]/70 hover:text-[#303B33] dark:hover:text-[#F5F4EC] hover:bg-[#456B57]/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Mobile Fixed 4-Tab Navigation with Center Add Button */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FCFBF7]/95 dark:bg-[#302A37]/95 backdrop-blur-md border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10 pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16 max-w-md mx-auto px-1">
          {/* 1. Home */}
          <button
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center justify-center h-full min-h-[44px] transition-colors ${
              activeTab === 'home'
                ? 'text-[#456B57] dark:text-[#A8BDA5] font-semibold'
                : 'text-[#303B33]/60 dark:text-[#F5F4EC]/60'
            }`}
          >
            <Home className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Home</span>
          </button>

          {/* 2. Money */}
          <button
            onClick={() => setActiveTab('money')}
            className={`flex flex-col items-center justify-center h-full min-h-[44px] transition-colors ${
              activeTab === 'money'
                ? 'text-[#456B57] dark:text-[#A8BDA5] font-semibold'
                : 'text-[#303B33]/60 dark:text-[#F5F4EC]/60'
            }`}
          >
            <WalletCards className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Money</span>
          </button>

          {/* Center Raised Add Button */}
          <div className="flex items-center justify-center h-full">
            <button
              onClick={() => openActionModalWith()}
              aria-label="Add Record"
              className="w-12 h-12 -mt-5 rounded-full bg-[#456B57] hover:bg-[#385746] text-[#F5F4EC] flex items-center justify-center shadow-lg shadow-[#456B57]/35 active:scale-95 transition-transform"
            >
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </button>
          </div>

          {/* 3. Items */}
          <button
            onClick={() => setActiveTab('items')}
            className={`flex flex-col items-center justify-center h-full min-h-[44px] transition-colors ${
              isItemsActive
                ? 'text-[#456B57] dark:text-[#A8BDA5] font-semibold'
                : 'text-[#303B33]/60 dark:text-[#F5F4EC]/60'
            }`}
          >
            <Boxes className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Items</span>
          </button>

          {/* 4. Records */}
          <button
            onClick={() => setActiveTab('records')}
            className={`flex flex-col items-center justify-center h-full min-h-[44px] transition-colors ${
              isRecordsActive
                ? 'text-[#456B57] dark:text-[#A8BDA5] font-semibold'
                : 'text-[#303B33]/60 dark:text-[#F5F4EC]/60'
            }`}
          >
            <FolderKanban className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Records</span>
          </button>
        </div>
      </nav>
    </>
  );
};
