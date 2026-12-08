import React, { useRef, useState, useEffect } from 'react';
import {
  Download,
  Upload,
  RefreshCw,
  Moon,
  Sun,
  Clock,
  PanelLeftOpen,
  PanelLeftClose,
  PanelRightOpen,
  PanelRightClose,
  LogOut,
  Menu,
  X,
  AlertTriangle,
  Check,
} from 'lucide-react';
import { GAME_SYSTEMS } from '../data/gameSystems';
import SyncIndicator from './SyncIndicator';
import WorldEmblem from './WorldEmblem';
import { WORLD_META } from '../data/worldMeta';

export default function Header({
  gameSystem = 'coc',
  campaignName = '',
  timeState,
  theme,
  onToggleTheme,
  isRosterOpen = true,
  onToggleRoster,
  onToggleSidebar,
  isSidebarOpen,
  onOpenTimeTab,
  onExportCampaign,
  onImportCampaign,
  onImportPdfInvestigator,
  onResetSampleData,
  onChangeRole,
  onChangeGameSystem,
  syncStatus = 'unconfigured',
  onOpenSync,
}) {
  const fileInputRef = useRef(null);
  const menuContainerRef = useRef(null);
  const menuButtonRef = useRef(null);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [headerError, setHeaderError] = useState(null);

  const currentDate = new Date(timeState.isoDate);
  const formattedDate = currentDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const formattedTime = currentDate.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
        setConfirmingReset(false);
        menuButtonRef.current?.focus();
      }
    };

    const handlePointerDown = (e) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target)) {
        setIsMenuOpen(false);
        setConfirmingReset(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isMenuOpen]);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setHeaderError(null);

    if (file.name.toLowerCase().endsWith('.pdf')) {
      try {
        const { parsePdfInvestigator } = await import('../utils/pdfParser');
        const investigator = await parsePdfInvestigator(file);
        onImportPdfInvestigator?.(investigator);
        setIsMenuOpen(false);
      } catch (err) {
        setHeaderError(err.message || 'Failed to parse PDF character sheet.');
      }
    } else {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target.result);
          onImportCampaign(parsed);
          setIsMenuOpen(false);
        } catch {
          setHeaderError('Invalid Campaign JSON or PDF file format.');
        }
      };
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  const handleConfirmReset = () => {
    onResetSampleData?.();
    setConfirmingReset(false);
    setIsMenuOpen(false);
  };

  const sysConfig = GAME_SYSTEMS[gameSystem] || GAME_SYSTEMS.coc;
  const worldMeta = WORLD_META[gameSystem] || WORLD_META.coc;

  return (
    <header className="sticky top-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur-sm">
      <div className="max-w-[1800px] mx-auto px-3 sm:px-5 h-[52px] flex items-center justify-between gap-3">
        {/* Left: Roster toggle + World Emblem + Brand + Campaign name */}
        <div className="flex items-center gap-2.5 min-w-0">
          {onToggleRoster && (
            <button
              type="button"
              onClick={onToggleRoster}
              aria-label={isRosterOpen ? 'Hide roster rail' : 'Show roster rail'}
              title={isRosterOpen ? 'Hide roster' : 'Show roster'}
              className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-[var(--radius-control)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-surface shrink-0"
            >
              {isRosterOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
          )}
          <WorldEmblem gameSystem={gameSystem} className="w-5 h-5 shrink-0" />
          <span className="font-editorial text-[19px] text-[var(--text-primary)] whitespace-nowrap">
            {worldMeta.deskTitle}
          </span>
          {campaignName && (
            <span className="hidden sm:inline-flex items-center gap-2 text-[13px] text-[var(--text-muted)] truncate min-w-0">
              <span aria-hidden="true">/</span>
              <span className="truncate">{campaignName}</span>
            </span>
          )}
        </div>

        {/* Center: Live in-game date/time */}
        <button
          type="button"
          onClick={() => onOpenTimeTab?.()}
          title="Open Time tracker"
          className="hidden md:inline-flex items-center gap-2 px-3 py-1 rounded-md text-[13px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] tabular cursor-pointer transition-surface shrink-0"
        >
          <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>{formattedDate}</span>
          <span className="text-[var(--text-primary)] font-medium">{formattedTime}</span>
        </button>

        {/* Right: Sync + Campaign Menu + Right dock toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <SyncIndicator syncStatus={syncStatus} onClick={onOpenSync} />

          <div ref={menuContainerRef} className="relative">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => {
                setIsMenuOpen((v) => !v);
                setConfirmingReset(false);
              }}
              aria-expanded={isMenuOpen}
              aria-haspopup="menu"
              aria-label="Campaign menu"
              className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[13px] font-medium text-[var(--text-primary)] cursor-pointer transition-surface"
            >
              {isMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              <span className="hidden sm:inline">Campaign</span>
            </button>

            {isMenuOpen && (
              <div
                role="menu"
                aria-label="Campaign options"
                className="absolute right-0 mt-2 w-72 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl p-2 z-50 space-y-1"
              >
                <div className="px-2.5 py-2 border-b border-[var(--border-subtle)] space-y-1.5">
                  <label
                    htmlFor="header-system-select"
                    className="block text-[13px] font-medium text-[var(--text-muted)]"
                  >
                    Ruleset
                  </label>
                  <select
                    id="header-system-select"
                    value={gameSystem}
                    onChange={(e) => {
                      onChangeGameSystem(e.target.value);
                      setIsMenuOpen(false);
                    }}
                    className="w-full min-h-[36px] px-2.5 py-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  >
                    <option value="coc">Call of Cthulhu 7e</option>
                    <option value="cyberpunk">Cyberpunk RED</option>
                    <option value="pf2e">Pathfinder 2e</option>
                  </select>
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={onToggleTheme}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-surface"
                >
                  <span className="flex items-center gap-2">
                    {theme === 'dark' ? <Sun className="w-4 h-4 text-[var(--accent)]" /> : <Moon className="w-4 h-4 text-[var(--accent)]" />}
                    <span>{theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}</span>
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onExportCampaign?.();
                    setIsMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-[13px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-surface"
                >
                  <Download className="w-4 h-4 text-[var(--text-muted)]" />
                  <span>Export campaign JSON</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-[13px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-surface"
                >
                  <Upload className="w-4 h-4 text-[var(--text-muted)]" />
                  <span>Import JSON or {sysConfig.terms.importPdf}</span>
                </button>

                <div className="pt-1 border-t border-[var(--border-subtle)]">
                  {!confirmingReset ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => setConfirmingReset(true)}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-[13px] text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10 cursor-pointer transition-surface"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Reset sample data</span>
                    </button>
                  ) : (
                    <div className="px-2.5 py-2 rounded-md bg-[var(--status-danger)]/10 border border-[var(--status-danger)]/30 space-y-2">
                      <p className="text-[13px] text-[var(--text-primary)]">
                        Replace current {sysConfig.name} roster with sample data?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleConfirmReset}
                          className="flex-1 min-h-[32px] px-2.5 py-1 rounded bg-[var(--status-danger)] text-white text-[13px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Confirm</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingReset(false)}
                          className="flex-1 min-h-[32px] px-2.5 py-1 rounded bg-[var(--bg-elevated)] text-[var(--text-primary)] text-[13px] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {onChangeRole && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onChangeRole();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-[13px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-surface border-t border-[var(--border-subtle)]"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Switch role</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label={isSidebarOpen ? 'Hide tools dock' : 'Show tools dock'}
              title={isSidebarOpen ? 'Hide tools dock' : 'Show tools dock'}
              className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-surface"
            >
              {isSidebarOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.pdf"
        onChange={handleFileChange}
        className="hidden"
      />

      {headerError && (
        <div
          role="alert"
          className="px-4 py-2 bg-[var(--status-danger)]/15 border-t border-[var(--status-danger)]/40 text-[13px] text-[var(--text-primary)] flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[var(--status-danger)] shrink-0" />
            <span>{headerError}</span>
          </span>
          <button
            type="button"
            onClick={() => setHeaderError(null)}
            aria-label="Dismiss error"
            className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      <div className="world-rule" aria-hidden="true" />
    </header>
  );
}
