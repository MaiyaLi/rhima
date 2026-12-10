import React, { useState } from 'react';
import { db } from '../../db/database';
import { useApp } from '../../context/AppContext';
import { MoneyRecord, MoneyRecordType, PaymentMethod } from '../../types/database';
import { X, Plus, ChevronDown } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editRecord?: MoneyRecord | null;
  defaultType?: MoneyRecordType;
}

const CATEGORIES_OWED_TO_USER = [
  'Personal Loans',
  'Money Lent to Friends',
  'Unpaid Reimbursements',
  'Expected Refunds',
  'Item Sale Receivables',
  'Other'
];

const CATEGORIES_USER_OWES = [
  'Borrowed Money',
  'Unpaid Purchases',
  'School Fees & Tuition',
  'Bills & Utilities',
  'Installments',
  'Subscriptions',
  'Shared Expenses',
  'Other'
];

export const MoneyFormModal: React.FC<Props> = ({
  isOpen,
  onClose,
  editRecord,
  defaultType = 'owed_to_user'
}) => {
  const { showToast, triggerRefresh } = useApp();

  const [type, setType] = useState<MoneyRecordType>(editRecord?.type || defaultType);
  const [description, setDescription] = useState(editRecord?.description || '');
  const [personId, setPersonId] = useState(editRecord?.person_id || '');
  const [newPersonName, setNewPersonName] = useState('');
  const [showAddPerson, setShowAddPerson] = useState(false);
  const [originalAmount, setOriginalAmount] = useState<string>(
    editRecord ? String(editRecord.original_amount) : ''
  );
  const [transactionDate, setTransactionDate] = useState(
    editRecord?.transaction_date || new Date().toISOString().split('T')[0]
  );
  const [dueDate, setDueDate] = useState(editRecord?.due_date || '');
  const [category, setCategory] = useState(
    editRecord?.category || (type === 'owed_to_user' ? 'Personal Loans' : 'Shared Expenses')
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    editRecord?.payment_method || 'Cash'
  );
  const [notes, setNotes] = useState(editRecord?.notes || '');
  const [showMoreDetails, setShowMoreDetails] = useState(
    Boolean(editRecord && (editRecord.due_date || editRecord.notes || editRecord.payment_method !== 'Cash'))
  );

  const people = db.getPeople().filter((p) => !p.is_archived);

  if (!isOpen) return null;

  const handleTypeChange = (newType: MoneyRecordType) => {
    setType(newType);
    setCategory(newType === 'owed_to_user' ? 'Personal Loans' : 'Shared Expenses');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(originalAmount);
    if (!description.trim()) {
      showToast('Please enter a description', 'error');
      return;
    }
    if (isNaN(amountNum) || amountNum <= 0) {
      showToast('Amount must be greater than zero', 'error');
      return;
    }

    try {
      let resolvedPersonId = personId || undefined;
      if (showAddPerson && newPersonName.trim()) {
        const newPerson = db.addPerson({ name: newPersonName.trim() });
        resolvedPersonId = newPerson.id;
      }

      if (editRecord) {
        // Updating record details
        editRecord.description = description.trim();
        editRecord.person_id = resolvedPersonId;
        editRecord.transaction_date = transactionDate;
        editRecord.due_date = dueDate || undefined;
        editRecord.category = category;
        editRecord.payment_method = paymentMethod;
        editRecord.notes = notes.trim() || undefined;
        editRecord.updated_at = new Date().toISOString();
        db.recalculateMoneyRecord(editRecord.id);
        showToast('Financial record updated', 'success');
      } else {
        db.addMoneyRecord({
          type,
          description: description.trim(),
          person_id: resolvedPersonId,
          original_amount: amountNum,
          transaction_date: transactionDate,
          due_date: dueDate || undefined,
          category,
          payment_method: paymentMethod,
          notes: notes.trim() || undefined
        });
        showToast(
          type === 'owed_to_user' ? 'Recorded money owed to you' : 'Recorded financial obligation',
          'success'
        );
      }

      triggerRefresh();
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Failed to save record', 'error');
    }
  };

  const categories = type === 'owed_to_user' ? CATEGORIES_OWED_TO_USER : CATEGORIES_USER_OWES;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#FCFBF7] dark:bg-[#302A37] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10">
          <h2 className="text-sm sm:text-base font-semibold text-[#303B33] dark:text-[#F5F4EC]">
            {editRecord ? 'Edit Financial Record' : 'Record Financial Transaction'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:bg-[#456B57]/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {/* Type Selector (Owed to User vs User Owes) */}
          {!editRecord && (
            <div className="grid grid-cols-2 gap-1.5 sm:gap-2 p-1 bg-[#F5F4EC] dark:bg-[#211E27] rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10">
              <button
                type="button"
                onClick={() => handleTypeChange('owed_to_user')}
                className={`py-2 px-2 sm:px-3 text-xs font-semibold rounded-lg transition-all text-center leading-tight ${
                  type === 'owed_to_user'
                    ? 'bg-[#456B57] text-[#F5F4EC] shadow-xs'
                    : 'text-[#303B33]/70 dark:text-[#F5F4EC]/70 hover:text-[#303B33]'
                }`}
              >
                <span>Owed to Me</span>
                <span className="block text-[10px] opacity-80 font-normal">Receivable</span>
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('user_owes')}
                className={`py-2 px-2 sm:px-3 text-xs font-semibold rounded-lg transition-all text-center leading-tight ${
                  type === 'user_owes'
                    ? 'bg-[#456B57] text-[#F5F4EC] shadow-xs'
                    : 'text-[#303B33]/70 dark:text-[#F5F4EC]/70 hover:text-[#303B33]'
                }`}
              >
                <span>I Owe</span>
                <span className="block text-[10px] opacity-80 font-normal">Payable / Bill</span>
              </button>
            </div>
          )}

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
              Description *
            </label>
            <input
              type="text"
              required
              placeholder={
                type === 'owed_to_user'
                  ? 'e.g. Personal loan for textbooks, or Concert ticket share'
                  : 'e.g. Internet fiber bill share, or Tuition balance'
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
            />
          </div>

          {/* Person / Contact (Optional) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80">
                {type === 'owed_to_user' ? 'Borrower / Debtor' : 'Creditor / Person'} (Optional)
              </label>
              <button
                type="button"
                onClick={() => setShowAddPerson(!showAddPerson)}
                className="text-[11px] text-[#456B57] dark:text-[#A8BDA5] hover:underline flex items-center gap-0.5"
              >
                <Plus className="w-3 h-3" /> New Contact
              </button>
            </div>

            {showAddPerson ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Contact Name..."
                  value={newPersonName}
                  onChange={(e) => setNewPersonName(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC]"
                />
              </div>
            ) : (
              <select
                value={personId}
                onChange={(e) => setPersonId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
              >
                <option value="">-- No specific person (General / Self) --</option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Amount & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                Original Amount (₱) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                disabled={Boolean(editRecord && editRecord.amount_paid > 0)}
                placeholder="0.00"
                value={originalAmount}
                onChange={(e) => setOriginalAmount(e.target.value)}
                className="w-full px-3 py-2 text-base font-semibold font-mono rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
              />
              {editRecord && editRecord.amount_paid > 0 && (
                <p className="text-[10px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-0.5">
                  Amount locked: payments already logged
                </p>
              )}
            </div>

          </div>

          {/* Expandable Additional Details Section */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowMoreDetails(!showMoreDetails)}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border border-[#303B33]/15 dark:border-[#F5F4EC]/15 hover:bg-[#456B57]/5 text-xs font-medium text-[#456B57] dark:text-[#A8BDA5] transition-colors"
            >
              <span>{showMoreDetails ? '− Hide additional details' : '+ Additional details (Due date, category, method, notes)'}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showMoreDetails ? 'rotate-180' : ''}`} />
            </button>

            {showMoreDetails && (
              <div className="mt-3 space-y-3.5 pt-3 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10">
                {/* Category & Payment Method Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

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
                </div>

                {/* Dates */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                      Transaction Date
                    </label>
                    <input
                      type="date"
                      value={transactionDate}
                      onChange={(e) => setTransactionDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                      Due Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                    />
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                    Notes & Terms (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Installment agreements, payment terms, or breakdown details..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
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
              className="px-5 py-2 rounded-lg bg-[#456B57] hover:bg-[#385746] text-[#F5F4EC] text-xs font-medium shadow-sm active:scale-95 transition-all"
            >
              {editRecord ? 'Save Changes' : 'Save Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
