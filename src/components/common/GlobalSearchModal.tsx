import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { db } from '../../db/database';
import { Search, X, Boxes, WalletCards, Users, FileText, ArrowRight } from 'lucide-react';

export const GlobalSearchModal: React.FC = () => {
  const { isGlobalSearchOpen, setIsGlobalSearchOpen, setActiveTab } = useApp();
  const [query, setQuery] = useState('');

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { items: [], money: [], people: [], documents: [] };

    const items = db.getItems().filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        (i.location && i.location.toLowerCase().includes(q)) ||
        (i.notes && i.notes.toLowerCase().includes(q))
    );

    const money = db.getMoneyRecords().filter(
      (m) =>
        m.description.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        String(m.original_amount).includes(q) ||
        String(m.remaining_balance).includes(q) ||
        (m.notes && m.notes.toLowerCase().includes(q))
    );

    const people = db.getPeople().filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.phone && p.phone.toLowerCase().includes(q)) ||
        (p.email && p.email.toLowerCase().includes(q)) ||
        (p.notes && p.notes.toLowerCase().includes(q))
    );

    const documents = db.getDocuments().filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        (d.notes && d.notes.toLowerCase().includes(q))
    );

    return { items, money, people, documents };
  }, [query]);

  if (!isGlobalSearchOpen) return null;

  const totalResults =
    searchResults.items.length +
    searchResults.money.length +
    searchResults.people.length +
    searchResults.documents.length;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-start justify-center p-4 pt-16 sm:pt-20">
      <div className="bg-[#FCFBF7] dark:bg-[#302A37] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
        {/* Search Input Bar */}
        <div className="p-3.5 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10 flex items-center gap-3">
          <Search className="w-5 h-5 text-[#456B57] dark:text-[#A8BDA5] shrink-0" />
          <input
            type="text"
            autoFocus
            placeholder="Search items, amounts, people, notes, receipts..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm text-[#303B33] dark:text-[#F5F4EC] placeholder-[#303B33]/40 dark:placeholder-[#F5F4EC]/40 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-md text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:bg-[#456B57]/10"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => setIsGlobalSearchOpen(false)}
            className="px-2 py-1 text-xs rounded-md text-[#303B33]/70 dark:text-[#F5F4EC]/70 hover:bg-[#456B57]/10"
          >
            Esc
          </button>
        </div>

        {/* Results Body */}
        <div className="overflow-y-auto p-4 space-y-4">
          {!query.trim() ? (
            <div className="py-8 text-center text-xs text-[#303B33]/50 dark:text-[#F5F4EC]/50">
              Type keywords above to search across inventory, money, people, and documents.
            </div>
          ) : totalResults === 0 ? (
            <div className="py-8 text-center text-xs text-[#303B33]/50 dark:text-[#F5F4EC]/50">
              No matching records found for "{query}".
            </div>
          ) : (
            <>
              {/* Items */}
              {searchResults.items.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#456B57] dark:text-[#A8BDA5] mb-2">
                    <Boxes className="w-3.5 h-3.5" />
                    <span>Inventory ({searchResults.items.length})</span>
                  </div>
                  <div className="space-y-1.5">
                    {searchResults.items.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => {
                          setActiveTab('inventory');
                          setIsGlobalSearchOpen(false);
                        }}
                        className="p-2.5 rounded-lg border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] hover:border-[#456B57]/40 cursor-pointer flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-medium text-[#303B33] dark:text-[#F5F4EC]">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                            {item.category} · {item.quantity_owned} owned ({item.quantity_available} avail)
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#303B33]/40" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Money */}
              {searchResults.money.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2">
                    <WalletCards className="w-3.5 h-3.5" />
                    <span>Financial Records ({searchResults.money.length})</span>
                  </div>
                  <div className="space-y-1.5">
                    {searchResults.money.map((m) => (
                      <div
                        key={m.id}
                        onClick={() => {
                          setActiveTab('money');
                          setIsGlobalSearchOpen(false);
                        }}
                        className="p-2.5 rounded-lg border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] hover:border-[#456B57]/40 cursor-pointer flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-medium text-[#303B33] dark:text-[#F5F4EC]">
                            {m.description}
                          </div>
                          <div className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                            {m.type === 'owed_to_user' ? 'Owed to you' : 'You owe'} · ₱{m.remaining_balance.toLocaleString()} left
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#303B33]/40" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* People */}
              {searchResults.people.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-400 mb-2">
                    <Users className="w-3.5 h-3.5" />
                    <span>People Directory ({searchResults.people.length})</span>
                  </div>
                  <div className="space-y-1.5">
                    {searchResults.people.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => {
                          setActiveTab('people');
                          setIsGlobalSearchOpen(false);
                        }}
                        className="p-2.5 rounded-lg border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] hover:border-[#456B57]/40 cursor-pointer flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-medium text-[#303B33] dark:text-[#F5F4EC]">
                            {p.name}
                          </div>
                          <div className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                            {p.phone || p.email || 'Contact'}
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#303B33]/40" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Documents */}
              {searchResults.documents.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400 mb-2">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Documents ({searchResults.documents.length})</span>
                  </div>
                  <div className="space-y-1.5">
                    {searchResults.documents.map((d) => (
                      <div
                        key={d.id}
                        onClick={() => {
                          setActiveTab('documents');
                          setIsGlobalSearchOpen(false);
                        }}
                        className="p-2.5 rounded-lg border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#211E27] hover:border-[#456B57]/40 cursor-pointer flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-medium text-[#303B33] dark:text-[#F5F4EC]">
                            {d.title}
                          </div>
                          <div className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                            {d.category} · {(d.file_size_bytes / 1024).toFixed(1)} KB
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#303B33]/40" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
