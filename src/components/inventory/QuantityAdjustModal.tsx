import React, { useState } from 'react';
import { db } from '../../db/database';
import { useApp } from '../../context/AppContext';
import { Item, MovementReason } from '../../types/database';
import { X, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  item: Item | null;
}

const REASONS_INCREASE: { label: MovementReason; desc: string }[] = [
  { label: 'Purchased', desc: 'Bought new or additional units' },
  { label: 'Found', desc: 'Recovered or rediscovered misplaced item' },
  { label: 'Correction', desc: 'Correction of previous count mistake' }
];

const REASONS_DECREASE: { label: MovementReason; desc: string }[] = [
  { label: 'Used', desc: 'Used for project or depleted' },
  { label: 'Consumed', desc: 'Finished or consumed supplies' },
  { label: 'Lost', desc: 'Misplaced or lost in transit' },
  { label: 'Destroyed', desc: 'Broken beyond repair or ruined' },
  { label: 'Disposed', desc: 'Safely thrown away or recycled' },
  { label: 'Sold', desc: 'Sold to another person' },
  { label: 'Given Away', desc: 'Gifted or donated permanently' },
  { label: 'Correction', desc: 'Correction of previous count mistake' }
];

export const QuantityAdjustModal: React.FC<Props> = ({ isOpen, onClose, item }) => {
  const { showToast, triggerRefresh } = useApp();

  const [direction, setDirection] = useState<'increase' | 'decrease'>('increase');
  const [amount, setAmount] = useState<number>(1);
  const [reason, setReason] = useState<MovementReason>('Purchased');
  const [notes, setNotes] = useState('');

  if (!isOpen || !item) return null;

  const handleDirectionChange = (dir: 'increase' | 'decrease') => {
    setDirection(dir);
    setReason(dir === 'increase' ? 'Purchased' : 'Consumed');
  };

  const handleAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) {
      showToast('Quantity change must be at least 1', 'error');
      return;
    }

    const delta = direction === 'increase' ? amount : -amount;

    try {
      db.adjustItemQuantity(item.id, delta, reason, notes.trim() || undefined);
      showToast(
        `Adjusted ${item.name} (${direction === 'increase' ? '+' : '-'}${amount})`,
        'success'
      );
      triggerRefresh();
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Failed to adjust quantity', 'error');
    }
  };

  const reasonsList = direction === 'increase' ? REASONS_INCREASE : REASONS_DECREASE;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#FCFBF7] dark:bg-[#302A37] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10">
          <div className="min-w-0 pr-2">
            <h2 className="text-sm sm:text-base font-semibold text-[#303B33] dark:text-[#F5F4EC] truncate">
              Adjust Quantity
            </h2>
            <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60 truncate">
              {item.name}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:bg-[#456B57]/10 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current State Summary */}
        <div className="bg-[#F5F4EC] dark:bg-[#211E27] px-4 sm:px-5 py-2.5 sm:py-3 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10 flex items-center justify-between text-xs font-mono">
          <div>
            <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60">Owned: </span>
            <span className="font-bold text-[#303B33] dark:text-[#F5F4EC]">{item.quantity_owned}</span>
          </div>
          <div>
            <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60">Available: </span>
            <span className="font-bold text-[#456B57] dark:text-[#A8BDA5]">{item.quantity_available}</span>
          </div>
          <div>
            <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60">Lent Out: </span>
            <span className="font-bold text-amber-700 dark:text-amber-400">{item.quantity_lent}</span>
          </div>
        </div>

        <form onSubmit={handleAdjust} className="p-4 sm:p-5 space-y-3.5 sm:space-y-4">
          {/* Direction toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-[#F5F4EC] dark:bg-[#211E27] rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10">
            <button
              type="button"
              onClick={() => handleDirectionChange('increase')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium rounded-lg transition-all ${
                direction === 'increase'
                  ? 'bg-[#456B57] text-[#F5F4EC] shadow-xs'
                  : 'text-[#303B33]/70 dark:text-[#F5F4EC]/70 hover:text-[#303B33]'
              }`}
            >
              <ArrowUpRight className="w-4 h-4 text-emerald-300 shrink-0" />
              <span className="truncate">Increase<span className="hidden sm:inline"> (+ Units)</span></span>
            </button>
            <button
              type="button"
              onClick={() => handleDirectionChange('decrease')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium rounded-lg transition-all ${
                direction === 'decrease'
                  ? 'bg-rose-700 text-[#F5F4EC] shadow-xs'
                  : 'text-[#303B33]/70 dark:text-[#F5F4EC]/70 hover:text-[#303B33]'
              }`}
            >
              <ArrowDownRight className="w-4 h-4 text-rose-300 shrink-0" />
              <span className="truncate">Decrease<span className="hidden sm:inline"> (- Units)</span></span>
            </button>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
              Quantity to {direction === 'increase' ? 'Add' : 'Deduct'} *
            </label>
            <input
              type="number"
              min="1"
              max={direction === 'decrease' ? item.quantity_available : 9999}
              required
              value={amount}
              onChange={(e) => setAmount(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-full px-3 py-2 text-base font-semibold font-mono rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
            />
            {direction === 'decrease' && (
              <p className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-1">
                Max deductible from available: {item.quantity_available} units
              </p>
            )}
          </div>

          {/* Reason */}
          <div>
            <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
              Mandatory Reason *
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as MovementReason)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
            >
              {reasonsList.map((r) => (
                <option key={r.label} value={r.label}>
                  {r.label} — {r.desc}
                </option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
              Explanation / Remarks (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Broken screen during field survey, or extra batch received..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
            />
          </div>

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
              Record Adjustment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
