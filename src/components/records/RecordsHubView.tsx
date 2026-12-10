import React from 'react';
import { useApp, RecordsSubTab } from '../../context/AppContext';
import {
  ArrowLeftRight,
  Users,
  FileText,
  Calendar,
  BarChart3
} from 'lucide-react';

import { BorrowLendView } from '../borrowLend/BorrowLendView';
import { PeopleView } from '../people/PeopleView';
import { DocumentsView } from '../documents/DocumentsView';
import { CalendarView } from '../calendar/CalendarView';
import { ReportsView } from '../reports/ReportsView';

interface SubTabOption {
  id: RecordsSubTab;
  label: string;
  icon: React.ElementType;
}

const SUB_TABS: SubTabOption[] = [
  { id: 'borrow_lend', label: 'Borrow & Lend', icon: ArrowLeftRight },
  { id: 'people', label: 'People', icon: Users },
  { id: 'documents', label: 'Documents', icon: FileText },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'reports', label: 'Reports', icon: BarChart3 }
];

export const RecordsHubView: React.FC = () => {
  const { recordsSubTab, setRecordsSubTab } = useApp();

  return (
    <div className="space-y-4 pb-12">
      {/* Sleek, calm segmented pill selector */}
      <div className="bg-[#FCFBF7] dark:bg-[#302A37] p-1.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 shadow-2xs overflow-x-auto scrollbar-none">
        <div className="flex items-center gap-1 min-w-max sm:min-w-0 sm:grid sm:grid-cols-5">
          {SUB_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = recordsSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setRecordsSubTab(tab.id)}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-[#456B57] text-[#F5F4EC] shadow-xs'
                    : 'text-[#303B33]/70 dark:text-[#F5F4EC]/70 hover:text-[#303B33] dark:hover:text-[#F5F4EC] hover:bg-[#456B57]/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Render the selected record module */}
      <div className="transition-opacity">
        {recordsSubTab === 'borrow_lend' && <BorrowLendView />}
        {recordsSubTab === 'people' && <PeopleView />}
        {recordsSubTab === 'documents' && <DocumentsView />}
        {recordsSubTab === 'calendar' && <CalendarView />}
        {recordsSubTab === 'reports' && <ReportsView />}
      </div>
    </div>
  );
};
