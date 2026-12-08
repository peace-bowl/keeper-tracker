import React from 'react';

export default function SegmentedControl({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  className = '',
  fullWidth = false,
}) {
  const handleKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = options[(idx + 1) % options.length];
      if (next) onChange(next.value);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = options[(idx - 1 + options.length) % options.length];
      if (prev) onChange(prev.value);
    }
  };

  const sizeClasses =
    size === 'sm'
      ? 'px-2.5 py-1.5 text-[13px] min-h-[32px]'
      : 'px-3 py-1.5 text-[13px] min-h-[36px]';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] max-w-full overflow-x-auto no-scrollbar ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {options.map((opt, idx) => {
        const isSelected = opt.value === value;
        const IconComp = !React.isValidElement(opt.icon) && opt.icon ? opt.icon : null;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isSelected}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`${sizeClasses} ${
              fullWidth ? 'flex-1 justify-center' : ''
            } inline-flex items-center gap-1.5 rounded-md font-medium whitespace-nowrap shrink-0 cursor-pointer transition-surface ${
              isSelected
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            {IconComp ? (
              <IconComp className="w-3.5 h-3.5 shrink-0" />
            ) : opt.icon ? (
              <span className="shrink-0">{opt.icon}</span>
            ) : null}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
