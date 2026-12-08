import React from 'react';
import { Swords, Dices, Clock } from 'lucide-react';
import SegmentedControl from './SegmentedControl';
import CombatTracker from './CombatTracker';
import DiceConsole from './DiceConsole';
import TimeTracker from './TimeTracker';
import { evaluateCoCRoll, evaluateCyberpunkRoll, evaluatePF2eRoll } from '../utils/diceRules';

const DOCK_TABS = [
  { value: 'combat', label: 'Combat', icon: Swords },
  { value: 'dice', label: 'Dice', icon: Dices },
  { value: 'time', label: 'Time', icon: Clock },
];

const QUICK_DICE = [100, 20, 10, 6, 4];

export default function UtilityDock({
  gameSystem = 'coc',
  activeTab = 'combat',
  onChangeTab,
  diceLog = [],
  onAddDiceLog,
  onClearDiceLog,
  timeState,
  timers = [],
  characters = [],
  onAdvanceTime,
  onSetDateTime,
  onAddTimer,
  onDeleteTimer,
  combatState,
  activeCharacterId,
  onSelectCharacter,
  onUpdateCharacter,
  onUpdateCombatant,
  onNextTurn,
  onPrevTurn,
  onResetCombat,
  onAddCombatant,
  onRemoveCombatant,
  onClearAllCombatants,
}) {
  const handleQuickDie = (sides) => {
    const val = Math.floor(Math.random() * sides) + 1;
    let result = null;

    if (sides === 100 && gameSystem === 'coc') {
      result = evaluateCoCRoll(val, 50);
    } else if (sides === 10 && gameSystem === 'cyberpunk') {
      result = evaluateCyberpunkRoll(0, 15, val).result;
    } else if (sides === 20 && gameSystem === 'pf2e') {
      result = evaluatePF2eRoll(0, 15, val).result;
    }

    onAddDiceLog?.({
      id: `roll-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }),
      diceType: `d${sides}`,
      skillName: `Quick d${sides}`,
      finalRoll: val,
      result,
    });
  };

  const latestRoll = diceLog[0];

  return (
    <div className="world-panel flex flex-col overflow-hidden max-h-[calc(100vh-84px)]">
      {/* Dock Tab Switcher */}
      <div className="p-2.5 border-b border-[var(--border-subtle)] shrink-0">
        <SegmentedControl
          options={DOCK_TABS}
          value={activeTab}
          onChange={onChangeTab}
          ariaLabel="Utility dock tools"
          fullWidth
        />
      </div>

      {/* Active Tool Body */}
      <div className="flex-1 overflow-y-auto p-3.5">
        {activeTab === 'combat' && (
          <CombatTracker
            gameSystem={gameSystem}
            combatState={combatState}
            characters={characters}
            _activeCharacterId={activeCharacterId}
            onSelectCharacter={onSelectCharacter}
            onUpdateCharacter={onUpdateCharacter}
            onUpdateCombatant={onUpdateCombatant}
            onNextTurn={onNextTurn}
            onPrevTurn={onPrevTurn}
            _onResetCombat={onResetCombat}
            onAddCombatant={onAddCombatant}
            onRemoveCombatant={onRemoveCombatant}
            onClearAllCombatants={onClearAllCombatants}
            embedded
          />
        )}

        {activeTab === 'dice' && (
          <DiceConsole
            gameSystem={gameSystem}
            diceLog={diceLog}
            onAddDiceLog={onAddDiceLog}
            onClearDiceLog={onClearDiceLog}
            embedded
          />
        )}

        {activeTab === 'time' && (
          <TimeTracker
            gameSystem={gameSystem}
            timeState={timeState}
            timers={timers}
            characters={characters}
            onAdvanceTime={onAdvanceTime}
            onSetDateTime={onSetDateTime}
            onAddTimer={onAddTimer}
            onDeleteTimer={onDeleteTimer}
            embedded
          />
        )}
      </div>

      {/* Persistent Quick-Roll Footer */}
      <div className="px-3 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[12px]">
          <span className="text-[var(--text-muted)] font-medium">Quick roll</span>
          {latestRoll && (
            <span className="text-[var(--text-primary)] tabular truncate">
              {latestRoll.diceType}: <strong>{latestRoll.finalRoll}</strong>
            </span>
          )}
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {QUICK_DICE.map((sides) => (
            <button
              key={sides}
              type="button"
              onClick={() => handleQuickDie(sides)}
              className="min-h-[34px] rounded-md bg-[var(--bg-surface)] hover:bg-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent-fg)] border border-[var(--border-subtle)] text-[13px] font-medium tabular cursor-pointer transition-surface"
            >
              d{sides}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
