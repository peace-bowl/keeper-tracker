import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { FIREBASE_CONFIGURED, loadFirebase } from '../firebase';
import {
  canonicalHash,
  computeFieldHashes,
  diffDirtyFields,
} from './syncHash';

const ROOM_CODE_KEY = 'coc_7e_sync_room_code';

// Fields of campaign state that are synced to Firestore.
// UI-only state (activeCharacterId, sidebar, diceLog) is excluded intentionally.
const SYNC_FIELDS = [
  'name',
  'characters',
  'combat',
  'timers',
  'timeState',
  'schemaVersion',
  'gameSystem',
];

const DEBOUNCE_MS = 450;
const MAX_WAIT_MS = 1500;
const ROOM_CACHE_TTL_MS = 10_000;

const inflightRoomLookups = new Map();
const roomLookupCache = new Map();

/**
 * Generates a random 6-character uppercase room code.
 */
export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/I/1 ambiguity
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * Loads the persisted room code from localStorage, or generates + saves a new one.
 */
export function loadOrCreateRoomCode() {
  try {
    const existing = localStorage.getItem(ROOM_CODE_KEY);
    if (existing && existing.length === 6) return existing;
  } catch {}
  const fresh = generateRoomCode();
  try {
    localStorage.setItem(ROOM_CODE_KEY, fresh);
  } catch {}
  return fresh;
}

/**
 * Looks up a campaign room by 6-char code using lazy Firebase loading,
 * deduplicating concurrent requests and caching hits for 10 seconds.
 */
export async function lookupRoom(roomCode) {
  const code = typeof roomCode === 'string' ? roomCode.toUpperCase().trim() : '';
  if (code.length !== 6) {
    throw new Error('Room code must be 6 characters (e.g. ABCD12).');
  }
  if (!FIREBASE_CONFIGURED) {
    throw new Error('Cloud sync is not enabled on this server. Play locally or import a campaign file.');
  }

  const now = Date.now();
  const cached = roomLookupCache.get(code);
  if (cached && now - cached.timestamp < ROOM_CACHE_TTL_MS) {
    return cached.result;
  }

  if (inflightRoomLookups.has(code)) {
    return inflightRoomLookups.get(code);
  }

  const promise = (async () => {
    const svc = await loadFirebase();
    if (!svc) {
      throw new Error('Cloud sync is not available. Check your connection.');
    }
    const { db, firestore } = svc;
    const { doc, getDoc } = firestore;
    const snapshot = await getDoc(doc(db, 'campaigns', code));
    const result = {
      exists: snapshot.exists(),
      data: snapshot.exists() ? snapshot.data() : null,
    };
    roomLookupCache.set(code, { timestamp: Date.now(), result });
    return result;
  })().finally(() => {
    inflightRoomLookups.delete(code);
  });

  inflightRoomLookups.set(code, promise);
  return promise;
}

/**
 * useFirebaseSync — subscribes to Firestore campaign document and pushes
 * local campaign state changes up via incremental field-level diffs.
 *
 * @param {object} campaign — current campaign state from React
 * @param {function} onRemoteUpdate — called with changed fields when Firestore pushes a new snapshot
 * @param {boolean|{isKeeper?: boolean, enabled?: boolean, gameSystem?: string}} isKeeperOrOptions
 */
export function useFirebaseSync(campaign, onRemoteUpdate, isKeeperOrOptions = true) {
  const options =
    typeof isKeeperOrOptions === 'object' && isKeeperOrOptions !== null
      ? isKeeperOrOptions
      : { isKeeper: Boolean(isKeeperOrOptions) };

  const isKeeper = options.isKeeper ?? true;
  const enabled = options.enabled ?? true;
  const gameSystem = options.gameSystem;

  const [roomCode, setRoomCodeState] = useState(loadOrCreateRoomCode);
  const [syncStatus, setSyncStatus] = useState(() =>
    FIREBASE_CONFIGURED && enabled ? 'connecting' : 'unconfigured'
  );

  const syncSource = useMemo(
    () => (gameSystem !== undefined ? { ...campaign, gameSystem } : campaign),
    [campaign, gameSystem]
  );

  // Refs for stable access inside async callbacks and event listeners
  const onRemoteUpdateRef = useRef(onRemoteUpdate);
  onRemoteUpdateRef.current = onRemoteUpdate;

  const latestSourceRef = useRef(syncSource);
  latestSourceRef.current = syncSource;

  const isKeeperRef = useRef(isKeeper);
  isKeeperRef.current = isKeeper;

  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const roomCodeRef = useRef(roomCode);
  roomCodeRef.current = roomCode;

  // Per-room hydration & incremental diff refs
  const firebaseRef = useRef(null);
  const isHydratedRef = useRef(false);
  const hydratedRoomRef = useRef('');
  const docExistsRef = useRef(false);
  const lastSyncedHashesRef = useRef({});
  const inFlightHashesRef = useRef(null);
  const lastComputedRefsRef = useRef(null);
  const lastComputedHashesRef = useRef(null);

  // Write serialization & adaptive debounce refs
  const isWritingRef = useRef(false);
  const writeQueuedRef = useRef(false);
  const writeTimerRef = useRef(null);
  const pendingSinceRef = useRef(0);

  const setRoomCode = useCallback((code) => {
    const cleaned = code.toUpperCase().trim().slice(0, 6);
    setRoomCodeState(cleaned);
    try {
      localStorage.setItem(ROOM_CODE_KEY, cleaned);
    } catch {}
  }, []);

  const clearPendingTimer = useCallback(() => {
    if (writeTimerRef.current) {
      clearTimeout(writeTimerRef.current);
      writeTimerRef.current = null;
    }
    pendingSinceRef.current = 0;
  }, []);

  const executeWrite = useCallback(async () => {
    clearPendingTimer();

    const activeRoom = roomCodeRef.current;
    const svc = firebaseRef.current;
    if (
      !enabledRef.current ||
      !isKeeperRef.current ||
      !FIREBASE_CONFIGURED ||
      !svc ||
      !activeRoom ||
      activeRoom.length !== 6 ||
      !isHydratedRef.current ||
      hydratedRoomRef.current !== activeRoom
    ) {
      return;
    }

    const source = latestSourceRef.current;
    const { refs, hashes } = computeFieldHashes(
      source,
      SYNC_FIELDS,
      lastComputedRefsRef.current,
      lastComputedHashesRef.current
    );
    lastComputedRefsRef.current = refs;
    lastComputedHashesRef.current = hashes;

    const dirtyFields = diffDirtyFields(
      source,
      hashes,
      lastSyncedHashesRef.current,
      SYNC_FIELDS
    );

    if (dirtyFields.length === 0) return;

    if (isWritingRef.current) {
      writeQueuedRef.current = true;
      return;
    }

    isWritingRef.current = true;
    setSyncStatus('saving');

    const fieldsToSend = docExistsRef.current
      ? dirtyFields
      : SYNC_FIELDS.filter((f) => source[f] !== undefined);

    const payload = {};
    const sentHashes = {};
    for (let i = 0; i < fieldsToSend.length; i++) {
      const key = fieldsToSend[i];
      payload[key] = source[key];
      sentHashes[key] = hashes[key];
    }

    const { db, firestore } = svc;
    const { doc, setDoc, serverTimestamp } = firestore;
    payload.updatedAt = serverTimestamp();

    inFlightHashesRef.current = {
      ...lastSyncedHashesRef.current,
      ...sentHashes,
    };

    try {
      const ref = doc(db, 'campaigns', activeRoom);
      if (docExistsRef.current) {
        await setDoc(ref, payload, {
          mergeFields: [...fieldsToSend, 'updatedAt'],
        });
      } else {
        await setDoc(ref, payload, { merge: true });
      }

      if (hydratedRoomRef.current === activeRoom) {
        lastSyncedHashesRef.current = inFlightHashesRef.current;
        docExistsRef.current = true;
        inFlightHashesRef.current = null;
        setSyncStatus('synced');
      }
    } catch (err) {
      console.error('[Keeper Tracker] Firestore write failed:', err);
      if (hydratedRoomRef.current === activeRoom) {
        inFlightHashesRef.current = null;
        setSyncStatus('error');
      }
    } finally {
      isWritingRef.current = false;
      if (writeQueuedRef.current && hydratedRoomRef.current === roomCodeRef.current) {
        writeQueuedRef.current = false;
        // Re-schedule flush for queued edits
        writeTimerRef.current = setTimeout(() => {
          executeWrite();
        }, 50);
      }
    }
  }, [clearPendingTimer]);

  const scheduleWrite = useCallback(() => {
    const now = Date.now();
    if (!pendingSinceRef.current) {
      pendingSinceRef.current = now;
    }
    const elapsed = now - pendingSinceRef.current;
    const remaining = Math.max(0, MAX_WAIT_MS - elapsed);
    const delay = Math.min(DEBOUNCE_MS, remaining);

    if (writeTimerRef.current) {
      clearTimeout(writeTimerRef.current);
    }
    writeTimerRef.current = setTimeout(() => {
      executeWrite();
    }, delay);
  }, [executeWrite]);

  // ── Firestore listener (lazy-loads Firebase only when enabled) ────────────
  useEffect(() => {
    clearPendingTimer();
    isHydratedRef.current = false;
    hydratedRoomRef.current = '';
    docExistsRef.current = false;
    lastSyncedHashesRef.current = {};
    inFlightHashesRef.current = null;
    writeQueuedRef.current = false;

    if (!enabled || !FIREBASE_CONFIGURED || !roomCode || roomCode.length !== 6) {
      setSyncStatus('unconfigured');
      return undefined;
    }

    let cancelled = false;
    let unsubscribe = null;
    setSyncStatus('connecting');

    loadFirebase().then((svc) => {
      if (cancelled || !svc) {
        if (!cancelled) setSyncStatus('error');
        return;
      }

      firebaseRef.current = svc;
      const { db, firestore } = svc;
      const { doc, onSnapshot } = firestore;
      const ref = doc(db, 'campaigns', roomCode);

      unsubscribe = onSnapshot(
        ref,
        (snapshot) => {
          if (cancelled) return;
          // Skip local optimistic echo writes once room is hydrated
          if (snapshot.metadata.hasPendingWrites && isHydratedRef.current) {
            return;
          }

          isHydratedRef.current = true;
          hydratedRoomRef.current = roomCode;

          if (snapshot.exists()) {
            docExistsRef.current = true;
            const data = snapshot.data();
            const { hashes: remoteHashes } = computeFieldHashes(data, SYNC_FIELDS);
            const baseline = inFlightHashesRef.current || lastSyncedHashesRef.current;
            const changedPatch = {};
            let hasChanges = false;

            for (let i = 0; i < SYNC_FIELDS.length; i++) {
              const field = SYNC_FIELDS[i];
              if (data[field] === undefined) continue;
              lastSyncedHashesRef.current[field] = remoteHashes[field];
              if (remoteHashes[field] !== baseline[field]) {
                changedPatch[field] = data[field];
                hasChanges = true;
              }
            }

            if (hasChanges && onRemoteUpdateRef.current) {
              onRemoteUpdateRef.current(changedPatch);
            }
          } else {
            docExistsRef.current = false;
            // Seed brand-new room immediately so players can join right away
            if (isKeeperRef.current) {
              executeWrite();
            }
          }

          setSyncStatus('synced');
        },
        (err) => {
          if (cancelled) return;
          console.error('[Keeper Tracker] Firestore sync error:', err);
          setSyncStatus('error');
        }
      );
    });

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
      clearPendingTimer();
    };
  }, [roomCode, enabled, clearPendingTimer, executeWrite]);

  // ── Watch local campaign edits and schedule incremental writes ──────────
  useEffect(() => {
    if (
      !enabled ||
      !FIREBASE_CONFIGURED ||
      !isKeeper ||
      !roomCode ||
      roomCode.length !== 6 ||
      !isHydratedRef.current ||
      hydratedRoomRef.current !== roomCode
    ) {
      return;
    }

    const { refs, hashes } = computeFieldHashes(
      syncSource,
      SYNC_FIELDS,
      lastComputedRefsRef.current,
      lastComputedHashesRef.current
    );
    lastComputedRefsRef.current = refs;
    lastComputedHashesRef.current = hashes;

    const baseline = inFlightHashesRef.current || lastSyncedHashesRef.current;
    const dirtyFields = diffDirtyFields(syncSource, hashes, baseline, SYNC_FIELDS);
    if (dirtyFields.length === 0) return;

    scheduleWrite();
  }, [syncSource, roomCode, isKeeper, enabled, scheduleWrite]);

  // ── Flush pending writes when hiding/leaving the page ───────────────────
  useEffect(() => {
    if (!enabled || !isKeeper || !FIREBASE_CONFIGURED) return undefined;

    const handlePageHide = () => {
      if (writeTimerRef.current) {
        executeWrite();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && writeTimerRef.current) {
        executeWrite();
      }
    };

    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, isKeeper, executeWrite]);

  return {
    syncStatus,
    roomCode,
    setRoomCode,
    isConfigured: FIREBASE_CONFIGURED,
  };
}

/**
 * useFirestoreInvestigatorSync — for the Investigator view.
 * Reads the GM campaign document (scoped to the investigator's character & timeState)
 * and pushes only dirty fields of the investigator's own character to the sub-collection.
 *
 * Uses separate hash refs for GM reads vs investigator writes to prevent echo loops.
 */
export function useFirestoreInvestigatorSync(roomCode, onGmUpdate, investigator) {
  const [syncStatus, setSyncStatus] = useState(
    FIREBASE_CONFIGURED ? 'connecting' : 'unconfigured'
  );

  const onGmUpdateRef = useRef(onGmUpdate);
  onGmUpdateRef.current = onGmUpdate;

  const latestInvestigatorRef = useRef(investigator);
  latestInvestigatorRef.current = investigator;

  const investigatorId = investigator?.id || null;
  const investigatorIdRef = useRef(investigatorId);
  investigatorIdRef.current = investigatorId;

  const roomCodeRef = useRef(roomCode);
  roomCodeRef.current = roomCode;

  const firebaseRef = useRef(null);

  // Separate ref for GM-side snapshot deduplication (never shared with sub-collection writes)
  const lastGmSnapshotHashRef = useRef('');

  // Separate refs for investigator sub-collection incremental writes
  const invDocExistsRef = useRef(false);
  const lastWrittenInvHashesRef = useRef({});
  const invInFlightHashesRef = useRef(null);
  const invLastComputedRefsRef = useRef(null);
  const invLastComputedHashesRef = useRef(null);
  const invIsWritingRef = useRef(false);
  const invWriteQueuedRef = useRef(false);
  const invWriteTimerRef = useRef(null);
  const invPendingSinceRef = useRef(0);
  const activeInvIdRef = useRef(investigatorId);

  const clearInvTimer = useCallback(() => {
    if (invWriteTimerRef.current) {
      clearTimeout(invWriteTimerRef.current);
      invWriteTimerRef.current = null;
    }
    invPendingSinceRef.current = 0;
  }, []);

  const executeInvWrite = useCallback(async () => {
    clearInvTimer();

    const inv = latestInvestigatorRef.current;
    const activeRoom = roomCodeRef.current;
    const svc = firebaseRef.current;
    if (
      !FIREBASE_CONFIGURED ||
      !svc ||
      !activeRoom ||
      activeRoom.length !== 6 ||
      !inv?.id
    ) {
      return;
    }

    const invId = inv.id;
    const fields = Object.keys(inv).filter((k) => k !== 'updatedAt');
    const { refs, hashes } = computeFieldHashes(
      inv,
      fields,
      invLastComputedRefsRef.current,
      invLastComputedHashesRef.current
    );
    invLastComputedRefsRef.current = refs;
    invLastComputedHashesRef.current = hashes;

    const dirtyFields = diffDirtyFields(
      inv,
      hashes,
      lastWrittenInvHashesRef.current,
      fields
    );
    if (dirtyFields.length === 0) return;

    if (invIsWritingRef.current) {
      invWriteQueuedRef.current = true;
      return;
    }

    invIsWritingRef.current = true;
    const fieldsToSend = invDocExistsRef.current
      ? dirtyFields
      : fields.filter((f) => inv[f] !== undefined);

    const payload = {};
    const sentHashes = {};
    for (let i = 0; i < fieldsToSend.length; i++) {
      const key = fieldsToSend[i];
      payload[key] = inv[key];
      sentHashes[key] = hashes[key];
    }

    const { db, firestore } = svc;
    const { doc, setDoc, serverTimestamp } = firestore;
    payload.updatedAt = serverTimestamp();

    invInFlightHashesRef.current = {
      ...lastWrittenInvHashesRef.current,
      ...sentHashes,
    };

    try {
      const ref = doc(db, 'campaigns', activeRoom, 'investigators', invId);
      if (invDocExistsRef.current) {
        await setDoc(ref, payload, {
          mergeFields: [...fieldsToSend, 'updatedAt'],
        });
      } else {
        await setDoc(ref, payload, { merge: true });
      }

      if (activeInvIdRef.current === invId && roomCodeRef.current === activeRoom) {
        lastWrittenInvHashesRef.current = invInFlightHashesRef.current;
        invDocExistsRef.current = true;
        invInFlightHashesRef.current = null;
      }
    } catch (err) {
      console.error('[Keeper Tracker] Investigator write failed:', err);
      if (activeInvIdRef.current === invId) {
        invInFlightHashesRef.current = null;
      }
    } finally {
      invIsWritingRef.current = false;
      if (invWriteQueuedRef.current && activeInvIdRef.current === investigatorIdRef.current) {
        invWriteQueuedRef.current = false;
        invWriteTimerRef.current = setTimeout(() => {
          executeInvWrite();
        }, 50);
      }
    }
  }, [clearInvTimer]);

  const scheduleInvWrite = useCallback(() => {
    const now = Date.now();
    if (!invPendingSinceRef.current) {
      invPendingSinceRef.current = now;
    }
    const elapsed = now - invPendingSinceRef.current;
    const remaining = Math.max(0, MAX_WAIT_MS - elapsed);
    const delay = Math.min(DEBOUNCE_MS, remaining);

    if (invWriteTimerRef.current) {
      clearTimeout(invWriteTimerRef.current);
    }
    invWriteTimerRef.current = setTimeout(() => {
      executeInvWrite();
    }, delay);
  }, [executeInvWrite]);

  // Reset per-character write tracking when switching investigator ID
  useEffect(() => {
    clearInvTimer();
    activeInvIdRef.current = investigatorId;
    invDocExistsRef.current = false;
    lastWrittenInvHashesRef.current = {};
    invInFlightHashesRef.current = null;
    invLastComputedRefsRef.current = null;
    invLastComputedHashesRef.current = null;
    invWriteQueuedRef.current = false;
    lastGmSnapshotHashRef.current = '';
  }, [investigatorId, clearInvTimer]);

  // Subscribe to the GM campaign doc (only re-subscribes when roomCode changes)
  useEffect(() => {
    lastGmSnapshotHashRef.current = '';

    if (!FIREBASE_CONFIGURED || !roomCode || roomCode.length !== 6) {
      setSyncStatus('unconfigured');
      return undefined;
    }

    let cancelled = false;
    let unsubscribe = null;
    setSyncStatus('connecting');

    loadFirebase().then((svc) => {
      if (cancelled || !svc) {
        if (!cancelled) setSyncStatus('error');
        return;
      }

      firebaseRef.current = svc;
      const { db, firestore } = svc;
      const { doc, onSnapshot } = firestore;
      const ref = doc(db, 'campaigns', roomCode);

      unsubscribe = onSnapshot(
        ref,
        (snapshot) => {
          if (cancelled) return;
          if (snapshot.metadata.hasPendingWrites) return;

          if (snapshot.exists()) {
            const data = snapshot.data();
            const currentInvId = investigatorIdRef.current;

            if (currentInvId) {
              const match = Array.isArray(data.characters)
                ? data.characters.find((c) => c.id === currentInvId)
                : null;
              const matchHash = match ? canonicalHash(match) : '';

              if (match && matchHash !== lastGmSnapshotHashRef.current) {
                lastGmSnapshotHashRef.current = matchHash;
                // Sync baseline so GM's update isn't immediately echoed back to sub-collection
                const matchFields = Object.keys(match).filter((k) => k !== 'updatedAt');
                const { hashes } = computeFieldHashes(match, matchFields);
                lastWrittenInvHashesRef.current = {
                  ...lastWrittenInvHashesRef.current,
                  ...hashes,
                };
                onGmUpdateRef.current?.({
                  characters: data.characters,
                  timeState: data.timeState,
                });
              }
            } else {
              const fallbackHash = canonicalHash({
                c: data.characters,
                t: data.timeState,
              });
              if (fallbackHash !== lastGmSnapshotHashRef.current) {
                lastGmSnapshotHashRef.current = fallbackHash;
                onGmUpdateRef.current?.({
                  characters: data.characters,
                  timeState: data.timeState,
                });
              }
            }
          }

          setSyncStatus('synced');
        },
        (err) => {
          if (cancelled) return;
          console.error('[Keeper Tracker] Investigator sync error:', err);
          setSyncStatus('error');
        }
      );

      // Flush any initial investigator state once Firebase is ready
      if (latestInvestigatorRef.current?.id) {
        scheduleInvWrite();
      }
    });

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, [roomCode, scheduleInvWrite]);

  // Push investigator's own character updates to sub-collection
  useEffect(() => {
    if (
      !FIREBASE_CONFIGURED ||
      !firebaseRef.current ||
      !roomCode ||
      roomCode.length !== 6 ||
      !investigator?.id
    ) {
      return;
    }

    const fields = Object.keys(investigator).filter((k) => k !== 'updatedAt');
    const { refs, hashes } = computeFieldHashes(
      investigator,
      fields,
      invLastComputedRefsRef.current,
      invLastComputedHashesRef.current
    );
    invLastComputedRefsRef.current = refs;
    invLastComputedHashesRef.current = hashes;

    const baseline = invInFlightHashesRef.current || lastWrittenInvHashesRef.current;
    const dirtyFields = diffDirtyFields(investigator, hashes, baseline, fields);
    if (dirtyFields.length === 0) return;

    scheduleInvWrite();
  }, [investigator, roomCode, scheduleInvWrite]);

  // Flush pending investigator writes when hiding/leaving the page
  useEffect(() => {
    if (!FIREBASE_CONFIGURED) return undefined;

    const handlePageHide = () => {
      if (invWriteTimerRef.current) {
        executeInvWrite();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && invWriteTimerRef.current) {
        executeInvWrite();
      }
    };

    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [executeInvWrite]);

  return { syncStatus, isConfigured: FIREBASE_CONFIGURED };
}
