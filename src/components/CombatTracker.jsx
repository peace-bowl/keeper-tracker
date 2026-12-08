import React, { useState, useEffect } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  Plus,
  RotateCcw,
  Trash2,
  Crosshair,
  Users,
} from 'lucide-react';
import RetroNumberInput from './RetroNumberInput';

function HpBar({ current, max }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (current / max) * 100)) : 0;
  const color =
    pct > 50
      ? 'bg-[var(--status-ok)]'
      : pct > 25
      ? 'bg-[var(--status-warn)]'
      : 'bg-[var(--status-danger)]';
  return (
    <div className="w-full h-1 bg-[var(--bg-elevated)] rounded-full overflow-hidden">
      <div
        className={`h-full ${color} transition-[width] duration-200`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function CombatTracker({
  gameSystem = 'coc',
  combatState,
  characters = [],
  onSelectCharacter,
  onUpdateCombatant,
  onUpdateCharacter,
  onNextTurn,
  onPrevTurn,
  onAddCombatant,
  onRemoveCombatant,
  onClearAllCombatants,
  embedded = false,
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [addName, setAddName] = useState('');
  const [addDex, setAddDex] = useState(50);
  const [addHp, setAddHp] = useState(10);
  const addSan = 50;
  const [addType, setAddType] = useState('monster');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [actionsRemainingMap, setActionsRemainingMap] = useState({});

  const toggleActionMarker = (combatantId, actionIndex) => {
    setActionsRemainingMap((prev) => {
      const currentActions = prev[combatantId] !== undefined ? prev[combatantId] : 3;
      const newActions = currentActions === actionIndex + 1 ? actionIndex : actionIndex + 1;
      return { ...prev, [combatantId]: newActions };
    });
  };

  const sortedCombatants = [...(combatState.combatants || [])].sort((a, b) => {
    if (gameSystem === 'cyberpunk') {
      const initA =
        (parseInt(a.ref ?? a.dex ?? 8, 10) || 0) +
        (parseInt(a.combatAwareness ?? 0, 10) || 0) +
        (parseInt(a.initRoll ?? 5, 10) || 0);
      const initB =
        (parseInt(b.ref ?? b.dex ?? 8, 10) || 0) +
        (parseInt(b.combatAwareness ?? 0, 10) || 0) +
        (parseInt(b.initRoll ?? 5, 10) || 0);
      return initB - initA;
    }
    if (gameSystem === 'pf2e') {
      const initA =
        (parseInt(a.perception ?? a.dex ?? 5, 10) || 0) +
        (parseInt(a.initRoll ?? 10, 10) || 0);
      const initB =
        (parseInt(b.perception ?? b.dex ?? 5, 10) || 0) +
        (parseInt(b.initRoll ?? 10, 10) || 0);
      return initB - initA;
    }
    const dexA = (parseInt(a.dex, 10) || 0) + (a.readyingFirearm ? 50 : 0);
    const dexB = (parseInt(b.dex, 10) || 0) + (b.readyingFirearm ? 50 : 0);
    return dexB - dexA;
  });

  const activeIdx =
    sortedCombatants.length > 0 ? (combatState.activeTurnIndex || 0) % sortedCombatants.length : 0;
  const activeCombatant = sortedCombatants[activeIdx];

  useEffect(() => {
    if (sortedCombatants.length === 0) return;
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }
      if (e.code === 'Space' || e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        onNextTurn?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sortedCombatants.length, onNextTurn]);

  const handleHpChange = (combatant, nextHp) => {
    const maxVal = combatant.hpMax ?? combatant.maxHp ?? 999;
    const clamped = Math.max(0, Math.min(maxVal, Number(nextHp) || 0));
    onUpdateCombatant(combatant.id, { hpCurrent: clamped, hp: clamped });
    if (onUpdateCharacter && combatant.characterId) {
      const linkedChar = characters.find((c) => c.id === combatant.characterId);
      if (linkedChar) {
        onUpdateCharacter({
          ...linkedChar,
          hp: { ...(linkedChar.hp || { max: maxVal }), current: clamped },
        });
      }
    }
  };

  const handleCreateCustom = (e) => {
    e.preventDefault();
    if (!addName.trim()) return;
    const hpVal = Number(addHp) || 10;
    onAddCombatant({
      id: `cmb-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: addName.trim(),
      dex: Number(addDex) || 50,
      ref: Number(addDex) || 8,
      perception: Number(addDex) || 5,
      initRoll: gameSystem === 'pf2e' ? 10 : gameSystem === 'cyberpunk' ? 5 : 0,
      combatAwareness: 0,
      hpCurrent: hpVal,
      hpMax: hpVal,
      hp: hpVal,
      maxHp: hpVal,
      sanityCurrent: Number(addSan) || 50,
      type: addType,
      readyingFirearm: false,
      acted: false,
    });
    setAddName('');
    setShowAddForm(false);
  };

  const handlePopulateAllRoster = () => {
    const existingIds = new Set((combatState.combatants || []).map((c) => c.characterId));
    characters.forEach((char) => {
      if (!existingIds.has(char.id)) {
        const curHp = char.hp?.current ?? 10;
        const mHp = char.hp?.max ?? 10;
        onAddCombatant({
          id: `cmb-${char.id}-${Date.now()}`,
          characterId: char.id,
          name: char.name,
          dex: char.stats?.DEX ?? 50,
          ref: char.stats?.REF ?? char.stats?.DEX ?? 8,
          perception: char.stats?.WIS ?? 5,
          initRoll: gameSystem === 'pf2e' ? 10 : gameSystem === 'cyberpunk' ? 5 : 0,
          combatAwareness: 0,
          hpCurrent: curHp,
          hpMax: mHp,
          hp: curHp,
          maxHp: mHp,
          sanityCurrent: char.sanity?.current ?? 50,
          type: char.type || 'investigator',
          readyingFirearm: false,
          acted: false,
        });
      }
    });
  };

  return (
    <div
      className={
        embedded
          ? 'space-y-3'
          : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-3'
      }
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-editorial text-[18px] font-semibold text-[var(--text-primary)]">
            Combat tracker
          </h2>
          <p className="text-[12px] text-[var(--text-muted)] tabular" aria-live="polite">
            Round {combatState.round || 1}
            {activeCombatant ? ` · ${activeCombatant.name}'s turn` : ' · No active combatants'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="min-h-[34px] px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[13px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer transition-surface"
          >
            <Plus className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Add</span>
          </button>

          {sortedCombatants.length > 0 && !confirmClearAll && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              aria-label="Clear all combatants"
              title="Clear all combatants"
              className="min-h-[34px] min-w-[34px] rounded-md text-[var(--text-muted)] hover:text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10 inline-flex items-center justify-center cursor-pointer transition-surface"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {confirmClearAll && (
        <div className="p-2.5 rounded-lg bg-[var(--status-danger)]/10 border border-[var(--status-danger)]/30 flex items-center justify-between gap-2 text-[13px]">
          <span>Clear all combatants?</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onClearAllCombatants?.();
                setConfirmClearAll(false);
              }}
              className="px-2.5 py-1 rounded bg-[var(--status-danger)] text-white text-[12px] font-medium cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearAll(false)}
              className="px-2.5 py-1 rounded bg-[var(--bg-elevated)] text-[var(--text-primary)] text-[12px] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Turn Controls */}
      {sortedCombatants.length > 0 && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevTurn}
            aria-label="Previous turn"
            className="min-h-[38px] px-3 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] inline-flex items-center justify-center cursor-pointer transition-surface"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onNextTurn}
            className="flex-1 min-h-[38px] px-3 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-surface"
          >
            <span>Next turn</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Add Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateCustom}
          className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5"
        >
          <button
            type="button"
            onClick={handlePopulateAllRoster}
            className="w-full min-h-[34px] px-3 py-1.5 rounded-md bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-surface"
          >
            <Users className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Add all roster characters</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Combatant name"
              aria-label="Combatant name"
              value={addName}
              onChange={(e) => setAddName(e.target.value)}
              className="col-span-2 min-h-[36px] px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              required
            />
            <div className="space-y-1">
              <label className="block text-[12px] text-[var(--text-muted)]">
                {gameSystem === 'cyberpunk' ? 'REF' : gameSystem === 'pf2e' ? 'Percep.' : 'DEX'}
              </label>
              <RetroNumberInput value={addDex} max={99} onChange={setAddDex} className="w-full" />
            </div>
            <div className="space-y-1">
              <label className="block text-[12px] text-[var(--text-muted)]">Max HP</label>
              <RetroNumberInput value={addHp} max={999} onChange={setAddHp} className="w-full" />
            </div>
            <select
              value={addType}
              onChange={(e) => setAddType(e.target.value)}
              aria-label="Combatant type"
              className="min-h-[36px] px-2.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] outline-none"
            >
              <option value="monster">Threat</option>
              <option value="npc">NPC</option>
              <option value="investigator">Player</option>
            </select>
            <button
              type="submit"
              className="min-h-[36px] px-3 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer"
            >
              Add custom
            </button>
          </div>
        </form>
      )}

      {/* Combatants List */}
      {sortedCombatants.length === 0 ? (
        <div className="py-8 text-center space-y-2 border border-dashed border-[var(--border-subtle)] rounded-lg">
          <p className="text-[13px] text-[var(--text-muted)]">No combatants in initiative.</p>
          {characters.length > 0 && (
            <button
              type="button"
              onClick={handlePopulateAllRoster}
              className="min-h-[34px] px-3 py-1.5 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-surface"
            >
              <Users className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Pull party from roster</span>
            </button>
          )}
        </div>
      ) : (
        <div className="border border-[var(--border-subtle)] rounded-lg divide-y divide-[var(--border-subtle)] overflow-hidden">
          {sortedCombatants.map((c, idx) => {
            const isActive = idx === activeIdx;
            const actionsLeft = actionsRemainingMap[c.id] !== undefined ? actionsRemainingMap[c.id] : 3;
            const curHp = c.hpCurrent ?? c.hp ?? 0;
            const maxHp = c.hpMax ?? c.maxHp ?? 10;

            return (
              <div
                key={c.id}
                className={`p-2.5 space-y-2 transition-surface ${
                  isActive ? 'bg-[var(--accent-soft)]' : 'bg-[var(--bg-surface)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => c.characterId && onSelectCharacter?.(c.characterId)}
                    className="min-w-0 text-left flex-1 cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      {isActive && (
                        <span className="w-2 h-2 rounded-full bg-[var(--accent)] shrink-0" />
                      )}
                      <span className="text-[14px] font-medium text-[var(--text-primary)] truncate">
                        {c.name}
                      </span>
                    </div>
                    <div className="text-[12px] text-[var(--text-muted)] tabular">
                      {gameSystem === 'coc'
                        ? `DEX ${c.dex}${c.readyingFirearm ? ' (+50)' : ''}`
                        : `Init ${(c.initRoll ?? 0) + (c.ref ?? c.perception ?? 0)}`}
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {gameSystem === 'coc' && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCombatant(c.id, { readyingFirearm: !c.readyingFirearm })
                        }
                        aria-pressed={!!c.readyingFirearm}
                        aria-label={`Toggle readied firearm (+50 DEX) for ${c.name}`}
                        title="+50 DEX for readied firearm"
                        className={`min-w-[30px] min-h-[30px] rounded border inline-flex items-center justify-center cursor-pointer transition-surface ${
                          c.readyingFirearm
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Crosshair className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onRemoveCombatant(c.id)}
                      aria-label={`Remove ${c.name} from combat`}
                      className="min-w-[30px] min-h-[30px] rounded text-[var(--text-muted)] hover:text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10 inline-flex items-center justify-center cursor-pointer transition-surface"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* HP Controls + Bar */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <RetroNumberInput
                      value={curHp}
                      max={999}
                      onChange={(val) => handleHpChange(c, val)}
                      ariaLabel={`${c.name} HP`}
                      className="w-20 min-w-[4.5rem]"
                      inputClassName="text-[13px] font-semibold"
                    />
                    <span className="text-[12px] text-[var(--text-muted)] tabular">
                      /{maxHp}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {[-5, -1, 1].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => handleHpChange(c, curHp + d)}
                        className="min-h-[28px] px-1.5 rounded bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[12px] tabular text-[var(--text-primary)] cursor-pointer"
                      >
                        {d > 0 ? `+${d}` : d}
                      </button>
                    ))}
                  </div>
                </div>

                {gameSystem === 'pf2e' && (
                  <div className="flex items-center gap-1.5 text-[12px] text-[var(--text-muted)]">
                    <span>Actions:</span>
                    {[0, 1, 2].map((i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => toggleActionMarker(c.id, i)}
                        aria-label={`Action ${i + 1}`}
                        className={`w-6 h-6 rounded border cursor-pointer transition-surface ${
                          i < actionsLeft
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                            : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
                        }`}
                      >
                        ◆
                      </button>
                    ))}
                  </div>
                )}

                <HpBar current={curHp} max={maxHp} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
