import React, { useState, useEffect } from 'react';
import { Dices, Sparkles, Copy, Check, RotateCcw, Zap, Crown } from 'lucide-react';
import { evaluateCoCRoll, evaluateCyberpunkRoll, evaluatePF2eRoll } from '../utils/diceRules';
import RetroNumberInput from './RetroNumberInput';

export default function DiceConsole({
  gameSystem = 'coc',
  diceLog = [],
  onAddDiceLog,
  onClearDiceLog
}) {
  // Common state
  const [targetInput, setTargetInput] = useState(gameSystem === 'pf2e' ? 10 : gameSystem === 'cyberpunk' ? 15 : 50);
  const [modifierInput, setModifierInput] = useState(0); // Mod for CP/PF2e, or bonus/penalty for CoC
  const [cocModifier, setCocModifier] = useState('normal'); // 'normal', 'bonus1', 'bonus2', 'penalty1', 'penalty2'
  const [copied, setCopied] = useState(false);
  const [confirmClearLog, setConfirmClearLog] = useState(false);

  // Sync state defaults when game system changes
  useEffect(() => {
    if (gameSystem === 'pf2e') {
      setTargetInput(10);
      setModifierInput(0);
    } else if (gameSystem === 'cyberpunk') {
      setTargetInput(15);
      setModifierInput(0);
    } else {
      setTargetInput(50);
      setModifierInput(0);
    }
  }, [gameSystem]);

  // System-specific roll handlers
  const handleRollCoC = () => {
    const parsedTarget = parseInt(targetInput, 10);
    const target = isNaN(parsedTarget) ? 50 : parsedTarget;

    const units = Math.floor(Math.random() * 10);
    let numTensDice = 1;
    if (cocModifier === 'bonus1' || cocModifier === 'penalty1') numTensDice = 2;
    if (cocModifier === 'bonus2' || cocModifier === 'penalty2') numTensDice = 3;

    const tensRolls = [];
    for (let i = 0; i < numTensDice; i++) {
      tensRolls.push(Math.floor(Math.random() * 10) * 10);
    }

    const possibleTotals = tensRolls.map((tens) => {
      const val = tens + units;
      return val === 0 ? 100 : val;
    });

    let finalRoll = possibleTotals[0];
    if (cocModifier.startsWith('bonus')) {
      finalRoll = Math.min(...possibleTotals);
    } else if (cocModifier.startsWith('penalty')) {
      finalRoll = Math.max(...possibleTotals);
    }

    const result = evaluateCoCRoll(finalRoll, target);

    const logEntry = {
      id: `roll-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
      diceType: 'd100',
      skillName: 'Manual D100 Check',
      targetValue: target,
      finalRoll,
      modifier: cocModifier,
      tensRolls,
      units,
      result
    };

    onAddDiceLog(logEntry);
  };

  const handleRollCyberpunk = () => {
    const parsedStatSkill = parseInt(modifierInput, 10);
    const statSkill = isNaN(parsedStatSkill) ? 0 : parsedStatSkill;
    const parsedDv = parseInt(targetInput, 10);
    const dv = isNaN(parsedDv) ? 15 : parsedDv;

    const evalRes = evaluateCyberpunkRoll(statSkill, dv);

    const logEntry = {
      id: `roll-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
      diceType: '1d10 Exploding',
      skillName: 'Cyberpunk Skill Check',
      targetValue: dv,
      finalRoll: evalRes.total,
      result: evalRes.result
    };

    onAddDiceLog(logEntry);
  };

  const handleRollPF2e = () => {
    const parsedMod = parseInt(modifierInput, 10);
    const mod = isNaN(parsedMod) ? 0 : parsedMod;
    const parsedDc = parseInt(targetInput, 10);
    const dc = isNaN(parsedDc) ? 10 : parsedDc;

    const evalRes = evaluatePF2eRoll(mod, dc);

    const logEntry = {
      id: `roll-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
      diceType: '1d20 Check',
      skillName: 'Pathfinder Skill Check',
      targetValue: dc,
      finalRoll: evalRes.total,
      result: evalRes.result
    };

    onAddDiceLog(logEntry);
  };

  const handleRollStandard = (sides) => {
    const roll = Math.floor(Math.random() * sides) + 1;
    const logEntry = {
      id: `roll-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
      diceType: `d${sides}`,
      skillName: `Generic d${sides}`,
      targetValue: null,
      finalRoll: roll,
      result: {
        label: `RESULT: ${roll}`,
        color: gameSystem === 'cyberpunk' ? 'text-[#00e5ff] border-[#00e5ff] bg-[#040710]' : gameSystem === 'pf2e' ? 'text-[#c8a84b] border-[#c8a84b] bg-[#160f04]' : 'text-[#D99F26] border-[#D99F26] bg-[#141816]'
      }
    };
    onAddDiceLog(logEntry);
  };

  const handleCopyLogs = () => {
    const text = diceLog.map(l => `[${l.timestamp}] ${l.skillName} (${l.diceType}): Roll ${l.finalRoll}${l.targetValue ? ` VS ${l.targetValue}` : ''} -> ${l.result.label}`).join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      id="dice-console-panel"
      className={`relative p-4 rounded-sm border-2 space-y-4 shadow-retro transition-colors duration-200 ${
        gameSystem === 'cyberpunk'
          ? 'dark:bg-[#040710] bg-[#f8fafc] dark:text-[#c8d8e8] text-[#0f172a] border-[#00e5ff] font-cyber shadow-[0_0_15px_rgba(0,229,255,0.12)]'
          : gameSystem === 'pf2e'
          ? 'dark:bg-[#160f04] bg-[#f0e6d0] dark:text-[#e8d5b0] text-[#2a1f0f] border-[#c8a84b] font-chronicle shadow-[0_0_15px_rgba(200,168,75,0.12)]'
          : 'dark:bg-[#1C2320] bg-[#EBE4D4] dark:text-[#EBE6DB] text-[#161B18] dark:border-[#090C0A] border-[#1C201D]'
      }`}
    >
      {/* All panel content */}
      <div className="relative space-y-4">

        {/* Console Title Bar */}
        <div className={`flex items-center justify-between pb-2.5 border-b-2 ${
          gameSystem === 'cyberpunk'
            ? 'border-[#1a2e4a]'
            : gameSystem === 'pf2e'
            ? 'dark:border-[#3d2e1a] border-[#c8a84b]/40'
            : 'dark:border-[#090C0A] border-[#1C201D]'
        }`}>
          <div className="flex items-center gap-2 min-w-0">
            <div className={`w-6 h-6 rounded-sm border-2 flex items-center justify-center font-bold shadow-retro-sm shrink-0 ${
              gameSystem === 'cyberpunk'
                ? 'bg-[#e60037] text-white border-[#00e5ff]'
                : gameSystem === 'pf2e'
                ? 'bg-[#c8a84b] text-[#160f04] border-[#8b2020]'
                : 'bg-[#E65A2B] text-white border-[#090C0A]'
            }`}>
              {gameSystem === 'cyberpunk' ? <Zap className="w-3.5 h-3.5" /> : gameSystem === 'pf2e' ? <Crown className="w-3.5 h-3.5" /> : <Dices className="w-3.5 h-3.5 stroke-[2.5]" />}
            </div>
            <h2 className={`text-xs font-bold uppercase tracking-wider truncate ${
              gameSystem === 'cyberpunk' ? 'text-[#00e5ff]' : gameSystem === 'pf2e' ? 'text-[#c8a84b]' : 'font-display dark:text-[#F4EFE3] text-[#161B18]'
            }`}>
              {gameSystem === 'cyberpunk' ? 'CYBERPUNK EXPLODING CONSOLE' : gameSystem === 'pf2e' ? 'PATHFINDER D20 CONSOLE' : 'BAKELITE DICE CONSOLE'}
            </h2>
          </div>
          <span className={`text-[10px] font-typewriter font-bold px-2 py-0.5 rounded-sm border uppercase shrink-0 ${
            gameSystem === 'cyberpunk'
              ? 'bg-[#070d18] text-[#00e5ff] border-[#00e5ff]/50'
              : gameSystem === 'pf2e'
              ? 'dark:bg-[#0e0a02] bg-[#faf6ee] text-[#c8a84b] border-[#c8a84b]/50'
              : 'dark:bg-[#141816] bg-[#FAF6EE] text-[#D99F26] dark:border-[#2D3732] border-[#1C201D]'
          }`}>
            {gameSystem.toUpperCase()} ENGINE
          </span>
        </div>

        {/* System Specific Roll Execution Box */}
        <div className={`p-3 rounded-sm border-2 space-y-3 shadow-retro-sm ${
          gameSystem === 'cyberpunk'
            ? 'dark:bg-[#070d18] bg-[#f1f5f9] dark:border-[#1a2e4a] border-[#cbd5e1]'
            : gameSystem === 'pf2e'
            ? 'dark:bg-[#0e0a02] bg-[#faf6ee] dark:border-[#3d2e1a] border-[#c8a84b]/40'
            : 'dark:bg-[#141816] bg-[#FAF6EE] dark:border-[#2D3732] border-[#1C201D]'
        }`}>

          {/* CALL OF CTHULHU D100 CONTROLS */}
          {gameSystem === 'coc' && (
            <>
              <div className="grid grid-cols-2 gap-2.5 font-typewriter">
                <div>
                  <label className="text-[10px] dark:text-[#A8B2AC] text-[#5A6861] block mb-1 uppercase font-bold">
                    Target Score (%)
                  </label>
                  <RetroNumberInput
                    min={1}
                    max={100}
                    value={targetInput}
                    onChange={(val) => setTargetInput(val)}
                    accentColor="orange"
                    className="w-full"
                    inputClassName="text-sm font-bold"
                    aria-label="Target Score Percentage"
                  />
                </div>

                <div>
                  <label className="text-[10px] dark:text-[#A8B2AC] text-[#5A6861] block mb-1 uppercase font-bold">
                    Dice Modifier
                  </label>
                  <select
                    value={cocModifier}
                    onChange={(e) => setCocModifier(e.target.value)}
                    aria-label="Dice Modifier"
                    className="w-full dark:bg-[#1C2320] bg-[#EFEAD8] border-2 dark:border-[#2D3732] border-[#1C201D] focus:border-[#E65A2B] rounded-sm px-2 py-1.5 text-xs text-[#D99F26] font-bold font-typewriter"
                  >
                    <option value="normal">Normal Roll</option>
                    <option value="bonus1">+1D Bonus Die</option>
                    <option value="bonus2">+2D Bonus Dice</option>
                    <option value="penalty1">-1D Penalty Die</option>
                    <option value="penalty2">-2D Penalty Dice</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRollCoC}
                className="w-full min-h-[44px] py-2 bg-[#E65A2B] text-[#F4EFE3] font-bold font-display text-xs uppercase tracking-wider rounded-sm border-2 border-[#090C0A] shadow-retro-orange flex items-center justify-center gap-1.5 btn-retro cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>EXECUTE D100 CHECK</span>
              </button>
            </>
          )}

          {/* CYBERPUNK RED D10 EXPLODING CONTROLS */}
          {gameSystem === 'cyberpunk' && (
            <>
              <div className="grid grid-cols-2 gap-2.5 font-typewriter">
                <div>
                  <label htmlFor="cp-stat-skill" className="text-[10px] text-[#00e5ff] block mb-1 uppercase font-bold">
                    STAT + SKILL
                  </label>
                  <input
                    id="cp-stat-skill"
                    type="number"
                    value={modifierInput}
                    onChange={(e) => setModifierInput(e.target.value)}
                    className="w-full dark:bg-[#040710] bg-white border-2 dark:border-[#1a2e4a] border-[#cbd5e1] focus:border-[#00e5ff] rounded-sm px-2 py-1.5 text-sm text-[#00e5ff] font-bold font-typewriter"
                  />
                </div>

                <div>
                  <label htmlFor="cp-target-dv" className="text-[10px] text-[#94B4D1] block mb-1 uppercase font-bold">
                    TARGET DV
                  </label>
                  <select
                    id="cp-target-dv"
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value)}
                    className="w-full dark:bg-[#040710] bg-white border-2 dark:border-[#1a2e4a] border-[#cbd5e1] focus:border-[#00e5ff] rounded-sm px-2 py-1.5 text-xs dark:text-[#c8d8e8] text-[#0f172a] font-bold font-typewriter"
                  >
                    <option value="9">DV 9 (Everyday)</option>
                    <option value="13">DV 13 (Simple)</option>
                    <option value="15">DV 15 (Everyday/Hard)</option>
                    <option value="17">DV 17 (Difficult)</option>
                    <option value="21">DV 21 (Professional)</option>
                    <option value="24">DV 24 (Heroic)</option>
                    <option value="29">DV 29 (Incredible)</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRollCyberpunk}
                className="w-full min-h-[44px] py-2 bg-[#e60037] text-white font-bold text-xs uppercase tracking-wider rounded-sm border-2 border-[#00e5ff] shadow-[0_0_10px_rgba(230,0,55,0.35)] flex items-center justify-center gap-1.5 btn-retro cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span>EXECUTE 1D10 EXPLODING CHECK</span>
              </button>
            </>
          )}

          {/* PATHFINDER 2E D20 CONTROLS */}
          {gameSystem === 'pf2e' && (
            <>
              <div className="grid grid-cols-2 gap-2.5 font-typewriter">
                <div>
                  <label htmlFor="pf2e-skill-mod" className="text-[10px] text-[#c8a84b] block mb-1 uppercase font-bold">
                    Skill Modifier
                  </label>
                  <input
                    id="pf2e-skill-mod"
                    type="number"
                    value={modifierInput}
                    onChange={(e) => setModifierInput(e.target.value)}
                    className="w-full dark:bg-[#160f04] bg-white border-2 dark:border-[#3d2e1a] border-[#c8a84b]/50 focus:border-[#c8a84b] rounded-sm px-2 py-1.5 text-sm text-[#c8a84b] font-bold font-typewriter"
                  />
                </div>

                <div>
                  <label htmlFor="pf2e-target-dc" className="text-[10px] dark:text-[#C4A77D] text-[#7a6040] block mb-1 uppercase font-bold">
                    Target DC
                  </label>
                  <select
                    id="pf2e-target-dc"
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value)}
                    className="w-full dark:bg-[#160f04] bg-white border-2 dark:border-[#3d2e1a] border-[#c8a84b]/50 focus:border-[#c8a84b] rounded-sm px-2 py-1.5 text-xs dark:text-[#e8d5b0] text-[#2a1f0f] font-bold font-typewriter"
                  >
                    <option value="10">DC 10 (Untrained/Trivial)</option>
                    <option value="15">DC 15 (Simple/Lvl 1)</option>
                    <option value="20">DC 20 (Moderate/Lvl 5)</option>
                    <option value="25">DC 25 (Hard/Lvl 9)</option>
                    <option value="30">DC 30 (Master/Lvl 14)</option>
                    <option value="40">DC 40 (Legendary/Lvl 20)</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRollPF2e}
                className="w-full min-h-[44px] py-2 bg-[#c8a84b] text-[#160f04] font-bold text-xs uppercase tracking-wider rounded-sm border-2 border-[#8b2020] shadow-[0_0_10px_rgba(200,168,75,0.3)] flex items-center justify-center gap-1.5 btn-retro cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5 fill-current" />
                <span>EXECUTE D20 CHECK (4 DEGREES)</span>
              </button>
            </>
          )}

        </div>

        {/* Quick Polyhedral Dice Row */}
        <div className="grid grid-cols-6 gap-1 font-display text-xs">
          {[4, 6, 8, 10, 12, 20].map((sides) => (
            <button
              key={sides}
              type="button"
              onClick={() => handleRollStandard(sides)}
              className={`py-1.5 border-2 rounded-sm font-bold uppercase btn-retro text-center text-[11px] cursor-pointer ${
                gameSystem === 'cyberpunk'
                  ? 'dark:bg-[#070d18] bg-[#f1f5f9] dark:text-[#c8d8e8] text-[#0f172a] hover:bg-[#00e5ff] hover:text-[#040710] dark:border-[#1a2e4a] border-[#cbd5e1]'
                  : gameSystem === 'pf2e'
                  ? 'dark:bg-[#0e0a02] bg-[#faf6ee] dark:text-[#e8d5b0] text-[#2a1f0f] hover:bg-[#c8a84b] hover:text-[#160f04] dark:border-[#3d2e1a] border-[#c8a84b]/50'
                  : 'dark:bg-[#252E2A] bg-[#FAF6EE] hover:bg-[#D99F26] dark:text-[#EBE6DB] text-[#161B18] hover:text-[#141816] dark:border-[#090C0A] border-[#1C201D]'
              }`}
            >
              d{sides}
            </button>
          ))}
        </div>

        {/* Teleprinter Roll History Log */}
        <div className={`space-y-2 pt-1 border-t-2 ${
          gameSystem === 'cyberpunk'
            ? 'border-[#1a2e4a]'
            : gameSystem === 'pf2e'
            ? 'dark:border-[#3d2e1a] border-[#c8a84b]/40'
            : 'dark:border-[#090C0A] border-[#1C201D]'
        }`}>
          <div className="flex items-center justify-between text-[11px] font-typewriter uppercase font-bold">
            <span>ROLL LOG ({diceLog.length})</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyLogs}
                disabled={diceLog.length === 0}
                className="hover:text-[#D99F26] disabled:opacity-40 flex items-center gap-1 transition-colors cursor-pointer"
                title="Copy Roll Log"
                aria-label="Copy roll log to clipboard"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'COPIED' : 'COPY'}</span>
              </button>
              {confirmClearLog ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClearDiceLog();
                      setConfirmClearLog(false);
                    }}
                    className="px-1.5 py-0.5 bg-[#E65A2B] text-[#F4EFE3] rounded-sm border border-[#090C0A] text-[10px] font-bold cursor-pointer"
                  >
                    CONFIRM
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearLog(false)}
                    className="px-1 py-0.5 dark:text-[#A8B2AC] text-[#5A6861] text-[10px] cursor-pointer"
                  >
                    CANCEL
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => diceLog.length > 0 && setConfirmClearLog(true)}
                  disabled={diceLog.length === 0}
                  className="hover:text-[#e60037] disabled:opacity-40 flex items-center gap-1 transition-colors cursor-pointer"
                  title="Clear Log"
                  aria-label="Clear roll log"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div
            aria-live="polite"
            className="max-h-48 overflow-y-auto space-y-2 pr-1 font-typewriter"
          >
            {diceLog.length === 0 ? (
              <div className={`text-center py-4 text-xs uppercase rounded-sm border ${
                gameSystem === 'cyberpunk'
                  ? 'dark:bg-[#070d18] bg-[#f1f5f9] dark:border-[#1a2e4a] border-[#cbd5e1] text-[#94B4D1]'
                  : gameSystem === 'pf2e'
                  ? 'dark:bg-[#0e0a02] bg-[#faf6ee] dark:border-[#3d2e1a] border-[#c8a84b]/40 dark:text-[#C4A77D] text-[#7a6040]'
                  : 'dark:text-[#A8B2AC] text-[#5A6861] dark:bg-[#141816] bg-[#FAF6EE] dark:border-[#2D3732] border-[#1C201D]'
              }`}>
                No roll records printed yet.
              </div>
            ) : (
              diceLog.map((log) => (
                <div
                  key={log.id}
                  className={`p-2 rounded-sm border-2 text-xs flex items-center justify-between gap-2 shadow-retro-sm ${
                    gameSystem === 'cyberpunk'
                      ? 'dark:bg-[#070d18] bg-[#f1f5f9] dark:border-[#1a2e4a] border-[#cbd5e1]'
                      : gameSystem === 'pf2e'
                      ? 'dark:bg-[#0e0a02] bg-[#faf6ee] dark:border-[#3d2e1a] border-[#c8a84b]/40'
                      : 'dark:bg-[#141816] bg-[#FAF6EE] dark:border-[#2D3732] border-[#1C201D]'
                  }`}
                >
                  <div>
                    <div className="text-[11px] font-bold flex items-center gap-1.5">
                      <span>{log.skillName}</span>
                      {log.targetValue && (
                        <span className="text-[10px] opacity-80">({log.diceType} VS {log.targetValue})</span>
                      )}
                    </div>
                    {log.tensRolls && log.tensRolls.length > 1 && (
                      <div className="text-[10px] opacity-80">
                        Tens: [{log.tensRolls.join(', ')}] ({log.modifier})
                      </div>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <div className={`text-sm font-bold ${
                      gameSystem === 'cyberpunk' ? 'text-[#00e5ff]' : gameSystem === 'pf2e' ? 'text-[#c8a84b]' : 'text-[#D99F26]'
                    }`}>
                      {log.finalRoll}
                    </div>
                    <span className={`text-[9px] font-bold px-1 py-0.2 rounded-sm border uppercase ${log.result.color}`}>
                      {log.result.label}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
