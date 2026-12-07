import React from 'react';
import { Minus, Plus } from 'lucide-react';

export default function RetroNumberInput({
  value,
  onChange,
  min = 0,
  max = 99,
  step = 1,
  className = 'w-24',
  inputClassName = 'text-base font-bold',
  accentColor = 'ochre', // 'ochre' | 'orange' | 'teal'
  disabled = false,
  placeholder = '',
  ...props
}) {
  const numericVal = value === '' || value === null || value === undefined ? 0 : Number(value);

  const handleIncrement = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    const current = isNaN(numericVal) ? 0 : numericVal;
    const nextVal = Math.min(max, current + step);
    onChange(nextVal);
  };

  const handleDecrement = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    const current = isNaN(numericVal) ? 0 : numericVal;
    const nextVal = Math.max(min, current - step);
    onChange(nextVal);
  };

  const handleInputChange = (e) => {
    const raw = e.target.value;
    if (raw === '') {
      onChange('');
      return;
    }
    const parsed = parseInt(raw, 10);
    if (!isNaN(parsed)) {
      onChange(parsed);
    } else {
      onChange(raw);
    }
  };

  const focusBorderClasses = {
    ochre: 'focus-within:border-[#D99F26]',
    orange: 'focus-within:border-[#E65A2B]',
    teal: 'focus-within:border-[#4DB6A3]',
    cyber: 'focus-within:border-[#00e5ff]',
    gold: 'focus-within:border-[#c8a84b]'
  }[accentColor] || 'focus-within:border-[#D99F26]';

  const hoverBgClasses = {
    ochre: 'hover:bg-[#D99F26] hover:text-[#141816]',
    orange: 'hover:bg-[#E65A2B] hover:text-[#F4EFE3]',
    teal: 'hover:bg-[#4DB6A3] hover:text-[#141816]',
    cyber: 'hover:bg-[#00e5ff] hover:text-[#040710]',
    gold: 'hover:bg-[#c8a84b] hover:text-[#160f04]'
  }[accentColor] || 'hover:bg-[#D99F26] hover:text-[#141816]';

  return (
    <div
      className={`relative inline-flex items-stretch min-w-[4.75rem] rounded-sm border-2 dark:border-[#2D3732] border-[#1C201D] dark:bg-[#1C2320] bg-[#EFEAD8] transition-colors overflow-hidden ${focusBorderClasses} ${className}`}
    >
      <button
        type="button"
        tabIndex={-1}
        onClick={handleDecrement}
        disabled={disabled || (!isNaN(numericVal) && numericVal <= min)}
        aria-label="Decrease value"
        className={`min-w-[26px] sm:min-w-[22px] min-h-[34px] sm:min-h-[28px] px-1 flex items-center justify-center dark:text-[#A8B2AC] text-[#5A6861] dark:bg-[#141816] bg-[#FAF6EE] border-r dark:border-[#2D3732] border-[#1C201D] shrink-0 ${hoverBgClasses} active:scale-95 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#A8B2AC] transition-colors cursor-pointer`}
        title="Decrease"
      >
        <Minus className="w-3 h-3 stroke-[3]" />
      </button>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value ?? ''}
        onChange={handleInputChange}
        disabled={disabled}
        placeholder={placeholder}
        className={`w-full bg-transparent px-1 py-1 text-center font-typewriter dark:text-[#F4EFE3] text-[#161B18] outline-none min-w-[2rem] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${inputClassName}`}
        {...props}
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={handleIncrement}
        disabled={disabled || (!isNaN(numericVal) && numericVal >= max)}
        aria-label="Increase value"
        className={`min-w-[26px] sm:min-w-[22px] min-h-[34px] sm:min-h-[28px] px-1 flex items-center justify-center dark:text-[#A8B2AC] text-[#5A6861] dark:bg-[#141816] bg-[#FAF6EE] border-l dark:border-[#2D3732] border-[#1C201D] shrink-0 ${hoverBgClasses} active:scale-95 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#A8B2AC] transition-colors cursor-pointer`}
        title="Increase"
      >
        <Plus className="w-3 h-3 stroke-[3]" />
      </button>
    </div>
  );
}
