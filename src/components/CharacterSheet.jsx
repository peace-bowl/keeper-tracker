import React, { useState, useEffect } from 'react';
import { User, Trash2, Plus, X, Dices } from 'lucide-react';
import { getStatBreakdown, getDerivedSecondaryStats, getMovementRate } from '../utils/cocRules';
import SkillsSection from './SkillsSection';
import WeaponsSection from './WeaponsSection';
import RetroNumberInput from './RetroNumberInput';
import SegmentedControl from './SegmentedControl';
import { GAME_SYSTEMS } from '../data/gameSystems';

const SHEET_TABS = [
  { value: 'skills', label: 'Attributes & Skills' },
  { value: 'weapons', label: 'Attacks' },
  { value: 'notes', label: 'Notes & Gear' },
];

export default function CharacterSheet({
  gameSystem = 'coc',
  character,
  onUpdateCharacter,
  onDeleteCharacter,
  onTriggerRoll,
  controlledTab,
  hideTabsOnMobile = false,
}) {
  const [activeTab, setActiveTab] = useState('skills');
  const [showAddCustomCond, setShowAddCustomCond] = useState(false);
  const [newCustomCondName, setNewCustomCondName] = useState('');
  const [confirmPurge, setConfirmPurge] = useState(false);

  useEffect(() => {
    setConfirmPurge(false);
  }, [character?.id]);

  const sysConfig = GAME_SYSTEMS[gameSystem] || GAME_SYSTEMS.coc;
  const terms = sysConfig.terms || GAME_SYSTEMS.coc.terms;
  const effectiveTab = controlledTab || activeTab;

  if (!character) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center text-[var(--text-muted)]">
        <User className="w-10 h-10 mb-3 opacity-50" />
        <p className="font-editorial text-lg text-[var(--text-primary)]">{terms.noDossierSelected}</p>
        <p className="text-[14px] mt-1">Select a character from the roster or create a new one.</p>
      </div>
    );
  }

  const { maxHp, maxMp, maxSan, majorWoundThreshold } = getDerivedSecondaryStats(
    character.stats?.CON ?? 50,
    character.stats?.SIZ ?? 50,
    character.stats?.POW ?? 50,
    character.skills?.find((s) => s.name === 'Cthulhu Mythos')?.value || 0
  );

  const mov = getMovementRate(
    character.stats?.STR ?? 50,
    character.stats?.SIZ ?? 50,
    character.stats?.DEX ?? 50,
    character.age
  );

  const handleStatChange = (statKey, val) => {
    const num = Math.max(0, Math.min(99, parseInt(val, 10) || 0));
    onUpdateCharacter({
      ...character,
      stats: { ...character.stats, [statKey]: num },
    });
  };

  const handleSecondaryChange = (field, subField, val) => {
    const num = parseInt(val, 10) || 0;
    if (subField) {
      onUpdateCharacter({
        ...character,
        [field]: { ...character[field], [subField]: num },
      });
    } else {
      onUpdateCharacter({ ...character, [field]: num });
    }
  };

  const adjustVital = (field, delta, maxVal) => {
    const current = Number(character[field]?.current ?? 0);
    const maxLimit = maxVal ?? character[field]?.max ?? 999;
    const next = Math.max(0, Math.min(maxLimit, current + delta));
    handleSecondaryChange(field, 'current', next);
  };

  const toggleCondition = (condKey) => {
    onUpdateCharacter({
      ...character,
      conditions: {
        ...character.conditions,
        [condKey]: !character.conditions?.[condKey],
      },
    });
  };

  const handleAddCustomCondition = (e) => {
    if (e) e.preventDefault();
    const trimmed = newCustomCondName.trim();
    if (!trimmed) return;
    const newCond = {
      id: `custom-cond-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: trimmed,
      active: true,
    };
    onUpdateCharacter({
      ...character,
      customConditions: [...(character.customConditions || []), newCond],
    });
    setNewCustomCondName('');
    setShowAddCustomCond(false);
  };

  const toggleCustomCondition = (condId) => {
    onUpdateCharacter({
      ...character,
      customConditions: (character.customConditions || []).map((c) =>
        c.id === condId ? { ...c, active: !c.active } : c
      ),
    });
  };

  const removeCustomCondition = (e, condId) => {
    e.stopPropagation();
    onUpdateCharacter({
      ...character,
      customConditions: (character.customConditions || []).filter((c) => c.id !== condId),
    });
  };

  const statEntries = Object.entries(character.stats || {});
  const roleLabel =
    character.type === 'monster'
      ? 'Threat'
      : character.type === 'npc'
      ? 'NPC'
      : terms.playerTitle;

  const cocConditions = [
    { key: 'majorWound', label: 'Major wound' },
    { key: 'unconscious', label: 'Unconscious' },
    { key: 'dying', label: 'Dying' },
    { key: 'tempInsane', label: 'Temp. insane' },
    { key: 'indefinitelyInsane', label: 'Indef. insane' },
  ];

  const systemConditions =
    gameSystem === 'coc'
      ? cocConditions
      : gameSystem === 'cyberpunk'
      ? [
          { key: 'majorWound', label: 'Seriously wounded' },
          { key: 'dying', label: 'Mortally wounded' },
        ]
      : [
          { key: 'majorWound', label: 'Wounded' },
          { key: 'dying', label: 'Dying' },
        ];

  return (
    <div className="divide-y divide-[var(--border-subtle)]">
      {/* 1. Identity Header */}
      <header className="px-4 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <input
            type="text"
            value={character.name || ''}
            onChange={(e) => onUpdateCharacter({ ...character, name: e.target.value })}
            aria-label="Character name"
            className="w-full font-editorial text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] leading-tight text-[var(--text-primary)] bg-transparent border-b border-transparent hover:border-[var(--border-subtle)] focus:border-[var(--accent)] outline-none pb-0.5 transition-surface"
          />
          <p className="text-[13px] text-[var(--text-muted)] flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>{character.occupation || 'Unassigned'}</span>
            <span aria-hidden="true">·</span>
            <span>{roleLabel}</span>
            {character.age && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular">Age {character.age}</span>
              </>
            )}
            {gameSystem === 'coc' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular" title="Movement rate">
                  Mov {mov}
                </span>
              </>
            )}
          </p>
        </div>

        {/* Two-step Delete Guard */}
        <div className="shrink-0 flex items-center gap-2">
          {!confirmPurge ? (
            <button
              type="button"
              onClick={() => setConfirmPurge(true)}
              className="min-h-[36px] px-3 py-1.5 rounded-md text-[13px] text-[var(--text-muted)] hover:text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10 inline-flex items-center gap-1.5 cursor-pointer transition-surface"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{terms.purgeDossier}</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onDeleteCharacter(character.id);
                  setConfirmPurge(false);
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-md bg-[var(--status-danger)] text-white text-[13px] font-medium cursor-pointer"
              >
                Confirm delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmPurge(false)}
                className="min-h-[36px] px-3 py-1.5 rounded-md bg-[var(--bg-elevated)] text-[var(--text-primary)] text-[13px] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </header>
      <div className="world-rule !border-t-0" aria-hidden="true" />

      {/* 2. Vitals Strip (4 Hairline Columns) */}
      <section aria-label="Character vitals" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
        {/* HP */}
        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between text-[13px] text-[var(--text-muted)]">
            <span className="font-medium text-[var(--text-primary)]">Health (HP)</span>
            {gameSystem === 'coc' && (
              <span className="tabular text-[12px]" title="Major Wound threshold (half max HP)">
                MW {majorWoundThreshold}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RetroNumberInput
              value={character.hp?.current ?? 0}
              max={999}
              onChange={(val) => handleSecondaryChange('hp', 'current', val)}
              ariaLabel="Current HP"
              className="w-24"
            />
            <span className="text-[13px] text-[var(--text-muted)] tabular">
              / {character.hp?.max ?? maxHp}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {[-5, -1, 1].map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() => adjustVital('hp', delta, character.hp?.max ?? maxHp)}
                className="min-h-[30px] px-2 py-0.5 rounded bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[12px] tabular text-[var(--text-primary)] cursor-pointer transition-surface"
              >
                {delta > 0 ? `+${delta}` : delta}
              </button>
            ))}
          </div>
        </div>

        {/* Sanity / Humanity / Hero Points */}
        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between text-[13px] text-[var(--text-muted)]">
            <span className="font-medium text-[var(--text-primary)]">
              {gameSystem === 'coc' ? 'Sanity' : gameSystem === 'cyberpunk' ? 'Humanity' : 'Hero points'}
            </span>
            <span className="tabular text-[12px]">
              Max {character.sanity?.max ?? maxSan}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RetroNumberInput
              value={character.sanity?.current ?? 0}
              max={999}
              onChange={(val) => handleSecondaryChange('sanity', 'current', val)}
              ariaLabel="Current Sanity"
              className="w-24"
            />
            {gameSystem === 'coc' && (
              <button
                type="button"
                onClick={() => onTriggerRoll('Sanity Check', character.sanity?.current ?? 50)}
                className="min-h-[32px] px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[12px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer transition-surface"
                title="Roll Sanity check"
              >
                <Dices className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Roll</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-1">
            {[-5, -1, 1].map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() => adjustVital('sanity', delta, character.sanity?.max ?? maxSan)}
                className="min-h-[30px] px-2 py-0.5 rounded bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[12px] tabular text-[var(--text-primary)] cursor-pointer transition-surface"
              >
                {delta > 0 ? `+${delta}` : delta}
              </button>
            ))}
          </div>
        </div>

        {/* Magic / Focus */}
        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between text-[13px] text-[var(--text-muted)]">
            <span className="font-medium text-[var(--text-primary)]">
              {gameSystem === 'coc' ? 'Magic (MP)' : gameSystem === 'cyberpunk' ? 'Cyberware' : 'Focus points'}
            </span>
            <span className="tabular text-[12px]">Max {character.mp?.max ?? maxMp}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RetroNumberInput
              value={character.mp?.current ?? 0}
              max={999}
              onChange={(val) => handleSecondaryChange('mp', 'current', val)}
              ariaLabel="Current Magic Points"
              className="w-24"
            />
            <span className="text-[13px] text-[var(--text-muted)] tabular">
              / {character.mp?.max ?? maxMp}
            </span>
          </div>
        </div>

        {/* Luck / Perception */}
        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between text-[13px] text-[var(--text-muted)]">
            <span className="font-medium text-[var(--text-primary)]">
              {gameSystem === 'pf2e' ? 'Perception' : 'Luck'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RetroNumberInput
              value={character.luck ?? 50}
              max={999}
              onChange={(val) => handleSecondaryChange('luck', null, val)}
              ariaLabel="Luck value"
              className="w-24"
            />
            <button
              type="button"
              onClick={() =>
                onTriggerRoll(
                  gameSystem === 'pf2e' ? 'Perception' : 'Luck',
                  character.luck ?? 50
                )
              }
              className="min-h-[32px] px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[12px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer transition-surface"
            >
              <Dices className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Roll</span>
            </button>
          </div>
        </div>
      </section>

      {/* 3. Conditions Strip */}
      <section aria-label="Active conditions" className="px-4 py-3 sm:px-6 flex flex-wrap items-center gap-2">
        <span className="text-[13px] text-[var(--text-muted)] mr-1">Conditions:</span>
        {systemConditions.map((cond) => {
          const isActive = !!character.conditions?.[cond.key];
          return (
            <button
              key={cond.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => toggleCondition(cond.key)}
              className={`min-h-[32px] px-2.5 py-1 rounded-md text-[13px] border cursor-pointer transition-surface ${
                isActive
                  ? 'bg-[var(--status-danger)]/15 border-[var(--status-danger)] text-[var(--text-primary)] font-medium'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cond.label}
            </button>
          );
        })}

        {(character.customConditions || []).map((cond) => (
          <div
            key={cond.id}
            className={`inline-flex items-center rounded-md border text-[13px] overflow-hidden ${
              cond.active
                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--text-primary)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-muted)]'
            }`}
          >
            <button
              type="button"
              aria-pressed={cond.active}
              onClick={() => toggleCustomCondition(cond.id)}
              className="min-h-[32px] px-2.5 py-1 cursor-pointer"
            >
              {cond.name}
            </button>
            <button
              type="button"
              onClick={(e) => removeCustomCondition(e, cond.id)}
              aria-label={`Remove ${cond.name}`}
              className="min-h-[32px] px-1.5 hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {!showAddCustomCond ? (
          <button
            type="button"
            onClick={() => setShowAddCustomCond(true)}
            className="min-h-[32px] px-2.5 py-1 rounded-md border border-dashed border-[var(--border-strong)] text-[13px] text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer transition-surface"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        ) : (
          <form onSubmit={handleAddCustomCondition} className="inline-flex items-center gap-1.5">
            <input
              type="text"
              value={newCustomCondName}
              onChange={(e) => setNewCustomCondName(e.target.value)}
              placeholder="Condition..."
              aria-label="New condition name"
              autoFocus
              className="min-h-[32px] w-32 px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-[13px] text-[var(--text-primary)] outline-none"
            />
            <button
              type="submit"
              className="min-h-[32px] px-2.5 py-1 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] cursor-pointer"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setShowAddCustomCond(false)}
              aria-label="Cancel adding condition"
              className="min-h-[32px] px-2 py-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        )}
      </section>

      {/* 4. Section Tabs */}
      {!hideTabsOnMobile && (
        <div className="px-4 py-2.5 sm:px-6 bg-[var(--bg-surface)]">
          <SegmentedControl
            options={SHEET_TABS}
            value={effectiveTab}
            onChange={setActiveTab}
            ariaLabel="Character sheet sections"
            size="sm"
          />
        </div>
      )}

      {/* 5. Active Sheet Section */}
      <div className="p-4 sm:p-6">
        {effectiveTab === 'skills' && (
          <div className="space-y-6">
            {/* Compact Attributes Strip */}
            <section aria-label="Characteristics">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-editorial text-[18px] font-semibold text-[var(--text-primary)]">
                  Attributes
                </h2>
                <span className="text-[13px] text-[var(--text-muted)]">
                  Click any attribute to roll
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 border border-[var(--border-subtle)] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] overflow-hidden">
                {statEntries.map(([statKey, val]) => {
                  const breakdown = getStatBreakdown(val);
                  return (
                    <div
                      key={statKey}
                      className="p-2.5 flex flex-col items-center gap-1.5 bg-[var(--bg-surface)]"
                    >
                      <button
                        type="button"
                        onClick={() => onTriggerRoll(statKey, val)}
                        className="text-[13px] font-semibold text-[var(--text-muted)] hover:text-[var(--accent)] inline-flex items-center gap-1 cursor-pointer transition-surface"
                        title={`Roll ${statKey}`}
                      >
                        <span>{statKey}</span>
                      </button>
                      <RetroNumberInput
                        value={val}
                        max={99}
                        onChange={(next) => handleStatChange(statKey, next)}
                        ariaLabel={`${statKey} value`}
                        className="w-full max-w-[6.25rem]"
                        inputClassName="text-[14px] font-semibold"
                      />
                      {gameSystem === 'coc' && (
                        <div
                          className="text-[12px] text-[var(--text-muted)] tabular"
                          title="Hard (1/2) and Extreme (1/5) thresholds"
                        >
                          {breakdown.hard} / {breakdown.extreme}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Searchable 2-Column Skills Table */}
            <section aria-label="Skills">
              <h2 className="font-editorial text-[18px] font-semibold text-[var(--text-primary)] mb-3">
                Skills
              </h2>
              <SkillsSection
                gameSystem={gameSystem}
                skills={character.skills || []}
                onUpdateSkill={(skillName, updates) => {
                  onUpdateCharacter({
                    ...character,
                    skills: (character.skills || []).map((s) =>
                      s.name === skillName ? { ...s, ...updates } : s
                    ),
                  });
                }}
                onAddSkill={(newSkill) => {
                  onUpdateCharacter({
                    ...character,
                    skills: [...(character.skills || []), newSkill],
                  });
                }}
                onDeleteSkill={(skillName) => {
                  onUpdateCharacter({
                    ...character,
                    skills: (character.skills || []).filter((s) => s.name !== skillName),
                  });
                }}
                onTriggerRoll={onTriggerRoll}
              />
            </section>
          </div>
        )}

        {effectiveTab === 'weapons' && (
          <WeaponsSection
            character={character}
            onUpdateWeapon={(weaponId, updates) => {
              onUpdateCharacter({
                ...character,
                weapons: (character.weapons || []).map((w) =>
                  w.id === weaponId ? { ...w, ...updates } : w
                ),
              });
            }}
            onAddWeapon={(newWeapon) => {
              onUpdateCharacter({
                ...character,
                weapons: [...(character.weapons || []), newWeapon],
              });
            }}
            onDeleteWeapon={(weaponId) => {
              onUpdateCharacter({
                ...character,
                weapons: (character.weapons || []).filter((w) => w.id !== weaponId),
              });
            }}
            onTriggerRoll={onTriggerRoll}
          />
        )}

        {effectiveTab === 'notes' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl">
            <div className="space-y-2">
              <label
                htmlFor="sheet-backstory"
                className="block font-editorial text-[18px] font-semibold text-[var(--text-primary)]"
              >
                {terms.backstoryLabel}
              </label>
              <textarea
                id="sheet-backstory"
                rows={10}
                value={character.backstory || ''}
                onChange={(e) => onUpdateCharacter({ ...character, backstory: e.target.value })}
                placeholder={terms.notesPlaceholder}
                className="w-full max-w-[65ch] p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none leading-relaxed transition-surface"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="sheet-gear"
                className="block font-editorial text-[18px] font-semibold text-[var(--text-primary)]"
              >
                {terms.inventoryLabel}
              </label>
              <textarea
                id="sheet-gear"
                rows={10}
                value={character.gear || ''}
                onChange={(e) => onUpdateCharacter({ ...character, gear: e.target.value })}
                placeholder={
                  gameSystem === 'cyberpunk'
                    ? 'Cyberware, armor, credchips, gear...'
                    : gameSystem === 'pf2e'
                    ? 'Magical items, potions, adventuring gear...'
                    : 'Equipment, books, keys, personal items...'
                }
                className="w-full max-w-[65ch] p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none leading-relaxed transition-surface"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
