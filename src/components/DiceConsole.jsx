import React, { useState } from 'react';
import { Dices, Trash2 } from 'lucide-react';
import { evaluateCoCRoll, evaluateCyberpunkRoll, evaluatePF2eRoll } from '../utils/diceRules';
import RetroNumberInput from './RetroNumberInput';
import SegmentedControl from './SegmentedControl';

const MODIFIER_OPTIONS = [
  { value: 'penalty2', label: '-2D' },
  { value: 'penalty1', label: '-1D' },
  { value: 'normal', label: 'Normal' },
  { value: 'bonus1', label: '+1D' },
  { value: 'bonus2', label: '+2D' },
];

export default function DiceConsole({
  gameSystem = 'coc',
  diceLog = [],
  onAddDiceLog,
  onClearDiceLog,
  embedded = false,
}) {
  const [skillTarget, setSkillTarget] = useState(gameSystem === 'coc' ? 50 : 10);
  const [modifier, setModifier] = useState('normal');
  const [confirmClear, setConfirmClear] = useState(false);

  const rollSystemCheck = () => {
    const target = Number(skillTarget) || 0;
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    if (gameSystem === 'cyberpunk') {
      const evalRes = evaluateCyberpunkRoll(target, 15);
      onAddDiceLog?.({
        id: `roll-${Date.now()}`,
        timestamp,
        diceType: '1d10 Exploding',
        skillName: `Check (+${target})`,
        finalRoll: evalRes.total,
        result: evalRes.result,
      });
      return;
    }

    if (gameSystem === 'pf2e') {
      const evalRes = evaluatePF2eRoll(target, 15);
      onAddDiceLog?.({
        id: `roll-${Date.now()}`,
        timestamp,
        diceType: '1d20',
        skillName: `Check (+${target})`,
        finalRoll: evalRes.total,
        result: evalRes.result,
      });
      return;
    }

    const units = Math.floor(Math.random() * 10);
    const numTens =
      modifier === 'bonus2' || modifier === 'penalty2'
        ? 3
        : modifier === 'bonus1' || modifier === 'penalty1'
        ? 2
        : 1;
    const tensRolls = Array.from({ length: numTens }, () => Math.floor(Math.random() * 10) * 10);
    const totals = tensRolls.map((t) => (t + units === 0 ? 100 : t + units));
    const finalRoll = modifier.startsWith('bonus')
      ? Math.min(...totals)
      : modifier.startsWith('penalty')
      ? Math.max(...totals)
      : totals[0];

    const result = evaluateCoCRoll(finalRoll, target);
    onAddDiceLog?.({
      id: `roll-${Date.now()}`,
      timestamp,
      diceType: 'd100',
      skillName: `Check (${target}%)`,
      finalRoll,
      result,
    });
  };

  const rollPoly = (sides) => {
    const val = Math.floor(Math.random() * sides) + 1;
    onAddDiceLog?.({
      id: `roll-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }),
      diceType: `d${sides}`,
      skillName: `1d${sides}`,
      finalRoll: val,
      result: null,
    });
  };

  return (
    <div
      className={
        embedded
          ? 'space-y-4'
          : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-4'
      }
    >
      <div className="flex items-center justify-between">
        <h2 className="font-editorial text-[18px] font-semibold text-[var(--text-primary)]">
          Dice tray
        </h2>
        {diceLog.length > 0 && !confirmClear && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            aria-label="Clear roll history"
            className="text-[13px] text-[var(--text-muted)] hover:text-[var(--status-danger)] inline-flex items-center gap-1 cursor-pointer transition-surface"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {confirmClear && (
        <div className="p-2.5 rounded-lg bg-[var(--status-danger)]/10 border border-[var(--status-danger)]/30 flex items-center justify-between gap-2 text-[13px]">
          <span>Clear roll log?</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onClearDiceLog?.();
                setConfirmClear(false);
              }}
              className="px-2.5 py-1 rounded bg-[var(--status-danger)] text-white text-[12px] font-medium cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="px-2.5 py-1 rounded bg-[var(--bg-elevated)] text-[var(--text-primary)] text-[12px] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Primary System Roll */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <label className="text-[13px] text-[var(--text-muted)]">
            {gameSystem === 'coc' ? 'Target %' : 'Modifier'}
          </label>
          <RetroNumberInput
            value={skillTarget}
            min={gameSystem === 'coc' ? 1 : -20}
            max={99}
            onChange={setSkillTarget}
            ariaLabel="Roll target or modifier"
            className="w-24"
          />
        </div>

        {gameSystem === 'coc' && (
          <SegmentedControl
            options={MODIFIER_OPTIONS}
            value={modifier}
            onChange={setModifier}
            ariaLabel="Bonus or penalty dice"
            size="sm"
            fullWidth
          />
        )}

        <button
          type="button"
          onClick={rollSystemCheck}
          className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[14px] font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-surface"
        >
          <Dices className="w-4 h-4" />
          <span>
            {gameSystem === 'coc'
              ? 'Roll d100 check'
              : gameSystem === 'cyberpunk'
              ? 'Roll 1d10 exploding'
              : 'Roll 1d20 check'}
          </span>
        </button>
      </div>

      {/* Polyhedral Row */}
      <div className="grid grid-cols-6 gap-1.5">
        {[4, 6, 8, 10, 12, 20].map((sides) => (
          <button
            key={sides}
            type="button"
            onClick={() => rollPoly(sides)}
            className="min-h-[34px] rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[13px] font-medium tabular text-[var(--text-primary)] cursor-pointer transition-surface"
          >
            d{sides}
          </button>
        ))}
      </div>

      {/* Roll History */}
      <div
        aria-live="polite"
        className="border border-[var(--border-subtle)] rounded-lg divide-y divide-[var(--border-subtle)] max-h-60 overflow-y-auto"
      >
        {diceLog.length === 0 ? (
          <div className="p-4 text-center text-[13px] text-[var(--text-muted)]">
            No rolls yet.
          </div>
        ) : (
          diceLog.slice(0, 20).map((entry) => (
            <div key={entry.id} className="px-3 py-2 flex items-center justify-between gap-2 text-[13px]">
              <div className="min-w-0">
                <div className="text-[var(--text-primary)] font-medium truncate">
                  {entry.skillName}
                </div>
                <div className="text-[12px] text-[var(--text-muted)] tabular">
                  {entry.timestamp} · {entry.diceType}
                  {entry.result?.level ? ` · ${entry.result.level}` : ''}
                </div>
              </div>
              <span className="text-[16px] font-semibold tabular text-[var(--accent)] shrink-0">
                {entry.finalRoll}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
