import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { db } from '../../db/database';
import { DocumentRecord, DocumentCategory } from '../../types/database';
import {
  FileText,
  Plus,
  Search,
  Download,
  Trash2,
  ExternalLink,
  Eye,
  X,
  FileCheck,
  Tag,
  Paperclip
} from 'lucide-react';
import { DocumentUploadModal } from './DocumentUploadModal';

export const DocumentsView: React.FC = () => {
  const { openActionModalWith, showToast, triggerRefresh } = useApp();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [previewDoc, setPreviewDoc] = useState<DocumentRecord | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const documents = db.getDocuments();

  const filteredDocs = documents.filter((doc) => {
    if (selectedCategory !== 'all' && doc.category !== selectedCategory) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const matchTitle = doc.title.toLowerCase().includes(q);
      const matchCat = doc.category.toLowerCase().includes(q);
      const matchNotes = doc.notes && doc.notes.toLowerCase().includes(q);
      if (!matchTitle && !matchCat && !matchNotes) return false;
    }
    return true;
  });

  const categories: DocumentCategory[] = [
    'Receipt',
    'Payment Screenshot',
    'Agreement',
    'Purchase Document',
    'Delivery Record',
    'Item Photo',
    'Other'
  ];

  const handleDelete = (doc: DocumentRecord) => {
    if (confirm(`Delete document "${doc.title}" from local storage?`)) {
      db.deleteDocument(doc.id);
      showToast(`Deleted "${doc.title}"`, 'info');
      if (previewDoc?.id === doc.id) {
        setPreviewDoc(null);
      }
      triggerRefresh();
    }
  };

  const handleDownload = (doc: DocumentRecord) => {
    const a = document.createElement('a');
    a.href = doc.file_data;
    a.download = `${doc.title}.${doc.file_type.includes('pdf') ? 'pdf' : 'png'}`;
    a.click();
  };

  return (
    <div className="space-y-4 pb-16">
      {/* Top Banner */}
      <div>
        <h2 className="text-lg font-bold text-[#303B33] dark:text-[#F5F4EC]">
          Documents & Evidence
        </h2>
        <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60">
          Receipts, payment screenshots, agreements, and warranties (100% Private Local Storage)
        </p>
      </div>

      {/* Filter and Search */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#456B57] text-[#F5F4EC]'
                : 'bg-white dark:bg-[#302A37] text-[#303B33]/70 dark:text-[#F5F4EC]/70 border border-[#303B33]/10 dark:border-[#F5F4EC]/10'
            }`}
          >
            All Documents ({documents.length})
          </button>
          {categories.map((cat) => {
            const count = documents.filter((d) => d.category === cat).length;
            if (count === 0 && selectedCategory !== cat) return null;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#456B57] text-[#F5F4EC]'
                    : 'bg-white dark:bg-[#302A37] text-[#303B33]/70 dark:text-[#F5F4EC]/70 border border-[#303B33]/10 dark:border-[#F5F4EC]/10'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#303B33]/40 dark:text-[#F5F4EC]/40" />
          <input
            type="text"
            placeholder="Search documents by title, category, notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#303B33]/15 dark:border-[#F5F4EC]/15 bg-white dark:bg-[#302A37] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
          />
        </div>
      </div>

      {/* Document Grid */}
      {filteredDocs.length === 0 ? (
        <div className="py-12 text-center rounded-2xl border border-dashed border-[#303B33]/20 dark:border-[#F5F4EC]/20 p-6 bg-white/40 dark:bg-[#302A37]/40">
          <FileText className="w-8 h-8 text-[#456B57]/40 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-[#303B33] dark:text-[#F5F4EC]">
            No documents stored
          </h3>
          <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-1 max-w-sm mx-auto">
            {search || selectedCategory !== 'all'
              ? 'Try adjusting your search query or category filters.'
              : 'Safeguard your receipts, agreements, and transaction proofs securely on this device.'}
          </p>
          <button
            onClick={() => setIsUploadOpen(true)}
            className="mt-4 px-4 py-2 rounded-lg bg-[#456B57] text-[#F5F4EC] text-xs font-medium inline-flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Attach First Document</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredDocs.map((doc) => {
            const isImage = doc.file_type.startsWith('image/');
            const isPdf = doc.file_type.includes('pdf');
            const person = doc.related_person_id ? db.getPersonById(doc.related_person_id) : undefined;
            const item = doc.related_item_id ? db.getItemById(doc.related_item_id) : undefined;
            const money = doc.related_money_id ? db.getMoneyRecordById(doc.related_money_id) : undefined;

            return (
              <div
                key={doc.id}
                className="rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] overflow-hidden flex flex-col justify-between shadow-2xs"
              >
                {/* Preview Thumbnail header */}
                <div
                  onClick={() => setPreviewDoc(doc)}
                  className="h-32 bg-[#F5F4EC] dark:bg-[#211E27] relative overflow-hidden flex items-center justify-center cursor-pointer group"
                >
                  {isImage ? (
                    <img
                      src={doc.file_data}
                      alt={doc.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  ) : isPdf ? (
                    <div className="flex flex-col items-center justify-center text-rose-600">
                      <FileText className="w-10 h-10 mb-1" />
                      <span className="text-[10px] font-mono font-semibold">PDF Document</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-[#456B57]">
                      <FileCheck className="w-10 h-10 mb-1" />
                      <span className="text-[10px] font-mono">Evidence File</span>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs gap-1.5 font-medium">
                    <Eye className="w-4 h-4" />
                    <span>Click to Preview</span>
                  </div>
                </div>

                {/* Details */}
                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Unboxed Metadata */}
                    <div className="flex items-center gap-1.5 text-[10px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 mb-0.5">
                      <span className="font-semibold text-[#456B57] dark:text-[#A8BDA5]">
                        {doc.category}
                      </span>
                      <span>·</span>
                      <span className="font-mono">{(doc.file_size_bytes / 1024).toFixed(0)} KB</span>
                    </div>

                    <h3 className="text-xs font-semibold text-[#303B33] dark:text-[#F5F4EC] break-words leading-snug line-clamp-2">
                      {doc.title}
                    </h3>

                    {/* Linked Associations */}
                    {(person || item || money) && (
                      <div className="mt-1 flex flex-wrap gap-1 text-[10px] text-[#303B33]/70 dark:text-[#F5F4EC]/70">
                        {person && <span>Linked: {person.name}</span>}
                        {item && <span>· {item.name}</span>}
                        {money && <span>· {money.description}</span>}
                      </div>
                    )}

                    {doc.notes && (
                      <p className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-1 line-clamp-2 italic">
                        "{doc.notes}"
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="pt-2.5 mt-2 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10 flex items-center justify-between">
                    <span className="text-[10px] font-mono text-[#303B33]/40 dark:text-[#F5F4EC]/40">
                      {new Date(doc.created_at).toLocaleDateString()}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleDownload(doc)}
                        className="p-1 rounded text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:bg-[#456B57]/10"
                        title="Export File"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(doc)}
                        className="p-1 rounded text-rose-600/70 hover:bg-rose-500/10"
                        title="Delete Document"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FCFBF7] dark:bg-[#302A37] rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-sm font-semibold text-[#303B33] dark:text-[#F5F4EC]">
                  {previewDoc.title}
                </h3>
                <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                  {previewDoc.category} · {(previewDoc.file_size_bytes / 1024).toFixed(1)} KB
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownload(previewDoc)}
                  className="px-3 py-1.5 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export</span>
                </button>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 rounded-lg text-[#303B33]/60 hover:bg-[#456B57]/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-black/5 dark:bg-black/20">
              {previewDoc.file_type.startsWith('image/') ? (
                <img
                  src={previewDoc.file_data}
                  alt={previewDoc.title}
                  className="max-h-[65vh] max-w-full object-contain rounded-lg shadow-sm"
                />
              ) : previewDoc.file_type.includes('pdf') ? (
                <iframe
                  src={previewDoc.file_data}
                  title={previewDoc.title}
                  className="w-full h-[65vh] rounded-lg border border-[#303B33]/10"
                />
              ) : (
                <div className="text-center p-8 text-xs text-[#303B33]/60">
                  File preview not directly embeddable. Click Export to view externally.
                </div>
              )}
            </div>

            {previewDoc.notes && (
              <div className="p-3 bg-white dark:bg-[#211E27] border-t border-[#303B33]/10 text-xs text-[#303B33] dark:text-[#F5F4EC]">
                <span className="font-semibold block mb-0.5">Notes:</span>
                {previewDoc.notes}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {isUploadOpen && (
        <DocumentUploadModal
          isOpen={true}
          onClose={() => setIsUploadOpen(false)}
        />
      )}
    </div>
  );
};
