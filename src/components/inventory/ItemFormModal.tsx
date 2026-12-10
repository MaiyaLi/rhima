import React, { useState } from 'react';
import { db } from '../../db/database';
import { useApp } from '../../context/AppContext';
import { Item, ItemCondition } from '../../types/database';
import { X, Camera, Plus, ChevronDown } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editItem?: Item | null;
}

export const ItemFormModal: React.FC<Props> = ({ isOpen, onClose, editItem }) => {
  const { showToast, triggerRefresh } = useApp();

  const [name, setName] = useState(editItem?.name || '');
  const [category, setCategory] = useState(editItem?.category || 'Electronics');
  const [newCategory, setNewCategory] = useState('');
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [quantity, setQuantity] = useState(editItem ? editItem.quantity_owned : 1);
  const [purchasePrice, setPurchasePrice] = useState<string>(
    editItem?.purchase_price !== undefined ? String(editItem.purchase_price) : ''
  );
  const [purchaseDate, setPurchaseDate] = useState(editItem?.purchase_date || '');
  const [location, setLocation] = useState(editItem?.location || 'Bedroom Desk');
  const [newLocation, setNewLocation] = useState('');
  const [showAddLocation, setShowAddLocation] = useState(false);
  const [condition, setCondition] = useState<ItemCondition>(editItem?.condition || 'Good');
  const [notes, setNotes] = useState(editItem?.notes || '');
  const [photo, setPhoto] = useState<string | undefined>(editItem?.photo);

  const [showMoreDetails, setShowMoreDetails] = useState<boolean>(
    Boolean(editItem && (editItem.photo || editItem.notes || editItem.purchase_price || editItem.purchase_date))
  );

  const categories = db.getCategories();
  const locations = db.getLocations();

  if (!isOpen) return null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast('Image size should be under 2MB for private local storage', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setPhoto(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Please enter an item name', 'error');
      return;
    }

    try {
      if (editItem) {
        db.updateItem(editItem.id, {
          name: name.trim(),
          category,
          location,
          condition,
          notes: notes.trim() || undefined,
          photo,
          purchase_price: purchasePrice ? parseFloat(purchasePrice) : undefined,
          purchase_date: purchaseDate || undefined
        });
        showToast(`Updated ${name}`, 'success');
      } else {
        db.addItem({
          name: name.trim(),
          category,
          quantity_owned: Math.max(1, Number(quantity) || 1),
          location,
          condition,
          notes: notes.trim() || undefined,
          photo,
          purchase_price: purchasePrice ? parseFloat(purchasePrice) : undefined,
          purchase_date: purchaseDate || undefined
        });
        showToast(`Added ${name} to inventory`, 'success');
      }
      triggerRefresh();
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Failed to save item', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#FCFBF7] dark:bg-[#302A37] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10 shrink-0">
          <h2 className="text-sm sm:text-base font-semibold text-[#303B33] dark:text-[#F5F4EC] truncate pr-2">
            {editItem ? 'Edit Inventory Item' : 'Add Item to Inventory'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:bg-[#456B57]/10 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form */}
        <form onSubmit={handleSave} className="p-4 sm:p-5 space-y-3.5 sm:space-y-4 overflow-y-auto">
          {/* Item Name */}
          <div>
            <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
              Item Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Casio Scientific Calculator FX-991EX"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
            />
          </div>

          {/* Category & Quantity Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80">
                  Category *
                </label>
                <button
                  type="button"
                  onClick={() => setShowAddCategory(!showAddCategory)}
                  className="text-[11px] text-[#456B57] dark:text-[#A8BDA5] hover:underline flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" /> Custom
                </button>
              </div>

              {showAddCategory ? (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="New category..."
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newCategory.trim()) {
                        db.addCategory(newCategory.trim());
                        setCategory(newCategory.trim());
                        setNewCategory('');
                        setShowAddCategory(false);
                      }
                    }}
                    className="px-2 py-1 bg-[#456B57] text-[#F5F4EC] rounded-lg text-xs"
                  >
                    Add
                  </button>
                </div>
              ) : (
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
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                {editItem ? 'Owned Quantity' : 'Quantity Owned *'}
              </label>
              <input
                type="number"
                min="0"
                disabled={Boolean(editItem)}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] disabled:opacity-60 text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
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
                <span className="hidden sm:inline font-normal opacity-80"> (Location, condition, price, photo)</span>
              </span>
              <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${showMoreDetails ? 'rotate-180' : ''}`} />
            </button>

            {showMoreDetails && (
              <div className="mt-3 space-y-3.5 pt-3 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10">
                {/* Photo */}
                <div>
                  <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                    Item Photo (Private Local Storage)
                  </label>
                  <div className="flex items-center gap-3">
                    {photo ? (
                      <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#303B33]/20 shrink-0">
                        <img src={photo} alt="Item Preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setPhoto(undefined)}
                          className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full p-0.5 hover:bg-red-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <label className="w-16 h-16 rounded-lg border-2 border-dashed border-[#303B33]/20 dark:border-[#F5F4EC]/20 flex flex-col items-center justify-center text-[#456B57] dark:text-[#A8BDA5] hover:bg-[#456B57]/5 cursor-pointer shrink-0">
                        <Camera className="w-5 h-5 mb-0.5" />
                        <span className="text-[9px] font-medium">Add Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                    )}
                    <div className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60 leading-relaxed">
                      Photos are stored locally on your device only.
                    </div>
                  </div>
                </div>

                {/* Condition & Location Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                      Condition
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
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80">
                        Location
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowAddLocation(!showAddLocation)}
                        className="text-[11px] text-[#456B57] dark:text-[#A8BDA5] hover:underline flex items-center gap-0.5"
                      >
                        <Plus className="w-3 h-3" /> Custom
                      </button>
                    </div>

                    {showAddLocation ? (
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          placeholder="New location..."
                          value={newLocation}
                          onChange={(e) => setNewLocation(e.target.value)}
                          className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (newLocation.trim()) {
                              db.addLocation(newLocation.trim());
                              setLocation(newLocation.trim());
                              setNewLocation('');
                              setShowAddLocation(false);
                            }
                          }}
                          className="px-2 py-1 bg-[#456B57] text-[#F5F4EC] rounded-lg text-xs"
                        >
                          Add
                        </button>
                      </div>
                    ) : (
                      <select
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                      >
                        {locations.map((loc) => (
                          <option key={loc} value={loc}>
                            {loc}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {/* Optional Purchase Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                      Purchase Price (₱ Optional)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={purchasePrice}
                      onChange={(e) => setPurchasePrice(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                      Purchase Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={purchaseDate}
                      onChange={(e) => setPurchaseDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                    />
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                    Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Any details, serial numbers, accessories, or remarks..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Buttons */}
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
              {editItem ? 'Save Changes' : 'Add Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
