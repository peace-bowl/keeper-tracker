import React, { useEffect, useRef } from 'react';
import { Bell, X, Plus } from 'lucide-react';

export default function TimerAlertModal({ expiredTimers, onDismiss, onExtend }) {
  const modalRef = useRef(null);
  const dismissButtonRef = useRef(null);

  useEffect(() => {
    if (!expiredTimers || expiredTimers.length === 0) return undefined;
    const focusTimer = setTimeout(() => dismissButtonRef.current?.focus(), 0);
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onDismiss(expiredTimers[0].id);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [expiredTimers, onDismiss]);

  if (!expiredTimers || expiredTimers.length === 0) return null;

  const timer = expiredTimers[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="timer-alert-title"
    >
      <div
        ref={modalRef}
        className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--status-warn)] rounded-xl overflow-hidden shadow-2xl"
      >
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[var(--status-warn)]">
            <Bell className="w-4 h-4" />
            <h2 id="timer-alert-title" className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
              Timer expired
            </h2>
          </div>
          <button
            ref={dismissButtonRef}
            type="button"
            onClick={() => onDismiss(timer.id)}
            aria-label="Dismiss timer alert"
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-1">
            <div className="text-[16px] font-semibold text-[var(--text-primary)]">{timer.name}</div>
            <div className="text-[13px] text-[var(--text-muted)]">
              Target: {timer.target || 'Global Scene'}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onExtend(timer.id, 15)}
              className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[13px] font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-surface"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Extend 15m</span>
            </button>
            <button
              type="button"
              onClick={() => onDismiss(timer.id)}
              className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer transition-surface"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
