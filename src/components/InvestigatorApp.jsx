import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Sun, Moon, LogOut, Upload, Dices, FilePlus, User, Swords, FileText, AlertTriangle, X } from 'lucide-react';
import CharacterSheet from './CharacterSheet';
import DiceConsole from './DiceConsole';
import CheckRollModal from './CheckRollModal';
import MobileNav from './MobileNav';
import { DEFAULT_COC_SKILLS } from '../utils/cocRules';
import { useFirestoreInvestigatorSync } from '../utils/useFirebaseSync';
import { useDebouncedStorage } from '../utils/useDebouncedStorage';
import { areValuesEqual } from '../utils/syncHash';
import { GAME_SYSTEMS } from '../data/gameSystems';
import WorldEmblem from './WorldEmblem';

const INV_STORAGE_KEY = 'coc_7e_investigator_state_v1';

const INVESTIGATOR_MOBILE_TABS = [
  { id: 'sheet',   label: 'Sheet',   icon: User },
  { id: 'attacks', label: 'Attacks', icon: Swords },
  { id: 'dice',    label: 'Dice',    icon: Dices },
  { id: 'notes',   label: 'Notes',   icon: FileText },
];

export default function InvestigatorApp({
  gameSystem = 'coc',
  theme,
  onToggleTheme,
  onChangeRole,
  roomCode,
  initialInvestigator,
}) {
  const sysConfig = GAME_SYSTEMS[gameSystem] || GAME_SYSTEMS.coc;
  const terms = sysConfig.terms || GAME_SYSTEMS.coc.terms;
  const pdfInputRef = useRef(null);

  const [investigator, setInvestigator] = useState(() => {
    if (initialInvestigator) return initialInvestigator;
    try {
      const saved = localStorage.getItem(INV_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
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

  useDebouncedStorage(INV_STORAGE_KEY, investigator, 400, investigator !== null);

  const handleGmUpdate = useCallback(({ characters }) => {
    if (!characters) return;
    setInvestigator((prev) => {
      if (!prev) return prev;
      const match = characters.find((c) => c.id === prev.id);
      if (!match) return prev;
      const next = { ...prev, ...match };
      return areValuesEqual(prev, next) ? prev : next;
    });
  }, []);

  useFirestoreInvestigatorSync(roomCode, handleGmUpdate, investigator);

  const handleTriggerRoll = (skillName, skillValue) => {
    setCheckRollState({ isOpen: true, name: skillName, value: skillValue });
  };

  const handleImportPdf = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImportError(null);
    try {
      const { parsePdfInvestigator } = await import('../utils/pdfParser');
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

  const sheetSectionForMobile =
    mobileInvPage === 'attacks' ? 'weapons' : mobileInvPage === 'notes' ? 'notes' : 'skills';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Compact 52px Single-Line Header */}
      <header className="sticky top-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur-sm">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-[52px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <WorldEmblem gameSystem={gameSystem} className="w-5 h-5 shrink-0" />
            <span className="font-editorial text-[18px] sm:text-[19px] text-[var(--text-primary)] truncate">
              {investigator ? investigator.name : 'Player Sheet'}
            </span>
            <span className="hidden sm:inline text-[13px] text-[var(--text-muted)] truncate">
              · {sysConfig.name}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => pdfInputRef.current?.click()}
              className="min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[13px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-surface"
            >
              <Upload className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span className="hidden xs:inline sm:inline">Import PDF</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-9 h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer transition-surface"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onChangeRole}
              aria-label="Switch role"
              className="min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[13px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-surface"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Switch role</span>
            </button>
          </div>
        </div>

        <input
          ref={pdfInputRef}
          type="file"
          accept=".pdf"
          onChange={handleImportPdf}
          className="hidden"
        />

        {importError && (
          <div
            role="alert"
            className="px-4 py-2 bg-[var(--status-danger)]/15 border-t border-[var(--status-danger)]/40 text-[13px] text-[var(--text-primary)] flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[var(--status-danger)] shrink-0" />
              <span>{importError}</span>
            </span>
            <button
              type="button"
              onClick={() => setImportError(null)}
              aria-label="Dismiss error"
              className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      <div className="world-rule" aria-hidden="true" />
      </header>

      {/* Main Content */}
      {!investigator ? (
        <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
          <div className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 sm:p-8 text-center space-y-5">
            <div className="space-y-2">
              <h1 className="font-editorial text-2xl font-semibold text-[var(--text-primary)]">
                No character loaded
              </h1>
              <p className="text-[14px] text-[var(--text-muted)]">
                Create a fresh {terms.playerTitle.toLowerCase()} sheet or import a fillable PDF sheet.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleCreateBlank}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[14px] font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-surface"
              >
                <FilePlus className="w-4 h-4" />
                <span>Create blank sheet</span>
              </button>
              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[14px] font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-surface"
              >
                <Upload className="w-4 h-4" />
                <span>Import PDF</span>
              </button>
            </div>
          </div>
        </main>
      ) : (
        <>
          {/* Mobile View */}
          <main className="flex-1 lg:hidden pb-20">
            <div className="p-3 sm:p-4 max-w-3xl mx-auto">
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
                  onUpdateCharacter={setInvestigator}
                  onDeleteCharacter={handleClearInvestigator}
                  onTriggerRoll={handleTriggerRoll}
                  controlledTab={sheetSectionForMobile}
                  hideTabsOnMobile
                />
              )}
            </div>
          </main>

          {/* Desktop View */}
          <main className="hidden lg:grid flex-1 max-w-[1440px] w-full mx-auto p-5 grid-cols-12 gap-6 items-start">
            <section className="col-span-8 world-panel overflow-hidden">
              <CharacterSheet
                gameSystem={gameSystem}
                character={investigator}
                onUpdateCharacter={setInvestigator}
                onDeleteCharacter={handleClearInvestigator}
                onTriggerRoll={handleTriggerRoll}
              />
            </section>
            <aside className="col-span-4 world-panel overflow-hidden sticky top-[72px]">
              <DiceConsole
                gameSystem={gameSystem}
                diceLog={diceLog}
                onAddDiceLog={(entry) => setDiceLog((prev) => [entry, ...prev])}
                onClearDiceLog={() => setDiceLog([])}
              />
            </aside>
          </main>

          <MobileNav
            tabs={INVESTIGATOR_MOBILE_TABS}
            activePage={mobileInvPage}
            onChangePage={setMobileInvPage}
          />
        </>
      )}

      <CheckRollModal
        gameSystem={gameSystem}
        characterName={investigator?.name}
        isOpen={checkRollState.isOpen}
        onClose={() => setCheckRollState((prev) => ({ ...prev, isOpen: false }))}
        targetSkillName={checkRollState.name}
        targetValue={checkRollState.value}
        onAddDiceLog={(entry) => setDiceLog((prev) => [entry, ...prev])}
      />
    </div>
  );
}
