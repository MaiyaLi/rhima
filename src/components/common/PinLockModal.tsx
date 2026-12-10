import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Logo } from './Logo';
import { Lock, Delete } from 'lucide-react';

export const PinLockModal: React.FC = () => {
  const { isLocked, unlockWithPin, settings } = useApp();
  const [pin, setPin] = useState('');

  if (!isLocked) return null;

  const handleDigit = (digit: string) => {
    if (pin.length < 6) {
      const next = pin + digit;
      setPin(next);
      if (next.length === (settings.pin_hash?.length || 4)) {
        setTimeout(() => {
          const success = unlockWithPin(next);
          if (!success) {
            setPin('');
          }
        }, 100);
      }
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
  };

  const expectedLength = settings.pin_hash?.length || 4;

  return (
    <div className="fixed inset-0 z-50 bg-[#F5F4EC] dark:bg-[#211E27] flex flex-col items-center justify-center p-6 select-none">
      <div className="w-full max-w-xs flex flex-col items-center text-center">
        <Logo size="lg" className="mb-6" />

        <div className="w-12 h-12 rounded-full bg-[#456B57]/10 dark:bg-[#456B57]/20 flex items-center justify-center text-[#456B57] dark:text-[#A8BDA5] mb-4">
          <Lock className="w-6 h-6" />
        </div>

        <h2 className="text-lg font-bold text-[#303B33] dark:text-[#F5F4EC]">
          Rhima is Locked
        </h2>
        <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-1 mb-6">
          Enter your security PIN to access your personal records
        </p>

        {/* PIN Dots */}
        <div className="flex items-center gap-3 mb-8">
          {Array.from({ length: expectedLength }).map((_, i) => (
            <div
              key={i}
              className={`w-3.5 h-3.5 rounded-full border transition-all ${
                i < pin.length
                  ? 'bg-[#456B57] border-[#456B57] scale-110'
                  : 'border-[#303B33]/30 dark:border-[#F5F4EC]/30 bg-transparent'
              }`}
            />
          ))}
        </div>

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-[260px]">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              onClick={() => handleDigit(d)}
              className="h-14 rounded-2xl bg-white dark:bg-[#302A37] border border-[#303B33]/10 dark:border-[#F5F4EC]/10 text-xl font-bold font-mono text-[#303B33] dark:text-[#F5F4EC] active:scale-95 hover:bg-[#456B57]/5 shadow-xs transition-transform flex items-center justify-center"
            >
              {d}
            </button>
          ))}
          <div />
          <button
            onClick={() => handleDigit('0')}
            className="h-14 rounded-2xl bg-white dark:bg-[#302A37] border border-[#303B33]/10 dark:border-[#F5F4EC]/10 text-xl font-bold font-mono text-[#303B33] dark:text-[#F5F4EC] active:scale-95 hover:bg-[#456B57]/5 shadow-xs transition-transform flex items-center justify-center"
          >
            0
          </button>
          <button
            onClick={handleBackspace}
            aria-label="Delete"
            className="h-14 rounded-2xl bg-white/60 dark:bg-[#302A37]/60 border border-[#303B33]/10 dark:border-[#F5F4EC]/10 text-xs font-semibold text-[#303B33]/70 dark:text-[#F5F4EC]/70 active:scale-95 hover:bg-rose-500/10 transition-transform flex items-center justify-center"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
