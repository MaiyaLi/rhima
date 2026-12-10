import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { db } from '../../db/database';
import { Item } from '../../types/database';
import {
  Boxes,
  Plus,
  Search,
  Filter,
  History,
  MapPin,
  Calendar,
  Tag,
  CheckCircle2
} from 'lucide-react';
import { RecordDetailModal } from '../common/RecordDetailModal';

export const InventoryView: React.FC = () => {
  const { openActionModalWith } = useApp();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCondition, setSelectedCondition] = useState<string>('all');
  const [detailItem, setDetailItem] = useState<Item | null>(null);

  const items = db.getItems();
  const categories = db.getCategories();

  // Summary Metrics
  const totalOwned = items.reduce((sum, i) => sum + i.quantity_owned, 0);
  const totalAvailable = items.reduce((sum, i) => sum + i.quantity_available, 0);
  const totalLent = items.reduce((sum, i) => sum + i.quantity_lent, 0);
  const totalValue = items.reduce((sum, i) => sum + (i.purchase_price ? i.purchase_price * i.quantity_owned : 0), 0);

  // Filtered Items
  const filtered = items.filter((item) => {
    if (item.is_archived) return false;
    if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
    if (selectedCondition !== 'all' && item.condition !== selectedCondition) return false;

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const matchName = item.name.toLowerCase().includes(q);
      const matchCat = item.category.toLowerCase().includes(q);
      const matchLoc = item.location && item.location.toLowerCase().includes(q);
      const matchNotes = item.notes && item.notes.toLowerCase().includes(q);
      if (!matchName && !matchCat && !matchLoc && !matchNotes) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4 pb-16">
      {/* Top Banner */}
      <div>
        <h2 className="text-lg font-bold text-[#303B33] dark:text-[#F5F4EC]">
          Personal Inventory
        </h2>
        <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60">
          Ownership, availability, storage locations, and movement logs
        </p>
      </div>

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
        <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
          <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
            Total Possessions Owned
          </span>
          <span className="text-base sm:text-xl font-bold font-mono text-[#303B33] dark:text-[#F5F4EC] tabular-nums mt-0.5 block break-words">
            {totalOwned} units
          </span>
        </div>

        <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
          <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
            Available on Hand
          </span>
          <span className="text-base sm:text-xl font-bold font-mono text-[#456B57] dark:text-[#A8BDA5] tabular-nums mt-0.5 block break-words">
            {totalAvailable} units
          </span>
        </div>

        <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
          <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
            Currently Lent to Others
          </span>
          <span className="text-base sm:text-xl font-bold font-mono text-purple-700 dark:text-purple-400 tabular-nums mt-0.5 block break-words">
            {totalLent} units
          </span>
        </div>

        <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
          <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">
            Recorded Inventory Value
          </span>
          <span className="text-base sm:text-xl font-bold font-mono text-[#303B33] dark:text-[#F5F4EC] tabular-nums mt-0.5 block break-words">
            ₱{totalValue.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#303B33]/40 dark:text-[#F5F4EC]/40" />
          <input
            type="text"
            placeholder="Search items by name, category, location, notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#303B33]/15 dark:border-[#F5F4EC]/15 bg-white dark:bg-[#302A37] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-2.5 py-2 text-xs rounded-xl border border-[#303B33]/15 dark:border-[#F5F4EC]/15 bg-white dark:bg-[#302A37] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none shrink-0"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={selectedCondition}
            onChange={(e) => setSelectedCondition(e.target.value)}
            className="px-2.5 py-2 text-xs rounded-xl border border-[#303B33]/15 dark:border-[#F5F4EC]/15 bg-white dark:bg-[#302A37] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none shrink-0"
          >
            <option value="all">All Conditions</option>
            <option value="New">New</option>
            <option value="Good">Good</option>
            <option value="Fair">Fair</option>
            <option value="Damaged">Damaged</option>
            <option value="Unusable">Unusable</option>
          </select>
        </div>
      </div>

      {/* Item List */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center rounded-2xl border border-dashed border-[#303B33]/20 dark:border-[#F5F4EC]/20 p-6 bg-white/40 dark:bg-[#302A37]/40">
          <Boxes className="w-8 h-8 text-[#456B57]/40 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-[#303B33] dark:text-[#F5F4EC]">
            No inventory items found
          </h3>
          <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-1 max-w-sm mx-auto">
            {search || selectedCategory !== 'all' || selectedCondition !== 'all'
              ? 'Try resetting your search query or filters to find items.'
              : 'Add your first personal possession to track ownership, availability, and condition.'}
          </p>
          <button
            onClick={() => openActionModalWith('item')}
            className="mt-4 px-4 py-2 rounded-lg bg-[#456B57] text-[#F5F4EC] text-xs font-medium inline-flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Item</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const movements = db.getItemMovements(item.id);
            const hasLent = item.quantity_lent > 0;

            return (
              <div
                key={item.id}
                onClick={() => setDetailItem(item)}
                className="rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] overflow-hidden transition-all shadow-2xs hover:border-[#456B57]/40 cursor-pointer"
              >
                {/* Main Item Row */}
                <div className="p-3.5 sm:p-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {/* Item Photo Thumbnail (if attached) */}
                      {item.photo && (
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg overflow-hidden border border-[#303B33]/10 dark:border-[#F5F4EC]/10 shrink-0">
                          <img
                            src={item.photo}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        {/* Zero-Pill Unboxed Metadata */}
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 mb-1">
                          <span className="font-semibold text-[#456B57] dark:text-[#A8BDA5]">
                            {item.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Condition: {item.condition}</span>
                          {item.location && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="flex items-center gap-0.5 break-words">
                                <MapPin className="w-3 h-3 text-[#303B33]/40 shrink-0" />
                                {item.location}
                              </span>
                            </>
                          )}
                        </div>

                        <h3 className="text-xs sm:text-sm font-semibold text-[#303B33] dark:text-[#F5F4EC] break-words leading-snug">
                          {item.name}
                        </h3>

                        {item.purchase_price && (
                          <div className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 font-mono mt-0.5">
                            Cost: ₱{item.purchase_price.toLocaleString()}{' '}
                            {item.purchase_date ? `· ${item.purchase_date}` : ''}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Quantity Counters (Owned, Available, Lent) */}
                    <div className="w-full sm:w-auto shrink-0 bg-[#F5F4EC] dark:bg-[#211E27] p-2 sm:p-2.5 rounded-lg border border-[#303B33]/10 dark:border-[#F5F4EC]/10">
                      <div className="flex items-center justify-around sm:justify-start gap-2.5 sm:gap-3 text-xs font-mono">
                        <div className="text-center sm:text-left">
                          <span className="text-[10px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">Owned</span>
                          <span className="font-bold text-sm text-[#303B33] dark:text-[#F5F4EC] tabular-nums">
                            {item.quantity_owned}
                          </span>
                        </div>
                        <div className="h-6 w-px bg-[#303B33]/15 dark:bg-[#F5F4EC]/15" />
                        <div className="text-center sm:text-left">
                          <span className="text-[10px] text-[#456B57] dark:text-[#A8BDA5] block">Available</span>
                          <span className="font-bold text-sm text-[#456B57] dark:text-[#A8BDA5] tabular-nums">
                            {item.quantity_available}
                          </span>
                        </div>
                        {hasLent && (
                          <>
                            <div className="h-6 w-px bg-[#303B33]/15 dark:bg-[#F5F4EC]/15" />
                            <div className="text-center sm:text-left">
                              <span className="text-[10px] text-purple-700 dark:text-purple-400 block">Lent</span>
                              <span className="font-bold text-sm text-purple-700 dark:text-purple-400 tabular-nums">
                                {item.quantity_lent}
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Clean Informative Footer */}
                  <div className="mt-3 pt-2.5 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10 flex items-center justify-between text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                    <span className="flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-[#456B57] dark:text-[#A8BDA5]" />
                      <span>{movements.length} audit movement{movements.length === 1 ? '' : 's'} recorded</span>
                    </span>
                    <span className="font-medium text-[#456B57] dark:text-[#A8BDA5]">
                      View details →
                    </span>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Unified Record Detail Modal */}
      {detailItem && (
        <RecordDetailModal
          target={{ type: 'item', data: detailItem }}
          onClose={() => setDetailItem(null)}
        />
      )}
    </div>
  );
};
