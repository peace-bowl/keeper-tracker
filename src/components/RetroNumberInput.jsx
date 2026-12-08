import React from 'react';
import { Minus, Plus } from 'lucide-react';

export default function RetroNumberInput({
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
  className = 'w-24',
  inputClassName = 'text-[15px] font-semibold',
  disabled = false,
  placeholder = '',
  ariaLabel,
  ...props
}) {
  const numericVal = value === '' || value === null || value === undefined ? 0 : Number(value);

  const handleIncrement = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    const current = isNaN(numericVal) ? 0 : numericVal;
    onChange(Math.min(max, current + step));
  };

  const handleDecrement = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    const current = isNaN(numericVal) ? 0 : numericVal;
    onChange(Math.max(min, current - step));
  };

  const handleInputChange = (e) => {
    const raw = e.target.value;
    if (raw === '') {
      onChange('');
      return;
    }
    const parsed = parseInt(raw, 10);
    onChange(isNaN(parsed) ? raw : parsed);
  };

  return (
    <div
      className={`relative inline-flex items-stretch min-w-[4.75rem] rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] focus-within:border-[var(--accent)] transition-surface overflow-hidden ${className}`}
    >
      <button
        type="button"
        tabIndex={-1}
        onClick={handleDecrement}
        disabled={disabled || (!isNaN(numericVal) && numericVal <= min)}
        aria-label={ariaLabel ? `Decrease ${ariaLabel}` : 'Decrease value'}
        className="min-w-[28px] sm:min-w-[24px] min-h-[36px] sm:min-h-[32px] px-1 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border-r border-[var(--border-subtle)] shrink-0 disabled:opacity-30 disabled:pointer-events-none transition-surface cursor-pointer"
      >
        <Minus className="w-3 h-3" />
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
        aria-label={ariaLabel}
        className={`w-full bg-transparent px-1 py-1 text-center tabular text-[var(--text-primary)] outline-none min-w-[2rem] ${inputClassName}`}
        {...props}
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={handleIncrement}
        disabled={disabled || (!isNaN(numericVal) && numericVal >= max)}
        aria-label={ariaLabel ? `Increase ${ariaLabel}` : 'Increase value'}
        className="min-w-[28px] sm:min-w-[24px] min-h-[36px] sm:min-h-[32px] px-1 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border-l border-[var(--border-subtle)] shrink-0 disabled:opacity-30 disabled:pointer-events-none transition-surface cursor-pointer"
      >
        <Plus className="w-3 h-3" />
      </button>
    </div>
  );
}
