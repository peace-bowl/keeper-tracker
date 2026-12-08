/**
 * syncHash.js — Fast deterministic hashing and field-level diffing for Firestore sync.
 *
 * Avoids allocating large JSON.stringify strings on every render/snapshot,
 * normalizes object key order (matching Firestore's sorted maps),
 * ignores `undefined` object properties (matching `ignoreUndefinedProperties`),
 * and reuses previous field hashes in O(1) when immutable React references match.
 */

const FNV_OFFSET_1 = 0x811c9dc5;
const FNV_PRIME_1 = 0x01000193;
const FNV_OFFSET_2 = 0x9e3779b9;
const FNV_PRIME_2 = 0x85ebca6b;

function mixByte(state, byte) {
  state.h1 = Math.imul(state.h1 ^ (byte & 0xff), FNV_PRIME_1) >>> 0;
  state.h2 = Math.imul((state.h2 + (byte & 0xff)) ^ (state.h2 >>> 13), FNV_PRIME_2) >>> 0;
}

function mixTag(state, tagCharCode) {
  mixByte(state, tagCharCode);
}

function mixString(state, str) {
  const len = str.length;
  mixNumberParts(state, len);
  for (let i = 0; i < len; i++) {
    const code = str.charCodeAt(i);
    mixByte(state, code & 0xff);
    if (code > 0xff) {
      mixByte(state, code >>> 8);
    }
  }
}

const floatBuf = new ArrayBuffer(8);
const floatView = new DataView(floatBuf);

function mixNumberParts(state, num) {
  // Handle integers quickly when in 32-bit unsigned range, else IEEE 754 float64
  if (Number.isInteger(num) && num >= 0 && num <= 0xffffffff) {
    mixByte(state, 0x01);
    mixByte(state, num);
    mixByte(state, num >>> 8);
    mixByte(state, num >>> 16);
    mixByte(state, num >>> 24);
    return;
  }
  mixByte(state, 0x02);
  floatView.setFloat64(0, num, true);
  for (let i = 0; i < 8; i++) {
    mixByte(state, floatView.getUint8(i));
  }
}

function hashValueInto(state, value) {
  if (value === undefined) {
    mixTag(state, 0x75); // 'u'
    return;
  }
  if (value === null) {
    mixTag(state, 0x6e); // 'n'
    return;
  }

  const type = typeof value;
  if (type === 'boolean') {
    mixTag(state, value ? 0x54 : 0x46); // 'T' : 'F'
    return;
  }
  if (type === 'number') {
    mixTag(state, 0x23); // '#'
    const normalized = Object.is(value, -0) ? 0 : value;
    mixNumberParts(state, normalized);
    return;
  }
  if (type === 'string') {
    mixTag(state, 0x73); // 's'
    mixString(state, value);
    return;
  }
  if (type === 'bigint') {
    mixTag(state, 0x69); // 'i'
    mixString(state, value.toString());
    return;
  }

  if (Array.isArray(value)) {
    mixTag(state, 0x5b); // '['
    const len = value.length;
    mixNumberParts(state, len);
    for (let i = 0; i < len; i++) {
      hashValueInto(state, value[i]);
    }
    mixTag(state, 0x5d); // ']'
    return;
  }

  if (value instanceof Date) {
    mixTag(state, 0x44); // 'D'
    mixNumberParts(state, value.getTime());
    return;
  }

  // Firestore Timestamp-like object
  if (typeof value.toMillis === 'function') {
    mixTag(state, 0x5a); // 'Z'
    mixNumberParts(state, value.toMillis());
    return;
  }

  if (type === 'object') {
    mixTag(state, 0x7b); // '{'
    const keys = Object.keys(value).sort();
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const prop = value[k];
      // Skip undefined properties to match Firestore ignoreUndefinedProperties: true
      if (prop === undefined) continue;
      mixString(state, k);
      mixTag(state, 0x3a); // ':'
      hashValueInto(state, prop);
    }
    mixTag(state, 0x7d); // '}'
    return;
  }

  mixTag(state, 0x3f); // '?'
}

/**
 * Computes a deterministic 64-bit hash (returned as a 16-char hex string)
 * for any JSON/Firestore-serializable value.
 */
export function canonicalHash(value) {
  const state = { h1: FNV_OFFSET_1, h2: FNV_OFFSET_2 };
  hashValueInto(state, value);
  return state.h1.toString(16).padStart(8, '0') + state.h2.toString(16).padStart(8, '0');
}

/**
 * Computes per-field hashes for `fields` on `source`, reusing previous hashes
 * in O(1) whenever `source[field] === prevRefs[field]`.
 *
 * @returns {{ refs: Record<string, unknown>, hashes: Record<string, string> }}
 */
export function computeFieldHashes(source, fields, prevRefs = null, prevHashes = null) {
  const refs = {};
  const hashes = {};

  if (!source || typeof source !== 'object') {
    return { refs, hashes };
  }

  for (let i = 0; i < fields.length; i++) {
    const field = fields[i];
    const val = source[field];
    refs[field] = val;

    if (
      prevRefs &&
      prevHashes &&
      Object.prototype.hasOwnProperty.call(prevRefs, field) &&
      val === prevRefs[field]
    ) {
      hashes[field] = prevHashes[field];
    } else if (val !== undefined) {
      hashes[field] = canonicalHash(val);
    }
  }

  return { refs, hashes };
}

/**
 * Returns the subset of `fields` whose value is defined on `source`
 * and whose current hash differs from `syncedHashes`.
 */
export function diffDirtyFields(source, currentHashes, syncedHashes, fields) {
  const dirty = [];
  if (!source || typeof source !== 'object') return dirty;

  for (let i = 0; i < fields.length; i++) {
    const field = fields[i];
    if (source[field] === undefined) continue;
    if (!syncedHashes || currentHashes[field] !== syncedHashes[field]) {
      dirty.push(field);
    }
  }

  return dirty;
}

/**
 * Fast structural equality check using reference identity short-circuit
 * followed by canonicalHash comparison.
 */
export function areValuesEqual(a, b) {
  if (a === b) return true;
  if (a == null || b == null || typeof a !== typeof b) return false;
  return canonicalHash(a) === canonicalHash(b);
}
