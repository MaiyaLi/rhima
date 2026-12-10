import React, { useState } from 'react';
import { db } from '../../db/database';
import { useApp } from '../../context/AppContext';
import { X, ArrowUpRight, Plus, Camera, ChevronDown } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  preselectedItemId?: string;
}

export const LendFormModal: React.FC<Props> = ({ isOpen, onClose, preselectedItemId }) => {
  const { showToast, triggerRefresh } = useApp();

  const [itemId, setItemId] = useState<string>(preselectedItemId || '');
  const [personId, setPersonId] = useState<string>('');
  const [newPersonName, setNewPersonName] = useState('');
  const [showAddPerson, setShowAddPerson] = useState(false);
  const [quantity, setQuantity] = useState<number>(1);
  const [transactionDate, setTransactionDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [dueDate, setDueDate] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<string | undefined>();
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  // Available items that have at least 1 unit available
  const availableItems = db.getItems().filter((i) => !i.is_archived && i.quantity_available > 0);
  const selectedItem = db.getItemById(itemId);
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
    if (!itemId) {
      showToast('Please select an item from your inventory to lend', 'error');
      return;
    }
    if (!selectedItem) {
      showToast('Selected item was not found', 'error');
      return;
    }
    if (quantity <= 0) {
      showToast('Quantity must be at least 1', 'error');
      return;
    }
    if (quantity > selectedItem.quantity_available) {
      showToast(
        `Cannot lend ${quantity} units. Only ${selectedItem.quantity_available} units currently available.`,
        'error'
      );
      return;
    }

    try {
      let resolvedPersonId = personId;
      if (showAddPerson && newPersonName.trim()) {
        const newP = db.addPerson({ name: newPersonName.trim() });
        resolvedPersonId = newP.id;
      }

      if (!resolvedPersonId) {
        showToast('Please select or specify the person who is borrowing this item', 'error');
        return;
      }

      db.recordLending({
        itemId,
        personId: resolvedPersonId,
        quantity,
        transactionDate,
        dueDate: dueDate || undefined,
        notes: notes.trim() || undefined,
        photo
      });

      showToast(
        `Lent ${quantity} ${selectedItem.name} to ${
          db.getPersonById(resolvedPersonId)?.name || 'borrower'
        }`,
        'success'
      );
      triggerRefresh();
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Failed to record lending', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#FCFBF7] dark:bg-[#302A37] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10">
          <div className="flex items-center gap-2 min-w-0 pr-2">
            <ArrowUpRight className="w-5 h-5 text-[#456B57] dark:text-[#A8BDA5] shrink-0" />
            <h2 className="text-sm sm:text-base font-semibold text-[#303B33] dark:text-[#F5F4EC] truncate">
              Lend Item to Someone
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:bg-[#456B57]/10 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5 sm:space-y-4 overflow-y-auto">
          {/* Select Inventory Item */}
          <div>
            <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
              Select Owned Item to Lend *
            </label>
            {availableItems.length === 0 ? (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                No items with available quantities found in your inventory.
              </p>
            ) : (
              <select
                value={itemId}
                onChange={(e) => {
                  setItemId(e.target.value);
                  setQuantity(1);
                }}
                required
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
              >
                <option value="">-- Choose item --</option>
                {availableItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.quantity_available} available / {item.quantity_owned} owned)
                  </option>
                ))}
              </select>
            )}
            {selectedItem && (
              <p className="text-[11px] text-[#456B57] dark:text-[#A8BDA5] mt-1 font-mono">
                Currently owned: {selectedItem.quantity_owned} | Available: {selectedItem.quantity_available} | Already Lent: {selectedItem.quantity_lent}
              </p>
            )}
          </div>

          {/* Select or Add Person */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80">
                Borrower (Who is borrowing this?) *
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
                placeholder="Borrower's Full Name..."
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
                <option value="">-- Choose borrower --</option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Quantity & Lending Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                Quantity to Lend *
              </label>
              <input
                type="number"
                min="1"
                max={selectedItem ? selectedItem.quantity_available : 999}
                required
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-3 py-2 text-sm font-semibold font-mono rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                Lending Date *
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
                <span className="hidden sm:inline font-normal opacity-80"> (Return date, notes, handover photo)</span>
              </span>
              <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${showMoreDetails ? 'rotate-180' : ''}`} />
            </button>

            {showMoreDetails && (
              <div className="mt-3 space-y-3.5 pt-3 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10">
                {/* Expected Return Date */}
                <div>
                  <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                    Expected Return Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                  />
                </div>

                {/* Notes & Conditions */}
                <div>
                  <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                    Terms & Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Borrowed for midterms exam, handle with care..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                  />
                </div>

                {/* Handover photo */}
                <div>
                  <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                    Handover Condition Photo (Optional)
                  </label>
                  <div className="flex items-center gap-3">
                    {photo ? (
                      <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-[#303B33]/20 shrink-0">
                        <img src={photo} alt="Handover" className="w-full h-full object-cover" />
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
                      Snap a photo of the item condition at handover.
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
              disabled={!itemId || availableItems.length === 0}
              className="px-5 py-2 rounded-lg bg-[#456B57] hover:bg-[#385746] text-[#F5F4EC] text-xs font-medium shadow-sm active:scale-95 disabled:opacity-50 transition-all"
            >
              Record Lending
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
