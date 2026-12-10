import React, { useState } from 'react';
import { db } from '../../db/database';
import { useApp } from '../../context/AppContext';
import { DocumentCategory } from '../../types/database';
import { X, Upload, Camera, FileCheck, ChevronDown } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  presetPersonId?: string;
  presetItemId?: string;
  presetMoneyId?: string;
  presetBorrowLendId?: string;
}

const CATEGORIES: DocumentCategory[] = [
  'Receipt',
  'Payment Screenshot',
  'Agreement',
  'Purchase Document',
  'Delivery Record',
  'Item Photo',
  'Other'
];

export const DocumentUploadModal: React.FC<Props> = ({
  isOpen,
  onClose,
  presetPersonId,
  presetItemId,
  presetMoneyId,
  presetBorrowLendId
}) => {
  const { showToast, triggerRefresh } = useApp();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('Receipt');
  const [fileData, setFileData] = useState<string>('');
  const [fileType, setFileType] = useState<string>('');
  const [fileSizeBytes, setFileSizeBytes] = useState<number>(0);
  const [fileName, setFileName] = useState<string>('');
  const [relatedPersonId, setRelatedPersonId] = useState(presetPersonId || '');
  const [relatedItemId, setRelatedItemId] = useState(presetItemId || '');
  const [relatedMoneyId, setRelatedMoneyId] = useState(presetMoneyId || '');
  const [notes, setNotes] = useState('');
  const [showMoreDetails, setShowMoreDetails] = useState(
    Boolean(presetPersonId || presetItemId || presetMoneyId || presetBorrowLendId)
  );

  const people = db.getPeople();
  const items = db.getItems();
  const moneyRecords = db.getMoneyRecords();

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('File size must be under 5MB for private local storage', 'error');
      return;
    }

    setFileName(file.name);
    setFileType(file.type || 'application/octet-stream');
    setFileSizeBytes(file.size);
    if (!title) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFileData(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Please enter a document title', 'error');
      return;
    }
    if (!fileData) {
      showToast('Please select or capture a file', 'error');
      return;
    }

    try {
      db.addDocument({
        title: title.trim(),
        category,
        file_type: fileType,
        file_data: fileData,
        file_size_bytes: fileSizeBytes,
        related_person_id: relatedPersonId || undefined,
        related_item_id: relatedItemId || undefined,
        related_money_id: relatedMoneyId || undefined,
        related_borrow_lend_id: presetBorrowLendId || undefined,
        notes: notes.trim() || undefined
      });

      showToast(`Document "${title}" saved to private storage`, 'success');
      triggerRefresh();
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Failed to save document', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#FCFBF7] dark:bg-[#302A37] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10">
          <div className="flex items-center gap-2 min-w-0 pr-2">
            <Upload className="w-5 h-5 text-[#456B57] dark:text-[#A8BDA5] shrink-0" />
            <h2 className="text-sm sm:text-base font-semibold text-[#303B33] dark:text-[#F5F4EC] truncate">
              Attach Private Document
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
          {/* File Picker / Camera Area */}
          <div>
            <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
              Select or Capture File *
            </label>
            <div className="p-3.5 sm:p-4 border-2 border-dashed border-[#303B33]/20 dark:border-[#F5F4EC]/20 rounded-xl bg-white dark:bg-[#211E27] text-center">
              {fileData ? (
                <div className="flex items-center justify-center gap-3">
                  <FileCheck className="w-8 h-8 text-[#456B57] dark:text-[#A8BDA5] shrink-0" />
                  <div className="text-left min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#303B33] dark:text-[#F5F4EC] truncate">
                      {fileName}
                    </p>
                    <p className="text-[10px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 font-mono">
                      {(fileSizeBytes / 1024).toFixed(1)} KB · {fileType}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFileData('');
                      setFileName('');
                    }}
                    className="p-1 text-rose-600 hover:bg-rose-50 rounded shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <label className="px-3 py-2 sm:py-1.5 rounded-lg bg-[#456B57] hover:bg-[#385746] text-[#F5F4EC] text-xs font-medium cursor-pointer flex items-center justify-center gap-1.5 shadow-xs">
                      <Camera className="w-4 h-4 shrink-0" />
                      <span>Take Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>

                    <label className="px-3 py-2 sm:py-1.5 rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 hover:bg-[#456B57]/10 text-xs font-medium cursor-pointer flex items-center justify-center gap-1.5">
                      <Upload className="w-4 h-4 shrink-0" />
                      <span>Choose File / PDF</span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                    Supports PNG, JPG, WebP, and PDF up to 5MB
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Title & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                Document Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Casio Receipt 2026"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Expandable Additional Details */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowMoreDetails(!showMoreDetails)}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border border-[#303B33]/15 dark:border-[#F5F4EC]/15 hover:bg-[#456B57]/5 text-xs font-medium text-[#456B57] dark:text-[#A8BDA5] transition-colors text-left"
            >
              <span className="truncate pr-2">
                {showMoreDetails ? '− Hide additional details' : '+ Additional details'}
                <span className="hidden sm:inline font-normal opacity-80"> (Link to contact/item/obligation)</span>
              </span>
              <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${showMoreDetails ? 'rotate-180' : ''}`} />
            </button>

            {showMoreDetails && (
              <div className="mt-3 space-y-3.5 pt-3 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10">
                {/* Linked Record Associations */}
                <div className="space-y-2">
                  <span className="text-[11px] font-semibold text-[#303B33]/70 dark:text-[#F5F4EC]/70 uppercase tracking-wider block">
                    Link To Specific Record (Optional)
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] text-[#303B33]/70 dark:text-[#F5F4EC]/70 mb-0.5">
                        Contact
                      </label>
                      <select
                        value={relatedPersonId}
                        onChange={(e) => setRelatedPersonId(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27]"
                      >
                        <option value="">-- None --</option>
                        {people.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#303B33]/70 dark:text-[#F5F4EC]/70 mb-0.5">
                        Inventory Item
                      </label>
                      <select
                        value={relatedItemId}
                        onChange={(e) => setRelatedItemId(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27]"
                      >
                        <option value="">-- None --</option>
                        {items.map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#303B33]/70 dark:text-[#F5F4EC]/70 mb-0.5">
                        Financial Record
                      </label>
                      <select
                        value={relatedMoneyId}
                        onChange={(e) => setRelatedMoneyId(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27]"
                      >
                        <option value="">-- None --</option>
                        {moneyRecords.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.description}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                    Description / Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Official receipt from store branch, warranty claim proof..."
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
              disabled={!fileData}
              className="px-5 py-2 rounded-lg bg-[#456B57] hover:bg-[#385746] text-[#F5F4EC] text-xs font-medium shadow-sm active:scale-95 disabled:opacity-50 transition-all"
            >
              Save Document
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
