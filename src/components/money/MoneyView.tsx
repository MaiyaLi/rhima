import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { db } from '../../db/database';
import { MoneyRecord } from '../../types/database';
import {
  WalletCards,
  Plus,
  Search,
  Filter,
  Receipt,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { RecordDetailModal } from '../common/RecordDetailModal';

export const MoneyView: React.FC = () => {
  const { openActionModalWith } = useApp();

  const [filterType, setFilterType] = useState<'all' | 'owed_to_user' | 'user_owes' | 'overdue' | 'settled'>('all');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [detailRecord, setDetailRecord] = useState<MoneyRecord | null>(null);

  const records = db.getMoneyRecords();
  const people = db.getPeople();

  // Summary Metrics
  const totalOwedToUser = records
    .filter((r) => r.type === 'owed_to_user' && r.status !== 'cancelled' && r.status !== 'written_off')
    .reduce((sum, r) => sum + r.remaining_balance, 0);

  const totalUserOwes = records
    .filter((r) => r.type === 'user_owes' && r.status !== 'cancelled' && r.status !== 'written_off')
    .reduce((sum, r) => sum + r.remaining_balance, 0);

  const settledCount = records.filter((r) => r.status === 'settled').length;
  const overdueCount = records.filter((r) => r.status === 'overdue').length;

  // Filtered List
  const todayIso = new Date().toISOString().split('T')[0];
  const filtered = records.filter((r) => {
    if (r.is_archived) return false;

    if (filterType === 'owed_to_user' && r.type !== 'owed_to_user') return false;
    if (filterType === 'user_owes' && r.type !== 'user_owes') return false;
    if (filterType === 'settled' && r.status !== 'settled') return false;
    if (filterType === 'overdue') {
      const isPastDue = r.remaining_balance > 0 && r.due_date && r.due_date < todayIso;
      if (r.status !== 'overdue' && !isPastDue) return false;
    }

    if (selectedCategory !== 'all' && r.category !== selectedCategory) return false;

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const person = r.person_id ? db.getPersonById(r.person_id) : undefined;
      const matchDesc = r.description.toLowerCase().includes(q);
      const matchPerson = person?.name.toLowerCase().includes(q);
      const matchCat = r.category.toLowerCase().includes(q);
      const matchAmt = String(r.original_amount).includes(q) || String(r.remaining_balance).includes(q);
      if (!matchDesc && !matchPerson && !matchCat && !matchAmt) return false;
    }

    return true;
  });

  const categories = Array.from(new Set(records.map((r) => r.category)));

  return (
    <div className="space-y-4 pb-16">
      {/* Top Banner */}
      <div>
        <h2 className="text-lg font-bold text-[#303B33] dark:text-[#F5F4EC]">
          Money Management
        </h2>
        <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60">
          Track loans, receivables, debts, and installment payments
        </p>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
        <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
          <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
            Total Owed to You
          </span>
          <span className="text-base sm:text-xl font-bold font-mono text-[#456B57] dark:text-[#A8BDA5] tabular-nums mt-0.5 block break-words">
            ₱{totalOwedToUser.toLocaleString()}
          </span>
        </div>

        <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
          <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
            Total You Owe
          </span>
          <span className="text-base sm:text-xl font-bold font-mono text-amber-700 dark:text-amber-400 tabular-nums mt-0.5 block break-words">
            ₱{totalUserOwes.toLocaleString()}
          </span>
        </div>

        <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
          <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
            Overdue Records
          </span>
          <span className="text-base sm:text-xl font-bold font-mono text-rose-600 dark:text-rose-400 tabular-nums mt-0.5 block">
            {overdueCount}
          </span>
        </div>

        <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
          <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
            Settled Accounts
          </span>
          <span className="text-base sm:text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5 block">
            {settledCount}
          </span>
        </div>
      </div>

      {/* Filter Tabs & Search Controls */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'all', label: 'All Records' },
            { id: 'owed_to_user', label: 'Owed to Me' },
            { id: 'user_owes', label: 'I Owe' },
            { id: 'overdue', label: 'Overdue' },
            { id: 'settled', label: 'Settled' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                filterType === tab.id
                  ? 'bg-[#456B57] text-[#F5F4EC]'
                  : 'bg-white dark:bg-[#302A37] text-[#303B33]/70 dark:text-[#F5F4EC]/70 border border-[#303B33]/10 dark:border-[#F5F4EC]/10 hover:border-[#456B57]/40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#303B33]/40 dark:text-[#F5F4EC]/40" />
            <input
              type="text"
              placeholder="Search description, debtor, creditor, amount..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#303B33]/15 dark:border-[#F5F4EC]/15 bg-white dark:bg-[#302A37] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
            />
          </div>

          {categories.length > 0 && (
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-2.5 py-2 text-xs rounded-xl border border-[#303B33]/15 dark:border-[#F5F4EC]/15 bg-white dark:bg-[#302A37] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none shrink-0"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Record List */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center rounded-2xl border border-dashed border-[#303B33]/20 dark:border-[#F5F4EC]/20 p-6 bg-white/40 dark:bg-[#302A37]/40">
          <WalletCards className="w-8 h-8 text-[#456B57]/40 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-[#303B33] dark:text-[#F5F4EC]">
            No financial records found
          </h3>
          <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-1 max-w-sm mx-auto">
            {search || filterType !== 'all'
              ? 'Try clearing active filters to see all financial records.'
              : 'Keep life accounted for by recording your first personal loan, receivable, or expense.'}
          </p>
          <button
            onClick={() => openActionModalWith('money')}
            className="mt-4 px-4 py-2 rounded-lg bg-[#456B57] text-[#F5F4EC] text-xs font-medium inline-flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Financial Record</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((record) => {
            const person = record.person_id ? db.getPersonById(record.person_id) : undefined;
            const paymentsList = db.getPayments(record.id);
            const isSettled = record.status === 'settled';
            const isWrittenOff = record.status === 'written_off';
            const isCancelled = record.status === 'cancelled';
            const progressPct =
              record.original_amount > 0
                ? Math.min(100, Math.round((record.amount_paid / record.original_amount) * 100))
                : 0;

            const isReceivable = record.type === 'owed_to_user';

            return (
              <div
                key={record.id}
                onClick={() => setDetailRecord(record)}
                className="rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] overflow-hidden transition-all shadow-2xs hover:border-[#456B57]/40 cursor-pointer"
              >
                {/* Main Card Row */}
                <div className="p-3.5 sm:p-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-3">
                    <div className="min-w-0 flex-1">
                      {/* Zero-Pill Metadata Line */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 mb-1">
                        <span className={isReceivable ? 'text-[#456B57] dark:text-[#A8BDA5] font-semibold' : 'text-amber-700 dark:text-amber-400 font-semibold'}>
                          {isReceivable ? 'Owed to You' : 'You Owe'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{record.category}</span>
                        {person && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#303B33] dark:text-[#F5F4EC] break-words">
                              {person.name}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="text-xs sm:text-sm font-semibold text-[#303B33] dark:text-[#F5F4EC] break-words leading-snug">
                        {record.description}
                      </h3>

                      {/* Dates line */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-1">
                        <span>Date: {record.transaction_date}</span>
                        {record.due_date && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className={record.status === 'overdue' ? 'text-rose-600 font-semibold' : ''}>
                              Due: {record.due_date}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Amount & Status Badge */}
                    <div className="w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between sm:justify-start pt-2 sm:pt-0 border-t sm:border-t-0 border-[#303B33]/10 dark:border-[#F5F4EC]/10 shrink-0">
                      <div className="text-left sm:text-right">
                        <div className="text-sm sm:text-base font-bold font-mono text-[#303B33] dark:text-[#F5F4EC] tabular-nums">
                          ₱{record.remaining_balance.toLocaleString()}
                        </div>
                        <div className="text-[10px] sm:text-[11px] font-mono text-[#303B33]/50 dark:text-[#F5F4EC]/50">
                          of ₱{record.original_amount.toLocaleString()}
                        </div>
                      </div>

                      <div className="text-[11px] font-semibold mt-0 sm:mt-1">
                        {isSettled ? (
                          <span className="text-emerald-600 dark:text-emerald-400">Settled</span>
                        ) : isWrittenOff ? (
                          <span className="text-purple-600 dark:text-purple-400">Written Off</span>
                        ) : isCancelled ? (
                          <span className="text-stone-400">Cancelled</span>
                        ) : record.status === 'overdue' ? (
                          <span className="text-rose-600">Overdue</span>
                        ) : record.amount_paid > 0 ? (
                          <span className="text-[#456B57] dark:text-[#A8BDA5]">{progressPct}% Paid</span>
                        ) : (
                          <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60">Pending</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Micro Progress Bar */}
                  {record.original_amount > 0 && !isSettled && !isCancelled && (
                    <div className="mt-3 w-full bg-[#303B33]/10 dark:bg-[#F5F4EC]/10 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#456B57] h-full rounded-full transition-all"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  )}

                  {/* Clean Informative Footer */}
                  <div className="mt-3 pt-2.5 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10 flex items-center justify-between text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                    <span className="flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 text-[#456B57] dark:text-[#A8BDA5]" />
                      <span>{paymentsList.length} installment{paymentsList.length === 1 ? '' : 's'} recorded</span>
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
          target={{ type: 'money', data: detailRecord }}
          onClose={() => setDetailRecord(null)}
        />
      )}
    </div>
  );
};
