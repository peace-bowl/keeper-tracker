import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Dices, X, Sparkles, RotateCcw } from 'lucide-react';
import { evaluateCoCRoll, evaluateCyberpunkRoll, evaluatePF2eRoll } from '../utils/diceRules';
import { getStatBreakdown } from '../utils/cocRules';
import RetroNumberInput from './RetroNumberInput';

export default function CheckRollModal({
  gameSystem = 'coc',
  isOpen,
  onClose,
  characterName = '',
  targetSkillName = 'Stat Check',
  targetValue = 50,
  onAddDiceLog
}) {
  const [targetInput, setTargetInput] = useState(targetValue);
  const [modifier, setModifier] = useState('normal'); // 'normal', 'bonus1', 'bonus2', 'penalty1', 'penalty2'
  const [isRolling, setIsRolling] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const modalRef = useRef(null);
  const previousFocusRef = useRef(null);

  // Sync target value when modal opens or prop changes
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

      if (gameSystem === 'cyberpunk') {
        const evalRes = evaluateCyberpunkRoll(numericTarget, 15);
        rollData = {
          id: `roll-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
          diceType: '1d10 Exploding',
          skillName: targetSkillName || 'Cyberpunk Check',
          targetValue: 15,
          finalRoll: evalRes.total,
          result: evalRes.result
        };
      } else if (gameSystem === 'pf2e') {
        const evalRes = evaluatePF2eRoll(numericTarget, 15);
        rollData = {
          id: `roll-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
          diceType: '1d20 Check',
          skillName: targetSkillName || 'Pathfinder Check',
          targetValue: 15,
          finalRoll: evalRes.total,
          result: evalRes.result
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
        if (modifier.startsWith('bonus')) {
          finalRoll = Math.min(...possibleTotals);
        } else if (modifier.startsWith('penalty')) {
          finalRoll = Math.max(...possibleTotals);
        }

        const evalResult = evaluateCoCRoll(finalRoll, numericTarget);

        rollData = {
          id: `roll-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
          diceType: 'd100',
          skillName: targetSkillName || 'Check',
          targetValue: numericTarget,
          finalRoll,
          modifier,
          tensRolls,
          units,
          result: evalResult
        };
      }

      setLastResult(rollData);
      setIsRolling(false);

      if (onAddDiceLog) {
        onAddDiceLog(rollData);
      }
    }, 350);
  }, [isRolling, gameSystem, numericTarget, targetSkillName, modifier, onAddDiceLog]);

  // Focus management, focus trap, Escape dismissal, and Enter to roll/re-roll
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement;
    const modalEl = modalRef.current;
    if (modalEl) {
      const focusable = modalEl.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length > 0) {
        focusable[0].focus();
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Enter') {
        const tag = document.activeElement?.tagName;
        if (tag !== 'BUTTON' && tag !== 'A' && tag !== 'SELECT' && tag !== 'TEXTAREA') {
          e.preventDefault();
          executeRoll();
          return;
        }
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = Array.from(
          modalRef.current.querySelectorAll(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !modalRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !modalRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose, executeRoll]);

  if (!isOpen) return null;

  const isCyber = gameSystem === 'cyberpunk';
  const isPf2e = gameSystem === 'pf2e';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="check-roll-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090C0A]/80 backdrop-blur-xs p-4 animate-fade-in"
    >
      <div
        ref={modalRef}
        className={`w-full max-w-md border-2 rounded-sm p-5 space-y-4 shadow-retro ${
          isCyber
            ? 'bg-[#040710] text-[#c8d8e8] border-[#00e5ff] font-cyber'
            : isPf2e
            ? 'dark:bg-[#160f04] bg-[#f0e6d0] dark:text-[#e8d5b0] text-[#2a1f0f] border-[#c8a84b] font-chronicle'
            : 'dark:bg-[#1C2320] bg-[#EFEAD8] dark:text-[#EBE6DB] text-[#161B18] dark:border-[#090C0A] border-[#1C201D]'
        }`}
      >
        {/* Header Bar */}
        <div className={`flex items-center justify-between border-b-2 pb-3 ${
          isCyber ? 'border-[#1a2e4a]' : isPf2e ? 'dark:border-[#3d2e1a] border-[#c8a84b]/40' : 'dark:border-[#090C0A] border-[#1C201D]'
        }`}>
          <div className="flex items-center gap-2 min-w-0">
            <div className={`w-7 h-7 rounded-sm border-2 flex items-center justify-center shadow-retro-sm shrink-0 ${
              isCyber
                ? 'bg-[#e60037] border-[#00e5ff] text-white'
                : isPf2e
                ? 'bg-[#c8a84b] border-[#8b2020] text-[#160f04]'
                : 'bg-[#E65A2B] border-[#090C0A] text-[#F4EFE3]'
            }`}>
              <Dices className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <span className={`text-[10px] font-typewriter font-bold uppercase block truncate ${
                isCyber ? 'text-[#00e5ff]' : isPf2e ? 'text-[#c8a84b]' : 'text-[#D99F26]'
              }`}>
                {characterName ? `${characterName} • CHECK ROLL` : 'CHECK ROLL INITIATED'}
              </span>
              <h3 id="check-roll-modal-title" className={`text-sm font-bold uppercase tracking-wider truncate ${
                isCyber ? 'text-[#c8d8e8]' : isPf2e ? 'dark:text-[#e8d5b0] text-[#2a1f0f]' : 'font-display dark:text-[#F4EFE3] text-[#161B18]'
              }`}>
                {targetSkillName}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-sm dark:text-[#A8B2AC] text-[#5A6861] hover:text-[#E65A2B] hover:bg-[#141816]/50 transition-colors shrink-0"
            title="Close (Esc)"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Target Breakdown Card */}
        <div className={`p-3 rounded-sm border-2 space-y-2 text-xs font-typewriter ${
          isCyber
            ? 'bg-[#070d18] border-[#1a2e4a]'
            : isPf2e
            ? 'dark:bg-[#0e0a02] bg-[#faf6ee] dark:border-[#3d2e1a] border-[#c8a84b]/50'
            : 'dark:bg-[#141816] bg-[#FAF6EE] dark:border-[#2D3732] border-[#1C201D]'
        }`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`font-bold uppercase ${
              isCyber ? 'text-[#94B4D1]' : isPf2e ? 'dark:text-[#C4A77D] text-[#7a6040]' : 'dark:text-[#A8B2AC] text-[#5A6861]'
            }`}>
              {isCyber ? 'STAT + SKILL MOD:' : isPf2e ? 'CHECK MODIFIER:' : 'TARGET SCORE (%):'}
            </span>
            <RetroNumberInput
              min={isCyber || isPf2e ? -20 : 1}
              max={100}
              value={targetInput}
              onChange={(val) => setTargetInput(val)}
              accentColor="ochre"
              className="w-24"
              inputClassName="text-sm font-bold"
              aria-label={isCyber ? 'Stat plus skill modifier' : isPf2e ? 'Check modifier' : 'Target score percentage'}
            />
          </div>

          {gameSystem === 'coc' ? (
            <div className="grid grid-cols-3 gap-2 text-center text-[11px] pt-1 border-t dark:border-[#2D3732] border-[#1C201D]">
              <div>
                <span className="text-[9px] dark:text-[#A8B2AC] text-[#5A6861] block font-bold">REGULAR</span>
                <strong className="dark:text-[#F4EFE3] text-[#161B18] text-xs">≤ {numericTarget}</strong>
              </div>
              <div>
                <span className="text-[9px] dark:text-[#A8B2AC] text-[#5A6861] block font-bold">HARD (1/2)</span>
                <strong className="dark:text-[#4DB6A3] text-[#2A6B60] text-xs">≤ {breakdown.hard}</strong>
              </div>
              <div>
                <span className="text-[9px] dark:text-[#A8B2AC] text-[#5A6861] block font-bold">EXTREME (1/5)</span>
                <strong className="text-[#D99F26] text-xs">≤ {breakdown.extreme}</strong>
              </div>
            </div>
          ) : (
            <div className={`grid grid-cols-3 gap-2 text-center text-[11px] pt-1 border-t ${
              isCyber ? 'border-[#1a2e4a]' : 'dark:border-[#3d2e1a] border-[#c8a84b]/40'
            }`}>
              <div>
                <span className={`text-[9px] block font-bold ${isCyber ? 'text-[#94B4D1]' : 'dark:text-[#C4A77D] text-[#7a6040]'}`}>DIE</span>
                <strong className="text-xs">{isCyber ? '1D10 EXPLODE' : '1D20'}</strong>
              </div>
              <div>
                <span className={`text-[9px] block font-bold ${isCyber ? 'text-[#94B4D1]' : 'dark:text-[#C4A77D] text-[#7a6040]'}`}>MODIFIER</span>
                <strong className={`text-xs ${isCyber ? 'text-[#00e5ff]' : 'text-[#c8a84b]'}`}>
                  {numericTarget >= 0 ? `+${numericTarget}` : numericTarget}
                </strong>
              </div>
              <div>
                <span className={`text-[9px] block font-bold ${isCyber ? 'text-[#94B4D1]' : 'dark:text-[#C4A77D] text-[#7a6040]'}`}>
                  {isCyber ? 'TARGET DV' : 'TARGET DC'}
                </span>
                <strong className="text-xs">15</strong>
              </div>
            </div>
          )}
        </div>

        {/* Bonus / Penalty Dice Selector (CoC only) */}
        {gameSystem === 'coc' && (
          <div className="space-y-1">
            <label className="text-[10px] font-typewriter font-bold dark:text-[#A8B2AC] text-[#5A6861] uppercase block">
              DICE MODIFIER (BONUS / PENALTY)
            </label>
            <div className="grid grid-cols-5 gap-1 font-typewriter text-[10px] font-bold">
              {[
                { id: 'penalty2', label: '-2D', title: '-2 Penalty Dice' },
                { id: 'penalty1', label: '-1D', title: '-1 Penalty Die' },
                { id: 'normal', label: 'NORMAL', title: 'Normal Roll' },
                { id: 'bonus1', label: '+1D', title: '+1 Bonus Die' },
                { id: 'bonus2', label: '+2D', title: '+2 Bonus Dice' }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setModifier(opt.id)}
                  title={opt.title}
                  className={`py-1.5 rounded-sm border-2 transition-all ${
                    modifier === opt.id
                      ? opt.id.startsWith('bonus')
                        ? 'bg-[#2A6B60] text-[#F4EFE3] border-[#090C0A] shadow-retro-sm'
                        : opt.id.startsWith('penalty')
                        ? 'bg-[#E65A2B] text-[#F4EFE3] border-[#090C0A] shadow-retro-sm'
                        : 'bg-[#D99F26] text-[#141816] border-[#090C0A] shadow-retro-sm'
                      : 'dark:bg-[#141816] bg-[#FAF6EE] dark:text-[#A8B2AC] text-[#5A6861] dark:border-[#2D3732] border-[#1C201D] hover:border-[#E65A2B]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Result Box or Roll Button */}
        <div aria-live="polite" aria-atomic="true">
          {lastResult ? (
            <div className={`p-4 rounded-sm border-2 text-center space-y-2 shadow-retro-sm animate-scale-up ${
              isCyber
                ? 'bg-[#070d18] border-[#1a2e4a]'
                : isPf2e
                ? 'dark:bg-[#0e0a02] bg-[#faf6ee] dark:border-[#3d2e1a] border-[#c8a84b]/50'
                : 'dark:bg-[#141816] bg-[#FAF6EE] dark:border-[#090C0A] border-[#1C201D]'
            }`}>
              <div className={`text-[10px] font-typewriter font-bold uppercase tracking-widest ${
                isCyber ? 'text-[#94B4D1]' : isPf2e ? 'dark:text-[#C4A77D] text-[#7a6040]' : 'dark:text-[#A8B2AC] text-[#5A6861]'
              }`}>
                {isCyber ? '1D10 EXPLODING RESULT' : isPf2e ? 'D20 CHECK RESULT' : 'PERCENTILE DIE RESULT'}
              </div>

              <div className={`text-4xl font-display font-extrabold flex items-center justify-center gap-2 ${
                isCyber ? 'text-[#00e5ff]' : isPf2e ? 'text-[#c8a84b]' : 'text-[#D99F26]'
              }`}>
                <Sparkles className={`w-6 h-6 stroke-[2.5] ${isCyber ? 'text-[#e60037]' : isPf2e ? 'text-[#c8a84b]' : 'text-[#E65A2B]'}`} />
                <span>{lastResult.finalRoll}</span>
                {gameSystem === 'coc' && (
                  <span className="text-xs font-typewriter dark:text-[#A8B2AC] text-[#5A6861]">/ 100</span>
                )}
              </div>

              <div>
                <span className={`inline-block px-3 py-1 rounded-sm text-xs font-display uppercase font-bold tracking-wider border-2 shadow-retro-sm ${lastResult.result.color}`}>
                  {lastResult.result.label}
                </span>
              </div>

              {lastResult.tensRolls && lastResult.tensRolls.length > 1 && (
                <div className="text-[10px] font-typewriter dark:text-[#A8B2AC] text-[#5A6861] pt-1">
                  Tens Dice: [{lastResult.tensRolls.join(', ')}] | Units: {lastResult.units}
                </div>
              )}

              <div className={`flex items-center gap-2 pt-2 border-t ${
                isCyber ? 'border-[#1a2e4a]' : isPf2e ? 'dark:border-[#3d2e1a] border-[#c8a84b]/40' : 'dark:border-[#2D3732] border-[#1C201D]'
              }`}>
                <button
                  type="button"
                  onClick={executeRoll}
                  className={`flex-1 min-h-[44px] py-2 font-display font-bold text-xs uppercase rounded-sm border-2 btn-retro flex items-center justify-center gap-1.5 ${
                    isCyber
                      ? 'bg-[#e60037] text-white border-[#00e5ff]'
                      : isPf2e
                      ? 'bg-[#c8a84b] text-[#160f04] border-[#8b2020]'
                      : 'bg-[#E65A2B] text-[#F4EFE3] border-[#090C0A] shadow-retro-orange'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Roll Again (Enter)</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className={`flex-1 min-h-[44px] py-2 font-display font-bold text-xs uppercase rounded-sm border-2 btn-retro ${
                    isCyber
                      ? 'bg-[#040710] text-[#c8d8e8] border-[#1a2e4a]'
                      : isPf2e
                      ? 'dark:bg-[#160f04] bg-[#f0e6d0] dark:text-[#e8d5b0] text-[#2a1f0f] dark:border-[#3d2e1a] border-[#c8a84b]'
                      : 'dark:bg-[#252E2A] bg-[#FAF6EE] dark:text-[#F4EFE3] text-[#161B18] dark:border-[#090C0A] border-[#1C201D]'
                  }`}
                >
                  <span>Done / Close</span>
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={executeRoll}
              disabled={isRolling}
              className={`w-full min-h-[44px] py-3 font-display font-bold text-sm uppercase tracking-wider rounded-sm border-2 flex items-center justify-center gap-2 btn-retro disabled:opacity-50 ${
                isCyber
                  ? 'bg-[#e60037] text-white border-[#00e5ff]'
                  : isPf2e
                  ? 'bg-[#c8a84b] text-[#160f04] border-[#8b2020]'
                  : 'bg-[#E65A2B] text-[#F4EFE3] border-[#090C0A] shadow-retro-orange'
              }`}
            >
              <Dices className={`w-5 h-5 stroke-[2.5] ${isRolling ? 'animate-spin' : ''}`} />
              <span>{isRolling ? 'ROLLING DICE...' : `ROLL FOR ${targetSkillName.toUpperCase()}`}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
