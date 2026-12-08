import React, { useState, useRef, useEffect } from 'react';
import { Plus, Search, Upload, X, AlertTriangle } from 'lucide-react';
import { DEFAULT_COC_SKILLS } from '../utils/cocRules';
import { GAME_SYSTEMS } from '../data/gameSystems';
import SegmentedControl from './SegmentedControl';

const FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'investigator', label: 'PCs' },
  { value: 'npc', label: 'NPCs' },
  { value: 'monster', label: 'Threats' },
];

export default function CharacterManager({
  gameSystem = 'coc',
  characters,
  activeCharacterId,
  onSelectCharacter,
  onAddCharacter,
}) {
  const pdfInputRef = useRef(null);
  const modalRef = useRef(null);
  const previouslyFocusedRef = useRef(null);
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [pdfError, setPdfError] = useState(null);

  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('investigator');
  const [newOccupation, setNewOccupation] = useState('');
  const [newExtraField, setNewExtraField] = useState('');

  const sysConfig = GAME_SYSTEMS[gameSystem] || GAME_SYSTEMS.coc;
  const terms = sysConfig.terms || GAME_SYSTEMS.coc.terms;

  useEffect(() => {
    if (!showAddModal) return undefined;

    previouslyFocusedRef.current = document.activeElement;
    const modalEl = modalRef.current;
    const focusableSelector =
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    if (modalEl) {
      const focusable = modalEl.querySelectorAll(focusableSelector);
      if (focusable.length > 0) focusable[0].focus();
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowAddModal(false);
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
      if (previouslyFocusedRef.current && typeof previouslyFocusedRef.current.focus === 'function') {
        previouslyFocusedRef.current.focus();
      }
    };
  }, [showAddModal]);

  const handlePdfUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPdfError(null);
    try {
      const { parsePdfInvestigator } = await import('../utils/pdfParser');
      const investigator = await parsePdfInvestigator(file);
      onAddCharacter(investigator);
      onSelectCharacter(investigator.id);
    } catch (err) {
      setPdfError(err.message || 'Failed to parse PDF character sheet.');
    }
    e.target.value = '';
  };

  const filteredCharacters = characters.filter((c) => {
    const matchesType = filterType === 'all' ? true : c.type === filterType;
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.occupation || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  const handleCreateCharacter = (e) => {
    e.preventDefault();
    if (!newName.trim()) return;

    let defaultStats, defaultHp, defaultSanity, defaultMp, defaultLuck, defaultResidence;

    if (gameSystem === 'cyberpunk') {
      defaultStats = { INT: 7, REF: 8, DEX: 7, TECH: 6, COOL: 7, WILL: 7, LUCK: 7, MOVE: 7, BODY: 7, EMP: 6 };
      defaultHp = { current: 35, max: 35 };
      defaultSanity = { current: 70, max: 100 };
      defaultMp = { current: 10, max: 10 };
      defaultLuck = 70;
      defaultResidence = newExtraField.trim() || 'Night City';
    } else if (gameSystem === 'pf2e') {
      defaultStats = { STR: 14, DEX: 14, CON: 14, INT: 10, WIS: 12, CHA: 10 };
      defaultHp = { current: 24, max: 24, temp: 0 };
      defaultSanity = { current: 1, max: 3 };
      defaultMp = { current: 2, max: 2 };
      defaultLuck = 50;
      defaultResidence = newExtraField.trim() || 'Absalom, Inner Sea';
    } else {
      defaultStats = { STR: 50, CON: 50, SIZ: 50, DEX: 50, APP: 50, INT: 50, POW: 50, EDU: 50 };
      defaultHp = { current: 10, max: 10 };
      defaultSanity = { current: 50, max: 99, starting: 50, tempThreshold: 10 };
      defaultMp = { current: 10, max: 10 };
      defaultLuck = 50;
      defaultResidence = newExtraField.trim() || 'Arkham, MA';
    }

    const defaultOcc =
      newOccupation.trim() ||
      (gameSystem === 'cyberpunk'
        ? 'Solo / Mercenary'
        : gameSystem === 'pf2e'
        ? 'Adventurer'
        : 'Private Investigator');

    const newChar = {
      id: `char-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: newName.trim(),
      type: newType,
      occupation: defaultOcc,
      age: 30,
      residence: defaultResidence,
      stats: defaultStats,
      hp: defaultHp,
      sanity: defaultSanity,
      mp: defaultMp,
      luck: defaultLuck,
      conditions: {
        majorWound: false,
        unconscious: false,
        dying: false,
        tempInsane: false,
        indefinitelyInsane: false,
      },
      skills:
        gameSystem === 'coc'
          ? DEFAULT_COC_SKILLS.map((s) => ({ name: s.name, value: s.base, checked: false }))
          : [{ name: 'Perception', value: gameSystem === 'cyberpunk' ? 12 : 6, checked: false }],
      weapons: [],
      backstory: '',
      gear: '',
    };

    onAddCharacter(newChar);
    onSelectCharacter(newChar.id);
    setNewName('');
    setNewOccupation('');
    setNewExtraField('');
    setShowAddModal(false);
  };

  return (
    <div className="world-panel flex flex-col overflow-hidden max-h-full">
      {/* Header & Search */}
      <div className="p-3 border-b border-[var(--border-subtle)] space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-[16px] font-semibold text-[var(--text-primary)]">
            Roster
          </h2>
          <span className="text-[13px] text-[var(--text-muted)] tabular">
            {characters.length}
          </span>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search characters..."
            aria-label="Search characters"
            className="w-full min-h-[38px] pl-8 pr-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-surface"
          />
        </div>

        <SegmentedControl
          options={FILTER_OPTIONS}
          value={filterType}
          onChange={setFilterType}
          ariaLabel="Filter roster by role"
          size="sm"
          fullWidth
        />
      </div>

      {/* Vertical Roster List */}
      <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)]">
        {filteredCharacters.length === 0 ? (
          <div className="p-6 text-center text-[13px] text-[var(--text-muted)]">
            No matching characters.
          </div>
        ) : (
          filteredCharacters.map((char) => {
            const isSelected = char.id === activeCharacterId;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => onSelectCharacter(char.id)}
                className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 cursor-pointer transition-surface relative ${
                  isSelected
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'hover:bg-[var(--bg-hover)] text-[var(--text-primary)]'
                }`}
              >
                {isSelected && (
                  <span
                    className="absolute left-0 inset-y-1.5 w-[3px] rounded-r bg-[var(--accent)]"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <div className="text-[14px] font-medium truncate">{char.name}</div>
                  <div className="text-[12px] text-[var(--text-muted)] truncate">
                    {char.occupation || char.type || 'Character'}
                  </div>
                </div>
                <div className="text-right tabular shrink-0 text-[12px] text-[var(--text-muted)]">
                  <div>
                    <span className="text-[var(--text-primary)] font-medium">{char.hp?.current ?? 0}</span>
                    /{char.hp?.max ?? 0} HP
                  </div>
                  {char.sanity && (
                    <div>
                      <span className="text-[var(--text-primary)] font-medium">{char.sanity.current ?? 0}</span>{' '}
                      {gameSystem === 'coc' ? 'SAN' : gameSystem === 'cyberpunk' ? 'HUM' : 'HPt'}
                    </div>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      {pdfError && (
        <div
          role="alert"
          className="px-3 py-2 bg-[var(--status-danger)]/15 border-t border-[var(--status-danger)]/40 text-[12px] text-[var(--text-primary)] flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-[var(--status-danger)] shrink-0" />
            <span>{pdfError}</span>
          </span>
          <button type="button" onClick={() => setPdfError(null)} aria-label="Dismiss error" className="p-0.5">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Pinned Footer Actions */}
      <div className="p-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="world-btn-primary flex-1 min-h-[38px] px-3 py-1.5 text-[13px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-surface"
        >
          <Plus className="w-4 h-4" />
          <span>New character</span>
        </button>
        {gameSystem === 'coc' && (
          <button
            type="button"
            onClick={() => pdfInputRef.current?.click()}
            title="Import fillable PDF character sheet"
            aria-label="Import PDF sheet"
            className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[13px] inline-flex items-center justify-center cursor-pointer transition-surface"
          >
            <Upload className="w-4 h-4" />
          </button>
        )}
        <input
          ref={pdfInputRef}
          type="file"
          accept=".pdf"
          onChange={handlePdfUpload}
          className="hidden"
        />
      </div>

      {/* Create Character Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-character-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
        >
          <div
            ref={modalRef}
            className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-xl overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h3 id="create-character-title" className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
                {terms.newDossier}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCharacter} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="new-char-name" className="block text-[13px] font-medium text-[var(--text-primary)]">
                  Character name
                </label>
                <input
                  id="new-char-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Dr. Henry Armitage"
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-[14px] text-[var(--text-primary)] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="new-char-type" className="block text-[13px] font-medium text-[var(--text-primary)]">
                    Role
                  </label>
                  <select
                    id="new-char-type"
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-[14px] text-[var(--text-primary)] outline-none"
                  >
                    <option value="investigator">{terms.playerTitle}</option>
                    <option value="npc">NPC</option>
                    <option value="monster">Threat / Monster</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="new-char-occ" className="block text-[13px] font-medium text-[var(--text-primary)]">
                    Occupation / Class
                  </label>
                  <input
                    id="new-char-occ"
                    type="text"
                    value={newOccupation}
                    onChange={(e) => setNewOccupation(e.target.value)}
                    placeholder="e.g. Professor"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-[14px] text-[var(--text-primary)] outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="new-char-loc" className="block text-[13px] font-medium text-[var(--text-primary)]">
                  Origin / Residence
                </label>
                <input
                  id="new-char-loc"
                  type="text"
                  value={newExtraField}
                  onChange={(e) => setNewExtraField(e.target.value)}
                  placeholder={gameSystem === 'cyberpunk' ? 'Night City' : gameSystem === 'pf2e' ? 'Absalom' : 'Arkham, MA'}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-[14px] text-[var(--text-primary)] outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[14px] text-[var(--text-primary)] cursor-pointer transition-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[14px] font-medium cursor-pointer transition-surface"
                >
                  Create character
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
