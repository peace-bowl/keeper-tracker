import React, { useState, useEffect, useCallback } from 'react';
import { Sun, Moon, LogOut, Upload, Dices, FilePlus, User, Brain, Swords, FileText, AlertTriangle, X } from 'lucide-react';
import CharacterSheet from './CharacterSheet';
import DiceConsole from './DiceConsole';
import CheckRollModal from './CheckRollModal';
import MobileNav from './MobileNav';
import logoImg from '../assets/logo.png';
import { parsePdfInvestigator } from '../utils/pdfParser';
import { DEFAULT_COC_SKILLS } from '../utils/cocRules';
import { useFirestoreInvestigatorSync } from '../utils/useFirebaseSync';
import { GAME_SYSTEMS } from '../data/gameSystems';

const INV_STORAGE_KEY = 'coc_7e_investigator_state_v1';

const INVESTIGATOR_MOBILE_TABS = [
  { id: 'sheet',   label: 'Sheet',   icon: User },
  { id: 'skills',  label: 'Skills',  icon: Brain },
  { id: 'attacks', label: 'Attacks', icon: Swords },
  { id: 'dice',    label: 'Dice',    icon: Dices },
  { id: 'notes',   label: 'Notes',   icon: FileText },
];

export default function InvestigatorApp({ gameSystem = 'coc', theme, onToggleTheme, onChangeRole, roomCode, initialInvestigator }) {
  const sysConfig = GAME_SYSTEMS[gameSystem] || GAME_SYSTEMS.coc;
  const terms = sysConfig.terms || GAME_SYSTEMS.coc.terms;

  const [investigator, setInvestigator] = useState(() => {
    if (initialInvestigator) return initialInvestigator;
    try {
      const saved = localStorage.getItem(INV_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return null; // No investigator yet
  });

  useEffect(() => {
    if (initialInvestigator) {
      setInvestigator(initialInvestigator);
    }
  }, [initialInvestigator]);

  const [checkRollState, setCheckRollState] = useState({ isOpen: false, name: '', value: 50 });
  const [diceLog, setDiceLog] = useState([]);
  const [mobileInvPage, setMobileInvPage] = useState('sheet');
  const [importError, setImportError] = useState(null);

  // Persist investigator with debounce + unload safety
  useEffect(() => {
    if (!investigator) return;
    const saveInvestigator = () => {
      try {
        localStorage.setItem(INV_STORAGE_KEY, JSON.stringify(investigator));
      } catch (err) {
        console.error('Failed to save investigator to localStorage', err);
      }
    };

    const timer = setTimeout(saveInvestigator, 400);

    const handleFlushSave = () => {
      clearTimeout(timer);
      saveInvestigator();
    };

    window.addEventListener('beforeunload', handleFlushSave);
    document.addEventListener('visibilitychange', handleFlushSave);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('beforeunload', handleFlushSave);
      document.removeEventListener('visibilitychange', handleFlushSave);
    };
  }, [investigator]);

  // Receive GM's campaign updates (character list) in real-time
  const handleGmUpdate = useCallback(({ characters }) => {
    if (!characters) return;
    // Only update if this investigator is in the GM's character list
    setInvestigator((prev) => {
      if (!prev) return prev;
      const match = characters.find((c) => c.id === prev.id);
      return match ? { ...prev, ...match } : prev;
    });
  }, []);

  useFirestoreInvestigatorSync(roomCode, handleGmUpdate, investigator);

  const handleTriggerRoll = (skillName, skillValue) => {
    setCheckRollState({ isOpen: true, name: skillName, value: skillValue });
  };

  const handleUpdateCharacter = (updated) => {
    setInvestigator(updated);
  };

  const handleImportPdf = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImportError(null);
    try {
      const inv = await parsePdfInvestigator(file);
      setInvestigator(inv);
    } catch (err) {
      setImportError(err.message || 'Failed to parse PDF character sheet.');
    }
    e.target.value = '';
  };

  const handleClearInvestigator = () => {
    setInvestigator(null);
    try {
      localStorage.removeItem(INV_STORAGE_KEY);
    } catch {}
  };

  const handleCreateBlank = () => {
    const blank = {
      id: `inv-${Date.now()}`,
      name: `New ${terms.playerTitle || 'Investigator'}`,
      occupation: 'Unknown',
      age: 30,
      sex: '',
      birthplace: '',
      residence: '',
      type: 'investigator',
      stats: { STR: 50, CON: 50, SIZ: 50, DEX: 50, APP: 50, INT: 60, POW: 50, EDU: 60 },
      hp: { current: 10, max: 10 },
      sanity: { current: 50, max: 99 },
      mp: { current: 10, max: 10 },
      luck: 50,
      conditions: { majorWound: false, unconscious: false, dying: false, tempInsane: false, indefinitelyInsane: false },
      skills: DEFAULT_COC_SKILLS.map((s) => ({ name: s.name, value: s.base, checked: false })),
      weapons: [],
      gear: [],
      notes: '',
      backstory: '',
    };
    setInvestigator(blank);
  };

  const focusRingClass =
    gameSystem === 'cyberpunk'
      ? 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff]'
      : gameSystem === 'pf2e'
      ? 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8a84b]'
      : 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E65A2B]';

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-200 ${
        gameSystem === 'cyberpunk'
          ? 'font-cyber dark:bg-[#060910] bg-[#0a0d12] text-[#c8d8e8] bg-cyber-scanline'
          : gameSystem === 'pf2e'
          ? 'font-sans dark:bg-[#120d07] bg-[#f7f0e4] dark:text-[#e8d5b0] text-[#2a1f0f] bg-pf2e-parchment'
          : 'font-sans dark:bg-[#141816] bg-[#F5F1E6] bg-grid-1960s dark:text-[#EBE6DB] text-[#1C201D] selection:bg-[#E65A2B] selection:text-white'
      }`}
    >
      {/* Player Dossier Header */}
      <header
        className={`border-b-2 px-2.5 py-1.5 sm:px-4 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30 transition-colors ${
          gameSystem === 'cyberpunk'
            ? 'bg-[#040710] text-[#c8d8e8] border-[#00e5ff] shadow-[0_2px_20px_rgba(0,229,255,0.15)] font-cyber'
            : gameSystem === 'pf2e'
            ? 'dark:bg-[#160f04] bg-[#f0e6d0] dark:text-[#e8d5b0] text-[#2a1f0f] border-[#c8a84b] shadow-[0_2px_16px_rgba(200,168,75,0.12)]'
            : 'dark:bg-[#1C2320] bg-[#EBE4D4] dark:border-[#090C0A] border-[#1C201D] dark:text-[#EBE6DB] text-[#1C201D] shadow-retro'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
          <img
            src={logoImg}
            alt="TTRPG Desk Logo"
            className={`w-7 h-7 sm:w-10 sm:h-10 object-cover border-2 shrink-0 ${
              gameSystem === 'cyberpunk'
                ? 'rounded-none border-[#00e5ff] shadow-[0_0_8px_rgba(0,229,255,0.5)]'
                : gameSystem === 'pf2e'
                ? 'rounded-full border-[#c8a84b] shadow-[0_0_8px_rgba(200,168,75,0.4)]'
                : 'rounded-sm dark:border-[#090C0A] border-[#1C201D] shadow-retro-sm'
            }`}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 sm:gap-2 min-w-0">
              {gameSystem === 'cyberpunk' ? (
                <span className="cyber-badge animate-flicker hidden sm:inline-block shrink-0">{terms.playerTitle.toUpperCase()}</span>
              ) : gameSystem === 'pf2e' ? (
                <span className="pf2e-badge hidden sm:inline-block shrink-0">{terms.playerTitle.toUpperCase()}</span>
              ) : (
                <span className="stamp-badge dark:border-[#4DB6A3] dark:text-[#4DB6A3] border-[#2A6B60] text-[#2A6B60] text-[10px] hidden sm:inline-block shrink-0">
                  INVESTIGATOR
                </span>
              )}
              <h1
                className={`text-xs sm:text-sm font-extrabold tracking-wider uppercase truncate min-w-0 ${
                  gameSystem === 'cyberpunk'
                    ? 'font-cyber text-[#00e5ff]'
                    : gameSystem === 'pf2e'
                    ? 'font-chronicle text-[#c8a84b]'
                    : 'font-display dark:text-[#F4EFE3] text-[#161B18]'
                }`}
              >
                MY {terms.dossierTitle.toUpperCase()}{' '}
                <span
                  className={`text-[9px] sm:text-[10px] px-1 py-0.5 border ${
                    gameSystem === 'cyberpunk'
                      ? 'font-cyber bg-[#040710] border-[#00e5ff]/40 text-[#00e5ff]/80'
                      : gameSystem === 'pf2e'
                      ? 'font-chronicle bg-[#160f04] border-[#c8a84b]/40 text-[#c8a84b]/80 rounded-sm'
                      : 'font-typewriter bg-[#FAF6EE] dark:bg-[#141816] dark:text-[#D99F26] text-[#2A6B60] rounded-sm'
                  }`}
                >
                  {sysConfig.version || '7E'}
                </span>
              </h1>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 min-h-[44px] sm:min-h-[38px] rounded-sm text-xs font-display uppercase font-bold tracking-wider dark:bg-[#252E2A] bg-[#FAF6EE] dark:text-[#D99F26] text-[#E65A2B] dark:border-[#090C0A] border-[#1C201D] border-2 btn-retro cursor-pointer ${focusRingClass}`}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 stroke-[2.5]" /> : <Moon className="w-4 h-4 stroke-[2.5]" />}
          </button>

          {/* Import PDF */}
          <label
            className={`flex items-center gap-1.5 px-2.5 py-1.5 min-h-[44px] sm:min-h-[38px] rounded-sm text-xs font-display uppercase font-bold tracking-wider cursor-pointer dark:bg-[#252E2A] bg-[#FAF6EE] dark:text-[#EBE6DB] text-[#1C201D] dark:border-[#090C0A] border-[#1C201D] border-2 btn-retro ${focusRingClass}`}
            title="Import PDF Character Sheet"
          >
            <Upload className="w-3.5 h-3.5 text-[#D99F26] stroke-[2.5]" />
            <span className="hidden sm:inline">Import PDF</span>
            <input type="file" accept=".pdf" className="sr-only" onChange={handleImportPdf} />
          </label>

          {/* Switch Role */}
          <button
            type="button"
            onClick={onChangeRole}
            aria-label="Change Role"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 min-h-[44px] sm:min-h-[38px] rounded-sm text-xs font-display uppercase font-bold tracking-wider dark:bg-[#252E2A] bg-[#FAF6EE] dark:text-[#A8B2AC] text-[#5A6861] hover:text-[#E65A2B] dark:border-[#090C0A] border-[#1C201D] border-2 btn-retro cursor-pointer ${focusRingClass}`}
            title="Return to Role Selection"
          >
            <LogOut className="w-3.5 h-3.5 stroke-[2.5]" />
            <span className="hidden sm:inline">Change Role</span>
          </button>
        </div>
      </header>

      {importError && (
        <div
          role="alert"
          className="bg-[#E65A2B] text-white px-4 py-2 flex items-center justify-between text-xs font-typewriter font-bold border-b-2 border-black"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{importError}</span>
          </div>
          <button
            type="button"
            onClick={() => setImportError(null)}
            aria-label="Dismiss import error"
            className={`p-1 hover:bg-black/20 rounded cursor-pointer ${focusRingClass}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Workspace */}
      {investigator ? (
        <>
          {/* Mobile Page View (below lg breakpoint) */}
          <div className="flex-1 lg:hidden overflow-y-auto pb-16">
            <div className="p-3">
              {mobileInvPage === 'dice' ? (
                <DiceConsole
                  gameSystem={gameSystem}
                  diceLog={diceLog}
                  onAddDiceLog={(entry) => setDiceLog((prev) => [entry, ...prev])}
                  onClearDiceLog={() => setDiceLog([])}
                />
              ) : (
                <CharacterSheet
                  gameSystem={gameSystem}
                  character={investigator}
                  onUpdateCharacter={handleUpdateCharacter}
                  onDeleteCharacter={handleClearInvestigator}
                  onTriggerRoll={handleTriggerRoll}
                  mobileTab={mobileInvPage}
                />
              )}
            </div>
          </div>

          {/* Desktop Multi-column View (lg breakpoint and above) */}
          <main className="hidden lg:grid flex-1 p-3 sm:p-4 max-w-[1600px] w-full mx-auto grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Character Sheet */}
            <section className="lg:col-span-8 space-y-4">
              <CharacterSheet
                gameSystem={gameSystem}
                character={investigator}
                onUpdateCharacter={handleUpdateCharacter}
                onDeleteCharacter={handleClearInvestigator}
                onTriggerRoll={handleTriggerRoll}
              />
            </section>

            {/* Dice Console Sidebar */}
            <aside className="lg:col-span-4 space-y-4">
              <DiceConsole
                gameSystem={gameSystem}
                diceLog={diceLog}
                onAddDiceLog={(entry) => setDiceLog((prev) => [entry, ...prev])}
                onClearDiceLog={() => setDiceLog([])}
              />
            </aside>
          </main>

          {/* Sticky Mobile Bottom Navigation */}
          <MobileNav
            gameSystem={gameSystem}
            tabs={INVESTIGATOR_MOBILE_TABS}
            activePage={mobileInvPage}
            onChangePage={setMobileInvPage}
          />
        </>
      ) : (
        /* No Investigator Loaded — Prompt to Load or Create */
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-6">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-[#2A6B60] opacity-10 blur-3xl scale-150" />
            <div className="relative w-20 h-20 rounded-sm dark:bg-[#1C2320] bg-[#EBE4D4] border-2 dark:border-[#2D3732] border-[#1C201D] flex items-center justify-center shadow-retro">
              <Dices className="w-10 h-10 text-[#2A6B60] stroke-[1.5]" />
            </div>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xl font-display font-extrabold dark:text-[#F4EFE3] text-[#161B18] uppercase tracking-wider">
              No Dossier Loaded
            </h2>
            <p className="text-sm font-typewriter dark:text-[#A8B2AC] text-[#5A6861] max-w-sm">
              Import your character sheet from a Chaosium PDF, or create a new blank investigator dossier.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-center">
            <label className={`cursor-pointer flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#2A6B60] text-[#F4EFE3] font-display uppercase font-bold text-xs tracking-wider rounded-sm border-2 border-[#090C0A] btn-retro shadow-retro-sm ${focusRingClass}`}>
              <Upload className="w-4 h-4 stroke-[2.5]" />
              <span>Import PDF Sheet</span>
              <input type="file" accept=".pdf" className="sr-only" onChange={handleImportPdf} />
            </label>

            <button
              type="button"
              onClick={handleCreateBlank}
              className={`flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] dark:bg-[#252E2A] bg-[#EBE4D4] dark:text-[#EBE6DB] text-[#1C201D] font-display uppercase font-bold text-xs tracking-wider rounded-sm border-2 dark:border-[#2D3732] border-[#1C201D] btn-retro cursor-pointer ${focusRingClass}`}
            >
              <FilePlus className="w-4 h-4 stroke-[2.5]" />
              <span>New Blank Dossier</span>
            </button>
          </div>
        </div>
      )}

      {/* Check Roll Modal */}
      <CheckRollModal
        gameSystem={gameSystem}
        isOpen={checkRollState.isOpen}
        onClose={() => setCheckRollState((prev) => ({ ...prev, isOpen: false }))}
        targetSkillName={checkRollState.name}
        targetValue={checkRollState.value}
        onAddDiceLog={(entry) => setDiceLog((prev) => [entry, ...prev])}
      />
    </div>
  );
}
