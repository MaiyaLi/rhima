import React, { useState } from 'react';
import { db } from '../../db/database';
import { useApp } from '../../context/AppContext';
import { MoneyRecord, PaymentMethod } from '../../types/database';
import { X, Receipt, CheckCircle2, ChevronDown } from 'lucide-react';
import confetti from 'canvas-confetti';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  record?: MoneyRecord | null;
}

export const PaymentRecordModal: React.FC<Props> = ({ isOpen, onClose, record }) => {
  const { showToast, triggerRefresh } = useApp();

  const [selectedRecordId, setSelectedRecordId] = useState<string>(record?.id || '');
  const [amount, setAmount] = useState<string>('');
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  // Find all active records that have remaining balance
  const activeRecords = db
    .getMoneyRecords()
    .filter((r) => !r.is_archived && r.remaining_balance > 0.001);

  const currentRecord =
    record || activeRecords.find((r) => r.id === selectedRecordId);

  if (!isOpen) return null;

  const handleFillFullBalance = () => {
    if (currentRecord) {
      setAmount(String(currentRecord.remaining_balance));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentRecord) {
      showToast('Please select a financial obligation to apply this payment to', 'error');
      return;
    }

    const payAmount = parseFloat(amount);
    if (isNaN(payAmount) || payAmount <= 0) {
      showToast('Payment amount must be greater than zero', 'error');
      return;
    }

    if (payAmount > currentRecord.remaining_balance + 0.001) {
      showToast(
        `Amount (₱${payAmount.toLocaleString()}) cannot exceed remaining balance (₱${currentRecord.remaining_balance.toLocaleString()})`,
        'error'
      );
      return;
    }

    try {
      db.recordPayment({
        moneyRecordId: currentRecord.id,
        amount: payAmount,
        paymentDate,
        paymentMethod,
        referenceNumber: referenceNumber.trim() || undefined,
        notes: notes.trim() || undefined
      });

      // If full settlement, fire celebration confetti
      if (Math.abs(currentRecord.remaining_balance - payAmount) < 0.01) {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.7 },
          colors: ['#456B57', '#A8BDA5', '#DCE8D9']
        });
      }

      showToast(`Recorded payment of ₱${payAmount.toLocaleString()}`, 'success');
      triggerRefresh();
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Failed to record payment', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#FCFBF7] dark:bg-[#302A37] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#456B57] dark:text-[#A8BDA5]" />
            <h2 className="text-sm sm:text-base font-semibold text-[#303B33] dark:text-[#F5F4EC]">
              Record Payment
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:bg-[#456B57]/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
          {/* Select Record if not locked */}
          {!record && (
            <div>
              <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                Select Transaction / Obligation *
              </label>
              {activeRecords.length === 0 ? (
                <p className="text-xs text-rose-600 dark:text-rose-400">
                  No pending debts or receivables found with outstanding balances.
                </p>
              ) : (
                <select
                  value={selectedRecordId}
                  onChange={(e) => setSelectedRecordId(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                >
                  <option value="">-- Choose obligation --</option>
                  {activeRecords.map((r) => {
                    const person = r.person_id ? db.getPersonById(r.person_id) : undefined;
                    return (
                      <option key={r.id} value={r.id}>
                        {r.type === 'owed_to_user' ? '📥 [Receivable]' : '📤 [Payable]'} {r.description}{' '}
                        {person ? `(${person.name})` : ''} - ₱{r.remaining_balance.toLocaleString()} left
                      </option>
                    );
                  })}
                </select>
              )}
            </div>
          )}

          {/* Current Record Info banner */}
          {currentRecord && (
            <div className="p-3 sm:p-3.5 bg-[#F5F4EC] dark:bg-[#211E27] rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 text-xs space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="font-semibold text-[#303B33] dark:text-[#F5F4EC] break-words">
                  {currentRecord.description}
                </span>
                <span className="text-[11px] font-mono text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                  {currentRecord.type === 'owed_to_user' ? 'Receivable' : 'Payable'}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[#303B33]/70 dark:text-[#F5F4EC]/70">Outstanding Balance:</span>
                <span className="font-mono font-bold text-base text-[#456B57] dark:text-[#A8BDA5]">
                  ₱{currentRecord.remaining_balance.toLocaleString()}
                </span>
              </div>
            </div>
          )}

          {/* Amount and Quick Full Pay */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
              <label className="text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80">
                Payment Amount (₱) *
              </label>
              {currentRecord && (
                <button
                  type="button"
                  onClick={handleFillFullBalance}
                  className="text-[11px] text-[#456B57] dark:text-[#A8BDA5] hover:underline flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Full Balance (₱{currentRecord.remaining_balance.toLocaleString()})
                </button>
              )}
            </div>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={currentRecord ? currentRecord.remaining_balance : 999999}
              required
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 text-base font-semibold font-mono rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
            />
          </div>

          {/* Payment Date */}
          <div>
            <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
              Payment Date *
            </label>
            <input
              type="date"
              required
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
            />
          </div>

          {/* Expandable Additional Details Section */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowMoreDetails(!showMoreDetails)}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border border-[#303B33]/15 dark:border-[#F5F4EC]/15 hover:bg-[#456B57]/5 text-xs font-medium text-[#456B57] dark:text-[#A8BDA5] transition-colors"
            >
              <span>{showMoreDetails ? '− Hide additional details' : '+ Additional details (Method, reference, notes)'}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showMoreDetails ? 'rotate-180' : ''}`} />
            </button>

            {showMoreDetails && (
              <div className="mt-3 space-y-3 pt-3 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10">
                {/* Payment Method */}
                <div>
                  <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer (BPI, BDO, UnionBank, etc.)</option>
                    <option value="E-wallet">E-wallet (GCash, Maya)</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {/* Reference Number */}
                <div>
                  <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                    Reference / Transaction ID (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. GCASH-19283748 or Bank Ref No."
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                  />
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                    Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. 1st installment, handed in person..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                  />
                </div>
              </div>
            )}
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
              disabled={!currentRecord}
              className="px-5 py-2 rounded-lg bg-[#456B57] hover:bg-[#385746] text-[#F5F4EC] text-xs font-medium shadow-sm active:scale-95 disabled:opacity-50 transition-all"
            >
              Confirm Payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
