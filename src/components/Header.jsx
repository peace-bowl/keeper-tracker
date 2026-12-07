import React, { useRef, useState, useEffect } from 'react';
import {
  Download,
  Upload,
  RefreshCw,
  Moon,
  Sun,
  Clock,
  PanelRightOpen,
  PanelRightClose,
  LogOut,
  Zap,
  Menu,
  X,
  AlertTriangle,
  Check,
} from 'lucide-react';
import { getMoonPhaseDetails } from '../utils/cocRules';
import { parsePdfInvestigator } from '../utils/pdfParser';
import { GAME_SYSTEMS } from '../data/gameSystems';
import logoImg from '../assets/logo.png';
import SyncIndicator from './SyncIndicator';

export default function Header({
  gameSystem = 'coc',
  campaignName = '',
  timeState,
  theme,
  onToggleTheme,
  onToggleSidebar,
  isSidebarOpen,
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
  const moonInfo = getMoonPhaseDetails(currentDate);
  const sysConfig = GAME_SYSTEMS[gameSystem] || GAME_SYSTEMS.coc;

  // Close Campaign Menu on Escape or click outside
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
        const investigator = await parsePdfInvestigator(file);
        if (onImportPdfInvestigator) {
          onImportPdfInvestigator(investigator);
        }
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

  const focusRingClass =
    gameSystem === 'cyberpunk'
      ? 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff]'
      : gameSystem === 'pf2e'
      ? 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8a84b]'
      : 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E65A2B]';

  const menuItemClass = `w-full flex items-center justify-between gap-2 px-3 py-2.5 min-h-[44px] text-xs font-bold uppercase tracking-wider rounded-sm border transition-colors cursor-pointer ${focusRingClass} ${
    gameSystem === 'cyberpunk'
      ? 'font-cyber bg-[#0a111c] border-[#1a2e4a] text-[#c8d8e8] hover:border-[#00e5ff] hover:text-[#00e5ff]'
      : gameSystem === 'pf2e'
      ? 'font-chronicle dark:bg-[#1e1508] bg-[#faf3e4] dark:border-[#3d2e1a] border-[#c8a84b]/50 dark:text-[#e8d5b0] text-[#2a1f0f] hover:border-[#c8a84b]'
      : 'font-display dark:bg-[#252E2A] bg-[#FAF6EE] dark:border-[#2D3732] border-[#1C201D] dark:text-[#EBE6DB] text-[#1C201D] hover:border-[#E65A2B]'
  }`;

  return (
    <header
      className={`border-b-2 px-2.5 py-1.5 sm:px-4 sm:py-2.5 sticky top-0 z-30 transition-colors duration-200 ${
        gameSystem === 'cyberpunk'
          ? 'bg-[#040710] text-[#c8d8e8] border-[#00e5ff] shadow-[0_2px_20px_rgba(0,229,255,0.15)]'
          : gameSystem === 'pf2e'
          ? 'dark:bg-[#160f04] bg-[#f0e6d0] dark:text-[#e8d5b0] text-[#2a1f0f] border-[#c8a84b] shadow-[0_2px_16px_rgba(200,168,75,0.12)]'
          : 'dark:bg-[#1C2320] bg-[#EBE4D4] dark:border-[#090C0A] border-[#1C201D] dark:text-[#EBE6DB] text-[#1C201D] shadow-retro'
      }`}
    >
      <div className="flex items-center justify-between gap-2 sm:gap-3 min-w-0">
        {/* Title, Brand & Campaign Name */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <img
            src={logoImg}
            alt="TTRPG Desk Logo"
            className={`w-8 h-8 sm:w-10 sm:h-10 object-cover border-2 shrink-0 ${
              gameSystem === 'cyberpunk'
                ? 'rounded-none border-[#00e5ff] shadow-[0_0_8px_rgba(0,229,255,0.5)]'
                : gameSystem === 'pf2e'
                ? 'rounded-full border-[#c8a84b] shadow-[0_0_8px_rgba(200,168,75,0.4)]'
                : 'rounded-sm dark:border-[#090C0A] border-[#1C201D] shadow-retro-sm'
            }`}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              {gameSystem === 'cyberpunk' ? (
                <span className="cyber-badge animate-flicker hidden sm:inline-block shrink-0">{sysConfig.badge}</span>
              ) : gameSystem === 'pf2e' ? (
                <span className="pf2e-badge hidden sm:inline-block shrink-0">{sysConfig.badge}</span>
              ) : (
                <span
                  className="stamp-badge hidden sm:inline-block shrink-0"
                  style={{ borderColor: sysConfig.accentColor, color: sysConfig.accentColor }}
                >
                  {sysConfig.badge}
                </span>
              )}
              <h1
                className={`text-xs sm:text-sm font-extrabold tracking-wider uppercase truncate ${
                  gameSystem === 'cyberpunk'
                    ? 'font-cyber text-[#00e5ff]'
                    : gameSystem === 'pf2e'
                    ? 'font-chronicle text-[#c8a84b]'
                    : 'font-display'
                }`}
              >
                {sysConfig.name}{' '}
                <span
                  className={`text-[9px] sm:text-[10px] px-1 py-0.5 border ${
                    gameSystem === 'cyberpunk'
                      ? 'font-cyber bg-[#040710] border-[#00e5ff]/40 text-[#00e5ff]/80'
                      : gameSystem === 'pf2e'
                      ? 'font-chronicle bg-[#160f04] border-[#c8a84b]/40 text-[#c8a84b]/80 rounded-sm'
                      : 'font-typewriter bg-[#FAF6EE] dark:bg-[#141816] rounded-sm'
                  }`}
                  style={gameSystem === 'coc' ? { color: sysConfig.accentColor } : {}}
                >
                  DESK
                </span>
              </h1>
            </div>
            {campaignName && (
              <p
                className={`text-[10px] sm:text-xs truncate leading-tight ${
                  gameSystem === 'cyberpunk'
                    ? 'font-cyber text-[#94B4D1]'
                    : gameSystem === 'pf2e'
                    ? 'font-typewriter dark:text-[#C4A77D] text-[#7a6040]'
                    : 'font-typewriter dark:text-[#A8B2AC] text-[#5A6861]'
                }`}
                title={campaignName}
              >
                {campaignName}
              </p>
            )}
          </div>
        </div>

        {/* Center Quick Time & Moon Widget (Desktop xl+ only so <lg and 1440px stay clean) */}
        <div
          className={`hidden xl:flex items-center gap-3 px-3.5 py-1.5 border-2 text-xs shrink-0 ${
            gameSystem === 'cyberpunk'
              ? 'font-cyber bg-[#040710] border-[#1a2e4a] text-[#94B4D1] rounded-none'
              : gameSystem === 'pf2e'
              ? 'font-typewriter dark:bg-[#160f04] bg-[#f0e0c4] dark:border-[#3d2e1a] border-[#c8a84b]/40 dark:text-[#C4A77D] text-[#7a6040] rounded-sm'
              : 'font-typewriter dark:bg-[#141816] bg-[#FAF6EE] dark:border-[#2D3732] border-[#1C201D] rounded-sm shadow-retro-sm'
          }`}
        >
          <div
            className={`flex items-center gap-1.5 ${
              gameSystem === 'cyberpunk'
                ? 'text-[#00e5ff]'
                : gameSystem === 'pf2e'
                ? 'text-[#c8a84b]'
                : 'text-[#D99F26]'
            }`}
          >
            <Clock className="w-3.5 h-3.5 stroke-[2.5]" />
            <span className="font-bold tracking-wide">
              {currentDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
            </span>
          </div>
          <span className="opacity-40">|</span>
          <div className="flex items-center gap-1.5 font-semibold opacity-90">
            <span>{currentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
          </div>
          {gameSystem !== 'cyberpunk' ? (
            <>
              <span className="opacity-40">|</span>
              <div
                className={`flex items-center gap-1.5 ${
                  gameSystem === 'pf2e' ? 'dark:text-[#e88a8a] text-[#8b2020]' : 'dark:text-[#4DB6A3] text-[#2A6B60]'
                }`}
                title={`Moon Phase: ${moonInfo.phaseName}`}
              >
                <Moon className="w-3.5 h-3.5 stroke-[2.5]" />
                <span className="font-bold">
                  {moonInfo.daysUntilFullMoon === 0 ? 'FULL MOON' : `${moonInfo.daysUntilFullMoon}d TO FULL`}
                </span>
              </div>
            </>
          ) : (
            <>
              <span className="opacity-40">|</span>
              <div className="flex items-center gap-1.5 text-[#e60037]" title="Night City">
                <Zap className="w-3.5 h-3.5 stroke-[2.5]" />
                <span className="font-bold">NIGHT CITY</span>
              </div>
            </>
          )}
        </div>

        {/* Right Controls: Sync Pill, Desktop Sidebar Toggle, and Campaign Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <SyncIndicator syncStatus={syncStatus} onClick={onOpenSync} />

          {/* Sidebar Toggle Button (Desktop lg+ only) */}
          <button
            type="button"
            onClick={onToggleSidebar}
            title={isSidebarOpen ? 'Collapse Side Trackers' : 'Expand Side Trackers'}
            aria-label={isSidebarOpen ? 'Collapse Side Trackers' : 'Expand Side Trackers'}
            className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 min-h-[38px] rounded-sm text-xs font-display uppercase font-bold tracking-wider btn-retro border-2 dark:border-[#090C0A] border-[#1C201D] cursor-pointer whitespace-nowrap ${focusRingClass} ${
              isSidebarOpen ? 'bg-[#D99F26] text-[#141816]' : 'dark:bg-[#252E2A] bg-[#FAF6EE]'
            }`}
          >
            {isSidebarOpen ? <PanelRightClose className="w-3.5 h-3.5 stroke-[2.5]" /> : <PanelRightOpen className="w-3.5 h-3.5 stroke-[2.5]" />}
            <span>{isSidebarOpen ? 'Hide Panel' : 'Show Panel'}</span>
          </button>

          {/* Hidden File Input for Import */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".json,.pdf"
            className="hidden"
          />

          {/* Campaign Menu Popover */}
          <div className="relative" ref={menuContainerRef}>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => {
                setIsMenuOpen((prev) => !prev);
                setConfirmingReset(false);
              }}
              aria-expanded={isMenuOpen}
              aria-haspopup="menu"
              aria-label="Campaign Menu"
              title="Campaign Menu"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 min-h-[44px] sm:min-h-[38px] rounded-sm text-xs font-display uppercase font-bold tracking-wider border-2 btn-retro cursor-pointer ${focusRingClass} ${
                gameSystem === 'cyberpunk'
                  ? 'bg-[#0a111c] text-[#00e5ff] border-[#00e5ff]'
                  : gameSystem === 'pf2e'
                  ? 'dark:bg-[#1e1508] bg-[#faf3e4] dark:text-[#c8a84b] text-[#2a1f0f] border-[#c8a84b]'
                  : 'dark:bg-[#252E2A] bg-[#FAF6EE] dark:text-[#EBE6DB] text-[#1C201D] dark:border-[#090C0A] border-[#1C201D]'
              }`}
            >
              {isMenuOpen ? <X className="w-4 h-4 stroke-[2.5]" /> : <Menu className="w-4 h-4 stroke-[2.5]" />}
              <span className="hidden sm:inline">Menu</span>
            </button>

            {isMenuOpen && (
              <div
                role="menu"
                aria-label="Campaign Administration Menu"
                className={`absolute right-0 mt-2 w-72 max-w-[calc(100vw-1.25rem)] p-3 border-2 shadow-2xl z-50 space-y-2.5 ${
                  gameSystem === 'cyberpunk'
                    ? 'bg-[#040710] border-[#00e5ff] text-[#c8d8e8] rounded-none shadow-[0_8px_30px_rgba(0,229,255,0.2)]'
                    : gameSystem === 'pf2e'
                    ? 'dark:bg-[#160f04] bg-[#f0e6d0] border-[#c8a84b] dark:text-[#e8d5b0] text-[#2a1f0f] rounded-sm'
                    : 'dark:bg-[#1C2320] bg-[#EBE4D4] dark:border-[#090C0A] border-[#1C201D] dark:text-[#EBE6DB] text-[#1C201D] rounded-sm shadow-retro'
                }`}
              >
                <div className="flex items-center justify-between border-b pb-2 dark:border-[#2D3732] border-[#1C201D]/30">
                  <span className="text-[10px] font-bold uppercase tracking-widest opacity-80">
                    Campaign Menu
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      setConfirmingReset(false);
                    }}
                    aria-label="Close Campaign Menu"
                    className={`p-1 rounded-sm opacity-75 hover:opacity-100 cursor-pointer ${focusRingClass}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Inline Error Message (replaces native alert) */}
                {headerError && (
                  <div
                    role="alert"
                    className="p-2 rounded-sm border border-[#E65A2B] bg-[#E65A2B]/15 text-[#E65A2B] text-xs font-typewriter flex items-start justify-between gap-2"
                  >
                    <div className="flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{headerError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setHeaderError(null)}
                      aria-label="Dismiss error"
                      className="shrink-0 p-0.5 hover:opacity-80 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {/* Game System Switcher */}
                {onChangeGameSystem && (
                  <div className="space-y-1">
                    <label
                      htmlFor="header-system-select"
                      className="block text-[10px] font-bold uppercase tracking-wider opacity-80"
                    >
                      Active Game System
                    </label>
                    <select
                      id="header-system-select"
                      value={gameSystem}
                      onChange={(e) => {
                        onChangeGameSystem(e.target.value);
                        setIsMenuOpen(false);
                      }}
                      className={`w-full px-2.5 py-2 min-h-[44px] border-2 text-xs font-bold uppercase cursor-pointer ${focusRingClass} ${
                        gameSystem === 'cyberpunk' ? 'rounded-none' : 'rounded-sm'
                      }`}
                      style={{
                        backgroundColor: gameSystem === 'cyberpunk' ? '#040710' : gameSystem === 'pf2e' ? '#160f04' : '#141816',
                        borderColor: gameSystem === 'cyberpunk' ? '#00e5ff' : gameSystem === 'pf2e' ? '#c8a84b' : sysConfig.accentColor,
                        color: gameSystem === 'cyberpunk' ? '#00e5ff' : gameSystem === 'pf2e' ? '#c8a84b' : sysConfig.accentColor,
                      }}
                    >
                      <option value="coc">CoC 7e</option>
                      <option value="cyberpunk">Cyberpunk RED</option>
                      <option value="pf2e">Pathfinder 2e</option>
                    </select>
                  </div>
                )}

                <div className="space-y-1.5">
                  {/* Theme Toggle */}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={onToggleTheme}
                    className={menuItemClass}
                  >
                    <span className="flex items-center gap-2">
                      {theme === 'dark' ? (
                        <Sun className="w-4 h-4 text-[#D99F26] stroke-[2.5]" />
                      ) : (
                        <Moon className="w-4 h-4 text-[#E65A2B] stroke-[2.5]" />
                      )}
                      <span>{theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}</span>
                    </span>
                  </button>

                  {/* Export JSON */}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onExportCampaign?.();
                      setIsMenuOpen(false);
                    }}
                    className={menuItemClass}
                  >
                    <span className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-[#D99F26] stroke-[2.5]" />
                      <span>Export Campaign (JSON)</span>
                    </span>
                  </button>

                  {/* Import JSON or PDF */}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => fileInputRef.current?.click()}
                    className={menuItemClass}
                  >
                    <span className="flex items-center gap-2">
                      <Upload className="w-4 h-4 text-[#D99F26] stroke-[2.5]" />
                      <span>Import JSON or PDF</span>
                    </span>
                  </button>

                  {/* Reset Sample Data with inline confirmation */}
                  {!confirmingReset ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => setConfirmingReset(true)}
                      className={menuItemClass}
                    >
                      <span className="flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 text-[#E65A2B] stroke-[2.5]" />
                        <span>Reset Sample Data</span>
                      </span>
                    </button>
                  ) : (
                    <div className="p-2 rounded-sm border-2 border-[#E65A2B] bg-[#E65A2B]/10 space-y-2">
                      <p className="text-[11px] font-typewriter font-bold text-[#E65A2B]">
                        Reset {sysConfig.name} to starter data?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleConfirmReset}
                          className={`flex-1 flex items-center justify-center gap-1 px-2 py-2 min-h-[40px] bg-[#E65A2B] text-white text-xs font-bold uppercase rounded-sm cursor-pointer ${focusRingClass}`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Confirm Reset</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingReset(false)}
                          className={`flex-1 px-2 py-2 min-h-[40px] border dark:border-[#2D3732] border-[#1C201D] text-xs font-bold uppercase rounded-sm cursor-pointer ${focusRingClass}`}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Change Role */}
                  {onChangeRole && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsMenuOpen(false);
                        onChangeRole();
                      }}
                      className={menuItemClass}
                    >
                      <span className="flex items-center gap-2">
                        <LogOut className="w-4 h-4 stroke-[2.5]" />
                        <span>Change Role / System</span>
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
