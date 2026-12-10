import React, { useState } from 'react';
import { db } from '../../db/database';
import { useApp } from '../../context/AppContext';
import { ItemCondition } from '../../types/database';
import { X, ArrowDownRight, Plus, Camera, ChevronDown } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const BorrowFormModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const { showToast, triggerRefresh } = useApp();

  const [itemName, setItemName] = useState('');
  const [personId, setPersonId] = useState('');
  const [newPersonName, setNewPersonName] = useState('');
  const [showAddPerson, setShowAddPerson] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [dueDate, setDueDate] = useState('');
  const [condition, setCondition] = useState<ItemCondition>('Good');
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<string | undefined>();
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  const people = db.getPeople().filter((p) => !p.is_archived);

  if (!isOpen) return null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) {
      showToast('Please enter the name of the borrowed item', 'error');
      return;
    }

    try {
      let resolvedPersonId = personId;
      if (showAddPerson && newPersonName.trim()) {
        const newP = db.addPerson({ name: newPersonName.trim() });
        resolvedPersonId = newP.id;
      }

      if (!resolvedPersonId) {
        showToast('Please select or specify the item owner', 'error');
        return;
      }

      db.recordBorrowing({
        itemName: itemName.trim(),
        personId: resolvedPersonId,
        quantity: Math.max(1, Number(quantity) || 1),
        transactionDate,
        dueDate: dueDate || undefined,
        condition,
        notes: notes.trim() || undefined,
        photo
      });

      const ownerName = db.getPersonById(resolvedPersonId)?.name || 'owner';
      showToast(`Recorded borrowed item from ${ownerName}`, 'success');
      triggerRefresh();
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Failed to record borrowing', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#FCFBF7] dark:bg-[#302A37] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10">
          <div className="flex items-center gap-2 min-w-0 pr-2">
            <ArrowDownRight className="w-5 h-5 text-[#456B57] dark:text-[#A8BDA5] shrink-0" />
            <h2 className="text-sm sm:text-base font-semibold text-[#303B33] dark:text-[#F5F4EC] truncate">
              Borrow Item from Someone
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:bg-[#456B57]/10 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Note banner: Not counted as owned */}
        <div className="px-4 sm:px-5 py-2.5 bg-amber-500/10 border-b border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 break-words leading-snug">
          Borrowed items belong to the owner and are strictly excluded from your personal owned inventory.
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5 sm:space-y-4 overflow-y-auto">
          {/* Item Name */}
          <div>
            <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
              Item Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Sony A6400 Camera or Power Drill"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
            />
          </div>

          {/* Owner (Person) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80">
                Owner (Who owns this item?) *
              </label>
              <button
                type="button"
                onClick={() => setShowAddPerson(!showAddPerson)}
                className="text-[11px] text-[#456B57] dark:text-[#A8BDA5] hover:underline flex items-center gap-0.5"
              >
                <Plus className="w-3 h-3" /> New Person
              </button>
            </div>

            {showAddPerson ? (
              <input
                type="text"
                placeholder="Owner's Name..."
                value={newPersonName}
                onChange={(e) => setNewPersonName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC]"
              />
            ) : (
              <select
                value={personId}
                onChange={(e) => setPersonId(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
              >
                <option value="">-- Choose owner --</option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Quantity & Borrowing Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                Quantity Borrowed *
              </label>
              <input
                type="number"
                min="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-3 py-2 text-sm font-semibold font-mono rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                Borrowing Date *
              </label>
              <input
                type="date"
                required
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
              />
            </div>
          </div>

          {/* Expandable Additional Details Section */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowMoreDetails(!showMoreDetails)}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border border-[#303B33]/15 dark:border-[#F5F4EC]/15 hover:bg-[#456B57]/5 text-xs font-medium text-[#456B57] dark:text-[#A8BDA5] transition-colors text-left"
            >
              <span className="truncate pr-2">
                {showMoreDetails ? '− Hide additional details' : '+ Additional details'}
                <span className="hidden sm:inline font-normal opacity-80"> (Return date, condition, notes, photo)</span>
              </span>
              <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${showMoreDetails ? 'rotate-180' : ''}`} />
            </button>

            {showMoreDetails && (
              <div className="mt-3 space-y-3.5 pt-3 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10">
                {/* Condition & Return Due Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                      Condition at Handover
                    </label>
                    <select
                      value={condition}
                      onChange={(e) => setCondition(e.target.value as ItemCondition)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                    >
                      <option value="New">New</option>
                      <option value="Good">Good</option>
                      <option value="Fair">Fair</option>
                      <option value="Damaged">Damaged</option>
                      <option value="Unusable">Unusable</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                      Return Due Date (Optional)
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
                    Notes & Instructions (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Return with clean lenses, charger included..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                  />
                </div>

                {/* Handover photo */}
                <div>
                  <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                    Item Photo at Received (Optional)
                  </label>
                  <div className="flex items-center gap-3">
                    {photo ? (
                      <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-[#303B33]/20 shrink-0">
                        <img src={photo} alt="Borrowed item" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setPhoto(undefined)}
                          className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <label className="w-14 h-14 rounded-lg border-2 border-dashed border-[#303B33]/20 dark:border-[#F5F4EC]/20 flex flex-col items-center justify-center text-[#456B57] dark:text-[#A8BDA5] hover:bg-[#456B57]/5 cursor-pointer shrink-0">
                        <Camera className="w-4 h-4 mb-0.5" />
                        <span className="text-[9px]">Photo</span>
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                      </label>
                    )}
                    <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                      Keep a visual record of existing condition or accessories.
                    </span>
                  </div>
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
              Record Borrowing
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
