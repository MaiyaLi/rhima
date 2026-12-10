import React, { useState } from 'react';
import { db } from '../../db/database';
import { useApp } from '../../context/AppContext';
import { Person } from '../../types/database';
import { X, Camera, User, ChevronDown } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editPerson?: Person | null;
}

export const PersonFormModal: React.FC<Props> = ({ isOpen, onClose, editPerson }) => {
  const { showToast, triggerRefresh } = useApp();

  const [name, setName] = useState(editPerson?.name || '');
  const [phone, setPhone] = useState(editPerson?.phone || '');
  const [email, setEmail] = useState(editPerson?.email || '');
  const [notes, setNotes] = useState(editPerson?.notes || '');
  const [profilePhoto, setProfilePhoto] = useState<string | undefined>(
    editPerson?.profile_photo
  );
  const [showMoreDetails, setShowMoreDetails] = useState(
    Boolean(editPerson && (editPerson.phone || editPerson.email || editPerson.notes || editPerson.profile_photo))
  );

  if (!isOpen) return null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setProfilePhoto(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Please enter person name', 'error');
      return;
    }

    try {
      if (editPerson) {
        db.updatePerson(editPerson.id, {
          name: name.trim(),
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
          notes: notes.trim() || undefined,
          profile_photo: profilePhoto
        });
        showToast(`Updated contact: ${name}`, 'success');
      } else {
        db.addPerson({
          name: name.trim(),
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
          notes: notes.trim() || undefined,
          profile_photo: profilePhoto
        });
        showToast(`Added contact: ${name}`, 'success');
      }

      triggerRefresh();
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Failed to save contact', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FCFBF7] dark:bg-[#302A37] border border-[#303B33]/15 dark:border-[#F5F4EC]/15 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-[#456B57] dark:text-[#A8BDA5]" />
            <h2 className="text-base font-semibold text-[#303B33] dark:text-[#F5F4EC]">
              {editPerson ? 'Edit Contact' : 'Add Person'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#303B33]/60 dark:text-[#F5F4EC]/60 hover:bg-[#456B57]/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Full Name */}
          <div>
            <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. John Martinez"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
            />
          </div>

          {/* Expandable Additional Details */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowMoreDetails(!showMoreDetails)}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border border-[#303B33]/15 dark:border-[#F5F4EC]/15 hover:bg-[#456B57]/5 text-xs font-medium text-[#456B57] dark:text-[#A8BDA5] transition-colors"
            >
              <span>{showMoreDetails ? '− Hide additional details' : '+ Additional details (Phone, email, notes, photo)'}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showMoreDetails ? 'rotate-180' : ''}`} />
            </button>

            {showMoreDetails && (
              <div className="mt-3 space-y-3.5 pt-3 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10">
                {/* Avatar / Photo */}
                <div className="flex items-center gap-4">
                  <div className="relative">
                    {profilePhoto ? (
                      <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-[#456B57]">
                        <img src={profilePhoto} alt={name} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setProfilePhoto(undefined)}
                          className="absolute top-0 right-0 bg-black/60 text-white rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <label className="w-14 h-14 rounded-full border-2 border-dashed border-[#303B33]/20 dark:border-[#F5F4EC]/20 flex flex-col items-center justify-center text-[#456B57] dark:text-[#A8BDA5] hover:bg-[#456B57]/5 cursor-pointer">
                        <Camera className="w-4 h-4 mb-0.5" />
                        <span className="text-[9px]">Photo</span>
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                      </label>
                    )}
                  </div>
                  <div className="flex-1 text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60">
                    Contact photo stored locally on your device only.
                  </div>
                </div>

                {/* Phone & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                      Phone Number (Optional)
                    </label>
                    <input
                      type="tel"
                      placeholder="+63 9XX XXX XXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      placeholder="name@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27] text-[#303B33] dark:text-[#F5F4EC] focus:outline-none focus:border-[#456B57]"
                    />
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                    Relationship / Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. University classmate, coworker, neighbor, etc."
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
              className="px-5 py-2 rounded-lg bg-[#456B57] hover:bg-[#385746] text-[#F5F4EC] text-xs font-medium shadow-sm active:scale-95 transition-all"
            >
              {editPerson ? 'Save Changes' : 'Add Person'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
