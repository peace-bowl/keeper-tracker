import React, { useState, useEffect, useRef } from 'react';
import { Crown, User, Loader2, Search, X, AlertTriangle, UserCheck, ArrowRight } from 'lucide-react';
import { GAME_SYSTEMS } from '../data/gameSystems';
import { FIREBASE_CONFIGURED } from '../firebase';
import { lookupRoom } from '../utils/useFirebaseSync';
import SegmentedControl from './SegmentedControl';
import WorldEmblem from './WorldEmblem';
import { WORLD_META } from '../data/worldMeta';

const SYSTEM_OPTIONS = [
  { value: 'coc', label: 'Call of Cthulhu 7e' },
  { value: 'cyberpunk', label: 'Cyberpunk RED' },
  { value: 'pf2e', label: 'Pathfinder 2e' },
];

export default function SystemAndRoleSelectScreen({ onSelectGameAndRole, onJoinRoomAsPlayer }) {
  const [selectedSystem, setSelectedSystem] = useState('coc');
  const activeSystemConfig = GAME_SYSTEMS[selectedSystem] || GAME_SYSTEMS.coc;
  const worldMeta = WORLD_META[selectedSystem] || WORLD_META.coc;

  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [isSearchingRoom, setIsSearchingRoom] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [foundRoomData, setFoundRoomData] = useState(null);
  const modalCloseRef = useRef(null);
  const previousFocusRef = useRef(null);
  const searchRequestIdRef = useRef(0);

  // Reflect selected ruleset live in document tokens
  useEffect(() => {
    document.documentElement.setAttribute('data-game-system', selectedSystem);
  }, [selectedSystem]);

  // Modal Escape & focus management
  useEffect(() => {
    if (!foundRoomData) {
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
      return;
    }

    previousFocusRef.current = document.activeElement;
    const focusTimer = setTimeout(() => modalCloseRef.current?.focus(), 0);
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setFoundRoomData(null);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [foundRoomData]);

  const handleSearchRoom = async (e) => {
    e.preventDefault();
    const code = roomCodeInput.toUpperCase().trim();
    if (code.length !== 6) {
      setSearchError('Room code must be 6 characters (e.g. ABCD12).');
      return;
    }

    if (!FIREBASE_CONFIGURED) {
      setSearchError('Cloud sync is not enabled on this server. Play locally or import a campaign file.');
      return;
    }

    const reqId = ++searchRequestIdRef.current;
    setIsSearchingRoom(true);
    setSearchError(null);

    try {
      const result = await lookupRoom(code);
      if (reqId !== searchRequestIdRef.current) return;

      if (result.exists && result.data) {
        const chars = result.data.characters || [];
        if (chars.length === 0) {
          setSearchError(`Room "${code}" has no characters yet. Ask your Game Master to add one.`);
        } else {
          setFoundRoomData({
            roomCode: code,
            characters: chars,
            system: result.data.gameSystem || selectedSystem,
          });
        }
      } else {
        setSearchError(`Room "${code}" not found. Check the code with your Game Master.`);
      }
    } catch (err) {
      if (reqId !== searchRequestIdRef.current) return;
      console.error('[Campaign Desk] Room search failed:', err);
      setSearchError(err.message || 'Could not connect to room. Check your internet connection.');
    } finally {
      if (reqId === searchRequestIdRef.current) {
        setIsSearchingRoom(false);
      }
    }
  };

  const handleSelectCharacterToFollow = (character) => {
    if (onJoinRoomAsPlayer && foundRoomData) {
      onJoinRoomAsPlayer({
        roomCode: foundRoomData.roomCode,
        character,
        gameSystem: foundRoomData.system || selectedSystem,
      });
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col items-center justify-center px-4 py-8 sm:px-6">
      <main className="w-full max-w-3xl space-y-7">
        {/* World Masthead */}
        <header className="space-y-3 text-center flex flex-col items-center">
          <WorldEmblem gameSystem={selectedSystem} className="w-10 h-10" />
          <h1 className="font-editorial text-4xl sm:text-5xl leading-[1.05] text-[var(--text-primary)]">
            {worldMeta.deskTitle}
          </h1>
          <p className="text-[15px] text-[var(--text-muted)] max-w-lg mx-auto">
            {worldMeta.settingLine}
          </p>
          <div className="world-rule max-w-xs mt-1" aria-hidden="true" />
        </header>

        {/* Ruleset Switcher */}
        <div className="flex flex-col items-center gap-2">
          <SegmentedControl
            options={SYSTEM_OPTIONS}
            value={selectedSystem}
            onChange={setSelectedSystem}
            ariaLabel="Select game system"
            size="sm"
          />
        </div>

        {/* Two Equal-Height Role Entry Panels */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4" aria-label="Choose your role">
          <div className="world-panel world-panel-chamfer p-6 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[var(--accent)]">
                <Crown className="w-5 h-5" />
                <h2 className="font-editorial text-xl text-[var(--text-primary)]">
                  {activeSystemConfig.roleLabels.gm}
                </h2>
              </div>
              <p className="text-[14px] text-[var(--text-muted)] leading-relaxed">
                {worldMeta.gmSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectGameAndRole(selectedSystem, 'keeper')}
              className="world-btn-primary w-full min-h-[44px] px-4 py-2.5 font-medium text-[14px] inline-flex items-center justify-center gap-2 cursor-pointer transition-surface"
            >
              <span>Open {activeSystemConfig.roleLabels.gm} desk</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="world-panel world-panel-chamfer p-6 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[var(--accent-secondary)]">
                <User className="w-5 h-5" />
                <h2 className="font-editorial text-xl text-[var(--text-primary)]">
                  {activeSystemConfig.roleLabels.player}
                </h2>
              </div>
              <p className="text-[14px] text-[var(--text-muted)] leading-relaxed">
                {worldMeta.playerSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectGameAndRole(selectedSystem, 'investigator')}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-[var(--radius-control)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] text-[var(--text-primary)] font-medium text-[14px] inline-flex items-center justify-center gap-2 cursor-pointer transition-surface"
            >
              <span>Open player sheet</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Inline Live Room Join */}
        <section className="border-t border-[var(--border-subtle)] pt-6" aria-label="Join a live room">
          <form
            onSubmit={handleSearchRoom}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                Join a live room
              </h2>
              <p className="text-[13px] text-[var(--text-muted)]">
                Enter the 6-character code from your Game Master to sync your character.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                type="text"
                maxLength={6}
                value={roomCodeInput}
                onChange={(e) => {
                  setRoomCodeInput(e.target.value.toUpperCase());
                  setSearchError(null);
                }}
                placeholder="ABCD12"
                aria-label="6-character room code"
                className="w-32 min-h-[44px] px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--accent)] text-center tabular text-[15px] font-semibold tracking-widest uppercase text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/50 outline-none transition-surface"
              />
              <button
                type="submit"
                disabled={isSearchingRoom || roomCodeInput.trim().length < 6}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[14px] font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:pointer-events-none transition-surface"
              >
                {isSearchingRoom ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>Join room</span>
              </button>
            </div>
          </form>

          {searchError && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 px-3 py-2 text-[13px] text-[var(--text-primary)]"
            >
              <AlertTriangle className="w-4 h-4 text-[var(--status-danger)] shrink-0 mt-0.5" />
              <span>{searchError}</span>
            </div>
          )}
        </section>
      </main>

      {/* Room Character Picker Modal */}
      {foundRoomData && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="room-picker-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFoundRoomData(null);
          }}
        >
          <div className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-xl overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div>
                <h3 id="room-picker-title" className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
                  Select your character
                </h3>
                <p className="text-[13px] text-[var(--text-muted)] tabular">
                  Room {foundRoomData.roomCode}
                </p>
              </div>
              <button
                ref={modalCloseRef}
                type="button"
                onClick={() => setFoundRoomData(null)}
                aria-label="Close modal"
                className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)]">
              {foundRoomData.characters.map((char) => (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => handleSelectCharacterToFollow(char)}
                  className="w-full py-3 px-2 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-hover)] rounded-lg cursor-pointer transition-surface"
                >
                  <div className="min-w-0">
                    <div className="text-[15px] font-medium text-[var(--text-primary)] truncate">
                      {char.name}
                    </div>
                    <div className="text-[13px] text-[var(--text-muted)] truncate">
                      {char.occupation || char.type || 'Character'}
                    </div>
                  </div>
                  <UserCheck className="w-4 h-4 text-[var(--status-ok)] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
