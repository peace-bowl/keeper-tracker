import React, { useState, useEffect, useRef } from 'react';
import { X, Copy, Check, RefreshCw, AlertTriangle } from 'lucide-react';
import { generateRoomCode } from '../utils/useFirebaseSync';
import { FIREBASE_CONFIGURED } from '../firebase';

export default function SyncModal({ isOpen, onClose, roomCode, onSetRoomCode, syncStatus }) {
  const [joinInput, setJoinInput] = useState(roomCode || '');
  const [copied, setCopied] = useState(false);
  const modalRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    setJoinInput(roomCode || '');
  }, [roomCode, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    previousFocusRef.current = document.activeElement;
    const modalEl = modalRef.current;
    const focusableSelector =
      'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

    if (modalEl) {
      const focusable = modalEl.querySelectorAll(focusableSelector);
      if (focusable.length > 0) focusable[0].focus();
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cleanedInput = joinInput.toUpperCase().trim();
  const isSameRoomSynced =
    cleanedInput.length === 6 && cleanedInput === roomCode && syncStatus === 'synced';

  const handleCopy = () => {
    navigator.clipboard?.writeText(roomCode || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (cleanedInput.length === 6) {
      onSetRoomCode(cleanedInput);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-xl overflow-hidden shadow-2xl"
      >
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h2 id="sync-modal-title" className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
            Live room sync
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sync modal"
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {!FIREBASE_CONFIGURED && (
            <div className="p-3 rounded-lg bg-[var(--status-warn)]/10 border border-[var(--status-warn)]/40 text-[13px] text-[var(--text-primary)] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-[var(--status-warn)] shrink-0 mt-0.5" />
              <span>
                Cloud sync is not configured for this build. Local auto-save is active on this device.
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-[13px] text-[var(--text-muted)]">Current room code</div>
            <div className="flex items-center gap-2">
              <div className="flex-1 min-h-[42px] px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[18px] font-semibold tracking-widest tabular text-[var(--text-primary)] flex items-center justify-between">
                <span>{roomCode}</span>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="Copy room code"
                  className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-[var(--status-ok)]" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <button
                type="button"
                onClick={() => onSetRoomCode(generateRoomCode())}
                aria-label="Generate new room code"
                title="Generate new room code"
                className="min-w-[42px] min-h-[42px] rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] inline-flex items-center justify-center cursor-pointer transition-surface"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <form onSubmit={handleJoin} className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
            <label htmlFor="sync-room-input" className="block text-[13px] text-[var(--text-muted)]">
              Connect to another room
            </label>
            <div className="flex items-center gap-2">
              <input
                id="sync-room-input"
                type="text"
                maxLength={6}
                value={joinInput}
                onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                className="w-32 min-h-[40px] px-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-center tabular tracking-widest uppercase text-[14px] text-[var(--text-primary)] outline-none"
              />
              <button
                type="submit"
                disabled={cleanedInput.length !== 6 || isSameRoomSynced}
                className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer disabled:opacity-40 disabled:pointer-events-none transition-surface"
              >
                {isSameRoomSynced ? 'Connected' : 'Connect to room'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
