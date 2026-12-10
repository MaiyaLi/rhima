import React from 'react';
import rhimaSymbol from '../../assets/rhima_symbol.png';

export interface LogoProps {
  className?: string;
  iconOnly?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

export const Logo: React.FC<LogoProps> = ({ className = '', iconOnly = false, size = 'md' }) => {
  // Sizing tiers preserving official 770:545 (~1.41:1) proportions
  const symbolDimensions = {
    xs: 'w-6 h-4 sm:w-7 sm:h-5',
    sm: 'w-7 h-5 sm:w-8 sm:h-6',
    md: 'w-9 h-6 sm:w-10 sm:h-7',
    lg: 'w-14 h-10 sm:w-16 sm:h-11',
    xl: 'w-20 h-14 sm:w-24 sm:h-17'
  }[size];

  const textSizes = {
    xs: 'text-sm sm:text-base',
    sm: 'text-base sm:text-lg',
    md: 'text-lg sm:text-xl',
    lg: 'text-2xl sm:text-3xl',
    xl: 'text-3xl sm:text-4xl'
  }[size];

  return (
    <div className={`inline-flex items-center gap-2 sm:gap-2.5 shrink-0 select-none ${className}`}>
      {/* Official Graphical Logo Symbol */}
      <img
        src={rhimaSymbol}
        alt="Rhima logo"
        className={`${symbolDimensions} object-contain shrink-0`}
        loading="eager"
        decoding="async"
      />

      {/* 2. Separate, Editable Text Element (Application Text on the RIGHT) */}
      {!iconOnly && (
        <span
          className={`font-sans font-bold tracking-tight lowercase text-[#303B33] dark:text-[#F5F4EC] leading-none ${textSizes}`}
        >
          rhima
        </span>
      )}
    </div>
  );
};
