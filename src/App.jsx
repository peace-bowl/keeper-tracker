import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import CharacterManager from './components/CharacterManager';
import CharacterSheet from './components/CharacterSheet';
import TimeTracker from './components/TimeTracker';
import CombatTracker from './components/CombatTracker';
import DiceConsole from './components/DiceConsole';
import CheckRollModal from './components/CheckRollModal';
import TimerAlertModal from './components/TimerAlertModal';
import SystemAndRoleSelectScreen from './components/SystemAndRoleSelectScreen';
import InvestigatorApp from './components/InvestigatorApp';
import ErrorBoundary from './components/ErrorBoundary';
import SyncModal from './components/SyncModal';
import MobileNav from './components/MobileNav';
import UtilityDock from './components/UtilityDock';
import { AlertTriangle, X, Users, Dices, Clock, Swords, User } from 'lucide-react';
import { INITIAL_CAMPAIGN } from './data/defaultCampaign';
import { GAME_SYSTEMS } from './data/gameSystems';
import { loadAndMigrateCampaign } from './utils/schemaMigration';
import { useFirebaseSync } from './utils/useFirebaseSync';
import { useDebouncedStorage } from './utils/useDebouncedStorage';

const KEEPER_MOBILE_TABS = [
  { id: 'sheet',   label: 'Sheet',   icon: User   },
  { id: 'roster',  label: 'Roster',  icon: Users  },
  { id: 'combat',  label: 'Combat',  icon: Swords },
  { id: 'dice',    label: 'Dice',    icon: Dices  },
  { id: 'time',    label: 'Time',    icon: Clock  },
];

const LOCAL_STORAGE_KEY = 'coc_7e_gm_dashboard_state_v1';
const ROLE_STORAGE_KEY = 'coc_7e_selected_role';
const SYSTEM_STORAGE_KEY = 'coc_7e_selected_game_system';

const getCampaignStorageKey = (sys) =>
  sys === 'coc' ? LOCAL_STORAGE_KEY : `${LOCAL_STORAGE_KEY}_${sys}`;

const getDefaultCampaignForSystem = (sys) => {
  const sampleChars = GAME_SYSTEMS[sys]?.sampleCharacters || INITIAL_CAMPAIGN.characters;
  const sysName = GAME_SYSTEMS[sys]?.name;
  return {
    ...INITIAL_CAMPAIGN,
    name: sys === 'coc' ? INITIAL_CAMPAIGN.name : `${sysName || 'TTRPG'} Campaign`,
    characters: sampleChars,
    timers: sys === 'coc' ? INITIAL_CAMPAIGN.timers : [],
  };
};

export default function App() {
  // Game System: 'coc', 'cyberpunk', or 'pf2e'
  const [selectedGameSystem, setSelectedGameSystem] = useState(() => {
    try {
      const savedSys = localStorage.getItem(SYSTEM_STORAGE_KEY);
      if (savedSys && GAME_SYSTEMS[savedSys]) return savedSys;
    } catch {}
    return 'coc';
  });

  // Role: null (show select screen), 'keeper', or 'investigator'
  const [selectedRole, setSelectedRole] = useState(() => {
    try {
      const savedRole = localStorage.getItem(ROLE_STORAGE_KEY);
      if (savedRole === 'keeper' || savedRole === 'investigator') return savedRole;
    } catch {}
    return null;
  });

  const saveCampaignForSystem = useCallback((sys, data) => {
    try {
      localStorage.setItem(getCampaignStorageKey(sys), JSON.stringify(data));
    } catch (err) {
      console.error('Failed to save campaign to localStorage', err);
    }
  }, []);

  const switchSystemCampaign = useCallback((fromSys, toSys, currentData) => {
    saveCampaignForSystem(fromSys, currentData);
    const { campaign: nextCampaign, warningMessage } = loadAndMigrateCampaign(
      getCampaignStorageKey(toSys),
      getDefaultCampaignForSystem(toSys)
    );
    if (warningMessage) {
      setStorageNotice(warningMessage);
    }
    setCampaign(nextCampaign);
    setActiveCharacterId(nextCampaign.characters?.[0]?.id || null);
  }, [saveCampaignForSystem]);

  const handleSelectGameAndRole = (sys, role) => {
    try {
      localStorage.setItem(SYSTEM_STORAGE_KEY, sys);
      localStorage.setItem(ROLE_STORAGE_KEY, role);
    } catch {}
    if (sys !== selectedGameSystem) {
      switchSystemCampaign(selectedGameSystem, sys, campaign);
    }
    setSelectedGameSystem(sys);
    setSelectedRole(role);
  };

  const handleChangeGameSystem = (newSys) => {
    if (newSys === selectedGameSystem) return;
    try {
      localStorage.setItem(SYSTEM_STORAGE_KEY, newSys);
    } catch {}
    switchSystemCampaign(selectedGameSystem, newSys, campaign);
    setSelectedGameSystem(newSys);
  };

  const handleChangeRole = () => {
    try { localStorage.removeItem(ROLE_STORAGE_KEY); } catch {}
    setSelectedRole(null);
  };

  // Sync data-game-system attribute and document.title
  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-game-system', selectedGameSystem);
      const sysName = GAME_SYSTEMS[selectedGameSystem]?.name || 'Campaign Desk';
      document.title = `${sysName} · Campaign Desk`;
    } catch {}
  }, [selectedGameSystem]);

  // Scroll to top when entering Keeper or Investigator view
  useEffect(() => {
    if (selectedRole === 'keeper' || selectedRole === 'investigator') {
      window.scrollTo(0, 0);
    }
  }, [selectedRole]);

  const [storageNotice, setStorageNotice] = useState(null);

  // Load initial campaign from localStorage with schema migration safety
  const [campaign, setCampaign] = useState(() => {
    const { campaign: loaded, warningMessage } = loadAndMigrateCampaign(
      getCampaignStorageKey(selectedGameSystem),
      getDefaultCampaignForSystem(selectedGameSystem)
    );
    if (warningMessage) {
      setTimeout(() => setStorageNotice(warningMessage), 0);
    }
    return loaded;
  });

  const [activeCharacterId, setActiveCharacterId] = useState(() => {
    return campaign.characters?.[0]?.id || null;
  });
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);

  // Firestore remote update handler — merges only changed keys
  const handleRemoteUpdate = useCallback((remotePatch) => {
    if (!remotePatch || typeof remotePatch !== 'object') return;
    const { gameSystem: _ignoredSys, ...campaignPatch } = remotePatch;
    const keys = Object.keys(campaignPatch);
    if (keys.length === 0) return;

    setCampaign((prev) => {
      let changed = false;
      for (let i = 0; i < keys.length; i++) {
        if (prev[keys[i]] !== campaignPatch[keys[i]]) {
          changed = true;
          break;
        }
      }
      return changed ? { ...prev, ...campaignPatch } : prev;
    });
  }, []);

  const { syncStatus, roomCode, setRoomCode } = useFirebaseSync(
    campaign,
    handleRemoteUpdate,
    {
      isKeeper: true,
      enabled: selectedRole === 'keeper',
      gameSystem: selectedGameSystem,
    }
  );

  const [joinedInvestigator, setJoinedInvestigator] = useState(null);

  const handleJoinRoomAsPlayer = ({ roomCode: joinedRoomCode, character, gameSystem: joinedSystem }) => {
    setRoomCode(joinedRoomCode);
    if (joinedSystem && GAME_SYSTEMS[joinedSystem]) {
      setSelectedGameSystem(joinedSystem);
      try { localStorage.setItem(SYSTEM_STORAGE_KEY, joinedSystem); } catch {}
    }
    if (character) {
      setJoinedInvestigator(character);
    }
    setSelectedRole('investigator');
    try { localStorage.setItem(ROLE_STORAGE_KEY, 'investigator'); } catch {}
  };

  const [checkRollState, setCheckRollState] = useState({ isOpen: false, name: '', value: 50 });
  const [isRosterOpen, setIsRosterOpen] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeDockTab, setActiveDockTab] = useState('combat');
  const [diceLog, setDiceLog] = useState([]);
  const [expiredTimers, setExpiredTimers] = useState([]);
  const [mobileKeeperPage, setMobileKeeperPage] = useState('sheet');

  const [theme, setTheme] = useState(() => {
    try {
      const savedTheme = localStorage.getItem('coc_7e_theme');
      if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
    } catch {}
    return 'dark';
  });

  // Sync theme with html root element
  useEffect(() => {
    try {
      localStorage.setItem('coc_7e_theme', theme);
    } catch {}
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Non-blocking auto-save to localStorage with idle scheduling + pagehide flush
  useDebouncedStorage(getCampaignStorageKey(selectedGameSystem), campaign, 400);

  // Handle Time Advancement
  const handleAdvanceTime = (minutesToAdvance) => {
    const currentMs = new Date(campaign.timeState.isoDate).getTime();
    const newMs = currentMs + (minutesToAdvance * 60 * 1000);
    const newIsoDate = new Date(newMs).toISOString();

    const newlyExpired = [];

    const updatedTimers = (campaign.timers || []).map((timer) => {
      // 1 minute = 10 combat rounds (6s/round); hours are converted to minutes on creation,
      // and legacy hour-unit timers are divided by 60.
      const delta =
        timer.unit === 'rounds'
          ? minutesToAdvance * 10
          : timer.unit === 'hours'
          ? minutesToAdvance / 60
          : minutesToAdvance;
      const remaining = Number((timer.remainingMinutes - delta).toFixed(2));
      if (remaining <= 0 && timer.remainingMinutes > 0) {
        newlyExpired.push({ ...timer, remainingMinutes: 0 });
      }
      return {
        ...timer,
        remainingMinutes: Math.max(0, remaining)
      };
    });

    setCampaign((prev) => ({
      ...prev,
      timeState: {
        ...prev.timeState,
        isoDate: newIsoDate
      },
      timers: updatedTimers
    }));

    if (newlyExpired.length > 0) {
      setExpiredTimers((prev) => [...prev, ...newlyExpired]);
    }
  };

  const handleSetDateTime = (newIsoDate, season) => {
    setCampaign((prev) => ({
      ...prev,
      timeState: {
        ...prev.timeState,
        isoDate: newIsoDate,
        ...(season ? { season } : {})
      }
    }));
  };

  const handleAddTimer = (newTimer) => {
    const normalizedTimer =
      newTimer.unit === 'hours'
        ? {
            ...newTimer,
            durationMinutes: (Number(newTimer.durationMinutes) || 0) * 60,
            remainingMinutes: (Number(newTimer.remainingMinutes) || 0) * 60,
            unit: 'minutes',
          }
        : newTimer;

    setCampaign((prev) => ({
      ...prev,
      timers: [...(prev.timers || []), normalizedTimer]
    }));
  };

  const handleDeleteTimer = (timerId) => {
    setCampaign((prev) => ({
      ...prev,
      timers: (prev.timers || []).filter(t => t.id !== timerId)
    }));
    setExpiredTimers((prev) => prev.filter(t => t.id !== timerId));
  };

  const handleExtendTimer = (timerId, extraMins) => {
    setCampaign((prev) => ({
      ...prev,
      timers: (prev.timers || []).map(t => t.id === timerId ? { ...t, remainingMinutes: extraMins, durationMinutes: extraMins } : t)
    }));
    setExpiredTimers((prev) => prev.filter(t => t.id !== timerId));
  };

  const handleDismissTimerAlert = (timerId) => {
    setExpiredTimers((prev) => prev.filter(t => t.id !== timerId));
  };

  const handleUpdateCharacter = (updatedChar) => {
    setCampaign((prev) => ({
      ...prev,
      characters: prev.characters.map(c => c.id === updatedChar.id ? updatedChar : c)
    }));
  };

  const handleAddCharacter = (newChar) => {
    setCampaign((prev) => ({
      ...prev,
      characters: [...prev.characters, newChar]
    }));
    setActiveCharacterId(newChar.id);
  };

  const handleDeleteCharacter = (charId) => {
    setCampaign((prev) => {
      const remaining = prev.characters.filter(c => c.id !== charId);
      return {
        ...prev,
        characters: remaining
      };
    });
    if (activeCharacterId === charId) {
      const nextChar = campaign.characters.find(c => c.id !== charId);
      setActiveCharacterId(nextChar ? nextChar.id : null);
    }
  };

  const handleUpdateCombatant = (combatantId, updates) => {
    setCampaign((prev) => ({
      ...prev,
      combat: {
        ...prev.combat,
        combatants: prev.combat.combatants.map(c => c.id === combatantId ? { ...c, ...updates } : c)
      }
    }));
  };

  const handleNextTurn = () => {
    setCampaign((prev) => {
      const total = prev.combat.combatants.length;
      if (total === 0) return prev;
      let nextIdx = (prev.combat.activeTurnIndex || 0) + 1;
      let nextRound = prev.combat.round || 1;
      if (nextIdx >= total) {
        nextIdx = 0;
        nextRound += 1;
      }
      return {
        ...prev,
        combat: {
          ...prev.combat,
          activeTurnIndex: nextIdx,
          round: nextRound
        }
      };
    });
  };

  const handlePrevTurn = () => {
    setCampaign((prev) => {
      const total = prev.combat.combatants.length;
      if (total === 0) return prev;
      let prevIdx = (prev.combat.activeTurnIndex || 0) - 1;
      let prevRound = prev.combat.round || 1;
      if (prevIdx < 0) {
        prevIdx = Math.max(0, total - 1);
        prevRound = Math.max(1, prevRound - 1);
      }
      return {
        ...prev,
        combat: {
          ...prev.combat,
          activeTurnIndex: prevIdx,
          round: prevRound
        }
      };
    });
  };

  const handleResetCombat = () => {
    setCampaign((prev) => ({
      ...prev,
      combat: {
        ...prev.combat,
        round: 1,
        activeTurnIndex: 0
      }
    }));
  };

  const handleAddCombatant = (newCombatant) => {
    setCampaign((prev) => ({
      ...prev,
      combat: {
        ...prev.combat,
        combatants: [...prev.combat.combatants, newCombatant]
      }
    }));
  };

  const handleRemoveCombatant = (combatantId) => {
    setCampaign((prev) => ({
      ...prev,
      combat: {
        ...prev.combat,
        combatants: prev.combat.combatants.filter(c => c.id !== combatantId)
      }
    }));
  };

  const handleClearAllCombatants = () => {
    setCampaign((prev) => ({
      ...prev,
      combat: {
        round: 1,
        activeTurnIndex: 0,
        combatants: []
      }
    }));
  };

  const handleTriggerRoll = (skillName, skillValue) => {
    setCheckRollState({ isOpen: true, name: skillName, value: skillValue });
  };

  const handleExportCampaign = () => {
    const jsonStr = JSON.stringify(campaign, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TTRPG_Campaign_${selectedGameSystem}_${campaign.name.replace(/[^a-z0-9]/gi, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCampaign = (importedData) => {
    if (importedData && importedData.characters) {
      setCampaign(importedData);
      setActiveCharacterId(importedData.characters[0]?.id || null);
    }
  };

  const handleImportPdfInvestigator = (investigator) => {
    setCampaign((prev) => ({
      ...prev,
      characters: [investigator, ...prev.characters]
    }));
    setActiveCharacterId(investigator.id);
  };

  const handleResetSampleData = () => {
    const sampleCamp = getDefaultCampaignForSystem(selectedGameSystem);
    setCampaign(sampleCamp);
    setActiveCharacterId(sampleCamp.characters?.[0]?.id || null);
    try {
      localStorage.removeItem(getCampaignStorageKey(selectedGameSystem));
    } catch {}
  };

  const activeCharacter = campaign.characters.find(c => c.id === activeCharacterId) || campaign.characters[0];

  // === SYSTEM & ROLE ROUTING ===
  // No role selected → show landing selection screen for game systems and roles
  if (!selectedRole) {
    return (
      <SystemAndRoleSelectScreen
        onSelectGameAndRole={handleSelectGameAndRole}
        onJoinRoomAsPlayer={handleJoinRoomAsPlayer}
      />
    );
  }

  // Investigator mode → show investigator-only dashboard
  if (selectedRole === 'investigator') {
    return (
      <ErrorBoundary>
        <InvestigatorApp
          gameSystem={selectedGameSystem}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onChangeRole={handleChangeRole}
          roomCode={roomCode}
          initialInvestigator={joinedInvestigator}
        />
      </ErrorBoundary>
    );
  }

  // Keeper / GM mode: 3-zone streamlined workspace
  return (
    <ErrorBoundary>
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Storage Migration / Fallback Warning Banner */}
      {storageNotice && (
        <div className="bg-[var(--accent)] text-[var(--accent-fg)] px-4 py-2 flex items-center justify-between text-[13px] font-medium border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{storageNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setStorageNotice(null)}
            aria-label="Dismiss warning notice"
            className="p-1 hover:bg-black/20 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Single-line 52px App Header */}
      <Header
        gameSystem={selectedGameSystem}
        campaignName={campaign.name}
        timeState={campaign.timeState}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        isRosterOpen={isRosterOpen}
        onToggleRoster={() => setIsRosterOpen((v) => !v)}
        onToggleSidebar={() => setIsSidebarOpen((v) => !v)}
        isSidebarOpen={isSidebarOpen}
        onOpenTimeTab={() => {
          setIsSidebarOpen(true);
          setActiveDockTab('time');
          setMobileKeeperPage('time');
        }}
        onExportCampaign={handleExportCampaign}
        onImportCampaign={handleImportCampaign}
        onImportPdfInvestigator={handleImportPdfInvestigator}
        onResetSampleData={handleResetSampleData}
        onChangeRole={handleChangeRole}
        onChangeGameSystem={handleChangeGameSystem}
        syncStatus={syncStatus}
        onOpenSync={() => setIsSyncModalOpen(true)}
      />

      {/* Mobile Layout (< lg): single focused view */}
      <div className="flex-1 lg:hidden overflow-y-auto pb-20">
        <div className="p-3 sm:p-4 max-w-3xl mx-auto">
          {mobileKeeperPage === 'sheet' && (
            <CharacterSheet
              gameSystem={selectedGameSystem}
              character={activeCharacter}
              onUpdateCharacter={handleUpdateCharacter}
              onDeleteCharacter={handleDeleteCharacter}
              onTriggerRoll={handleTriggerRoll}
            />
          )}
          {mobileKeeperPage === 'roster' && (
            <CharacterManager
              gameSystem={selectedGameSystem}
              characters={campaign.characters}
              activeCharacterId={activeCharacterId}
              onSelectCharacter={(id) => {
                setActiveCharacterId(id);
                setMobileKeeperPage('sheet');
              }}
              onAddCharacter={handleAddCharacter}
            />
          )}
          {mobileKeeperPage === 'dice' && (
            <DiceConsole
              gameSystem={selectedGameSystem}
              diceLog={diceLog}
              onAddDiceLog={(entry) => setDiceLog((prev) => [entry, ...prev])}
              onClearDiceLog={() => setDiceLog([])}
            />
          )}
          {mobileKeeperPage === 'time' && (
            <TimeTracker
              gameSystem={selectedGameSystem}
              timeState={campaign.timeState}
              timers={campaign.timers || []}
              characters={campaign.characters}
              onAdvanceTime={handleAdvanceTime}
              onSetDateTime={handleSetDateTime}
              onAddTimer={handleAddTimer}
              onDeleteTimer={handleDeleteTimer}
            />
          )}
          {mobileKeeperPage === 'combat' && (
            <CombatTracker
              gameSystem={selectedGameSystem}
              combatState={campaign.combat || { round: 1, activeTurnIndex: 0, combatants: [] }}
              characters={campaign.characters}
              activeCharacterId={activeCharacterId}
              onSelectCharacter={(id) => {
                setActiveCharacterId(id);
                setMobileKeeperPage('sheet');
              }}
              onUpdateCharacter={handleUpdateCharacter}
              onUpdateCombatant={handleUpdateCombatant}
              onNextTurn={handleNextTurn}
              onPrevTurn={handlePrevTurn}
              onResetCombat={handleResetCombat}
              onAddCombatant={handleAddCombatant}
              onRemoveCombatant={handleRemoveCombatant}
              onClearAllCombatants={handleClearAllCombatants}
            />
          )}
        </div>
      </div>

      {/* Desktop 3-Zone Workspace (>= lg) */}
      <main className="hidden lg:flex flex-1 max-w-[1800px] w-full mx-auto px-4 py-4 gap-4 items-start">
        {isRosterOpen && (
          <aside className="w-[250px] xl:w-[270px] shrink-0 sticky top-[68px] max-h-[calc(100vh-84px)] flex flex-col">
            <CharacterManager
              gameSystem={selectedGameSystem}
              characters={campaign.characters}
              activeCharacterId={activeCharacterId}
              onSelectCharacter={setActiveCharacterId}
              onAddCharacter={handleAddCharacter}
            />
          </aside>
        )}

        <section className="flex-1 min-w-0 world-panel overflow-hidden">
          <CharacterSheet
            gameSystem={selectedGameSystem}
            character={activeCharacter}
            onUpdateCharacter={handleUpdateCharacter}
            onDeleteCharacter={handleDeleteCharacter}
            onTriggerRoll={handleTriggerRoll}
          />
        </section>

        {isSidebarOpen && (
          <aside className="w-[360px] xl:w-[390px] shrink-0 sticky top-[68px] max-h-[calc(100vh-84px)] flex flex-col">
            <UtilityDock
              gameSystem={selectedGameSystem}
              activeTab={activeDockTab}
              onChangeTab={setActiveDockTab}
              diceLog={diceLog}
              onAddDiceLog={(entry) => setDiceLog((prev) => [entry, ...prev])}
              onClearDiceLog={() => setDiceLog([])}
              timeState={campaign.timeState}
              timers={campaign.timers || []}
              characters={campaign.characters}
              onAdvanceTime={handleAdvanceTime}
              onSetDateTime={handleSetDateTime}
              onAddTimer={handleAddTimer}
              onDeleteTimer={handleDeleteTimer}
              combatState={campaign.combat || { round: 1, activeTurnIndex: 0, combatants: [] }}
              activeCharacterId={activeCharacterId}
              onSelectCharacter={setActiveCharacterId}
              onUpdateCharacter={handleUpdateCharacter}
              onUpdateCombatant={handleUpdateCombatant}
              onNextTurn={handleNextTurn}
              onPrevTurn={handlePrevTurn}
              onResetCombat={handleResetCombat}
              onAddCombatant={handleAddCombatant}
              onRemoveCombatant={handleRemoveCombatant}
              onClearAllCombatants={handleClearAllCombatants}
            />
          </aside>
        )}
      </main>

      <CheckRollModal
        gameSystem={selectedGameSystem}
        characterName={activeCharacter?.name}
        isOpen={checkRollState.isOpen}
        onClose={() => setCheckRollState((prev) => ({ ...prev, isOpen: false }))}
        targetSkillName={checkRollState.name}
        targetValue={checkRollState.value}
        onAddDiceLog={(entry) => setDiceLog((prev) => [entry, ...prev])}
      />

      <TimerAlertModal
        expiredTimers={expiredTimers}
        onDismiss={handleDismissTimerAlert}
        onExtend={handleExtendTimer}
      />

      <SyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        roomCode={roomCode}
        onSetRoomCode={setRoomCode}
        syncStatus={syncStatus}
      />

      <MobileNav
        tabs={KEEPER_MOBILE_TABS}
        activePage={mobileKeeperPage}
        onChangePage={setMobileKeeperPage}
      />
    </div>
    </ErrorBoundary>
  );
}
