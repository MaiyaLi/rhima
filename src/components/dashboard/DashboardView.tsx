import React from 'react';
import { useApp } from '../../context/AppContext';
import { db } from '../../db/database';
import {
  ArrowUpRight,
  ArrowDownRight,
  Boxes,
  Clock,
  Calendar,
  Activity,
  ChevronRight
} from 'lucide-react';

export const DashboardView: React.FC = () => {
  const { setActiveTab } = useApp();

  // Read actual database records
  const items = db.getItems().filter((i) => !i.is_archived);
  const moneyRecords = db.getMoneyRecords().filter((m) => !m.is_archived);
  const borrowLend = db.getBorrowingRecords();
  const reminders = db.getReminders();
  const activityLogs = db.getActivityLogs(5);

  // 1. Financial Balances
  const moneyOwedToMe = moneyRecords
    .filter((m) => m.type === 'owed_to_user' && m.status !== 'cancelled' && m.status !== 'written_off')
    .reduce((sum, m) => sum + m.remaining_balance, 0);

  const moneyIOwe = moneyRecords
    .filter((m) => m.type === 'user_owes' && m.status !== 'cancelled' && m.status !== 'written_off')
    .reduce((sum, m) => sum + m.remaining_balance, 0);

  // 2. Inventory Summary
  const totalAvailable = items.reduce((sum, i) => sum + i.quantity_available, 0);
  const totalOwned = items.reduce((sum, i) => sum + i.quantity_owned, 0);
  const totalLent = items.reduce((sum, i) => sum + i.quantity_lent, 0);
  const topAvailableItems = items.filter((i) => i.quantity_available > 0).slice(0, 3);

  // 3. Upcoming Obligations
  const todayIso = new Date().toISOString().split('T')[0];

  interface Obligation {
    id: string;
    title: string;
    subtitle: string;
    date: string;
    isOverdue: boolean;
    badge: string;
    type: 'money' | 'borrow' | 'reminder';
  }

  const obligations: Obligation[] = [];

  // Money due dates
  moneyRecords
    .filter((m) => m.remaining_balance > 0 && m.due_date && m.status !== 'cancelled' && m.status !== 'written_off')
    .forEach((m) => {
      const isPast = (m.due_date || '') < todayIso;
      const person = m.person_id ? db.getPersonById(m.person_id)?.name : 'Contact';
      obligations.push({
        id: `money_${m.id}`,
        title: m.type === 'user_owes' ? `Pay ₱${m.remaining_balance.toLocaleString()} to ${person}` : `Receive ₱${m.remaining_balance.toLocaleString()} from ${person}`,
        subtitle: m.description,
        date: m.due_date || '',
        isOverdue: isPast,
        badge: isPast ? 'Overdue' : 'Due soon',
        type: 'money'
      });
    });

  // Borrow / Lend returns
  borrowLend
    .filter((b) => b.remaining_quantity > 0 && b.due_date)
    .forEach((b) => {
      const isPast = (b.due_date || '') < todayIso;
      const person = db.getPersonById(b.person_id)?.name || 'Contact';
      obligations.push({
        id: `bl_${b.id}`,
        title: b.type === 'borrowing' ? `Return ${b.item_name} to ${person}` : `Get ${b.item_name} back from ${person}`,
        subtitle: `${b.remaining_quantity} unit(s)`,
        date: b.due_date || '',
        isOverdue: isPast,
        badge: isPast ? 'Overdue return' : 'Return due',
        type: 'borrow'
      });
    });

  // Reminders
  reminders
    .filter((r) => !r.is_completed && r.due_date)
    .forEach((r) => {
      const isPast = r.due_date < todayIso;
      obligations.push({
        id: `rem_${r.id}`,
        title: r.title,
        subtitle: 'Scheduled reminder',
        date: r.due_date,
        isOverdue: isPast,
        badge: isPast ? 'Overdue' : 'Reminder',
        type: 'reminder'
      });
    });

  // Sort obligations by date ascending and take top 3
  obligations.sort((a, b) => a.date.localeCompare(b.date));
  const topObligations = obligations.slice(0, 3);

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      {/* 1. Financial Overview (Amount Owed to Me & Amount I Owe) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-wide text-[#303B33]/80 dark:text-[#F5F4EC]/80 uppercase">
            Financial Balance
          </h2>
          <button
            onClick={() => setActiveTab('money')}
            className="text-xs font-medium text-[#456B57] dark:text-[#A8BDA5] hover:underline flex items-center gap-0.5"
          >
            <span>View all</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Card: Amount owed to me */}
          <div className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60 mb-2">
              <span className="flex items-center gap-1.5 font-medium">
                <ArrowDownRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Amount owed to me
              </span>
              <span className="text-[11px] text-[#456B57] dark:text-[#A8BDA5] font-semibold">
                Incoming
              </span>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-[#303B33] dark:text-[#F5F4EC] tracking-tight">
                ₱{moneyOwedToMe.toLocaleString()}
              </div>
              <p className="text-[11px] text-[#303B33]/50 dark:text-[#F5F4EC]/50 mt-1">
                From personal loans and receivables
              </p>
            </div>
          </div>

          {/* Card: Amount I owe */}
          <div className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60 mb-2">
              <span className="flex items-center gap-1.5 font-medium">
                <ArrowUpRight className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                Amount I owe
              </span>
              <span className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold">
                Outgoing
              </span>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-[#303B33] dark:text-[#F5F4EC] tracking-tight">
                ₱{moneyIOwe.toLocaleString()}
              </div>
              <p className="text-[11px] text-[#303B33]/50 dark:text-[#F5F4EC]/50 mt-1">
                To personal contacts and lenders
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Available Inventory Summary */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-wide text-[#303B33]/80 dark:text-[#F5F4EC]/80 uppercase">
            Available Inventory
          </h2>
          <button
            onClick={() => setActiveTab('items')}
            className="text-xs font-medium text-[#456B57] dark:text-[#A8BDA5] hover:underline flex items-center gap-0.5"
          >
            <span>View all</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-3.5 sm:p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#456B57]/10 dark:bg-[#456B57]/20 flex items-center justify-center text-[#456B57] dark:text-[#A8BDA5] shrink-0">
                <Boxes className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xl sm:text-2xl font-bold font-mono text-[#303B33] dark:text-[#F5F4EC] tabular-nums">
                  {totalAvailable}
                </span>
                <span className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60 ml-2">
                  units available now
                </span>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1 text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60">
              <span className="font-medium">
                {totalOwned} total owned
              </span>
              <span className="text-[11px] text-[#456B57] dark:text-[#A8BDA5]">
                {totalLent > 0 ? `${totalLent} currently lent out` : '0 lent out'}
              </span>
            </div>
          </div>

          {/* Quick list of top available items */}
          {topAvailableItems.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              {topAvailableItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setActiveTab('items')}
                  className="p-2.5 rounded-lg border border-[#303B33]/5 dark:border-[#F5F4EC]/5 bg-[#FCFBF7] dark:bg-[#211E27] cursor-pointer hover:border-[#456B57]/40 transition-colors"
                >
                  <p className="text-xs font-semibold text-[#303B33] dark:text-[#F5F4EC] break-words leading-tight">
                    {item.name}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-[#303B33]/50 dark:text-[#F5F4EC]/50 mt-1">
                    <span className="truncate">{item.category}</span>
                    <span className="font-mono text-[#456B57] dark:text-[#A8BDA5] font-medium shrink-0 ml-1">
                      {item.quantity_available} avail
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#303B33]/50 dark:text-[#F5F4EC]/50 py-1">
              No items currently recorded.
            </p>
          )}
        </div>
      </section>

      {/* 3. Upcoming Obligations */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-wide text-[#303B33]/80 dark:text-[#F5F4EC]/80 uppercase">
            Upcoming Obligations
          </h2>
          <button
            onClick={() => setActiveTab('calendar')}
            className="text-xs font-medium text-[#456B57] dark:text-[#A8BDA5] hover:underline flex items-center gap-0.5"
          >
            <span>View all</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] overflow-hidden divide-y divide-[#303B33]/10 dark:divide-[#F5F4EC]/10">
          {topObligations.length > 0 ? (
            topObligations.map((ob) => (
              <div
                key={ob.id}
                onClick={() => setActiveTab('calendar')}
                className="p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#456B57]/5 cursor-pointer transition-colors"
              >
                <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 ${
                      ob.isOverdue
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                        : 'bg-[#456B57]/10 text-[#456B57] dark:text-[#A8BDA5]'
                    }`}
                  >
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#303B33] dark:text-[#F5F4EC] break-words leading-snug">
                      {ob.title}
                    </p>
                    <p className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 break-words mt-0.5">
                      {ob.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1 pl-10.5 sm:pl-0 shrink-0">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                      ob.isOverdue
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                        : 'bg-[#456B57]/15 text-[#456B57] dark:text-[#A8BDA5]'
                    }`}
                  >
                    {ob.badge}
                  </span>
                  <span className="text-[11px] text-[#303B33]/50 dark:text-[#F5F4EC]/50 font-mono">
                    {ob.date}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="p-6 text-center text-xs text-[#303B33]/50 dark:text-[#F5F4EC]/50">
              No upcoming obligations or overdue deadlines right now.
            </div>
          )}
        </div>
      </section>

      {/* 4. Recent Activity */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-wide text-[#303B33]/80 dark:text-[#F5F4EC]/80 uppercase">
            Recent Activity
          </h2>
          <button
            onClick={() => setActiveTab('reports')}
            className="text-xs font-medium text-[#456B57] dark:text-[#A8BDA5] hover:underline flex items-center gap-0.5"
          >
            <span>View all</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] overflow-hidden divide-y divide-[#303B33]/10 dark:divide-[#F5F4EC]/10">
          {activityLogs.length > 0 ? (
            activityLogs.map((log) => {
              const dateStr = new Date(log.created_at).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric'
              });
              return (
                <div
                  key={log.id}
                  className="p-3.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#303B33]/5 dark:bg-[#F5F4EC]/5 flex items-center justify-center text-[#303B33]/70 dark:text-[#F5F4EC]/70 shrink-0">
                      <Activity className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-[#303B33] dark:text-[#F5F4EC] truncate">
                        {log.details || log.action}
                      </p>
                      <p className="text-[11px] text-[#303B33]/50 dark:text-[#F5F4EC]/50 capitalize">
                        {log.entity_type.replace('_', ' ')}
                      </p>
                    </div>
                  </div>

                  <span className="text-[11px] font-mono text-[#303B33]/40 dark:text-[#F5F4EC]/40 shrink-0">
                    {dateStr}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="p-6 text-center text-xs text-[#303B33]/50 dark:text-[#F5F4EC]/50">
              No recent activity recorded.
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
