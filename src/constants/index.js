/**
 * Application-wide constants for roles, submission statuses, and versioned storage keys.
 */

export const ROLES = Object.freeze({
  ADMIN: 'admin',
  STUDENT: 'student',
})

export const SUBMISSION_STATUS = Object.freeze({
  SUBMITTED: 'submitted',
  NOT_SUBMITTED: 'not_submitted',
})

export const STORAGE_VERSION = 'v1'

const STORAGE_PREFIX = `joineazy:${STORAGE_VERSION}`

export const STORAGE_KEYS = Object.freeze({
  // Primary atomic snapshot key storing { version, users, assignments, submissions } together.
  APP_DATA: `${STORAGE_PREFIX}:appData`,
  // Legacy / individual collection keys retained for backward-compatible migration and detection.
  USERS: `${STORAGE_PREFIX}:users`,
  ASSIGNMENTS: `${STORAGE_PREFIX}:assignments`,
  SUBMISSIONS: `${STORAGE_PREFIX}:submissions`,
  CURRENT_USER_ID: `${STORAGE_PREFIX}:currentUserId`,
  THEME: `${STORAGE_PREFIX}:theme`,
})
