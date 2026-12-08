import React from 'react';

export default function MobileNav({ tabs, activePage, onChangePage }) {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 lg:hidden z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-sm"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-label="Mobile navigation"
    >
      <div className="flex items-stretch">
        {tabs.map((tab) => {
          const isActive = activePage === tab.id;
          const Icon = tab.icon;
          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => onChangePage(tab.id)}
              aria-label={tab.label}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 py-2 flex-1 min-h-[50px] cursor-pointer transition-surface select-none ${
                isActive
                  ? 'text-[var(--accent)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 inset-x-4 h-[2px] rounded-full bg-[var(--accent)]" />
              )}
              <Icon className="w-[18px] h-[18px]" />
              <span className="text-[11px] font-medium leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
