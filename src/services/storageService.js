import { STORAGE_KEYS, STORAGE_VERSION } from '../constants/index.js'
import {
  isValidAssignment,
  isValidCollection,
  isValidSubmission,
  isValidUser,
  validateDatasetIntegrity,
} from '../data/models.js'
import { buildSeedData } from '../data/seedData.js'

const STORAGE_PROBE_KEY = 'joineazy:v1:__probe__'

/**
 * Resolves the default browser localStorage instance safely.
 * @returns {Storage | null}
 */
function getDefaultStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage
    }
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage
    }
    return null
  } catch {
    return null
  }
}

/**
 * Safely checks whether a Storage implementation can read, write, and remove values.
 * @param {Storage | null} [storage]
 * @returns {boolean}
 */
export function isStorageAvailable(storage = getDefaultStorage()) {
  if (!storage) return false
  try {
    storage.setItem(STORAGE_PROBE_KEY, '1')
    const result = storage.getItem(STORAGE_PROBE_KEY)
    storage.removeItem(STORAGE_PROBE_KEY)
    return result === '1'
  } catch {
    return false
  }
}

function readRaw(key, storage) {
  if (!storage) return { present: false, value: null, parseError: false }
  try {
    const raw = storage.getItem(key)
    if (raw === null) {
      return { present: false, value: null, parseError: false }
    }
    return { present: true, value: JSON.parse(raw), parseError: false }
  } catch {
    return { present: true, value: null, parseError: true }
  }
}

function writeJSON(key, value, storage) {
  if (!storage) return { ok: false, error: 'localStorage is unavailable.' }
  try {
    storage.setItem(key, JSON.stringify(value))
    return { ok: true, error: null }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Failed to write to localStorage.',
    }
  }
}

function removeKey(key, storage) {
  if (!storage) return { ok: false, error: 'localStorage is unavailable.' }
  try {
    storage.removeItem(key)
    return { ok: true, error: null }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Failed to remove key from localStorage.',
    }
  }
}

function syncLegacyKeysBestEffort(dataset, storage) {
  // Best-effort sync of legacy split keys for backward compatibility with Step 1 inspection.
  // The authoritative atomic record is always STORAGE_KEYS.APP_DATA.
  try {
    storage.setItem(STORAGE_KEYS.USERS, JSON.stringify(dataset.users))
    storage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(dataset.assignments))
    storage.setItem(STORAGE_KEYS.SUBMISSIONS, JSON.stringify(dataset.submissions))
  } catch {
    // Ignore secondary mirror failures because APP_DATA already persisted atomically.
  }
}

// ---------------------------------------------------------------------------
// Atomic Snapshot Persistence (Primary Write Strategy)
// ---------------------------------------------------------------------------

/**
 * Validates the complete proposed dataset (schema + cross-collection relational
 * integrity) and persists it atomically under a single versioned snapshot key.
 *
 * If validation fails or the storage write throws (unavailable, quota exceeded),
 * nothing is partially persisted and `{ ok: false, error }` is returned.
 *
 * @param {import('../data/models.js').AppDataset} dataset
 * @param {Storage | null} [storage]
 * @returns {{ ok: boolean, error: string | null }}
 */
export function saveAppDataset(dataset, storage = getDefaultStorage()) {
  const validation = validateDatasetIntegrity(dataset)
  if (!validation.valid) {
    return {
      ok: false,
      error: `Refused to persist invalid application data: ${validation.errors[0]}`,
    }
  }

  const snapshot = {
    version: STORAGE_VERSION,
    users: dataset.users,
    assignments: dataset.assignments,
    submissions: dataset.submissions,
  }

  const writeResult = writeJSON(STORAGE_KEYS.APP_DATA, snapshot, storage)
  if (!writeResult.ok) {
    return writeResult
  }

  syncLegacyKeysBestEffort(dataset, storage)
  return { ok: true, error: null }
}

// ---------------------------------------------------------------------------
// Individual Collection Savers (Retained for Backward Compatibility)
// ---------------------------------------------------------------------------

function readExistingSnapshot(storage) {
  const snapshotRead = readRaw(STORAGE_KEYS.APP_DATA, storage)
  if (
    snapshotRead.present &&
    !snapshotRead.parseError &&
    snapshotRead.value &&
    typeof snapshotRead.value === 'object'
  ) {
    return {
      users: snapshotRead.value.users,
      assignments: snapshotRead.value.assignments,
      submissions: snapshotRead.value.submissions,
    }
  }
  return {
    users: readRaw(STORAGE_KEYS.USERS, storage).value,
    assignments: readRaw(STORAGE_KEYS.ASSIGNMENTS, storage).value,
    submissions: readRaw(STORAGE_KEYS.SUBMISSIONS, storage).value,
  }
}

export function saveUsers(users, storage = getDefaultStorage()) {
  if (!isValidCollection(users, isValidUser) || users.length === 0) {
    return { ok: false, error: 'Refused to save invalid users collection.' }
  }
  const existing = readExistingSnapshot(storage)
  if (existing.assignments && existing.submissions) {
    return saveAppDataset(
      { users, assignments: existing.assignments, submissions: existing.submissions },
      storage,
    )
  }
  return writeJSON(STORAGE_KEYS.USERS, users, storage)
}

export function saveAssignments(assignments, storage = getDefaultStorage()) {
  if (!isValidCollection(assignments, isValidAssignment)) {
    return { ok: false, error: 'Refused to save invalid assignments collection.' }
  }
  const existing = readExistingSnapshot(storage)
  if (existing.users && existing.submissions) {
    return saveAppDataset(
      { users: existing.users, assignments, submissions: existing.submissions },
      storage,
    )
  }
  return writeJSON(STORAGE_KEYS.ASSIGNMENTS, assignments, storage)
}

export function saveSubmissions(submissions, storage = getDefaultStorage()) {
  if (!isValidCollection(submissions, isValidSubmission)) {
    return { ok: false, error: 'Refused to save invalid submissions collection.' }
  }
  const existing = readExistingSnapshot(storage)
  if (existing.users && existing.assignments) {
    return saveAppDataset(
      { users: existing.users, assignments: existing.assignments, submissions },
      storage,
    )
  }
  return writeJSON(STORAGE_KEYS.SUBMISSIONS, submissions, storage)
}

export function saveCurrentUserId(userId, storage = getDefaultStorage()) {
  if (userId === null || userId === undefined || userId === '') {
    return removeKey(STORAGE_KEYS.CURRENT_USER_ID, storage)
  }
  if (typeof userId !== 'string') {
    return { ok: false, error: 'Refused to save non-string currentUserId.' }
  }
  return writeJSON(STORAGE_KEYS.CURRENT_USER_ID, userId, storage)
}

// ---------------------------------------------------------------------------
// Initialization, Migration, Validation & Recovery
// ---------------------------------------------------------------------------

/**
 * Loads application data from localStorage.
 *
 * Resolution order:
 * 1. If the atomic snapshot (`joineazy:v1:appData`) exists and passes full
 *    schema + relational integrity validation (and no legacy key was corrupted),
 *    use it without overwriting.
 * 2. Otherwise, if valid legacy split keys (`users`, `assignments`, `submissions`)
 *    exist, migrate them seamlessly into `joineazy:v1:appData` without losing data.
 * 3. If data is missing or corrupted, initialize fresh seed data and write it
 *    atomically.
 * 4. If localStorage is unavailable, return in-memory seed data with
 *    `storageAvailable: false`.
 *
 * @param {Storage | null} [storage]
 */
export function loadAppData(storage = getDefaultStorage()) {
  const storageAvailable = isStorageAvailable(storage)

  if (!storageAvailable) {
    const seed = buildSeedData()
    return {
      ...seed,
      currentUserId: null,
      source: 'seed',
      recoveredFromCorruption: false,
      storageAvailable: false,
    }
  }

  const snapshotRead = readRaw(STORAGE_KEYS.APP_DATA, storage)
  const usersRead = readRaw(STORAGE_KEYS.USERS, storage)
  const assignmentsRead = readRaw(STORAGE_KEYS.ASSIGNMENTS, storage)
  const submissionsRead = readRaw(STORAGE_KEYS.SUBMISSIONS, storage)

  const anyLegacyCorrupt =
    usersRead.parseError || assignmentsRead.parseError || submissionsRead.parseError
  const anyKeyPresent =
    snapshotRead.present || usersRead.present || assignmentsRead.present || submissionsRead.present

  let dataset = null
  let source = 'seed'
  let recoveredFromCorruption = false

  // 1. Prefer valid atomic snapshot when no key corruption was introduced.
  if (
    snapshotRead.present &&
    !snapshotRead.parseError &&
    !anyLegacyCorrupt &&
    snapshotRead.value &&
    typeof snapshotRead.value === 'object'
  ) {
    const candidate = {
      users: snapshotRead.value.users,
      assignments: snapshotRead.value.assignments,
      submissions: snapshotRead.value.submissions,
    }
    if (validateDatasetIntegrity(candidate).valid) {
      dataset = candidate
      source = 'storage'
    } else {
      recoveredFromCorruption = true
    }
  }

  // 2. Migrate valid legacy split-key format into the atomic snapshot.
  if (
    !dataset &&
    !snapshotRead.present &&
    usersRead.present &&
    assignmentsRead.present &&
    submissionsRead.present &&
    !anyLegacyCorrupt
  ) {
    const legacyCandidate = {
      users: usersRead.value,
      assignments: assignmentsRead.value,
      submissions: submissionsRead.value,
    }
    if (validateDatasetIntegrity(legacyCandidate).valid) {
      dataset = legacyCandidate
      source = 'storage'
      saveAppDataset(dataset, storage)
    } else {
      recoveredFromCorruption = true
    }
  }

  // 3. Fall back to clean seed data if missing or corrupted.
  if (!dataset) {
    if (anyKeyPresent) {
      recoveredFromCorruption = true
    }
    dataset = buildSeedData()
    saveAppDataset(dataset, storage)
  }

  const currentUserRead = readRaw(STORAGE_KEYS.CURRENT_USER_ID, storage)
  const storedUserId =
    !currentUserRead.parseError && typeof currentUserRead.value === 'string'
      ? currentUserRead.value
      : null

  const currentUserId = dataset.users.some((u) => u.id === storedUserId) ? storedUserId : null

  if (storedUserId !== null && currentUserId === null) {
    removeKey(STORAGE_KEYS.CURRENT_USER_ID, storage)
  }

  return {
    ...dataset,
    currentUserId,
    source,
    recoveredFromCorruption,
    storageAvailable: true,
  }
}

/**
 * Clears all versioned Joineazy keys from storage.
 * @param {Storage | null} [storage]
 * @returns {boolean}
 */
export function resetStorage(storage = getDefaultStorage()) {
  if (!isStorageAvailable(storage)) return false
  try {
    [
      STORAGE_KEYS.APP_DATA,
      STORAGE_KEYS.USERS,
      STORAGE_KEYS.ASSIGNMENTS,
      STORAGE_KEYS.SUBMISSIONS,
      STORAGE_KEYS.CURRENT_USER_ID,
    ].forEach((key) => storage.removeItem(key))
    return true
  } catch {
    return false
  }
}
