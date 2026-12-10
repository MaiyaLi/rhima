import React, { useState } from 'react';
import { db } from '../../db/database';
import { useApp } from '../../context/AppContext';
import {
  MoneyRecord,
  Item,
  BorrowingRecord,
  Payment,
  DocumentRecord,
  ItemMovement,
  ReturnRecord,
  ActivityLog
} from '../../types/database';
import {
  X,
  WalletCards,
  Boxes,
  ArrowLeftRight,
  Receipt,
  RotateCcw,
  Paperclip,
  History,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  MapPin,
  Tag,
  Plus,
  Edit3,
  Trash2,
  Archive,
  Ban,
  SlidersHorizontal
} from 'lucide-react';
import { PaymentRecordModal } from '../money/PaymentRecordModal';
import { MoneyFormModal } from '../money/MoneyFormModal';
import { ReturnModal } from '../borrowLend/ReturnModal';
import { DocumentUploadModal } from '../documents/DocumentUploadModal';
import { ItemFormModal } from '../inventory/ItemFormModal';
import { QuantityAdjustModal } from '../inventory/QuantityAdjustModal';
import { LendFormModal } from '../borrowLend/LendFormModal';

export type DetailTarget =
  | { type: 'money'; data: MoneyRecord }
  | { type: 'item'; data: Item }
  | { type: 'borrow_lend'; data: BorrowingRecord }
  | null;

interface Props {
  target: DetailTarget;
  onClose: () => void;
}

type TabSection = 'overview' | 'transactions' | 'attachments' | 'history';

export const RecordDetailModal: React.FC<Props> = ({ target, onClose }) => {
  const { showToast, triggerRefresh } = useApp();
  const [activeSection, setActiveSection] = useState<TabSection>('overview');

  // Sub-action modals
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [isEditMoneyOpen, setIsEditMoneyOpen] = useState(false);
  const [isEditItemOpen, setIsEditItemOpen] = useState(false);
  const [isAdjustItemOpen, setIsAdjustItemOpen] = useState(false);
  const [isLendItemOpen, setIsLendItemOpen] = useState(false);

  const handleWriteOffMoney = (recordId: string) => {
    const reason = prompt('Reason for writing off this balance (e.g., Unrecoverable, forgiven):');
    if (reason === null) return;
    if (!reason.trim()) {
      showToast('Please provide a reason to write off this record', 'error');
      return;
    }
    db.setMoneyStatus(recordId, 'written_off', reason.trim());
    showToast('Record marked as written off', 'info');
    triggerRefresh();
  };

  const handleCancelMoney = (recordId: string) => {
    if (confirm('Cancel this financial obligation? It will no longer count toward balances.')) {
      db.setMoneyStatus(recordId, 'cancelled');
      showToast('Record marked as cancelled', 'info');
      triggerRefresh();
    }
  };

  const handleArchiveItem = (itemId: string, itemName: string) => {
    if (confirm(`Archive "${itemName}"? It will be hidden from active inventory.`)) {
      db.archiveItem(itemId);
      showToast(`Archived "${itemName}"`, 'info');
      triggerRefresh();
      onClose();
    }
  };

  const handleCancelBorrowLend = (recordId: string, itemName: string) => {
    if (confirm(`Remove this borrow/lend record for "${itemName}"?`)) {
      db.deleteBorrowingRecord(recordId);
      showToast('Record removed', 'info');
      triggerRefresh();
      onClose();
    }
  };

  if (!target) return null;

  // Render content based on entity type
  if (target.type === 'money') {
    const record = db.getMoneyRecordById(target.data.id) || target.data;
    const person = record.person_id ? db.getPersonById(record.person_id) : undefined;
    const payments: Payment[] = db.getPayments(record.id);
    const documents: DocumentRecord[] = db.getDocuments().filter((d) => d.related_money_id === record.id);
    const activityLogs: ActivityLog[] = db.getActivityLogs(20).filter((a) => a.entity_id === record.id);

    const isSettled = record.status === 'settled';
    const isCancelled = record.status === 'cancelled';
    const isWrittenOff = record.status === 'written_off';
    const progressPct =
      record.original_amount > 0
        ? Math.min(100, Math.round((record.amount_paid / record.original_amount) * 100))
        : 0;

    return (
      <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
        <div className="bg-[#FCFBF7] dark:bg-[#302A37] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
          {/* Top Bar */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  record.type === 'owed_to_user'
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                }`}
              >
                {record.type === 'owed_to_user' ? (
                  <ArrowDownRight className="w-4 h-4" />
                ) : (
                  <ArrowUpRight className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#303B33] dark:text-[#F5F4EC] truncate">
                  {record.description}
                </h2>
                <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                  {record.type === 'owed_to_user' ? 'Money Owed to Me' : 'Money I Owe'}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:bg-[#456B57]/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Section Navigation Tabs */}
          <div className="flex border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10 px-2 sm:px-4 shrink-0 bg-white/50 dark:bg-[#211E27]/50 overflow-x-auto scrollbar-none whitespace-nowrap">
            <button
              onClick={() => setActiveSection('overview')}
              className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors ${
                activeSection === 'overview'
                  ? 'border-[#456B57] text-[#456B57] dark:text-[#A8BDA5]'
                  : 'border-transparent text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:text-[#303B33]'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveSection('transactions')}
              className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors ${
                activeSection === 'transactions'
                  ? 'border-[#456B57] text-[#456B57] dark:text-[#A8BDA5]'
                  : 'border-transparent text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:text-[#303B33]'
              }`}
            >
              Payments ({payments.length})
            </button>
            <button
              onClick={() => setActiveSection('attachments')}
              className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors ${
                activeSection === 'attachments'
                  ? 'border-[#456B57] text-[#456B57] dark:text-[#A8BDA5]'
                  : 'border-transparent text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:text-[#303B33]'
              }`}
            >
              Attachments ({documents.length})
            </button>
            <button
              onClick={() => setActiveSection('history')}
              className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors ${
                activeSection === 'history'
                  ? 'border-[#456B57] text-[#456B57] dark:text-[#A8BDA5]'
                  : 'border-transparent text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:text-[#303B33]'
              }`}
            >
              History
            </button>
          </div>

          {/* Content Area */}
          <div className="p-5 overflow-y-auto space-y-4 flex-1">
            {/* TAB: OVERVIEW */}
            {activeSection === 'overview' && (
              <div className="space-y-4">
                {/* Financial Balance Summary Card */}
                <div className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block mb-0.5">
                      Remaining Balance
                    </span>
                    <span className="text-2xl font-bold font-mono text-[#303B33] dark:text-[#F5F4EC]">
                      ₱{record.remaining_balance.toLocaleString()}
                    </span>
                    <span className="text-[11px] text-[#303B33]/50 dark:text-[#F5F4EC]/50 block mt-0.5 font-mono">
                      Original: ₱{record.original_amount.toLocaleString()} · Paid: ₱{record.amount_paid.toLocaleString()}
                    </span>
                  </div>

                  <div className="text-right">
                    <span
                      className={`inline-block px-2.5 py-1 rounded text-xs font-semibold ${
                        isSettled
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                          : record.status === 'overdue'
                          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                          : isWrittenOff
                          ? 'bg-purple-500/15 text-purple-700 dark:text-purple-400'
                          : 'bg-[#456B57]/15 text-[#456B57] dark:text-[#A8BDA5]'
                      }`}
                    >
                      {record.status.toUpperCase()}
                    </span>
                    <span className="block text-[11px] text-[#303B33]/50 dark:text-[#F5F4EC]/50 font-mono mt-1">
                      {progressPct}% Settled
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                {record.original_amount > 0 && (
                  <div className="w-full bg-[#303B33]/10 dark:bg-[#F5F4EC]/10 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-[#456B57] h-full rounded-full transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                )}

                {/* Contextual Action Bar */}
                <div className="flex flex-wrap items-center gap-2 pt-1 pb-1">
                  {!isSettled && !isCancelled && !isWrittenOff && (
                    <button
                      onClick={() => setIsPaymentModalOpen(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#456B57] text-[#F5F4EC] text-xs font-medium hover:bg-[#385746] shadow-2xs active:scale-95"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>Record Payment</span>
                    </button>
                  )}
                  <button
                    onClick={() => setIsEditMoneyOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#303B33]/15 dark:border-[#F5F4EC]/15 hover:bg-[#456B57]/10 text-xs font-medium text-[#303B33] dark:text-[#F5F4EC] active:scale-95"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Details</span>
                  </button>
                  {!isSettled && !isCancelled && !isWrittenOff && (
                    <>
                      <button
                        onClick={() => handleWriteOffMoney(record.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-purple-500/20 text-purple-700 dark:text-purple-400 hover:bg-purple-500/10 text-xs font-medium active:scale-95"
                      >
                        <span>Write Off</span>
                      </button>
                      <button
                        onClick={() => handleCancelMoney(record.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/20 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-medium active:scale-95"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Cancel Obligation</span>
                      </button>
                    </>
                  )}
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27]">
                    <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block mb-0.5">
                      Counterparty / Person
                    </span>
                    <p className="font-semibold text-[#303B33] dark:text-[#F5F4EC]">
                      {person ? person.name : 'Not specified'}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27]">
                    <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block mb-0.5">
                      Category
                    </span>
                    <p className="font-semibold text-[#303B33] dark:text-[#F5F4EC]">
                      {record.category}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27]">
                    <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block mb-0.5">
                      Transaction Date
                    </span>
                    <p className="font-mono text-[#303B33] dark:text-[#F5F4EC]">
                      {record.transaction_date}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27]">
                    <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block mb-0.5">
                      Due Date
                    </span>
                    <p className="font-mono text-[#303B33] dark:text-[#F5F4EC]">
                      {record.due_date || 'No due date set'}
                    </p>
                  </div>
                </div>

                {/* Notes */}
                {record.notes && (
                  <div className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] text-xs">
                    <span className="text-[11px] font-semibold text-[#303B33]/70 dark:text-[#F5F4EC]/70 block mb-1">
                      Notes & Terms
                    </span>
                    <p className="text-[#303B33] dark:text-[#F5F4EC] leading-relaxed">
                      {record.notes}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* TAB: PAYMENTS */}
            {activeSection === 'transactions' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#303B33]/80 dark:text-[#F5F4EC]/80">
                    Payment Installments
                  </span>
                  {!isSettled && !isCancelled && !isWrittenOff && (
                    <button
                      onClick={() => setIsPaymentModalOpen(true)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#456B57] text-[#F5F4EC] text-xs font-medium hover:bg-[#385746]"
                    >
                      <Plus className="w-3.5 h-3.5" /> Record Payment
                    </button>
                  )}
                </div>

                {payments.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#303B33]/50 dark:text-[#F5F4EC]/50 border border-dashed border-[#303B33]/15 rounded-xl">
                    No payment installments logged yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {payments.map((p) => (
                      <div
                        key={p.id}
                        className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-mono font-bold text-sm text-[#303B33] dark:text-[#F5F4EC]">
                            ₱{p.amount.toLocaleString()}
                          </span>
                          <div className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 flex items-center gap-1.5 mt-0.5">
                            <span>{p.payment_date}</span>
                            <span>·</span>
                            <span>{p.payment_method}</span>
                            {p.reference_number && <span>· Ref: {p.reference_number}</span>}
                          </div>
                          {p.notes && <p className="text-[11px] italic mt-0.5">"{p.notes}"</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: ATTACHMENTS */}
            {activeSection === 'attachments' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#303B33]/80 dark:text-[#F5F4EC]/80">
                    Receipts & Evidential Documents
                  </span>
                  <button
                    onClick={() => setIsDocModalOpen(true)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#456B57] text-[#F5F4EC] text-xs font-medium hover:bg-[#385746]"
                  >
                    <Plus className="w-3.5 h-3.5" /> Attach Document
                  </button>
                </div>

                {documents.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#303B33]/50 dark:text-[#F5F4EC]/50 border border-dashed border-[#303B33]/15 rounded-xl">
                    No attachments linked to this record yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] space-y-2"
                      >
                        {doc.file_type.startsWith('image/') && (
                          <div className="h-28 w-full rounded-lg overflow-hidden border border-[#303B33]/10">
                            <img
                              src={doc.file_data}
                              alt={doc.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <p className="text-xs font-semibold text-[#303B33] dark:text-[#F5F4EC] truncate">
                          {doc.title}
                        </p>
                        <span className="text-[10px] text-[#303B33]/50 dark:text-[#F5F4EC]/50 block">
                          {doc.category}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: HISTORY */}
            {activeSection === 'history' && (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[#303B33]/80 dark:text-[#F5F4EC]/80 block mb-1">
                  Activity Audit Trail
                </span>
                {activityLogs.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#303B33]/50 dark:text-[#F5F4EC]/50 border border-dashed border-[#303B33]/15 rounded-xl">
                    No activity logs recorded.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {activityLogs.map((a) => (
                      <div
                        key={a.id}
                        className="p-2.5 rounded-lg border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] text-xs flex items-center justify-between"
                      >
                        <div>
                          <p className="font-medium text-[#303B33] dark:text-[#F5F4EC]">
                            {a.details || a.action}
                          </p>
                          <span className="text-[10px] text-[#303B33]/50 dark:text-[#F5F4EC]/50 font-mono">
                            {new Date(a.created_at).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sub modals */}
          {isPaymentModalOpen && (
            <PaymentRecordModal
              isOpen={true}
              onClose={() => {
                setIsPaymentModalOpen(false);
                triggerRefresh();
              }}
              record={record}
            />
          )}

          {isEditMoneyOpen && (
            <MoneyFormModal
              isOpen={true}
              onClose={() => {
                setIsEditMoneyOpen(false);
                triggerRefresh();
              }}
              editRecord={record}
            />
          )}

          {isDocModalOpen && (
            <DocumentUploadModal
              isOpen={true}
              onClose={() => {
                setIsDocModalOpen(false);
                triggerRefresh();
              }}
              presetMoneyId={record.id}
            />
          )}
        </div>
      </div>
    );
  }

  // Handle Item detail
  if (target.type === 'item') {
    const item = db.getItemById(target.data.id) || target.data;
    const movements: ItemMovement[] = db.getItemMovements(item.id);
    const documents = db.getDocuments().filter((d) => d.related_item_id === item.id);
    const activityLogs = db.getActivityLogs(20).filter((a) => a.entity_id === item.id);

    return (
      <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
        <div className="bg-[#FCFBF7] dark:bg-[#302A37] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#456B57]/10 flex items-center justify-center text-[#456B57] dark:text-[#A8BDA5] shrink-0">
                <Boxes className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#303B33] dark:text-[#F5F4EC] truncate">
                  {item.name}
                </h2>
                <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                  {item.category}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:bg-[#456B57]/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Section Navigation Tabs */}
          <div className="flex border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10 px-2 sm:px-4 shrink-0 bg-white/50 dark:bg-[#211E27]/50 overflow-x-auto scrollbar-none whitespace-nowrap">
            <button
              onClick={() => setActiveSection('overview')}
              className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors ${
                activeSection === 'overview'
                  ? 'border-[#456B57] text-[#456B57] dark:text-[#A8BDA5]'
                  : 'border-transparent text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:text-[#303B33]'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveSection('transactions')}
              className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors ${
                activeSection === 'transactions'
                  ? 'border-[#456B57] text-[#456B57] dark:text-[#A8BDA5]'
                  : 'border-transparent text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:text-[#303B33]'
              }`}
            >
              Movements ({movements.length})
            </button>
            <button
              onClick={() => setActiveSection('attachments')}
              className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors ${
                activeSection === 'attachments'
                  ? 'border-[#456B57] text-[#456B57] dark:text-[#A8BDA5]'
                  : 'border-transparent text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:text-[#303B33]'
              }`}
            >
              Attachments ({documents.length})
            </button>
            <button
              onClick={() => setActiveSection('history')}
              className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors ${
                activeSection === 'history'
                  ? 'border-[#456B57] text-[#456B57] dark:text-[#A8BDA5]'
                  : 'border-transparent text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:text-[#303B33]'
              }`}
            >
              History
            </button>
          </div>

          <div className="p-5 overflow-y-auto space-y-4 flex-1">
            {activeSection === 'overview' && (
              <div className="space-y-4">
                {/* Photo & Quantities */}
                <div className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] flex items-center gap-4">
                  {item.photo && (
                    <div className="w-16 h-16 rounded-lg overflow-hidden border shrink-0">
                      <img src={item.photo} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1 grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-[#FCFBF7] dark:bg-[#302A37]">
                      <span className="text-[10px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">Owned</span>
                      <span className="text-base font-bold font-mono">{item.quantity_owned}</span>
                    </div>
                    <div className="p-2 rounded-lg bg-[#FCFBF7] dark:bg-[#302A37]">
                      <span className="text-[10px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">Available</span>
                      <span className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400">
                        {item.quantity_available}
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-[#FCFBF7] dark:bg-[#302A37]">
                      <span className="text-[10px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">Lent</span>
                      <span className="text-base font-bold font-mono text-amber-600 dark:text-amber-400">
                        {item.quantity_lent}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Contextual Action Bar */}
                <div className="flex flex-wrap items-center gap-2 pt-1 pb-1">
                  <button
                    onClick={() => setIsAdjustItemOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#456B57] text-[#F5F4EC] text-xs font-medium hover:bg-[#385746] shadow-2xs active:scale-95"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Adjust Quantity</span>
                  </button>
                  {item.quantity_available > 0 && (
                    <button
                      onClick={() => setIsLendItemOpen(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#303B33]/15 dark:border-[#F5F4EC]/15 hover:bg-[#456B57]/10 text-xs font-medium text-[#303B33] dark:text-[#F5F4EC] active:scale-95"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400" />
                      <span>Lend Item</span>
                    </button>
                  )}
                  <button
                    onClick={() => setIsEditItemOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#303B33]/15 dark:border-[#F5F4EC]/15 hover:bg-[#456B57]/10 text-xs font-medium text-[#303B33] dark:text-[#F5F4EC] active:scale-95"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Item</span>
                  </button>
                  <button
                    onClick={() => handleArchiveItem(item.id, item.name)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/20 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-medium active:scale-95"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>Archive</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27]">
                    <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block mb-0.5">Location</span>
                    <p className="font-semibold text-[#303B33] dark:text-[#F5F4EC]">{item.location || 'Not set'}</p>
                  </div>
                  <div className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27]">
                    <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block mb-0.5">Condition</span>
                    <p className="font-semibold text-[#303B33] dark:text-[#F5F4EC]">{item.condition}</p>
                  </div>
                  <div className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27]">
                    <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block mb-0.5">Purchase Value</span>
                    <p className="font-mono text-[#303B33] dark:text-[#F5F4EC]">
                      {item.purchase_price ? `₱${item.purchase_price.toLocaleString()}` : 'None recorded'}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27]">
                    <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block mb-0.5">Purchase Date</span>
                    <p className="font-mono text-[#303B33] dark:text-[#F5F4EC]">{item.purchase_date || 'None'}</p>
                  </div>
                </div>

                {item.notes && (
                  <div className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] text-xs">
                    <span className="text-[11px] font-semibold text-[#303B33]/70 dark:text-[#F5F4EC]/70 block mb-1">
                      Notes
                    </span>
                    <p className="text-[#303B33] dark:text-[#F5F4EC]">{item.notes}</p>
                  </div>
                )}
              </div>
            )}

            {activeSection === 'transactions' && (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[#303B33]/80 dark:text-[#F5F4EC]/80 block mb-1">
                  Quantity Adjustments & History
                </span>
                {movements.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#303B33]/50 border border-dashed rounded-xl">
                    No quantity movement logs recorded.
                  </div>
                ) : (
                  movements.map((m: ItemMovement) => (
                    <div
                      key={m.id}
                      className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] text-xs flex items-center justify-between"
                    >
                      <div>
                        <p className="font-semibold text-[#303B33] dark:text-[#F5F4EC]">{m.reason}</p>
                        <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 font-mono">
                          Avail: {m.previous_available} → {m.new_available}
                        </span>
                      </div>
                      <span className="font-mono font-bold">
                        {m.quantity_change > 0 ? `+${m.quantity_change}` : m.quantity_change}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeSection === 'attachments' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#303B33]/80 dark:text-[#F5F4EC]/80">
                    Linked Receipts & Photos
                  </span>
                  <button
                    onClick={() => setIsDocModalOpen(true)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#456B57] text-[#F5F4EC] text-xs font-medium hover:bg-[#385746]"
                  >
                    <Plus className="w-3.5 h-3.5" /> Attach Document
                  </button>
                </div>

                {documents.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#303B33]/50 border border-dashed rounded-xl">
                    No attachments linked to this item yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] space-y-2"
                      >
                        {doc.file_type.startsWith('image/') && (
                          <div className="h-28 w-full rounded-lg overflow-hidden border border-[#303B33]/10">
                            <img
                              src={doc.file_data}
                              alt={doc.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <p className="text-xs font-semibold text-[#303B33] dark:text-[#F5F4EC] truncate">
                          {doc.title}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeSection === 'history' && (
              <div className="space-y-1.5">
                {activityLogs.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#303B33]/50 border border-dashed rounded-xl">
                    No activity logs recorded.
                  </div>
                ) : (
                  activityLogs.map((a) => (
                    <div
                      key={a.id}
                      className="p-2.5 rounded-lg border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] text-xs"
                    >
                      <p className="font-medium text-[#303B33] dark:text-[#F5F4EC]">{a.details || a.action}</p>
                      <span className="text-[10px] text-[#303B33]/50 font-mono">
                        {new Date(a.created_at).toLocaleString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {isAdjustItemOpen && (
            <QuantityAdjustModal
              isOpen={true}
              onClose={() => {
                setIsAdjustItemOpen(false);
                triggerRefresh();
              }}
              item={item}
            />
          )}

          {isLendItemOpen && (
            <LendFormModal
              isOpen={true}
              onClose={() => {
                setIsLendItemOpen(false);
                triggerRefresh();
              }}
              preselectedItemId={item.id}
            />
          )}

          {isEditItemOpen && (
            <ItemFormModal
              isOpen={true}
              onClose={() => {
                setIsEditItemOpen(false);
                triggerRefresh();
              }}
              editItem={item}
            />
          )}

          {isDocModalOpen && (
            <DocumentUploadModal
              isOpen={true}
              onClose={() => {
                setIsDocModalOpen(false);
                triggerRefresh();
              }}
              presetItemId={item.id}
            />
          )}
        </div>
      </div>
    );
  }

  // Handle Borrow / Lend detail
  if (target.type === 'borrow_lend') {
    const record = db.getBorrowingRecordById(target.data.id) || target.data;
    const person = db.getPersonById(record.person_id);
    const returnsList: ReturnRecord[] = db.getReturns(record.id);
    const documents = db.getDocuments().filter((d) => d.related_borrow_lend_id === record.id);
    const activityLogs = db.getActivityLogs(20).filter((a) => a.entity_id === record.id);
    const isReturned = record.status === 'returned';

    return (
      <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
        <div className="bg-[#FCFBF7] dark:bg-[#302A37] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  record.type === 'lending'
                    ? 'bg-purple-500/10 text-purple-700 dark:text-purple-400'
                    : 'bg-teal-500/10 text-teal-700 dark:text-teal-400'
                }`}
              >
                <ArrowLeftRight className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#303B33] dark:text-[#F5F4EC] truncate">
                  {record.item_name}
                </h2>
                <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                  {record.type === 'lending' ? 'Lent to Friend' : 'Borrowed from Owner'}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:bg-[#456B57]/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Section Navigation Tabs */}
          <div className="flex border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10 px-2 sm:px-4 shrink-0 bg-white/50 dark:bg-[#211E27]/50 overflow-x-auto scrollbar-none whitespace-nowrap">
            <button
              onClick={() => setActiveSection('overview')}
              className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors ${
                activeSection === 'overview'
                  ? 'border-[#456B57] text-[#456B57] dark:text-[#A8BDA5]'
                  : 'border-transparent text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:text-[#303B33]'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveSection('transactions')}
              className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors ${
                activeSection === 'transactions'
                  ? 'border-[#456B57] text-[#456B57] dark:text-[#A8BDA5]'
                  : 'border-transparent text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:text-[#303B33]'
              }`}
            >
              Returns
            </button>
            <button
              onClick={() => setActiveSection('attachments')}
              className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors ${
                activeSection === 'attachments'
                  ? 'border-[#456B57] text-[#456B57] dark:text-[#A8BDA5]'
                  : 'border-transparent text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:text-[#303B33]'
              }`}
            >
              Attachments ({documents.length})
            </button>
            <button
              onClick={() => setActiveSection('history')}
              className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors ${
                activeSection === 'history'
                  ? 'border-[#456B57] text-[#456B57] dark:text-[#A8BDA5]'
                  : 'border-transparent text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:text-[#303B33]'
              }`}
            >
              History
            </button>
          </div>

          <div className="p-5 overflow-y-auto space-y-4 flex-1">
            {activeSection === 'overview' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block mb-0.5">
                      Units Remaining to Return
                    </span>
                    <span className="text-2xl font-bold font-mono text-[#303B33] dark:text-[#F5F4EC]">
                      {record.remaining_quantity}
                    </span>
                    <span className="text-[11px] text-[#303B33]/50 dark:text-[#F5F4EC]/50 block mt-0.5 font-mono">
                      of {record.quantity} total units
                    </span>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded text-xs font-semibold ${
                      isReturned
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                        : 'bg-[#456B57]/15 text-[#456B57] dark:text-[#A8BDA5]'
                    }`}
                  >
                    {isReturned ? 'RETURNED' : 'ACTIVE'}
                  </span>
                </div>

                {/* Contextual Action Bar */}
                <div className="flex flex-wrap items-center gap-2 pt-1 pb-1">
                  {!isReturned && record.remaining_quantity > 0 && (
                    <button
                      onClick={() => setIsReturnModalOpen(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#456B57] text-[#F5F4EC] text-xs font-medium hover:bg-[#385746] shadow-2xs active:scale-95"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Record Return</span>
                    </button>
                  )}
                  <button
                    onClick={() => handleCancelBorrowLend(record.id, record.item_name)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/20 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-medium active:scale-95"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Record</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27]">
                    <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block mb-0.5">
                      {record.type === 'lending' ? 'Borrower' : 'Owner'}
                    </span>
                    <p className="font-semibold text-[#303B33] dark:text-[#F5F4EC]">
                      {person ? person.name : 'Unknown'}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27]">
                    <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block mb-0.5">
                      Due Date
                    </span>
                    <p className="font-mono text-[#303B33] dark:text-[#F5F4EC]">
                      {record.due_date || 'No due date set'}
                    </p>
                  </div>
                </div>

                {record.notes && (
                  <div className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] text-xs">
                    <span className="text-[11px] font-semibold text-[#303B33]/70 dark:text-[#F5F4EC]/70 block mb-1">
                      Terms & Notes
                    </span>
                    <p className="text-[#303B33] dark:text-[#F5F4EC]">{record.notes}</p>
                  </div>
                )}
              </div>
            )}

            {activeSection === 'transactions' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#303B33]/80 dark:text-[#F5F4EC]/80">
                    Return Status & Records
                  </span>
                  {!isReturned && (
                    <button
                      onClick={() => setIsReturnModalOpen(true)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#456B57] text-[#F5F4EC] text-xs font-medium hover:bg-[#385746]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Record Return
                    </button>
                  )}
                </div>

                <div className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60">Total Borrowed/Lent:</span>
                    <span className="font-mono font-bold">{record.quantity} units</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60">Returned So Far:</span>
                    <span className="font-mono font-bold text-[#456B57] dark:text-[#A8BDA5]">{record.returned_quantity} units</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60">Remaining Balance:</span>
                    <span className="font-mono font-bold">{record.remaining_quantity} units</span>
                  </div>
                </div>

                {returnsList.length > 0 && (
                  <div className="space-y-2 mt-2">
                    <span className="text-xs font-semibold text-[#303B33]/80 dark:text-[#F5F4EC]/80 block">
                      Return Events ({returnsList.length})
                    </span>
                    {returnsList.map((ret: ReturnRecord) => (
                      <div
                        key={ret.id}
                        className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-[#456B57] dark:text-[#A8BDA5]">
                            +{ret.quantity_returned} unit(s) returned
                          </span>
                          <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 font-mono">
                            {ret.return_date}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#303B33]/70 dark:text-[#F5F4EC]/70">
                          Condition: <span className="font-medium capitalize">{ret.condition}</span>
                          {ret.notes && ` • "${ret.notes}"`}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeSection === 'attachments' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#303B33]/80 dark:text-[#F5F4EC]/80">
                    Handover Photos & Evidence
                  </span>
                  <button
                    onClick={() => setIsDocModalOpen(true)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#456B57] text-[#F5F4EC] text-xs font-medium hover:bg-[#385746]"
                  >
                    <Plus className="w-3.5 h-3.5" /> Attach Document
                  </button>
                </div>

                {record.photo && (
                  <div className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] space-y-2">
                    <span className="text-[11px] font-semibold text-[#303B33]/70 dark:text-[#F5F4EC]/70 block">
                      Handover Photo
                    </span>
                    <div className="h-36 w-full rounded-lg overflow-hidden border border-[#303B33]/10">
                      <img src={record.photo} alt="Handover" className="w-full h-full object-cover" />
                    </div>
                  </div>
                )}

                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] space-y-2"
                  >
                    {doc.file_type.startsWith('image/') && (
                      <div className="h-28 w-full rounded-lg overflow-hidden border border-[#303B33]/10">
                        <img src={doc.file_data} alt={doc.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <p className="text-xs font-semibold text-[#303B33] dark:text-[#F5F4EC] truncate">
                      {doc.title}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {activeSection === 'history' && (
              <div className="space-y-1.5">
                {activityLogs.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#303B33]/50 border border-dashed rounded-xl">
                    No activity logs recorded.
                  </div>
                ) : (
                  activityLogs.map((a) => (
                    <div
                      key={a.id}
                      className="p-2.5 rounded-lg border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] text-xs"
                    >
                      <p className="font-medium text-[#303B33] dark:text-[#F5F4EC]">{a.details || a.action}</p>
                      <span className="text-[10px] text-[#303B33]/50 font-mono">
                        {new Date(a.created_at).toLocaleString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {isReturnModalOpen && (
            <ReturnModal
              isOpen={true}
              onClose={() => {
                setIsReturnModalOpen(false);
                triggerRefresh();
              }}
              record={record}
            />
          )}

          {isDocModalOpen && (
            <DocumentUploadModal
              isOpen={true}
              onClose={() => {
                setIsDocModalOpen(false);
                triggerRefresh();
              }}
              presetBorrowLendId={record.id}
            />
          )}
        </div>
      </div>
    );
  }

  return null;
};
