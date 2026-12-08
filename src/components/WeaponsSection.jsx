import React, { useState } from 'react';
import { Plus, Dices, Trash2, Minus } from 'lucide-react';
import { getDamageBonusAndBuild } from '../utils/cocRules';
import RetroNumberInput from './RetroNumberInput';

export default function WeaponsSection({
  character,
  onUpdateWeapon,
  onAddWeapon,
  onDeleteWeapon,
  onTriggerRoll,
}) {
  const [showAddWeapon, setShowAddWeapon] = useState(false);
  const [name, setName] = useState('');
  const [skillName, setSkillName] = useState('Handgun');
  const [skillValue, setSkillValue] = useState(50);
  const [damage, setDamage] = useState('1D10');
  const [range, setRange] = useState('15 yds');
  const [ammoMax, setAmmoMax] = useState(6);

  const { db, build } = getDamageBonusAndBuild(character.stats?.STR, character.stats?.SIZ);

  const handleCreateWeapon = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    onAddWeapon({
      id: `wep-${Date.now()}`,
      name: name.trim(),
      skillName,
      skillValue: Number(skillValue),
      damage,
      range,
      attacksPerRound: '1 (2)',
      ammoCurrent: Number(ammoMax),
      ammoMax: Number(ammoMax),
      malfunction: 98,
    });

    setName('');
    setShowAddWeapon(false);
  };

  const handleAmmoAdjust = (weapon, delta) => {
    if (!weapon.id) return;
    const newAmmo = Math.max(0, Math.min(weapon.ammoMax || 99, (weapon.ammoCurrent ?? 0) + delta));
    onUpdateWeapon(weapon.id, { ammoCurrent: newAmmo });
  };

  const weapons = character.weapons || [];

  return (
    <div className="space-y-4">
      {/* Combat Stats Summary + Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-4 text-[13px]">
          <span>
            <span className="text-[var(--text-muted)]">Damage bonus: </span>
            <span className="font-semibold text-[var(--text-primary)] tabular">{db}</span>
          </span>
          <span className="text-[var(--border-strong)]" aria-hidden="true">·</span>
          <span>
            <span className="text-[var(--text-muted)]">Build: </span>
            <span className="font-semibold text-[var(--text-primary)] tabular">{build}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowAddWeapon((v) => !v)}
          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[13px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-surface"
        >
          <Plus className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>Add weapon</span>
        </button>
      </div>

      {/* Inline Add Weapon Form */}
      {showAddWeapon && (
        <form
          onSubmit={handleCreateWeapon}
          className="p-4 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label htmlFor="wep-name" className="block text-[12px] text-[var(--text-muted)]">
                Weapon name
              </label>
              <input
                id="wep-name"
                type="text"
                placeholder="e.g. .38 Revolver"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full min-h-[36px] px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-[13px] text-[var(--text-primary)] outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="wep-skill" className="block text-[12px] text-[var(--text-muted)]">
                Skill & value
              </label>
              <div className="flex gap-1.5">
                <input
                  id="wep-skill"
                  type="text"
                  value={skillName}
                  onChange={(e) => setSkillName(e.target.value)}
                  className="flex-1 min-w-0 min-h-[36px] px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-[13px] text-[var(--text-primary)] outline-none"
                />
                <RetroNumberInput
                  value={skillValue}
                  max={99}
                  onChange={(v) => setSkillValue(v)}
                  ariaLabel="Weapon skill value"
                  className="w-20"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="wep-dmg" className="block text-[12px] text-[var(--text-muted)]">
                Damage & range
              </label>
              <div className="flex gap-1.5">
                <input
                  id="wep-dmg"
                  type="text"
                  value={damage}
                  onChange={(e) => setDamage(e.target.value)}
                  placeholder="1D10"
                  className="w-1/2 min-h-[36px] px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-[13px] text-[var(--text-primary)] tabular outline-none"
                />
                <input
                  type="text"
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                  placeholder="15 yds"
                  aria-label="Weapon range"
                  className="w-1/2 min-h-[36px] px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-[13px] text-[var(--text-primary)] outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[12px] text-[var(--text-muted)]">Max ammo</label>
              <div className="flex items-center gap-2">
                <RetroNumberInput
                  value={ammoMax}
                  max={999}
                  onChange={(v) => setAmmoMax(v)}
                  ariaLabel="Max ammo"
                  className="w-24"
                />
                <button
                  type="submit"
                  className="flex-1 min-h-[36px] px-3 py-1.5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer transition-surface"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Flat Hairline Weapons List */}
      {weapons.length === 0 ? (
        <div className="py-10 text-center text-[13px] text-[var(--text-muted)]">
          No weapons equipped yet. Add one above to roll attacks.
        </div>
      ) : (
        <div className="border border-[var(--border-subtle)] rounded-lg divide-y divide-[var(--border-subtle)] overflow-hidden">
          {weapons.map((w, index) => (
            <div
              key={w.id || `${w.name}-${index}`}
              className="p-3.5 bg-[var(--bg-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-[15px] font-medium text-[var(--text-primary)]">{w.name}</div>
                <div className="text-[13px] text-[var(--text-muted)] tabular flex flex-wrap gap-x-3 gap-y-0.5">
                  <span>{w.skillName || 'Attack'} {w.skillValue ?? 50}%</span>
                  <span>Dmg {w.damage || '1D6'}</span>
                  {w.range && <span>Range {w.range}</span>}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {w.ammoMax > 0 && w.id && (
                  <div className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleAmmoAdjust(w, -1)}
                      aria-label={`Spend 1 ammo for ${w.name}`}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-surface"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2 text-[13px] tabular text-[var(--text-primary)]">
                      {w.ammoCurrent ?? w.ammoMax}/{w.ammoMax}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAmmoAdjust(w, 1)}
                      aria-label={`Reload 1 ammo for ${w.name}`}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-surface"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onTriggerRoll(`${w.name} (${w.skillName || 'Attack'})`, w.skillValue ?? 50)}
                  className="min-h-[36px] px-3 py-1.5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-surface"
                >
                  <Dices className="w-3.5 h-3.5" />
                  <span>Attack</span>
                </button>

                {w.id && onDeleteWeapon && (
                  <button
                    type="button"
                    onClick={() => onDeleteWeapon(w.id)}
                    aria-label={`Delete ${w.name}`}
                    className="min-w-[36px] min-h-[36px] rounded-md text-[var(--text-muted)] hover:text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10 inline-flex items-center justify-center cursor-pointer transition-surface"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
