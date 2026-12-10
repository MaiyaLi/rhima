import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { db } from '../../db/database';
import { BorrowingRecord } from '../../types/database';
import {
  ArrowLeftRight,
  Search,
  RotateCcw
} from 'lucide-react';
import { RecordDetailModal } from '../common/RecordDetailModal';

export const BorrowLendView: React.FC = () => {
  const { openActionModalWith } = useApp();

  const [tabFilter, setTabFilter] = useState<'all' | 'lending' | 'borrowing' | 'pending' | 'overdue' | 'returned'>('all');
  const [search, setSearch] = useState('');
  const [detailRecord, setDetailRecord] = useState<BorrowingRecord | null>(null);

  const records = db.getBorrowingRecords();
  const todayIso = new Date().toISOString().split('T')[0];

  // Summary KPIs
  const lentActiveUnits = records
    .filter((r) => r.type === 'lending')
    .reduce((sum, r) => sum + r.remaining_quantity, 0);

  const borrowedActiveUnits = records
    .filter((r) => r.type === 'borrowing')
    .reduce((sum, r) => sum + r.remaining_quantity, 0);

  const overdueCount = records.filter(
    (r) => r.remaining_quantity > 0 && r.due_date && r.due_date < todayIso
  ).length;

  const returnedCount = records.filter((r) => r.status === 'returned').length;

  // Filtered
  const filtered = records.filter((r) => {
    if (tabFilter === 'lending' && r.type !== 'lending') return false;
    if (tabFilter === 'borrowing' && r.type !== 'borrowing') return false;
    if (tabFilter === 'returned' && r.status !== 'returned') return false;
    if (tabFilter === 'pending' && r.remaining_quantity === 0) return false;
    if (tabFilter === 'overdue') {
      const isPastDue = r.remaining_quantity > 0 && r.due_date && r.due_date < todayIso;
      if (!isPastDue && r.status !== 'overdue') return false;
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const person = db.getPersonById(r.person_id);
      const matchItem = r.item_name.toLowerCase().includes(q);
      const matchPerson = person?.name.toLowerCase().includes(q);
      const matchNotes = r.notes && r.notes.toLowerCase().includes(q);
      if (!matchItem && !matchPerson && !matchNotes) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4 pb-16">
      {/* Top Banner */}
      <div>
        <h2 className="text-lg font-bold text-[#303B33] dark:text-[#F5F4EC]">
          Borrowing & Lending
        </h2>
        <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60">
          Track possessions lent to friends vs items borrowed from others
        </p>
      </div>

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
        <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
          <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
            Items Lent Out (Owned)
          </span>
          <span className="text-base sm:text-xl font-bold font-mono text-purple-700 dark:text-purple-400 tabular-nums mt-0.5 block break-words">
            {lentActiveUnits} units
          </span>
          <span className="text-[10px] text-[#303B33]/50 dark:text-[#F5F4EC]/50">
            Ownership preserved
          </span>
        </div>

        <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
          <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
            Items Borrowed (Others)
          </span>
          <span className="text-base sm:text-xl font-bold font-mono text-teal-700 dark:text-teal-400 tabular-nums mt-0.5 block break-words">
            {borrowedActiveUnits} units
          </span>
          <span className="text-[10px] text-[#303B33]/50 dark:text-[#F5F4EC]/50">
            Excluded from owned
          </span>
        </div>

        <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
          <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
            Overdue Returns
          </span>
          <span className="text-base sm:text-xl font-bold font-mono text-rose-600 dark:text-rose-400 tabular-nums mt-0.5 block">
            {overdueCount}
          </span>
          <span className="text-[10px] text-[#303B33]/50 dark:text-[#F5F4EC]/50">
            Past due return date
          </span>
        </div>

        <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
          <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
            Completed Returns
          </span>
          <span className="text-base sm:text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5 block">
            {returnedCount}
          </span>
          <span className="text-[10px] text-[#303B33]/50 dark:text-[#F5F4EC]/50">
            Fully settled
          </span>
        </div>
      </div>

      {/* Tabs and Search */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'all', label: 'All Records' },
            { id: 'lending', label: 'Lent to Others' },
            { id: 'borrowing', label: 'Borrowed from Others' },
            { id: 'pending', label: 'Active / Pending' },
            { id: 'overdue', label: 'Overdue' },
            { id: 'returned', label: 'Returned' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTabFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                tabFilter === tab.id
                  ? 'bg-[#456B57] text-[#F5F4EC]'
                  : 'bg-white dark:bg-[#302A37] text-[#303B33]/70 dark:text-[#F5F4EC]/70 border border-[#303B33]/10 dark:border-[#F5F4EC]/10 hover:border-[#456B57]/40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#303B33]/40 dark:text-[#F5F4EC]/40" />
          <input
            type="text"
            placeholder="Search item name, borrower, owner, notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#303B33]/15 dark:border-[#F5F4EC]/15 bg-white dark:bg-[#302A37] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
          />
        </div>
      </div>

      {/* Records List */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center rounded-2xl border border-dashed border-[#303B33]/20 dark:border-[#F5F4EC]/20 p-6 bg-white/40 dark:bg-[#302A37]/40">
          <ArrowLeftRight className="w-8 h-8 text-[#456B57]/40 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-[#303B33] dark:text-[#F5F4EC]">
            No borrowing or lending records found
          </h3>
          <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-1 max-w-sm mx-auto">
            {search || tabFilter !== 'all'
              ? 'Try clearing active filters to see all records.'
              : 'Record an item you lent to a contact or borrowed from someone.'}
          </p>
          <div className="flex items-center justify-center gap-2 mt-4">
            <button
              onClick={() => openActionModalWith('lend')}
              className="px-4 py-2 rounded-lg bg-[#456B57] text-[#F5F4EC] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#385646] transition-colors"
            >
              <span>Lend an Item</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((record) => {
            const person = db.getPersonById(record.person_id);
            const returnsList = db.getReturns(record.id);
            const isLending = record.type === 'lending';
            const isReturned = record.status === 'returned';
            const isOverdue =
              record.remaining_quantity > 0 && record.due_date && record.due_date < todayIso;

            return (
              <div
                key={record.id}
                onClick={() => setDetailRecord(record)}
                className="rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] overflow-hidden transition-all shadow-2xs hover:border-[#456B57]/40 cursor-pointer"
              >
                <div className="p-3.5 sm:p-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {/* Thumbnail if present */}
                      {record.photo && (
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg overflow-hidden border border-[#303B33]/10 dark:border-[#F5F4EC]/10 shrink-0">
                          <img src={record.photo} alt={record.item_name} className="w-full h-full object-cover" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        {/* Zero-Pill Unboxed Metadata */}
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 mb-1">
                          <span className={`font-semibold ${isLending ? 'text-purple-700 dark:text-purple-400' : 'text-teal-700 dark:text-teal-400'}`}>
                            {isLending ? 'Lent to: ' : 'Borrowed from: '}
                            <span className="font-bold text-[#303B33] dark:text-[#F5F4EC] break-words">
                              {person ? person.name : 'Contact'}
                            </span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Condition: {record.condition_at_start}</span>
                        </div>

                        <h3 className="text-xs sm:text-sm font-semibold text-[#303B33] dark:text-[#F5F4EC] break-words leading-snug">
                          {record.item_name}
                        </h3>

                        {/* Dates */}
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-1">
                          <span>Date: {record.transaction_date}</span>
                          {record.due_date && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className={isOverdue ? 'text-rose-600 font-semibold' : ''}>
                                Due: {record.due_date} {isOverdue ? '(Overdue)' : ''}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quantity Counters */}
                    <div className="w-full sm:w-auto shrink-0 bg-[#F5F4EC] dark:bg-[#211E27] p-2 sm:p-2.5 rounded-lg border border-[#303B33]/10 dark:border-[#F5F4EC]/10">
                      <div className="flex items-center justify-around sm:justify-start gap-2.5 sm:gap-3 text-xs font-mono">
                        <div className="text-center sm:text-left">
                          <span className="text-[10px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">Total</span>
                          <span className="font-bold text-sm text-[#303B33] dark:text-[#F5F4EC] tabular-nums">
                            {record.quantity}
                          </span>
                        </div>
                        <div className="h-6 w-px bg-[#303B33]/15 dark:bg-[#F5F4EC]/15" />
                        <div className="text-center sm:text-left">
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block">Returned</span>
                          <span className="font-bold text-sm text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {record.returned_quantity}
                          </span>
                        </div>
                        <div className="h-6 w-px bg-[#303B33]/15 dark:bg-[#F5F4EC]/15" />
                        <div className="text-center sm:text-left">
                          <span className="text-[10px] text-[#456B57] dark:text-[#A8BDA5] block">Remaining</span>
                          <span className="font-bold text-sm text-[#456B57] dark:text-[#A8BDA5] tabular-nums">
                            {record.remaining_quantity}
                          </span>
                        </div>
                      </div>

                      {/* Status text */}
                      <div className="mt-1.5 pt-1 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10 text-[11px] font-semibold text-center sm:text-right">
                        {isReturned ? (
                          <span className="text-emerald-600 dark:text-emerald-400">Returned Fully</span>
                        ) : record.status === 'damaged' ? (
                          <span className="text-amber-700 dark:text-amber-400">Damaged While Borrowed</span>
                        ) : record.status === 'lost' ? (
                          <span className="text-rose-600 dark:text-rose-400">Lost While Borrowed</span>
                        ) : record.returned_quantity > 0 ? (
                          <span className="text-purple-700 dark:text-purple-400">Partially Returned</span>
                        ) : (
                          <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60">Pending Return</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Clean Informative Footer */}
                  <div className="mt-3 pt-2.5 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10 flex items-center justify-between text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                    <span className="flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5 text-[#456B57] dark:text-[#A8BDA5]" />
                      <span>{returnsList.length} handover return event{returnsList.length === 1 ? '' : 's'} recorded</span>
                    </span>
                    <span className="font-medium text-[#456B57] dark:text-[#A8BDA5]">
                      View details →
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Unified Record Detail Modal */}
      {detailRecord && (
        <RecordDetailModal
          target={{ type: 'borrow_lend', data: detailRecord }}
          onClose={() => setDetailRecord(null)}
        />
      )}
    </div>
  );
};
