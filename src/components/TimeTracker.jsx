import React, { useState } from 'react';
import { Calendar, Plus, Trash2, AlertTriangle } from 'lucide-react';
import RetroNumberInput from './RetroNumberInput';
import { getMoonPhaseDetails } from '../utils/cocRules';

export default function TimeTracker({
  gameSystem = 'coc',
  timeState,
  timers = [],
  characters = [],
  onAdvanceTime,
  onSetDateTime,
  onAddTimer,
  onDeleteTimer,
  embedded = false,
}) {
  const currentDate = new Date(timeState.isoDate);
  const moonInfo = getMoonPhaseDetails(currentDate);

  const pad = (n) => n.toString().padStart(2, '0');
  const initialDateStr = !isNaN(currentDate.getTime())
    ? `${currentDate.getFullYear()}-${pad(currentDate.getMonth() + 1)}-${pad(currentDate.getDate())}`
    : '1926-10-24';
  const initialTimeStr = !isNaN(currentDate.getTime())
    ? `${pad(currentDate.getHours())}:${pad(currentDate.getMinutes())}`
    : '21:30';

  const [showDateEditor, setShowDateEditor] = useState(false);
  const [editDateStr, setEditDateStr] = useState(initialDateStr);
  const [editTimeStr, setEditTimeStr] = useState(initialTimeStr);
  const [dateError, setDateError] = useState('');

  const [showAddTimer, setShowAddTimer] = useState(false);
  const [newTimerName, setNewTimerName] = useState('');
  const [newTimerTarget, setNewTimerTarget] = useState('Global Scene');
  const [newTimerDuration, setNewTimerDuration] = useState(15);
  const [newTimerUnit, setNewTimerUnit] = useState('minutes');
  const [timerError, setTimerError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const formattedDate = currentDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const formattedTime = currentDate.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const handleSaveDateTime = (e) => {
    e.preventDefault();
    setDateError('');
    if (!editDateStr || !editTimeStr) {
      setDateError('Enter both a date and time.');
      return;
    }
    const [y, m, d] = editDateStr.split('-').map(Number);
    const [hrs, mins] = editTimeStr.split(':').map(Number);
    const targetD = new Date(y, m - 1, d, hrs, mins, 0);
    if (isNaN(targetD.getTime())) {
      setDateError('Invalid date or time.');
      return;
    }
    onSetDateTime?.(targetD.toISOString());
    setShowDateEditor(false);
  };

  const handleCreateTimer = (e) => {
    e.preventDefault();
    if (!newTimerName.trim()) {
      setTimerError('Enter a timer name.');
      return;
    }
    setTimerError('');
    onAddTimer?.({
      id: `tmr-${Date.now()}`,
      name: newTimerName.trim(),
      target: newTimerTarget,
      durationMinutes: Number(newTimerDuration) || 1,
      remainingMinutes: Number(newTimerDuration) || 1,
      unit: newTimerUnit,
    });
    setNewTimerName('');
    setShowAddTimer(false);
  };

  const formatRemaining = (timer) => {
    const val = timer.remainingMinutes ?? 0;
    if (timer.unit === 'rounds') return `${Math.ceil(val)} rounds`;
    if (val >= 60) {
      const h = Math.floor(val / 60);
      const m = Math.round(val % 60);
      return m > 0 ? `${h}h ${m}m` : `${h}h`;
    }
    return `${Math.round(val)} min`;
  };

  return (
    <div
      className={
        embedded
          ? 'space-y-4'
          : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-4'
      }
    >
      {/* Current Date & Time */}
      <div className="flex items-start justify-between gap-2">
        <div aria-live="polite">
          <div className="font-editorial text-2xl font-semibold tabular text-[var(--text-primary)]">
            {formattedTime}
          </div>
          <div className="text-[13px] text-[var(--text-muted)]">
            {formattedDate}
            {gameSystem === 'coc' && moonInfo?.name ? ` · ${moonInfo.name}` : ''}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowDateEditor((v) => !v)}
          className="min-h-[34px] px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-surface"
        >
          <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>Set</span>
        </button>
      </div>

      {/* Advance Time Strip */}
      <div className="grid grid-cols-5 gap-1.5">
        {[
          { label: '+1m', mins: 1 },
          { label: '+5m', mins: 5 },
          { label: '+1h', mins: 60 },
          { label: '+8h', mins: 480 },
          { label: '+1d', mins: 1440 },
        ].map((step) => (
          <button
            key={step.label}
            type="button"
            onClick={() => onAdvanceTime?.(step.mins)}
            className="min-h-[36px] rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent-fg)] border border-[var(--border-subtle)] text-[13px] font-medium tabular cursor-pointer transition-surface"
          >
            {step.label}
          </button>
        ))}
      </div>

      {/* Inline Date Editor */}
      {showDateEditor && (
        <form
          onSubmit={handleSaveDateTime}
          className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5"
        >
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={editDateStr}
              onChange={(e) => setEditDateStr(e.target.value)}
              aria-label="Campaign date"
              className="min-h-[36px] px-2.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] tabular"
            />
            <input
              type="time"
              value={editTimeStr}
              onChange={(e) => setEditTimeStr(e.target.value)}
              aria-label="Campaign time"
              className="min-h-[36px] px-2.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] tabular"
            />
          </div>
          {dateError && (
            <p className="text-[12px] text-[var(--status-danger)] flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{dateError}</span>
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowDateEditor(false)}
              className="px-3 py-1 rounded text-[13px] text-[var(--text-muted)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1 rounded bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer"
            >
              Apply
            </button>
          </div>
        </form>
      )}

      {/* Scene Timers */}
      <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Active timers</h3>
          <button
            type="button"
            onClick={() => setShowAddTimer((v) => !v)}
            className="min-h-[32px] px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer transition-surface"
          >
            <Plus className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>New timer</span>
          </button>
        </div>

        {showAddTimer && (
          <form
            onSubmit={handleCreateTimer}
            className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5"
          >
            <input
              type="text"
              placeholder="Timer name (e.g. Lantern oil)"
              aria-label="Timer name"
              value={newTimerName}
              onChange={(e) => {
                setNewTimerName(e.target.value);
                setTimerError('');
              }}
              className="w-full min-h-[36px] px-2.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <div className="grid grid-cols-2 gap-2">
              <RetroNumberInput
                value={newTimerDuration}
                min={1}
                max={999}
                onChange={setNewTimerDuration}
                ariaLabel="Timer duration"
                className="w-full"
              />
              <select
                value={newTimerUnit}
                onChange={(e) => setNewTimerUnit(e.target.value)}
                aria-label="Timer unit"
                className="min-h-[36px] px-2.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)]"
              >
                <option value="minutes">Minutes</option>
                <option value="hours">Hours</option>
                <option value="rounds">Rounds</option>
              </select>
            </div>
            <select
              value={newTimerTarget}
              onChange={(e) => setNewTimerTarget(e.target.value)}
              aria-label="Timer target"
              className="w-full min-h-[36px] px-2.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)]"
            >
              <option value="Global Scene">Global Scene</option>
              {characters.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            {timerError && (
              <p className="text-[12px] text-[var(--status-danger)] flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{timerError}</span>
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddTimer(false)}
                className="px-3 py-1 rounded text-[13px] text-[var(--text-muted)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1 rounded bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer"
              >
                Create
              </button>
            </div>
          </form>
        )}

        {timers.length === 0 ? (
          <p className="text-[13px] text-[var(--text-muted)] py-3 text-center border border-dashed border-[var(--border-subtle)] rounded-lg">
            No active timers.
          </p>
        ) : (
          <div className="border border-[var(--border-subtle)] rounded-lg divide-y divide-[var(--border-subtle)] overflow-hidden">
            {timers.map((timer) => (
              <div
                key={timer.id}
                className="p-2.5 bg-[var(--bg-surface)] flex items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-medium text-[var(--text-primary)] truncate">
                    {timer.name}
                  </div>
                  <div className="text-[12px] text-[var(--text-muted)] truncate">
                    {timer.target || 'Scene'} ·{' '}
                    <span className="tabular font-medium text-[var(--text-primary)]">
                      {formatRemaining(timer)}
                    </span>
                  </div>
                </div>

                {confirmDeleteId === timer.id ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteTimer?.(timer.id);
                        setConfirmDeleteId(null);
                      }}
                      className="px-2 py-1 rounded bg-[var(--status-danger)] text-white text-[12px] cursor-pointer"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1 rounded bg-[var(--bg-elevated)] text-[var(--text-primary)] text-[12px] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(timer.id)}
                    aria-label={`Delete timer ${timer.name}`}
                    className="min-w-[32px] min-h-[32px] rounded text-[var(--text-muted)] hover:text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10 inline-flex items-center justify-center cursor-pointer transition-surface shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
