import React, { useState, useEffect } from 'react';
import { useApp, ActionModalType } from '../../context/AppContext';
import {
  Boxes,
  CircleDollarSign,
  Receipt,
  ArrowUpRight,
  ArrowDownRight,
  UserPlus,
  FileText,
  X
} from 'lucide-react';
import { ItemFormModal } from '../inventory/ItemFormModal';
import { MoneyFormModal } from '../money/MoneyFormModal';
import { PaymentRecordModal } from '../money/PaymentRecordModal';
import { LendFormModal } from '../borrowLend/LendFormModal';
import { BorrowFormModal } from '../borrowLend/BorrowFormModal';
import { PersonFormModal } from '../people/PersonFormModal';
import { DocumentUploadModal } from '../documents/DocumentUploadModal';

export const ActionModal: React.FC = () => {
  const { isActionModalOpen, closeActionModal, actionModalInitialType } = useApp();
  const [activeModal, setActiveModal] = useState<ActionModalType>(null);

  useEffect(() => {
    if (isActionModalOpen) {
      if (actionModalInitialType) {
        setActiveModal(actionModalInitialType);
      } else {
        setActiveModal(null);
      }
    } else {
      setActiveModal(null);
    }
  }, [isActionModalOpen, actionModalInitialType]);

  if (!isActionModalOpen) return null;

  const actions = [
    {
      id: 'item' as const,
      label: 'Add an Item',
      desc: 'Record a new possession in personal inventory',
      icon: Boxes,
      color: 'bg-emerald-500/10 text-[#456B57] dark:text-[#A8BDA5]'
    },
    {
      id: 'money' as const,
      label: 'Add a Money Record',
      desc: 'Track personal loan, receivable, or expense you owe',
      icon: CircleDollarSign,
      color: 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
    },
    {
      id: 'payment' as const,
      label: 'Record a Payment',
      desc: 'Log installment or full settlement against a debt',
      icon: Receipt,
      color: 'bg-blue-500/10 text-blue-700 dark:text-blue-400'
    },
    {
      id: 'lend' as const,
      label: 'Record Lending',
      desc: 'Lend an owned item to a friend or contact',
      icon: ArrowUpRight,
      color: 'bg-purple-500/10 text-purple-700 dark:text-purple-400'
    },
    {
      id: 'borrow' as const,
      label: 'Record Borrowing',
      desc: 'Track an item you borrowed from someone else',
      icon: ArrowDownRight,
      color: 'bg-teal-500/10 text-teal-700 dark:text-teal-400'
    },
    {
      id: 'person' as const,
      label: 'Add a Person',
      desc: 'Create a new contact in your private directory',
      icon: UserPlus,
      color: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400'
    },
    {
      id: 'document' as const,
      label: 'Add a Document',
      desc: 'Store private receipts, contracts, or screenshots',
      icon: FileText,
      color: 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
    }
  ];

  const handleCloseAll = () => {
    setActiveModal(null);
    closeActionModal();
  };

  return (
    <>
      {/* If a sub-modal is open, render that directly */}
      {activeModal === 'item' && (
        <ItemFormModal isOpen={true} onClose={handleCloseAll} />
      )}
      {activeModal === 'money' && (
        <MoneyFormModal isOpen={true} onClose={handleCloseAll} />
      )}
      {activeModal === 'payment' && (
        <PaymentRecordModal isOpen={true} onClose={handleCloseAll} />
      )}
      {activeModal === 'lend' && (
        <LendFormModal isOpen={true} onClose={handleCloseAll} />
      )}
      {activeModal === 'borrow' && (
        <BorrowFormModal isOpen={true} onClose={handleCloseAll} />
      )}
      {activeModal === 'person' && (
        <PersonFormModal isOpen={true} onClose={handleCloseAll} />
      )}
      {activeModal === 'document' && (
        <DocumentUploadModal isOpen={true} onClose={handleCloseAll} />
      )}

      {/* Main Action Selection Sheet (if no sub-modal is chosen) */}
      {!activeModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex flex-col justify-end sm:items-center sm:justify-center p-0 sm:p-4">
          <div
            className="absolute inset-0"
            onClick={closeActionModal}
            aria-hidden="true"
          />
          <div className="relative z-10 bg-[#FCFBF7] dark:bg-[#302A37] rounded-t-3xl sm:rounded-2xl border border-[#303B33]/15 dark:border-[#F5F4EC]/15 p-5 shadow-2xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden">
            {/* Grab Handle */}
            <div className="w-10 h-1 bg-[#303B33]/20 dark:bg-[#F5F4EC]/20 rounded-full mx-auto mb-3 sm:hidden" />

            <div className="flex items-center justify-between pb-3 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10 shrink-0">
              <div>
                <h2 className="text-base font-semibold text-[#303B33] dark:text-[#F5F4EC]">
                  Quick Actions
                </h2>
                <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                  Select an entry to record in Rhima
                </p>
              </div>
              <button
                onClick={closeActionModal}
                className="p-1.5 rounded-lg text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:bg-[#456B57]/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-3 space-y-2 overflow-y-auto">
              {actions.map((act) => {
                const Icon = act.icon;
                return (
                  <button
                    key={act.id}
                    onClick={() => setActiveModal(act.id)}
                    className="w-full flex items-center gap-3.5 p-3 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] hover:border-[#456B57]/50 hover:bg-[#456B57]/5 transition-all text-left active:scale-[0.99]"
                  >
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${act.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-xs font-semibold text-[#303B33] dark:text-[#F5F4EC]">
                        {act.label}
                      </h3>
                      <p className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 truncate">
                        {act.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
