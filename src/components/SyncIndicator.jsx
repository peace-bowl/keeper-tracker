import React from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';

export default function SyncIndicator({ syncStatus = 'unconfigured', onClick }) {
  const statusMap = {
    synced: {
      label: 'Synced',
      icon: Wifi,
      color: 'text-[var(--status-ok)]',
    },
    saving: {
      label: 'Saving',
      icon: RefreshCw,
      color: 'text-[var(--status-warn)]',
    },
    connecting: {
      label: 'Connecting',
      icon: RefreshCw,
      color: 'text-[var(--text-muted)]',
    },
    error: {
      label: 'Sync error',
      icon: WifiOff,
      color: 'text-[var(--status-danger)]',
    },
    unconfigured: {
      label: 'Local',
      icon: WifiOff,
      color: 'text-[var(--text-muted)]',
    },
  };

  const info = statusMap[syncStatus] || statusMap.unconfigured;
  const Icon = info.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Sync status: ${info.label}. Open room sync settings`}
      className="min-h-[36px] px-2.5 py-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] inline-flex items-center gap-1.5 text-[13px] cursor-pointer transition-surface"
    >
      <Icon
        className={`w-3.5 h-3.5 ${info.color} ${
          syncStatus === 'saving' || syncStatus === 'connecting' ? 'animate-spin' : ''
        }`}
      />
      <span className="hidden sm:inline text-[var(--text-primary)]">{info.label}</span>
    </button>
  );
}
