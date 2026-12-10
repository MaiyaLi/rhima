import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { db } from '../../db/database';
import { ReminderRecord } from '../../types/database';
import {
  Calendar as CalendarIcon,
  Plus,
  CheckCircle2,
  Circle,
  Clock,
  AlertCircle,
  Repeat,
  Trash2,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';

export const CalendarView: React.FC = () => {
  const { showToast, triggerRefresh } = useApp();

  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [filterMode, setFilterMode] = useState<'all' | 'pending' | 'completed' | 'overdue'>('pending');

  // New custom reminder modal
  const [isAddReminderOpen, setIsAddReminderOpen] = useState(false);
  const [remTitle, setRemTitle] = useState('');
  const [remDesc, setRemDesc] = useState('');
  const [remDate, setRemDate] = useState(selectedDate);
  const [remRecurring, setRemRecurring] = useState(false);
  const [remRecurrenceRule, setRemRecurrenceRule] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');

  const reminders = db.getReminders();
  const todayIso = new Date().toISOString().split('T')[0];

  // Helper: Reschedule reminder
  const handleReschedule = (rem: ReminderRecord) => {
    const newDate = prompt('Enter new due date (YYYY-MM-DD):', rem.due_date);
    if (!newDate || newDate === rem.due_date) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
      showToast('Invalid date format. Use YYYY-MM-DD', 'error');
      return;
    }

    rem.due_date = newDate;
    rem.is_completed = false;
    db.logActivity('Reminder Rescheduled', 'setting', rem.id, `Rescheduled "${rem.title}" to ${newDate}`);
    triggerRefresh();
    showToast(`Rescheduled to ${newDate}`, 'success');
  };

  const handleToggle = (id: string) => {
    db.toggleReminder(id);
    triggerRefresh();
  };

  const handleDelete = (id: string) => {
    db.deleteReminder(id);
    showToast('Reminder removed', 'info');
    triggerRefresh();
  };

  const handleCreateReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) {
      showToast('Please enter a reminder title', 'error');
      return;
    }

    db.addReminder({
      title: remTitle.trim(),
      description: remDesc.trim() || undefined,
      due_date: remDate,
      is_recurring: remRecurring,
      recurrence_rule: remRecurring ? remRecurrenceRule : undefined,
      source_type: 'manual'
    });

    showToast('Scheduled personal reminder', 'success');
    setIsAddReminderOpen(false);
    setRemTitle('');
    setRemDesc('');
    triggerRefresh();
  };

  const filteredReminders = reminders.filter((r) => {
    if (filterMode === 'pending' && r.is_completed) return false;
    if (filterMode === 'completed' && !r.is_completed) return false;
    if (filterMode === 'overdue') {
      if (r.is_completed || r.due_date >= todayIso) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4 pb-16">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#303B33] dark:text-[#F5F4EC]">
            Calendar & Obligations
          </h2>
          <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60">
            Payment deadlines, item return dates, and custom reminders
          </p>
        </div>

        <button
          onClick={() => {
            setRemDate(selectedDate);
            setIsAddReminderOpen(true);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#456B57] hover:bg-[#385746] text-[#F5F4EC] text-xs font-medium shadow-xs active:scale-95 transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Reminder</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {[
          { id: 'pending', label: 'Pending Obligations' },
          { id: 'overdue', label: 'Overdue Items' },
          { id: 'completed', label: 'Completed' },
          { id: 'all', label: 'All Schedule' }
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilterMode(f.id as any)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              filterMode === f.id
                ? 'bg-[#456B57] text-[#F5F4EC]'
                : 'bg-white dark:bg-[#302A37] text-[#303B33]/70 dark:text-[#F5F4EC]/70 border border-[#303B33]/10 dark:border-[#F5F4EC]/10 hover:border-[#456B57]/40'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Reminders Timeline */}
      {filteredReminders.length === 0 ? (
        <div className="py-12 text-center rounded-2xl border border-dashed border-[#303B33]/20 dark:border-[#F5F4EC]/20 p-6 bg-white/40 dark:bg-[#302A37]/40">
          <CalendarCheck className="w-8 h-8 text-[#456B57]/40 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-[#303B33] dark:text-[#F5F4EC]">
            No reminders in this view
          </h3>
          <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-1 max-w-sm mx-auto">
            Obligations automatically sync when you set due dates on financial records or item handovers.
          </p>
          <button
            onClick={() => setIsAddReminderOpen(true)}
            className="mt-4 px-4 py-2 rounded-lg bg-[#456B57] text-[#F5F4EC] text-xs font-medium inline-flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Custom Reminder</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredReminders.map((rem) => {
            const isOverdue = !rem.is_completed && rem.due_date < todayIso;
            const isToday = rem.due_date === todayIso;

            return (
              <div
                key={rem.id}
                className={`p-3 sm:p-3.5 rounded-xl border bg-white dark:bg-[#302A37] transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-3 shadow-2xs ${
                  isOverdue
                    ? 'border-rose-300 dark:border-rose-900/50'
                    : 'border-[#303B33]/10 dark:border-[#F5F4EC]/10'
                }`}
              >
                <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
                  {/* Complete Checkbox */}
                  <button
                    onClick={() => handleToggle(rem.id)}
                    className="mt-0.5 text-[#456B57] dark:text-[#A8BDA5] hover:opacity-80 shrink-0"
                  >
                    {rem.is_completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#303B33]/30 dark:text-[#F5F4EC]/30" />
                    )}
                  </button>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-0.5">
                      {/* Zero-Pill Unboxed Metadata */}
                      <span className="text-[11px] font-semibold text-[#456B57] dark:text-[#A8BDA5]">
                        {rem.source_type === 'money_due'
                          ? 'Financial Obligation'
                          : rem.source_type === 'return_due'
                          ? 'Return Obligation'
                          : 'Personal Reminder'}
                      </span>
                      {rem.is_recurring && (
                        <>
                          <span aria-hidden="true" className="text-[#303B33]/40">·</span>
                          <span className="text-[10px] text-purple-700 dark:text-purple-400 flex items-center gap-0.5">
                            <Repeat className="w-3 h-3" /> {rem.recurrence_rule}
                          </span>
                        </>
                      )}
                    </div>

                    <h3
                      className={`text-xs sm:text-sm font-semibold text-[#303B33] dark:text-[#F5F4EC] break-words leading-snug ${
                        rem.is_completed ? 'line-through opacity-60' : ''
                      }`}
                    >
                      {rem.title}
                    </h3>

                    {rem.description && (
                      <p className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 break-words mt-0.5">
                        {rem.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Due Date & Action */}
                <div className="w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#303B33]/10 dark:border-[#F5F4EC]/10 shrink-0">
                  <span
                    className={`font-mono text-xs font-bold ${
                      isOverdue
                        ? 'text-rose-600 dark:text-rose-400'
                        : isToday
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-[#456B57] dark:text-[#A8BDA5]'
                    }`}
                  >
                    {rem.due_date} {isOverdue ? '(Overdue)' : isToday ? '(Today)' : ''}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleReschedule(rem)}
                      className="px-2 py-0.5 rounded text-[10px] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 hover:bg-[#456B57]/10"
                    >
                      Reschedule
                    </button>
                    <button
                      onClick={() => handleDelete(rem.id)}
                      className="p-1 rounded text-rose-600/70 hover:bg-rose-500/10"
                      title="Delete reminder"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Custom Reminder Modal */}
      {isAddReminderOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FCFBF7] dark:bg-[#302A37] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 rounded-2xl w-full max-w-md shadow-2xl p-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10 mb-4">
              <h3 className="text-base font-semibold text-[#303B33] dark:text-[#F5F4EC]">
                Schedule Reminder
              </h3>
              <button
                onClick={() => setIsAddReminderOpen(false)}
                className="p-1 rounded text-[#303B33]/60 hover:bg-[#456B57]/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateReminder} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                  Reminder Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Check apartment utility bill payment or Follow up on calculator return"
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                  Due Date *
                </label>
                <input
                  type="date"
                  required
                  value={remDate}
                  onChange={(e) => setRemDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Additional context or action steps..."
                  value={remDesc}
                  onChange={(e) => setRemDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27]"
                />
              </div>

              <div className="pt-1">
                <label className="flex items-center gap-2 text-xs text-[#303B33] dark:text-[#F5F4EC] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={remRecurring}
                    onChange={(e) => setRemRecurring(e.target.checked)}
                    className="rounded text-[#456B57]"
                  />
                  <span>Repeat this reminder periodically</span>
                </label>

                {remRecurring && (
                  <select
                    value={remRecurrenceRule}
                    onChange={(e) => setRemRecurrenceRule(e.target.value as any)}
                    className="mt-2 w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27]"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#303B33]/10">
                <button
                  type="button"
                  onClick={() => setIsAddReminderOpen(false)}
                  className="px-3 py-1.5 text-xs rounded-lg hover:bg-[#456B57]/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs rounded-lg bg-[#456B57] text-[#F5F4EC] font-medium"
                >
                  Save Reminder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
