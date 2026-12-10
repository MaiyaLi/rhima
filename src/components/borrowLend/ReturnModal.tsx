import React, { useState } from 'react';
import { db } from '../../db/database';
import { useApp } from '../../context/AppContext';
import { BorrowingRecord, ItemCondition } from '../../types/database';
import { X, RotateCcw, AlertTriangle } from 'lucide-react';
import confetti from 'canvas-confetti';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  record: BorrowingRecord | null;
}

export const ReturnModal: React.FC<Props> = ({ isOpen, onClose, record }) => {
  const { showToast, triggerRefresh } = useApp();

  const [quantity, setQuantity] = useState<number>(record?.remaining_quantity || 1);
  const [returnDate, setReturnDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [condition, setCondition] = useState<ItemCondition>('Good');
  const [notes, setNotes] = useState('');
  const [isDamagedOrLost, setIsDamagedOrLost] = useState(false);
  const [issueStatus, setIssueStatus] = useState<'damaged' | 'lost'>('damaged');
  const [resolutionNotes, setResolutionNotes] = useState('');

  if (!isOpen || !record) return null;

  const handleReturnAll = () => {
    setQuantity(record.remaining_quantity);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (isDamagedOrLost) {
      // Mark damaged or lost explicitly without closing silently
      db.updateBorrowLendStatus(record.id, issueStatus, resolutionNotes || notes);
      showToast(
        `Marked ${record.item_name} as ${issueStatus === 'damaged' ? 'Damaged While Borrowed' : 'Lost While Borrowed'}`,
        'info'
      );
      triggerRefresh();
      onClose();
      return;
    }

    if (quantity <= 0) {
      showToast('Return quantity must be at least 1', 'error');
      return;
    }
    if (quantity > record.remaining_quantity) {
      showToast(
        `Cannot return ${quantity} units. Only ${record.remaining_quantity} remaining.`,
        'error'
      );
      return;
    }

    try {
      db.recordReturn({
        borrowLendId: record.id,
        quantityReturned: quantity,
        returnDate,
        condition,
        notes: notes.trim() || undefined
      });

      if (quantity === record.remaining_quantity) {
        confetti({
          particleCount: 45,
          spread: 60,
          origin: { y: 0.7 },
          colors: ['#456B57', '#A8BDA5', '#DCE8D9']
        });
        showToast(`All units of ${record.item_name} returned successfully!`, 'success');
      } else {
        showToast(
          `Recorded partial return of ${quantity} units (${record.remaining_quantity - quantity} remaining)`,
          'success'
        );
      }

      triggerRefresh();
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Failed to record return', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#FCFBF7] dark:bg-[#302A37] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10">
          <div className="flex items-center gap-2 min-w-0 pr-2">
            <RotateCcw className="w-5 h-5 text-[#456B57] dark:text-[#A8BDA5] shrink-0" />
            <h2 className="text-sm sm:text-base font-semibold text-[#303B33] dark:text-[#F5F4EC] truncate">
              Record Return
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:bg-[#456B57]/10 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Record Overview */}
        <div className="p-3.5 sm:p-4 bg-[#F5F4EC] dark:bg-[#211E27] border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10 text-xs space-y-1.5">
          <div className="font-semibold text-[#303B33] dark:text-[#F5F4EC] text-sm break-words leading-snug">
            {record.item_name}
          </div>
          <div className="text-[#303B33]/70 dark:text-[#F5F4EC]/70 break-words">
            {record.type === 'lending' ? 'Lent to: ' : 'Borrowed from: '}
            <span className="font-medium text-[#303B33] dark:text-[#F5F4EC]">
              {db.getPersonById(record.person_id)?.name || 'Contact'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1 font-mono text-[11px]">
            <div>
              <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60">Total: </span>
              <span className="font-bold">{record.quantity}</span>
            </div>
            <div>
              <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60">Returned: </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {record.returned_quantity}
              </span>
            </div>
            <div>
              <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60">Remaining: </span>
              <span className="font-bold text-[#456B57] dark:text-[#A8BDA5]">
                {record.remaining_quantity}
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5 sm:space-y-4 overflow-y-auto">
          {/* Option: Report Damage or Lost instead of normal return */}
          <div className="flex items-center justify-between pb-1">
            <span className="text-xs text-[#303B33]/70 dark:text-[#F5F4EC]/70">
              Is there damage or loss to report?
            </span>
            <button
              type="button"
              onClick={() => setIsDamagedOrLost(!isDamagedOrLost)}
              className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {isDamagedOrLost ? 'Switch to Normal Return' : 'Report Issue / Loss'}
            </button>
          </div>

          {isDamagedOrLost ? (
            <div className="space-y-3 p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 text-xs">
              <label className="block font-medium text-amber-900 dark:text-amber-200">
                Issue Status
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIssueStatus('damaged')}
                  className={`py-1.5 px-3 rounded-lg font-medium text-xs border ${
                    issueStatus === 'damaged'
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white dark:bg-[#302A37] border-amber-500/30 text-amber-900 dark:text-amber-200'
                  }`}
                >
                  Damaged While Borrowed
                </button>
                <button
                  type="button"
                  onClick={() => setIssueStatus('lost')}
                  className={`py-1.5 px-3 rounded-lg font-medium text-xs border ${
                    issueStatus === 'lost'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white dark:bg-[#302A37] border-amber-500/30 text-amber-900 dark:text-amber-200'
                  }`}
                >
                  Lost While Borrowed
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                  Incident & Resolution Notes
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Describe the condition, cost replacement agreement, or notes..."
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27]"
                />
              </div>
            </div>
          ) : (
            <>
              {/* Return Quantity */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80">
                    Quantity Being Returned *
                  </label>
                  <button
                    type="button"
                    onClick={handleReturnAll}
                    className="text-[11px] text-[#456B57] dark:text-[#A8BDA5] hover:underline"
                  >
                    Return All ({record.remaining_quantity})
                  </button>
                </div>
                <input
                  type="number"
                  min="1"
                  max={record.remaining_quantity}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full px-3 py-2 text-base font-semibold font-mono rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                />
              </div>

              {/* Return Date & Condition */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                    Return Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                    Item Condition
                  </label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as ItemCondition)}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                  >
                    <option value="New">New</option>
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                    <option value="Damaged">Damaged</option>
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                  Return Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Received in good condition, battery recharged..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                />
              </div>
            </>
          )}

          {/* Submit */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[#303B33]/70 dark:text-[#F5F4EC]/70 hover:bg-[#456B57]/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#456B57] hover:bg-[#385746] text-[#F5F4EC] text-xs font-medium shadow-sm active:scale-95 transition-all"
            >
              {isDamagedOrLost ? 'Update Status' : 'Confirm Return'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
