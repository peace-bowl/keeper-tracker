import { useEffect, useRef, useCallback } from 'react';

function cancelScheduledIdle(idleId) {
  if (idleId == null) return;
  if (typeof window !== 'undefined' && typeof window.cancelIdleCallback === 'function') {
    window.cancelIdleCallback(idleId);
  }
}

/**
 * useDebouncedStorage — Non-blocking localStorage persistence hook.
 *
 * - Skips redundant write on initial mount.
 * - Flushes previous key immediately if `storageKey` changes while dirty.
 * - Debounces writes and defers JSON.stringify + localStorage.setItem into
 *   requestIdleCallback (with timeout fallback) to avoid main-thread jank.
 * - Registers pagehide / beforeunload / visibilitychange(hidden) listeners ONCE.
 */
export function useDebouncedStorage(storageKey, value, delayMs = 400, enabled = true) {
  const latestKeyRef = useRef(storageKey);
  const latestValueRef = useRef(value);
  const enabledRef = useRef(enabled);
  const dirtyRef = useRef(false);
  const isFirstRenderRef = useRef(true);
  const timerRef = useRef(null);
  const idleIdRef = useRef(null);

  const writeSync = useCallback((key, val) => {
    if (!key || val === undefined) return;
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (err) {
      console.error(`Failed to save "${key}" to localStorage`, err);
    }
  }, []);

  const clearScheduled = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (idleIdRef.current != null) {
      cancelScheduledIdle(idleIdRef.current);
      idleIdRef.current = null;
    }
  }, []);

  const flushNow = useCallback(() => {
    clearScheduled();
    if (!dirtyRef.current || !enabledRef.current) return;
    dirtyRef.current = false;
    writeSync(latestKeyRef.current, latestValueRef.current);
  }, [clearScheduled, writeSync]);

  // Keep enabledRef current and flush if storageKey changes while dirty
  enabledRef.current = enabled;

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      latestKeyRef.current = storageKey;
      latestValueRef.current = value;
      return;
    }

    // If key switched while previous key had unsaved edits, flush previous key first
    if (latestKeyRef.current !== storageKey && dirtyRef.current && enabledRef.current) {
      clearScheduled();
      dirtyRef.current = false;
      writeSync(latestKeyRef.current, latestValueRef.current);
    }

    latestKeyRef.current = storageKey;
    latestValueRef.current = value;

    if (!enabled || !storageKey || value == null) {
      clearScheduled();
      dirtyRef.current = false;
      return;
    }

    dirtyRef.current = true;
    clearScheduled();

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const runSave = () => {
        idleIdRef.current = null;
        if (!dirtyRef.current || !enabledRef.current) return;
        dirtyRef.current = false;
        writeSync(latestKeyRef.current, latestValueRef.current);
      };

      if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
        idleIdRef.current = window.requestIdleCallback(runSave, { timeout: 1000 });
      } else {
        runSave();
      }
    }, delayMs);
  }, [storageKey, value, delayMs, enabled, clearScheduled, writeSync]);

  // Register unload/hide flush listeners once on mount
  useEffect(() => {
    const handleFlush = () => {
      if (dirtyRef.current) {
        flushNow();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && dirtyRef.current) {
        flushNow();
      }
    };

    window.addEventListener('pagehide', handleFlush);
    window.addEventListener('beforeunload', handleFlush);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      handleFlush();
      window.removeEventListener('pagehide', handleFlush);
      window.removeEventListener('beforeunload', handleFlush);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [flushNow]);

  return flushNow;
}
