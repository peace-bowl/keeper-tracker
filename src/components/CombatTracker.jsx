import React, { useState, useEffect } from 'react';
import {
  Swords, ChevronRight, ChevronLeft, Plus, RotateCcw, Trash2,
  Crosshair, Heart, Users
} from 'lucide-react';
import RetroNumberInput from './RetroNumberInput';

// Stable type badge color
function TypeBadge({ type, gameSystem }) {
  const map = {
    investigator: gameSystem === 'cyberpunk' ? 'bg-[#00e5ff] text-[#040710]' : gameSystem === 'pf2e' ? 'bg-[#c8a84b] text-[#160f04]' : 'bg-[#2A6B60] text-[#F4EFE3]',
    npc: 'bg-[#D99F26] text-[#141816]',
    monster: gameSystem === 'cyberpunk' ? 'bg-[#e60037] text-white' : gameSystem === 'pf2e' ? 'bg-[#8b2020] text-[#f5e6c8]' : 'bg-[#E65A2B] text-[#F4EFE3]',
  };
  const cls = map[type] || map.npc;
  return (
    <span className={`text-[9px] px-1.5 py-0.5 rounded-sm uppercase font-typewriter font-bold border border-black shrink-0 ${cls}`}>
      {type}
    </span>
  );
}

// HP bar visual
function HpBar({ current, max }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (current / max) * 100)) : 0;
  const color = pct > 50 ? 'bg-[#2A6B60]' : pct > 25 ? 'bg-[#D99F26]' : 'bg-[#E65A2B]';
  return (
    <div className="w-full h-1 dark:bg-[#2D3732] bg-[#C8BFB0] rounded-full overflow-hidden">
      <div className={`h-full ${color} transition-all duration-300`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export default function CombatTracker({
  gameSystem = 'coc',
  combatState,
  characters = [],
  _activeCharacterId,
  onSelectCharacter,
  onUpdateCombatant,
  onUpdateCharacter,
  onNextTurn,
  onPrevTurn,
  _onResetCombat,
  onAddCombatant,
  onRemoveCombatant,
  onClearAllCombatants
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [addName, setAddName] = useState('');
  const [addDex, setAddDex] = useState(50);
  const [addHp, setAddHp] = useState(10);
  const [addSan, setAddSan] = useState(50);
  const [addType, setAddType] = useState('monster');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // PF2E 3-Action Economy tracker state per combatant ID
  const [actionsRemainingMap, setActionsRemainingMap] = useState({});

  const toggleActionMarker = (combatantId, actionIndex) => {
    setActionsRemainingMap((prev) => {
      const currentActions = prev[combatantId] !== undefined ? prev[combatantId] : 3;
      const newActions = currentActions === actionIndex + 1 ? actionIndex : actionIndex + 1;
      return { ...prev, [combatantId]: newActions };
    });
  };

  // Sort combatants according to active game system
  const sortedCombatants = [...(combatState.combatants || [])].sort((a, b) => {
    if (gameSystem === 'cyberpunk') {
      const initA = (parseInt(a.ref ?? a.dex ?? 8, 10) || 0) + (parseInt(a.combatAwareness ?? 0, 10) || 0) + (parseInt(a.initRoll ?? 5, 10) || 0);
      const initB = (parseInt(b.ref ?? b.dex ?? 8, 10) || 0) + (parseInt(b.combatAwareness ?? 0, 10) || 0) + (parseInt(b.initRoll ?? 5, 10) || 0);
      return initB - initA;
    } else if (gameSystem === 'pf2e') {
      const initA = (parseInt(a.perception ?? a.dex ?? 5, 10) || 0) + (parseInt(a.initRoll ?? 10, 10) || 0);
      const initB = (parseInt(b.perception ?? b.dex ?? 5, 10) || 0) + (parseInt(b.initRoll ?? 10, 10) || 0);
      return initB - initA;
    } else {
      // CoC 7e: DEX order (+50 for firearm readying)
      const dexA = (parseInt(a.dex, 10) || 0) + (a.readyingFirearm ? 50 : 0);
      const dexB = (parseInt(b.dex, 10) || 0) + (b.readyingFirearm ? 50 : 0);
      return dexB - dexA;
    }
  });

  const activeIndex = combatState.activeTurnIndex || 0;
  const activeCombatant = sortedCombatants[activeIndex] || null;

  // Keyboard shortcut: Space or N for Next Turn (when focus is not in an input/textarea/select)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const activeEl = document.activeElement;
      const tag = activeEl?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || activeEl?.isContentEditable) {
        return;
      }
      if (sortedCombatants.length === 0) return;

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        onNextTurn();
      } else if (e.code === 'Space' && tag !== 'BUTTON' && tag !== 'A') {
        e.preventDefault();
        onNextTurn();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNextTurn, sortedCombatants.length]);

  // Characters not yet in combat
  const availableInvestigators = characters.filter(ch =>
    !combatState.combatants.some(c => c.characterId === ch.id)
  );

  const handleHpChange = (combatant, nextHpRaw) => {
    const maxHp = parseInt(combatant.hpMax, 10) || 999;
    const parsed = nextHpRaw === '' ? 0 : parseInt(nextHpRaw, 10);
    const clamped = isNaN(parsed) ? 0 : Math.max(0, Math.min(maxHp, parsed));
    onUpdateCombatant(combatant.id, { hpCurrent: clamped });

    if (onUpdateCharacter && combatant.characterId) {
      const linked = characters.find((ch) => ch.id === combatant.characterId);
      if (linked) {
        onUpdateCharacter({
          ...linked,
          hp: { ...(linked.hp || { max: maxHp }), current: clamped }
        });
      }
    }
  };

  const handleAddInvestigator = (character) => {
    const newEntry = {
      id: `cmb-${Date.now()}-${character.id}`,
      characterId: character.id,
      name: character.name,
      type: character.type || 'investigator',
      dex: character.stats?.DEX || character.stats?.REF || 50,
      ref: character.stats?.REF || 8,
      perception: character.stats?.WIS || 6,
      combatAwareness: character.stats?.CA || 0,
      initRoll: gameSystem === 'cyberpunk' ? 5 : gameSystem === 'pf2e' ? 10 : 0,
      readyingFirearm: false,
      hpCurrent: character.hp?.current || 10,
      hpMax: character.hp?.max || 10,
      sanityCurrent: character.sanity?.current || 50,
      sanityMax: character.sanity?.max || 99,
      status: { fightingBack: false, dodging: false, outOfAmmo: false }
    };
    onAddCombatant(newEntry);
  };

  const handleCreateCustom = () => {
    if (!addName.trim()) return;
    const parsedStat = parseInt(addDex, 10) || (gameSystem === 'coc' ? 50 : 6);
    const parsedHp = parseInt(addHp, 10) || 10;
    const newEntry = {
      id: `cmb-custom-${Date.now()}`,
      characterId: null,
      name: addName.trim(),
      type: addType,
      dex: parsedStat,
      ref: gameSystem === 'cyberpunk' ? parsedStat : 8,
      perception: gameSystem === 'pf2e' ? parsedStat : 6,
      combatAwareness: 0,
      initRoll: gameSystem === 'cyberpunk' ? 5 : gameSystem === 'pf2e' ? 10 : 0,
      readyingFirearm: false,
      hpCurrent: parsedHp,
      hpMax: parsedHp,
      sanityCurrent: parseInt(addSan, 10) || 50,
      sanityMax: 99,
      status: { fightingBack: false, dodging: false, outOfAmmo: false }
    };
    onAddCombatant(newEntry);
    setAddName('');
    setAddSan(50);
    setShowAddForm(false);
  };

  const handlePopulateAllRoster = () => {
    characters.forEach((ch) => {
      if (!combatState.combatants.some(c => c.characterId === ch.id)) {
        handleAddInvestigator(ch);
      }
    });
  };

  const isCyber = gameSystem === 'cyberpunk';
  const isPf2e = gameSystem === 'pf2e';

  return (
    <div className={`p-4 rounded-sm border-2 space-y-4 shadow-retro transition-colors duration-200 ${
      isCyber
        ? 'dark:bg-[#040710] bg-[#f8fafc] dark:text-[#c8d8e8] text-[#0f172a] border-[#00e5ff] font-cyber'
        : isPf2e
        ? 'dark:bg-[#160f04] bg-[#f0e6d0] dark:text-[#e8d5b0] text-[#2a1f0f] border-[#c8a84b] font-chronicle'
        : 'dark:bg-[#1C2320] bg-[#EBE4D4] dark:text-[#EBE6DB] text-[#161B18] dark:border-[#090C0A] border-[#1C201D]'
    }`}>
      {/* Header Bar */}
      <div className={`flex items-center justify-between gap-2 border-b-2 pb-2.5 ${
        isCyber ? 'border-[#1a2e4a]' : isPf2e ? 'dark:border-[#3d2e1a] border-[#c8a84b]/40' : 'dark:border-[#090C0A] border-[#1C201D]'
      }`}>
        <div className="flex items-center gap-2 min-w-0">
          <div className={`w-6 h-6 rounded-sm border-2 flex items-center justify-center font-bold shadow-retro-sm shrink-0 ${
            isCyber
              ? 'bg-[#e60037] text-white border-[#00e5ff]'
              : isPf2e
              ? 'bg-[#c8a84b] text-[#160f04] border-[#8b2020]'
              : 'bg-[#E65A2B] text-white border-[#090C0A]'
          }`}>
            <Swords className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
          <h2 className={`text-xs font-bold uppercase tracking-wider truncate ${
            isCyber ? 'text-[#00e5ff]' : isPf2e ? 'text-[#c8a84b]' : 'font-display'
          }`}>
            {isCyber ? 'STREET COMBAT TRACKER' : isPf2e ? 'PATHFINDER ENCOUNTER TRACKER' : 'TACTICAL COMBAT CONSOLE'}
          </h2>
        </div>

        {/* Round Counter & Navigation */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-sm border font-typewriter text-xs ${
            isCyber
              ? 'dark:bg-[#070d18] bg-[#f1f5f9] dark:border-[#1a2e4a] border-[#cbd5e1]'
              : isPf2e
              ? 'dark:bg-[#0e0a02] bg-[#faf6ee] dark:border-[#3d2e1a] border-[#c8a84b]/40'
              : 'dark:bg-[#141816] bg-[#FAF6EE] dark:border-[#2D3732] border-[#1C201D]'
          }`}>
            <span className="text-[10px] opacity-80 uppercase">ROUND</span>
            <span className={`font-bold ${isCyber ? 'text-[#00e5ff]' : isPf2e ? 'text-[#c8a84b]' : 'text-[#D99F26]'}`}>{combatState.round || 1}</span>
          </div>

          <button
            type="button"
            onClick={onPrevTurn}
            title="Previous Turn"
            aria-label="Previous Turn"
            className={`p-1.5 rounded-sm border btn-retro cursor-pointer ${
              isCyber
                ? 'dark:bg-[#070d18] bg-[#f1f5f9] dark:border-[#1a2e4a] border-[#cbd5e1] hover:border-[#00e5ff]'
                : isPf2e
                ? 'dark:bg-[#0e0a02] bg-[#faf6ee] dark:border-[#3d2e1a] border-[#c8a84b]/40 hover:border-[#c8a84b]'
                : 'dark:border-[#090C0A] border-[#1C201D] dark:bg-[#252E2A] bg-[#FAF6EE] hover:bg-[#D99F26]'
            }`}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onNextTurn}
            title="Next Turn (Shortcut: N or Space)"
            aria-label="Next Turn"
            className={`px-2 py-1 rounded-sm border font-bold text-xs uppercase btn-retro flex items-center gap-1 cursor-pointer ${
              isCyber
                ? 'bg-[#e60037] text-white border-[#00e5ff]'
                : isPf2e
                ? 'bg-[#c8a84b] text-[#160f04] border-[#8b2020]'
                : 'border-black bg-[#E65A2B] text-white'
            }`}
          >
            <span>NEXT</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live region announcing active turn */}
      <div aria-live="polite" className="sr-only">
        {activeCombatant
          ? `Round ${combatState.round || 1}. Active turn: ${activeCombatant.name}.`
          : 'No combatants in initiative order.'}
      </div>

      {/* Roster Auto-Populate Button */}
      {characters.length > 0 && availableInvestigators.length > 0 && (
        <button
          type="button"
          onClick={handlePopulateAllRoster}
          className={`w-full py-1.5 px-2 rounded-sm border text-[11px] font-typewriter font-bold flex items-center justify-center gap-1.5 btn-retro cursor-pointer ${
            isCyber
              ? 'dark:bg-[#070d18] bg-[#f1f5f9] dark:border-[#1a2e4a] border-[#cbd5e1] hover:border-[#00e5ff]'
              : isPf2e
              ? 'dark:bg-[#0e0a02] bg-[#faf6ee] dark:border-[#3d2e1a] border-[#c8a84b]/40 hover:border-[#c8a84b]'
              : 'dark:border-[#2D3732] border-[#1C201D] dark:bg-[#141816] bg-[#FAF6EE] hover:border-[#E65A2B]'
          }`}
        >
          <Users className={`w-3.5 h-3.5 ${isCyber ? 'text-[#00e5ff]' : isPf2e ? 'text-[#c8a84b]' : 'text-[#E65A2B]'}`} />
          <span>ADD ALL UNADDED CHARACTERS TO COMBAT ({availableInvestigators.length})</span>
        </button>
      )}

      {/* Combatants List */}
      <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
        {sortedCombatants.length === 0 ? (
          <div className="text-center py-6 text-xs opacity-75 font-typewriter uppercase border border-dashed rounded-sm">
            No combatants in initiative order. Add characters below.
          </div>
        ) : (
          sortedCombatants.map((c, idx) => {
            const isActive = idx === activeIndex;
            const effDex = (parseInt(c.dex, 10) || 0) + (c.readyingFirearm ? 50 : 0);
            const cyberRef = parseInt(c.ref ?? c.dex ?? 8, 10) || 0;
            const cyberCa = parseInt(c.combatAwareness ?? 0, 10) || 0;
            const cyberRoll = parseInt(c.initRoll ?? 5, 10) || 0;
            const cyberTotal = cyberRef + cyberCa + cyberRoll;
            const pf2ePerc = parseInt(c.perception ?? c.dex ?? 5, 10) || 0;
            const pf2eRoll = parseInt(c.initRoll ?? 10, 10) || 0;
            const pf2eTotal = pf2ePerc + pf2eRoll;
            const actionsLeft = actionsRemainingMap[c.id] !== undefined ? actionsRemainingMap[c.id] : 3;

            const activeBorderCls = isCyber
              ? 'border-[#00e5ff] dark:bg-[#070d18] bg-[#f1f5f9] shadow-[0_0_10px_rgba(0,229,255,0.2)] translate-x-1'
              : isPf2e
              ? 'border-[#c8a84b] dark:bg-[#0e0a02] bg-[#faf6ee] shadow-[0_0_10px_rgba(200,168,75,0.2)] translate-x-1'
              : 'border-[#E65A2B] dark:bg-[#141816] bg-[#FAF6EE] shadow-[0_0_10px_rgba(230,90,43,0.25)] translate-x-1';

            const inactiveBorderCls = isCyber
              ? 'dark:border-[#1a2e4a] border-[#cbd5e1] dark:bg-[#070d18]/50 bg-[#f1f5f9]/50 hover:border-[#00e5ff]'
              : isPf2e
              ? 'dark:border-[#3d2e1a] border-[#c8a84b]/40 dark:bg-[#0e0a02]/50 bg-[#faf6ee]/50 hover:border-[#c8a84b]'
              : 'dark:border-[#2D3732] border-[#1C201D] dark:bg-[#141816]/50 bg-[#FAF6EE]/50 hover:border-[#D99F26]';

            return (
              <div
                key={c.id}
                className={`p-2.5 rounded-sm border-2 transition-all duration-200 space-y-2 ${
                  isActive ? activeBorderCls : inactiveBorderCls
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    {/* Active turn indicator */}
                    <div className={`w-2 h-2 rounded-full shrink-0 ${
                      isActive
                        ? isCyber ? 'bg-[#00e5ff] animate-pulse' : isPf2e ? 'bg-[#c8a84b] animate-pulse' : 'bg-[#E65A2B] animate-pulse'
                        : 'bg-transparent'
                    }`} />

                    {c.characterId ? (
                      <button
                        type="button"
                        onClick={() => onSelectCharacter(c.characterId)}
                        className="text-left min-w-0 flex-1 cursor-pointer rounded-sm focus-visible:outline-none"
                        title={`Select ${c.name}'s character sheet`}
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-xs uppercase font-display truncate">{c.name}</span>
                          <TypeBadge type={c.type} gameSystem={gameSystem} />
                        </div>
                        <div className="text-[10px] font-typewriter opacity-80 flex items-center gap-2 mt-0.5 flex-wrap">
                          <span>
                            {isCyber
                              ? `INIT: ${cyberTotal} (REF ${cyberRef})`
                              : isPf2e
                              ? `INIT: ${pf2eTotal} (PERC +${pf2ePerc})`
                              : `DEX: ${effDex}`}
                          </span>
                          {gameSystem === 'coc' && c.readyingFirearm && (
                            <span className="text-[#E65A2B] font-bold">[READIED +50]</span>
                          )}
                        </div>
                      </button>
                    ) : (
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-xs uppercase font-display truncate">{c.name}</span>
                          <TypeBadge type={c.type} gameSystem={gameSystem} />
                        </div>
                        <div className="text-[10px] font-typewriter opacity-80 flex items-center gap-2 mt-0.5 flex-wrap">
                          <span>
                            {isCyber
                              ? `INIT: ${cyberTotal} (REF ${cyberRef})`
                              : isPf2e
                              ? `INIT: ${pf2eTotal} (PERC +${pf2ePerc})`
                              : `DEX: ${effDex}`}
                          </span>
                          {gameSystem === 'coc' && c.readyingFirearm && (
                            <span className="text-[#E65A2B] font-bold">[READIED +50]</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions & Controls */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {/* PATHFINDER 2E 3-ACTION ECONOMY MARKERS */}
                    {isPf2e && (
                      <div
                        className="flex items-center gap-1 dark:bg-[#160f04] bg-[#f0e6d0] px-1.5 py-1 rounded-sm border dark:border-[#3d2e1a] border-[#c8a84b]/50"
                        title="PF2e 3-Action Economy (Click markers to toggle actions spent)"
                      >
                        {[0, 1, 2].map((actIdx) => (
                          <button
                            key={actIdx}
                            type="button"
                            onClick={() => toggleActionMarker(c.id, actIdx)}
                            aria-label={`Toggle action ${actIdx + 1} for ${c.name}`}
                            aria-pressed={actIdx < actionsLeft}
                            className={`w-7 h-7 text-xs font-bold rounded-sm flex items-center justify-center transition-all cursor-pointer ${
                              actIdx < actionsLeft
                                ? 'bg-[#c8a84b] text-[#160f04] shadow-[0_0_5px_rgba(200,168,75,0.6)]'
                                : 'dark:bg-[#2a1f0f] bg-[#e2d4b7] dark:text-[#C4A77D] text-[#7a6040] opacity-50'
                            }`}
                          >
                            ◆
                          </button>
                        ))}
                      </div>
                    )}

                    {/* CoC Firearm Readied Toggle */}
                    {gameSystem === 'coc' && (
                      <button
                        type="button"
                        onClick={() => onUpdateCombatant(c.id, { readyingFirearm: !c.readyingFirearm })}
                        title="Toggle Readied Firearm (+50 DEX Initiative Boost)"
                        aria-label={`Toggle Readied Firearm (+50 DEX) for ${c.name}`}
                        aria-pressed={Boolean(c.readyingFirearm)}
                        className={`p-1.5 rounded-sm border text-[10px] font-typewriter font-bold flex items-center gap-1 cursor-pointer ${
                          c.readyingFirearm
                            ? 'bg-[#E65A2B] text-white border-black'
                            : 'dark:bg-[#252E2A] bg-[#EFEAD8] dark:text-[#A8B2AC] text-[#5A6861]'
                        }`}
                      >
                        <Crosshair className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Delete Combatant */}
                    <button
                      type="button"
                      onClick={() => onRemoveCombatant(c.id)}
                      title="Remove from Combat"
                      aria-label={`Remove ${c.name} from combat`}
                      className="text-rose-500 hover:text-rose-400 p-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* System-specific Initiative Editors (Cyberpunk / PF2e) */}
                {(isCyber || isPf2e) && (
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-typewriter pt-1 border-t dark:border-white/10 border-black/10">
                    <label className="flex items-center gap-1">
                      <span className="opacity-80 uppercase">{isCyber ? 'd10 Roll:' : 'd20 Roll:'}</span>
                      <input
                        type="number"
                        min={1}
                        max={isCyber ? 10 : 20}
                        value={c.initRoll ?? (isCyber ? 5 : 10)}
                        onChange={(e) => onUpdateCombatant(c.id, { initRoll: parseInt(e.target.value, 10) || 0 })}
                        aria-label={`${c.name} initiative roll`}
                        className={`w-12 px-1 py-0.5 rounded-sm border text-center font-bold ${
                          isCyber
                            ? 'dark:bg-[#040710] bg-white dark:border-[#1a2e4a] border-[#cbd5e1] text-[#00e5ff]'
                            : 'dark:bg-[#160f04] bg-white dark:border-[#3d2e1a] border-[#c8a84b]/50 text-[#c8a84b]'
                        }`}
                      />
                    </label>
                    {isCyber && (
                      <label className="flex items-center gap-1">
                        <span className="opacity-80 uppercase">CA:</span>
                        <input
                          type="number"
                          min={0}
                          max={10}
                          value={c.combatAwareness ?? 0}
                          onChange={(e) => onUpdateCombatant(c.id, { combatAwareness: parseInt(e.target.value, 10) || 0 })}
                          aria-label={`${c.name} combat awareness`}
                          className="w-12 px-1 py-0.5 rounded-sm border dark:bg-[#040710] bg-white dark:border-[#1a2e4a] border-[#cbd5e1] text-[#00e5ff] text-center font-bold"
                        />
                      </label>
                    )}
                  </div>
                )}

                {/* Quick HP adjustment + Fast Delta Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 font-typewriter text-xs">
                  <div className="flex items-center gap-1.5">
                    <Heart className={`w-3.5 h-3.5 shrink-0 ${isCyber ? 'text-[#e60037]' : isPf2e ? 'text-[#8b2020]' : 'text-[#E65A2B]'}`} />
                    <RetroNumberInput
                      min={0}
                      max={c.hpMax || 999}
                      value={c.hpCurrent}
                      onChange={(val) => handleHpChange(c, val)}
                      className="w-20 min-w-[4.5rem]"
                      inputClassName="text-xs py-0.5 px-1 font-bold"
                      aria-label={`${c.name} current HP`}
                    />
                    <span className="text-[11px] opacity-75">/ {c.hpMax}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    {[
                      { label: '-5', delta: -5 },
                      { label: '-1', delta: -1 },
                      { label: '+1', delta: 1 },
                    ].map((btn) => (
                      <button
                        key={btn.label}
                        type="button"
                        onClick={() => handleHpChange(c, (parseInt(c.hpCurrent, 10) || 0) + btn.delta)}
                        aria-label={`${btn.delta > 0 ? 'Heal' : 'Damage'} ${c.name} by ${Math.abs(btn.delta)} HP`}
                        className={`px-2 py-0.5 rounded-sm border text-[10px] font-bold cursor-pointer btn-retro ${
                          isCyber
                            ? 'dark:bg-[#040710] bg-white dark:border-[#1a2e4a] border-[#cbd5e1] hover:border-[#00e5ff]'
                            : isPf2e
                            ? 'dark:bg-[#160f04] bg-white dark:border-[#3d2e1a] border-[#c8a84b]/50 hover:border-[#c8a84b]'
                            : 'dark:bg-[#1C2320] bg-[#EFEAD8] dark:border-[#2D3732] border-[#1C201D] hover:border-[#E65A2B]'
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <HpBar current={c.hpCurrent} max={c.hpMax} />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Custom Combatant Form */}
      {showAddForm ? (
        <div className={`p-3 rounded-sm border-2 space-y-2.5 font-typewriter text-xs ${
          isCyber
            ? 'dark:bg-[#070d18] bg-[#f1f5f9] dark:border-[#1a2e4a] border-[#cbd5e1]'
            : isPf2e
            ? 'dark:bg-[#0e0a02] bg-[#faf6ee] dark:border-[#3d2e1a] border-[#c8a84b]/50'
            : 'dark:border-[#2D3732] border-[#1C201D] dark:bg-[#141816] bg-[#FAF6EE]'
        }`}>
          <div className={`font-bold uppercase text-[11px] ${
            isCyber ? 'text-[#00e5ff]' : isPf2e ? 'text-[#c8a84b]' : 'text-[#D99F26]'
          }`}>Add Custom Combatant</div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Name..."
              aria-label="Combatant name"
              value={addName}
              onChange={(e) => setAddName(e.target.value)}
              className="px-2 py-1 rounded-sm dark:bg-[#1C2320] bg-[#EBE4D4] border dark:border-[#2D3732] border-[#1C201D]"
            />
            <select
              value={addType}
              onChange={(e) => setAddType(e.target.value)}
              aria-label="Combatant type"
              className="px-2 py-1 rounded-sm dark:bg-[#1C2320] bg-[#EBE4D4] border dark:border-[#2D3732] border-[#1C201D]"
            >
              <option value="monster">Monster / Enemy</option>
              <option value="npc">NPC</option>
              <option value="investigator">Ally / Player</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] block opacity-80">
                {isCyber ? 'REF STAT' : isPf2e ? 'PERCEPTION MOD' : 'DEX STAT'}
              </label>
              <input
                type="number"
                value={addDex}
                onChange={(e) => setAddDex(e.target.value)}
                className="w-full px-2 py-1 rounded-sm dark:bg-[#1C2320] bg-[#EBE4D4] border dark:border-[#2D3732] border-[#1C201D]"
              />
            </div>
            <div>
              <label className="text-[10px] block opacity-80">MAX HP</label>
              <input
                type="number"
                value={addHp}
                onChange={(e) => setAddHp(e.target.value)}
                className="w-full px-2 py-1 rounded-sm dark:bg-[#1C2320] bg-[#EBE4D4] border dark:border-[#2D3732] border-[#1C201D]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleCreateCustom}
              className={`flex-1 py-1.5 font-bold rounded-sm border btn-retro cursor-pointer ${
                isCyber
                  ? 'bg-[#e60037] text-white border-[#00e5ff]'
                  : isPf2e
                  ? 'bg-[#c8a84b] text-[#160f04] border-[#8b2020]'
                  : 'bg-[#E65A2B] text-white border-black'
              }`}
            >
              ADD TO COMBAT
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="py-1.5 px-3 opacity-80 hover:opacity-100 cursor-pointer"
            >
              CANCEL
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className={`flex-1 py-1.5 rounded-sm border text-xs font-bold uppercase flex items-center justify-center gap-1 btn-retro cursor-pointer ${
              isCyber
                ? 'dark:bg-[#070d18] bg-[#f1f5f9] dark:border-[#1a2e4a] border-[#cbd5e1] hover:border-[#00e5ff]'
                : isPf2e
                ? 'dark:bg-[#0e0a02] bg-[#faf6ee] dark:border-[#3d2e1a] border-[#c8a84b]/40 hover:border-[#c8a84b]'
                : 'dark:border-[#2D3732] border-[#1C201D] dark:bg-[#141816] bg-[#FAF6EE]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>ADD COMBATANT</span>
          </button>

          {confirmClearAll ? (
            <div className="flex items-center gap-1 font-typewriter text-[10px]">
              <button
                type="button"
                onClick={() => {
                  onClearAllCombatants();
                  setConfirmClearAll(false);
                }}
                className="px-2 py-1.5 rounded-sm bg-[#E65A2B] text-[#F4EFE3] font-bold border border-[#090C0A] cursor-pointer"
              >
                CONFIRM
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="px-1.5 py-1.5 dark:text-[#A8B2AC] text-[#5A6861] cursor-pointer"
              >
                CANCEL
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => sortedCombatants.length > 0 && setConfirmClearAll(true)}
              disabled={sortedCombatants.length === 0}
              title="Clear All Combatants"
              aria-label="Clear All Combatants"
              className="p-1.5 rounded-sm border dark:border-[#2D3732] border-[#1C201D] dark:bg-[#141816] bg-[#FAF6EE] text-rose-500 hover:text-rose-400 disabled:opacity-40 btn-retro cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
