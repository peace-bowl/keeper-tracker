import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Dices, X, RotateCcw } from 'lucide-react';
import { evaluateCoCRoll, evaluateCyberpunkRoll, evaluatePF2eRoll } from '../utils/diceRules';
import { getStatBreakdown } from '../utils/cocRules';
import RetroNumberInput from './RetroNumberInput';
import SegmentedControl from './SegmentedControl';

const MODIFIER_OPTIONS = [
  { value: 'penalty2', label: '-2D' },
  { value: 'penalty1', label: '-1D' },
  { value: 'normal', label: 'Normal' },
  { value: 'bonus1', label: '+1D' },
  { value: 'bonus2', label: '+2D' },
];

export default function CheckRollModal({
  gameSystem = 'coc',
  isOpen,
  onClose,
  characterName = '',
  targetSkillName = 'Stat Check',
  targetValue = 50,
  onAddDiceLog,
}) {
  const [targetInput, setTargetInput] = useState(targetValue);
  const [modifier, setModifier] = useState('normal');
  const [isRolling, setIsRolling] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const modalRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (targetValue !== undefined && targetValue !== null) {
      setTargetInput(targetValue);
    }
    setLastResult(null);
    setModifier('normal');
  }, [targetValue, isOpen]);

  const numericTarget = parseInt(targetInput, 10) || (gameSystem === 'coc' ? 50 : 0);
  const breakdown = getStatBreakdown(numericTarget);

  const executeRoll = useCallback(() => {
    if (isRolling) return;
    setIsRolling(true);

    setTimeout(() => {
      let rollData = null;
      const timestamp = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });

      if (gameSystem === 'cyberpunk') {
        const evalRes = evaluateCyberpunkRoll(numericTarget, 15);
        rollData = {
          id: `roll-${Date.now()}`,
          timestamp,
          diceType: '1d10 Exploding',
          skillName: targetSkillName || 'Cyberpunk Check',
          targetValue: 15,
          finalRoll: evalRes.total,
          result: evalRes.result,
        };
      } else if (gameSystem === 'pf2e') {
        const evalRes = evaluatePF2eRoll(numericTarget, 15);
        rollData = {
          id: `roll-${Date.now()}`,
          timestamp,
          diceType: '1d20 Check',
          skillName: targetSkillName || 'Pathfinder Check',
          targetValue: 15,
          finalRoll: evalRes.total,
          result: evalRes.result,
        };
      } else {
        const units = Math.floor(Math.random() * 10);
        let numTensDice = 1;
        if (modifier === 'bonus1' || modifier === 'penalty1') numTensDice = 2;
        if (modifier === 'bonus2' || modifier === 'penalty2') numTensDice = 3;

        const tensRolls = [];
        for (let i = 0; i < numTensDice; i++) {
          tensRolls.push(Math.floor(Math.random() * 10) * 10);
        }

        const possibleTotals = tensRolls.map((tens) => {
          const val = tens + units;
          return val === 0 ? 100 : val;
        });

        let finalRoll = possibleTotals[0];
        if (modifier.startsWith('bonus')) finalRoll = Math.min(...possibleTotals);
        else if (modifier.startsWith('penalty')) finalRoll = Math.max(...possibleTotals);

        const result = evaluateCoCRoll(finalRoll, numericTarget);
        rollData = {
          id: `roll-${Date.now()}`,
          timestamp,
          diceType: 'd100',
          skillName: targetSkillName || 'Skill Check',
          targetValue: numericTarget,
          finalRoll,
          tensRolls,
          units,
          result,
        };
      }

      setLastResult(rollData);
      setIsRolling(false);
      onAddDiceLog?.(rollData);
    }, 240);
  }, [gameSystem, isRolling, modifier, numericTarget, onAddDiceLog, targetSkillName]);

  useEffect(() => {
    if (!isOpen) return undefined;
    previousFocusRef.current = document.activeElement;
    const modalEl = modalRef.current;
    const focusableSelector =
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

    if (modalEl) {
      const focusable = modalEl.querySelectorAll(focusableSelector);
      if (focusable.length > 0) focusable[0].focus();
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Enter' && e.target?.tagName?.toLowerCase() !== 'button') {
        e.preventDefault();
        executeRoll();
        return;
      }
      if (e.key === 'Tab' && modalEl) {
        const focusable = Array.from(modalEl.querySelectorAll(focusableSelector));
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose, executeRoll]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="check-roll-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-xl overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="check-roll-title" className="font-editorial text-xl font-semibold text-[var(--text-primary)] truncate">
              {targetSkillName}
            </h2>
            {characterName && (
              <p className="text-[13px] text-[var(--text-muted)] truncate">{characterName}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close roll modal"
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-[13px] font-medium text-[var(--text-primary)]">
                {gameSystem === 'coc' ? 'Target value' : 'Skill / stat modifier'}
              </div>
              {gameSystem === 'coc' && (
                <div className="text-[12px] text-[var(--text-muted)] tabular">
                  Regular {breakdown.regular} · Hard {breakdown.hard} · Extreme {breakdown.extreme}
                </div>
              )}
            </div>
            <RetroNumberInput
              value={targetInput}
              min={gameSystem === 'coc' ? 1 : -20}
              max={99}
              onChange={setTargetInput}
              ariaLabel="Target value"
              className="w-24"
            />
          </div>

          {gameSystem === 'coc' && (
            <div className="space-y-1.5">
              <div className="text-[13px] text-[var(--text-muted)]">Bonus / penalty dice</div>
              <SegmentedControl
                options={MODIFIER_OPTIONS}
                value={modifier}
                onChange={setModifier}
                ariaLabel="Bonus or penalty dice"
                fullWidth
              />
            </div>
          )}

          {/* Roll Result Area */}
          <div
            aria-live="polite"
            className="p-4 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center space-y-1 min-h-[96px] flex flex-col items-center justify-center"
          >
            {isRolling ? (
              <span className="text-[14px] text-[var(--text-muted)]">Rolling...</span>
            ) : lastResult ? (
              <>
                <div className="font-editorial text-4xl font-semibold tabular text-[var(--text-primary)]">
                  {lastResult.finalRoll}
                </div>
                {lastResult.result?.label && (
                  <div className="text-[13px] font-medium text-[var(--accent)]">
                    {lastResult.result.label}
                  </div>
                )}
                {lastResult.tensRolls?.length > 1 && (
                  <div className="text-[12px] text-[var(--text-muted)] tabular">
                    Tens dice: {lastResult.tensRolls.join(', ')} + {lastResult.units}
                  </div>
                )}
              </>
            ) : (
              <span className="text-[13px] text-[var(--text-muted)]">
                Ready to roll {gameSystem === 'coc' ? 'd100' : gameSystem === 'cyberpunk' ? '1d10 exploding' : '1d20'}.
              </span>
            )}
          </div>

          {/* Primary Action */}
          <button
            type="button"
            onClick={executeRoll}
            disabled={isRolling}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[14px] font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-surface"
          >
            {lastResult ? <RotateCcw className="w-4 h-4" /> : <Dices className="w-4 h-4" />}
            <span>{lastResult ? 'Roll again' : 'Roll check'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
