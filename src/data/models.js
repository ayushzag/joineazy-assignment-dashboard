import { ROLES, SUBMISSION_STATUS } from '../constants/index.js'

/**
 * @typedef {'admin' | 'student'} UserRole
 */

/**
 * @typedef {'submitted' | 'not_submitted'} SubmissionStatus
 */

/**
 * @typedef {Object} User
 * @property {string} id - Stable unique identifier (e.g., "admin-1", "student-1").
 * @property {string} name - Display name of the user.
 * @property {string} email - Contact email address.
 * @property {UserRole} role - User role ("admin" or "student").
 */

/**
 * @typedef {Object} Assignment
 * @property {string} id - Stable unique identifier (e.g., "asgn-1").
 * @property {string} title - Assignment title.
 * @property {string} description - Instructions or summary for students.
 * @property {string} dueDate - ISO 8601 timestamp for the submission deadline.
 * @property {string} driveLink - Sample external Drive URL for submissions.
 * @property {string} createdBy - ID of the admin user who created the assignment.
 * @property {string[]} assignedStudentIds - Unique IDs of assigned student users.
 * @property {string} createdAt - ISO 8601 creation timestamp.
 * @property {string} updatedAt - ISO 8601 last-modified timestamp.
 */

/**
 * A stored Submission record exists only after a student confirms submission.
 * Absence of a record for an (assignmentId, studentId) pair means Not Submitted.
 *
 * @typedef {Object} Submission
 * @property {string} id - Stable unique identifier (e.g., "sub-1").
 * @property {string} assignmentId - ID of the associated assignment.
 * @property {string} studentId - ID of the student who submitted.
 * @property {'submitted'} status - Stored submission status ("submitted").
 * @property {string} submittedAt - ISO 8601 timestamp when submission was confirmed.
 */

/**
 * @typedef {Object} AppDataset
 * @property {User[]} users
 * @property {Assignment[]} assignments
 * @property {Submission[]} submissions
 */

/**
 * @typedef {Object} ValidationResult
 * @property {boolean} valid
 * @property {string[]} errors
 */

// ---------------------------------------------------------------------------
// Primitive & Field-Level Validators
// ---------------------------------------------------------------------------

export const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0

export const isValidIsoDate = (value) =>
  isNonEmptyString(value) && !Number.isNaN(Date.parse(value))

export function isValidHttpUrl(value) {
  if (!isNonEmptyString(value)) return false
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function isValidUser(user) {
  return (
    Boolean(user) &&
    typeof user === 'object' &&
    isNonEmptyString(user.id) &&
    isNonEmptyString(user.name) &&
    isNonEmptyString(user.email) &&
    user.email.includes('@') &&
    Object.values(ROLES).includes(user.role)
  )
}

export function isValidAssignment(assignment) {
  if (!assignment || typeof assignment !== 'object') return false
  if (
    !isNonEmptyString(assignment.id) ||
    !isNonEmptyString(assignment.title) ||
    typeof assignment.description !== 'string' ||
    !isValidIsoDate(assignment.dueDate) ||
    !isValidHttpUrl(assignment.driveLink) ||
    !isNonEmptyString(assignment.createdBy) ||
    !Array.isArray(assignment.assignedStudentIds) ||
    !isValidIsoDate(assignment.createdAt) ||
    !isValidIsoDate(assignment.updatedAt)
  ) {
    return false
  }

  const allValidIds = assignment.assignedStudentIds.every(isNonEmptyString)
  const uniqueIds = new Set(assignment.assignedStudentIds).size === assignment.assignedStudentIds.length
  return allValidIds && uniqueIds
}

export function isValidSubmission(submission) {
  return (
    Boolean(submission) &&
    typeof submission === 'object' &&
    isNonEmptyString(submission.id) &&
    isNonEmptyString(submission.assignmentId) &&
    isNonEmptyString(submission.studentId) &&
    submission.status === SUBMISSION_STATUS.SUBMITTED &&
    isValidIsoDate(submission.submittedAt)
  )
}

export const isValidCollection = (collection, itemValidator) =>
  Array.isArray(collection) && collection.every(itemValidator)

// ---------------------------------------------------------------------------
// Relational & Data-Integrity Validators
// ---------------------------------------------------------------------------

/**
 * Generates a canonical composite key for an (assignmentId, studentId) pair.
 * @param {string} assignmentId
 * @param {string} studentId
 * @returns {string}
 */
export const getSubmissionKey = (assignmentId, studentId) => `${assignmentId}::${studentId}`

/**
 * Checks whether a submission already exists for the given assignment and student.
 * @param {Submission[]} submissions
 * @param {string} assignmentId
 * @param {string} studentId
 * @returns {boolean}
 */
export function hasDuplicateSubmission(submissions, assignmentId, studentId) {
  return submissions.some(
    (s) => s.assignmentId === assignmentId && s.studentId === studentId,
  )
}

/**
 * Validates whether a student is allowed to create a new submission for an assignment.
 * Enforces assignment membership and prevents duplicate submission records.
 *
 * @param {Assignment | undefined} assignment
 * @param {string} studentId
 * @param {Submission[]} submissions
 * @returns {{ valid: boolean, error: string | null }}
 */
export function canStudentSubmitAssignment(assignment, studentId, submissions) {
  if (!assignment) {
    return { valid: false, error: 'Assignment does not exist.' }
  }
  if (!isNonEmptyString(studentId)) {
    return { valid: false, error: 'Invalid student ID.' }
  }
  if (!assignment.assignedStudentIds.includes(studentId)) {
    return { valid: false, error: 'Student is not assigned to this assignment.' }
  }
  if (hasDuplicateSubmission(submissions, assignment.id, studentId)) {
    return { valid: false, error: 'Submission already exists for this student and assignment.' }
  }
  return { valid: true, error: null }
}

/**
 * Validates full schema and cross-collection relational integrity across users,
 * assignments, and submissions.
 *
 * @param {AppDataset} dataset
 * @returns {ValidationResult}
 */
export function validateDatasetIntegrity({ users, assignments, submissions }) {
  const errors = []

  if (!isValidCollection(users, isValidUser) || users.length === 0) {
    errors.push('Users collection must be a non-empty array of valid user records.')
  }
  if (!isValidCollection(assignments, isValidAssignment)) {
    errors.push('Assignments collection must be an array of valid assignment records.')
  }
  if (!isValidCollection(submissions, isValidSubmission)) {
    errors.push('Submissions collection must be an array of valid submission records.')
  }

  // Stop early if base shapes are invalid so relational checks stay safe.
  if (errors.length > 0) {
    return { valid: false, errors }
  }

  const userById = new Map()
  for (const user of users) {
    if (userById.has(user.id)) {
      errors.push(`Duplicate user ID detected: "${user.id}".`)
    }
    userById.set(user.id, user)
  }

  const assignmentById = new Map()
  for (const assignment of assignments) {
    if (assignmentById.has(assignment.id)) {
      errors.push(`Duplicate assignment ID detected: "${assignment.id}".`)
    }
    assignmentById.set(assignment.id, assignment)

    const creator = userById.get(assignment.createdBy)
    if (!creator || creator.role !== ROLES.ADMIN) {
      errors.push(
        `Assignment "${assignment.id}" references invalid admin creator "${assignment.createdBy}".`,
      )
    }

    for (const studentId of assignment.assignedStudentIds) {
      const student = userById.get(studentId)
      if (!student || student.role !== ROLES.STUDENT) {
        errors.push(
          `Assignment "${assignment.id}" references invalid student "${studentId}".`,
        )
      }
    }
  }

  const submissionIds = new Set()
  const submissionPairs = new Set()

  for (const submission of submissions) {
    if (submissionIds.has(submission.id)) {
      errors.push(`Duplicate submission ID detected: "${submission.id}".`)
    }
    submissionIds.add(submission.id)

    const assignment = assignmentById.get(submission.assignmentId)
    if (!assignment) {
      errors.push(
        `Submission "${submission.id}" references missing assignment "${submission.assignmentId}".`,
      )
    }

    const student = userById.get(submission.studentId)
    if (!student || student.role !== ROLES.STUDENT) {
      errors.push(
        `Submission "${submission.id}" references invalid student "${submission.studentId}".`,
      )
    }

    if (assignment && !assignment.assignedStudentIds.includes(submission.studentId)) {
      errors.push(
        `Submission "${submission.id}" belongs to student "${submission.studentId}" who is not assigned to "${submission.assignmentId}".`,
      )
    }

    const pairKey = getSubmissionKey(submission.assignmentId, submission.studentId)
    if (submissionPairs.has(pairKey)) {
      errors.push(
        `Duplicate submission pair detected for assignment "${submission.assignmentId}" and student "${submission.studentId}".`,
      )
    }
    submissionPairs.add(pairKey)
  }

  return { valid: errors.length === 0, errors }
}

// ---------------------------------------------------------------------------
// Data-Integrity Cleanup Helpers (used when assignments/allocations change)
// ---------------------------------------------------------------------------

/**
 * Returns a new submissions array with all records for a deleted assignment removed.
 * @param {Submission[]} submissions
 * @param {string} assignmentId
 * @returns {Submission[]}
 */
export function removeSubmissionsForAssignment(submissions, assignmentId) {
  return submissions.filter((s) => s.assignmentId !== assignmentId)
}

/**
 * Returns a new submissions array with records removed for students no longer
 * assigned to the given assignment.
 *
 * @param {Submission[]} submissions
 * @param {string} assignmentId
 * @param {string[]} activeAssignedStudentIds
 * @returns {Submission[]}
 */
export function removeSubmissionsForUnassignedStudents(
  submissions,
  assignmentId,
  activeAssignedStudentIds,
) {
  const allowedIds = new Set(activeAssignedStudentIds)
  return submissions.filter(
    (s) => s.assignmentId !== assignmentId || allowedIds.has(s.studentId),
  )
}

/**
 * Returns a new submissions array with a single student's submission for an assignment removed.
 * @param {Submission[]} submissions
 * @param {string} assignmentId
 * @param {string} studentId
 * @returns {Submission[]}
 */
export function removeSubmissionForStudent(submissions, assignmentId, studentId) {
  return submissions.filter(
    (s) => !(s.assignmentId === assignmentId && s.studentId === studentId),
  )
}
