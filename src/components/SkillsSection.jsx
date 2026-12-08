import React, { useState } from 'react';
import { Search, Plus, Dices, Trash2 } from 'lucide-react';
import { getStatBreakdown } from '../utils/cocRules';
import RetroNumberInput from './RetroNumberInput';

export default function SkillsSection({
  gameSystem = 'coc',
  skills,
  onUpdateSkill,
  onAddSkill,
  onDeleteSkill,
  _onDeleteSkill,
  onTriggerRoll,
}) {
  const handleDeleteSkill = onDeleteSkill || _onDeleteSkill;
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCheckedOnly, setFilterCheckedOnly] = useState(false);
  const [showAddSkill, setShowAddSkill] = useState(false);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillValue, setNewSkillValue] = useState(20);

  const filteredSkills = skills.filter((s) => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesChecked = filterCheckedOnly ? s.checked : true;
    return matchesSearch && matchesChecked;
  });

  const handleCreateSkill = (e) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    onAddSkill({
      name: newSkillName.trim(),
      value: Number(newSkillValue),
      checked: false,
      isCustom: true,
    });
    setNewSkillName('');
    setShowAddSkill(false);
  };

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search skills..."
            aria-label="Search skills"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full min-h-[38px] pl-8 pr-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-surface"
          />
        </div>

        <div className="flex items-center gap-3">
          {gameSystem === 'coc' && (
            <label className="flex items-center gap-2 text-[13px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={filterCheckedOnly}
                onChange={(e) => setFilterCheckedOnly(e.target.checked)}
                className="accent-[var(--accent)] rounded"
              />
              <span>Checked only</span>
            </label>
          )}

          <button
            type="button"
            onClick={() => setShowAddSkill((v) => !v)}
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[13px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-surface"
          >
            <Plus className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Add skill</span>
          </button>
        </div>
      </div>

      {/* Add Custom Skill Form */}
      {showAddSkill && (
        <form
          onSubmit={handleCreateSkill}
          className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[180px] space-y-1">
            <label htmlFor="new-skill-name" className="block text-[12px] text-[var(--text-muted)]">
              Skill name
            </label>
            <input
              id="new-skill-name"
              type="text"
              placeholder="e.g. Cryptography"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              className="w-full min-h-[36px] px-3 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-[13px] text-[var(--text-primary)] outline-none"
              required
            />
          </div>
          <div className="w-24 space-y-1">
            <label className="block text-[12px] text-[var(--text-muted)]">Value</label>
            <RetroNumberInput
              min={0}
              max={99}
              value={newSkillValue}
              onChange={(val) => setNewSkillValue(val)}
              ariaLabel="New skill base value"
              className="w-full"
            />
          </div>
          <button
            type="submit"
            className="min-h-[36px] px-3.5 py-1.5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer transition-surface"
          >
            Save
          </button>
        </form>
      )}

      {/* 2-Column Hairline Skills List */}
      {filteredSkills.length === 0 ? (
        <div className="py-8 text-center text-[13px] text-[var(--text-muted)]">
          No skills match your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 border border-[var(--border-subtle)] rounded-lg divide-y divide-[var(--border-subtle)] overflow-hidden">
          {filteredSkills.map((skill) => {
            const breakdown = getStatBreakdown(skill.value);
            return (
              <div
                key={skill.name}
                className="px-3 py-2 flex items-center justify-between gap-2 bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)]/50 transition-surface xl:odd:border-r xl:odd:border-[var(--border-subtle)]"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {gameSystem === 'coc' && (
                    <input
                      type="checkbox"
                      checked={!!skill.checked}
                      onChange={(e) => onUpdateSkill(skill.name, { checked: e.target.checked })}
                      aria-label={`Mark ${skill.name} for development`}
                      title="Development check"
                      className="accent-[var(--accent)] shrink-0 cursor-pointer"
                    />
                  )}
                  <span className="text-[14px] text-[var(--text-primary)] truncate">
                    {skill.name}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {gameSystem === 'coc' && (
                    <span
                      className="hidden sm:inline text-[12px] text-[var(--text-muted)] tabular w-10 text-right shrink-0"
                      title="Hard (1/2) and Extreme (1/5)"
                    >
                      {breakdown.hard}/{breakdown.extreme}
                    </span>
                  )}

                  <RetroNumberInput
                    value={skill.value}
                    max={99}
                    onChange={(val) => onUpdateSkill(skill.name, { value: Number(val) || 0 })}
                    ariaLabel={`${skill.name} value`}
                    className="w-[4.75rem]"
                    inputClassName="text-[13px] font-semibold"
                  />

                  <button
                    type="button"
                    onClick={() => onTriggerRoll(skill.name, skill.value)}
                    aria-label={`Roll ${skill.name}`}
                    title={`Roll ${skill.name}`}
                    className="min-w-[34px] min-h-[34px] rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--accent)] text-[var(--text-muted)] hover:text-[var(--accent-fg)] border border-[var(--border-subtle)] inline-flex items-center justify-center cursor-pointer transition-surface"
                  >
                    <Dices className="w-3.5 h-3.5" />
                  </button>

                  {skill.isCustom && handleDeleteSkill && (
                    <button
                      type="button"
                      onClick={() => handleDeleteSkill(skill.name)}
                      aria-label={`Delete ${skill.name}`}
                      title={`Delete ${skill.name}`}
                      className="min-w-[32px] min-h-[32px] rounded-md text-[var(--text-muted)] hover:text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10 inline-flex items-center justify-center cursor-pointer transition-surface"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
