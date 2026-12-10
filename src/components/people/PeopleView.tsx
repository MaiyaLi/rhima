import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { db } from '../../db/database';
import { Person } from '../../types/database';
import {
  Users,
  Plus,
  Search,
  Phone,
  Mail,
  Archive,
  RotateCcw,
  WalletCards,
  ArrowLeftRight,
  FileText,
  ChevronRight,
  X
} from 'lucide-react';
import { PersonFormModal } from './PersonFormModal';
import { DocumentUploadModal } from '../documents/DocumentUploadModal';

export const PeopleView: React.FC = () => {
  const { openActionModalWith, showToast, triggerRefresh } = useApp();

  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);

  // Modals
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [personToEdit, setPersonToEdit] = useState<Person | null>(null);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);

  const people = db.getPeople();

  const filteredPeople = people.filter((p) => {
    if (!showArchived && p.is_archived) return false;
    if (showArchived && !p.is_archived) return false;

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const matchName = p.name.toLowerCase().includes(q);
      const matchPhone = p.phone && p.phone.toLowerCase().includes(q);
      const matchEmail = p.email && p.email.toLowerCase().includes(q);
      const matchNotes = p.notes && p.notes.toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchEmail && !matchNotes) return false;
    }
    return true;
  });

  const handleToggleArchive = (person: Person) => {
    db.toggleArchivePerson(person.id);
    showToast(
      person.is_archived ? `Restored ${person.name}` : `Archived ${person.name}`,
      'info'
    );
    if (selectedPerson?.id === person.id) {
      setSelectedPerson(null);
    }
    triggerRefresh();
  };

  // Helper calculations for a person
  const getPersonRollup = (personId: string) => {
    const moneyRecords = db.getMoneyRecords().filter((m) => m.person_id === personId);
    const borrowLendRecords = db.getBorrowingRecords().filter((b) => b.person_id === personId);
    const documents = db.getDocuments().filter((d) => d.related_person_id === personId);

    const owedToUser = moneyRecords
      .filter((m) => m.type === 'owed_to_user' && m.status !== 'cancelled' && m.status !== 'written_off')
      .reduce((sum, m) => sum + m.remaining_balance, 0);

    const userOwes = moneyRecords
      .filter((m) => m.type === 'user_owes' && m.status !== 'cancelled' && m.status !== 'written_off')
      .reduce((sum, m) => sum + m.remaining_balance, 0);

    const itemsTheyBorrowed = borrowLendRecords
      .filter((b) => b.type === 'lending' && b.remaining_quantity > 0)
      .reduce((sum, b) => sum + b.remaining_quantity, 0);

    const itemsUserBorrowed = borrowLendRecords
      .filter((b) => b.type === 'borrowing' && b.remaining_quantity > 0)
      .reduce((sum, b) => sum + b.remaining_quantity, 0);

    return {
      moneyRecords,
      borrowLendRecords,
      documents,
      owedToUser,
      userOwes,
      itemsTheyBorrowed,
      itemsUserBorrowed
    };
  };

  return (
    <div className="space-y-4 pb-16">
      {/* Top Banner */}
      <div>
        <h2 className="text-lg font-bold text-[#303B33] dark:text-[#F5F4EC]">
          People Directory
        </h2>
        <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60">
          Contacts, transaction balances, borrowed items, and linked history
        </p>
      </div>

      {/* Search and Archive Toggle */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#303B33]/40 dark:text-[#F5F4EC]/40" />
          <input
            type="text"
            placeholder="Search by name, phone, email, notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#303B33]/15 dark:border-[#F5F4EC]/15 bg-white dark:bg-[#302A37] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
          />
        </div>

        <button
          onClick={() => setShowArchived(!showArchived)}
          className={`px-3 py-2 text-xs font-medium rounded-xl border transition-colors shrink-0 ${
            showArchived
              ? 'bg-[#456B57] text-[#F5F4EC] border-[#456B57]'
              : 'bg-white dark:bg-[#302A37] text-[#303B33]/70 dark:text-[#F5F4EC]/70 border-[#303B33]/15 dark:border-[#F5F4EC]/15'
          }`}
        >
          {showArchived ? 'Showing Archived' : 'Archived'}
        </button>
      </div>

      {/* Directory Grid / List */}
      {filteredPeople.length === 0 ? (
        <div className="py-12 text-center rounded-2xl border border-dashed border-[#303B33]/20 dark:border-[#F5F4EC]/20 p-6 bg-white/40 dark:bg-[#302A37]/40">
          <Users className="w-8 h-8 text-[#456B57]/40 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-[#303B33] dark:text-[#F5F4EC]">
            {showArchived ? 'No archived contacts' : 'No people found'}
          </h3>
          <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-1 max-w-sm mx-auto">
            {search
              ? 'Try searching with a different name or keyword.'
              : 'Add family, friends, or colleagues to keep account of loans and shared possessions.'}
          </p>
          {!showArchived && (
            <button
              onClick={() => openActionModalWith('person')}
              className="mt-4 px-4 py-2 rounded-lg bg-[#456B57] text-[#F5F4EC] text-xs font-medium inline-flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Person</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredPeople.map((person) => {
            const rollup = getPersonRollup(person.id);
            return (
              <div
                key={person.id}
                onClick={() => setSelectedPerson(person)}
                className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] hover:border-[#456B57]/40 cursor-pointer transition-all shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start gap-3">
                    {/* Avatar */}
                    <div className="w-12 h-12 rounded-full overflow-hidden border border-[#456B57]/30 bg-[#F5F4EC] dark:bg-[#211E27] flex items-center justify-center shrink-0 text-sm font-bold text-[#456B57] dark:text-[#A8BDA5]">
                      {person.profile_photo ? (
                        <img
                          src={person.profile_photo}
                          alt={person.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        person.name.substring(0, 2).toUpperCase()
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <h3 className="text-xs sm:text-sm font-semibold text-[#303B33] dark:text-[#F5F4EC] break-words">
                          {person.name}
                        </h3>
                        <ChevronRight className="w-4 h-4 text-[#303B33]/30 shrink-0" />
                      </div>

                      {/* Contact Channels */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-0.5">
                        {person.phone && (
                          <span className="flex items-center gap-1 break-words">
                            <Phone className="w-3 h-3 text-[#456B57] shrink-0" />
                            {person.phone}
                          </span>
                        )}
                        {person.email && (
                          <span className="flex items-center gap-1 break-words">
                            <Mail className="w-3 h-3 text-[#456B57] shrink-0" />
                            {person.email}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {person.notes && (
                    <p className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-2 line-clamp-1 italic">
                      "{person.notes}"
                    </p>
                  )}
                </div>

                {/* Balance Rollup Bar */}
                <div className="mt-3 pt-3 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
                      Owes You
                    </span>
                    <span className="font-mono font-bold text-[#456B57] dark:text-[#A8BDA5]">
                      ₱{rollup.owedToUser.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
                      You Owe
                    </span>
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                      ₱{rollup.userOwes.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Person Profile Full Detail Modal */}
      {selectedPerson && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-[#FCFBF7] dark:bg-[#302A37] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden border-2 border-[#456B57] bg-[#F5F4EC] dark:bg-[#211E27] flex items-center justify-center font-bold text-sm sm:text-base text-[#456B57] shrink-0">
                  {selectedPerson.profile_photo ? (
                    <img
                      src={selectedPerson.profile_photo}
                      alt={selectedPerson.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    selectedPerson.name.substring(0, 2).toUpperCase()
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm sm:text-base font-bold text-[#303B33] dark:text-[#F5F4EC] break-words">
                    {selectedPerson.name}
                  </h3>
                  <div className="text-[11px] sm:text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                    {selectedPerson.phone && <span>{selectedPerson.phone}</span>}
                    {selectedPerson.email && <span>· {selectedPerson.email}</span>}
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedPerson(null)}
                className="p-1 rounded-lg text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:bg-[#456B57]/10 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Person Dossier */}
            {(() => {
              const rollup = getPersonRollup(selectedPerson.id);
              return (
                <div className="p-5 space-y-4 overflow-y-auto text-xs">
                  {/* Financial Balance Summary */}
                  <div className="grid grid-cols-2 gap-3 p-3.5 bg-white dark:bg-[#211E27] rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10">
                    <div>
                      <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
                        They Owe You
                      </span>
                      <span className="text-lg font-bold font-mono text-[#456B57] dark:text-[#A8BDA5]">
                        ₱{rollup.owedToUser.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
                        You Owe Them
                      </span>
                      <span className="text-lg font-bold font-mono text-amber-700 dark:text-amber-400">
                        ₱{rollup.userOwes.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Possessions Lent / Borrowed */}
                  <div className="grid grid-cols-2 gap-3 p-3.5 bg-white dark:bg-[#211E27] rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10">
                    <div>
                      <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
                        Items They Borrowed
                      </span>
                      <span className="text-base font-bold font-mono text-purple-700 dark:text-purple-400">
                        {rollup.itemsTheyBorrowed} unit(s)
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
                        Items You Borrowed
                      </span>
                      <span className="text-base font-bold font-mono text-teal-700 dark:text-teal-400">
                        {rollup.itemsUserBorrowed} unit(s)
                      </span>
                    </div>
                  </div>

                  {/* Financial Transactions List */}
                  <div>
                    <h4 className="font-semibold text-xs text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-2">
                      Financial Obligations ({rollup.moneyRecords.length})
                    </h4>
                    {rollup.moneyRecords.length === 0 ? (
                      <p className="text-center py-3 text-[#303B33]/50 dark:text-[#F5F4EC]/50">
                        No financial transactions with this person.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {rollup.moneyRecords.map((m) => (
                          <div
                            key={m.id}
                            className="p-2.5 rounded-lg border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] flex items-center justify-between"
                          >
                            <div>
                              <p className="font-medium text-[#303B33] dark:text-[#F5F4EC]">
                                {m.description}
                              </p>
                              <span className="text-[10px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                                {m.type === 'owed_to_user' ? 'Receivable' : 'Payable'} · {m.transaction_date}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="font-mono font-bold text-xs text-[#303B33] dark:text-[#F5F4EC]">
                                ₱{m.remaining_balance.toLocaleString()}
                              </span>
                              <span className="text-[10px] text-[#303B33]/50 block">
                                {m.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Borrow & Lend History */}
                  <div>
                    <h4 className="font-semibold text-xs text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-2">
                      Borrowing & Lending ({rollup.borrowLendRecords.length})
                    </h4>
                    {rollup.borrowLendRecords.length === 0 ? (
                      <p className="text-center py-3 text-[#303B33]/50 dark:text-[#F5F4EC]/50">
                        No item handovers with this person.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {rollup.borrowLendRecords.map((b) => (
                          <div
                            key={b.id}
                            className="p-2.5 rounded-lg border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] flex items-center justify-between"
                          >
                            <div>
                              <p className="font-medium text-[#303B33] dark:text-[#F5F4EC]">
                                {b.item_name}
                              </p>
                              <span className="text-[10px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                                {b.type === 'lending' ? 'Lent to them' : 'Borrowed from them'} · {b.transaction_date}
                              </span>
                            </div>
                            <div className="text-right font-mono">
                              <span className="font-bold text-xs">
                                {b.remaining_quantity} left
                              </span>
                              <span className="text-[10px] text-[#303B33]/50 block">
                                of {b.quantity}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Actions & Archive */}
                  <div className="pt-3 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10 flex items-center justify-between">
                    <button
                      onClick={() => handleToggleArchive(selectedPerson)}
                      className="px-3 py-1.5 rounded-lg border border-amber-600/30 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 text-xs font-medium flex items-center gap-1.5"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>{selectedPerson.is_archived ? 'Restore Contact' : 'Archive Contact'}</span>
                    </button>

                    <button
                      onClick={() => {
                        setPersonToEdit(selectedPerson);
                        setIsEditModalOpen(true);
                      }}
                      className="px-4 py-1.5 rounded-lg bg-[#456B57] text-[#F5F4EC] text-xs font-medium"
                    >
                      Edit Contact Details
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && (
        <PersonFormModal
          isOpen={true}
          onClose={() => {
            setIsEditModalOpen(false);
            setPersonToEdit(null);
            if (selectedPerson) {
              setSelectedPerson(db.getPersonById(selectedPerson.id) || null);
            }
          }}
          editPerson={personToEdit}
        />
      )}
    </div>
  );
};
