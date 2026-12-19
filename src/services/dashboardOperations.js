import { ROLES, SUBMISSION_STATUS } from '../constants/index.js'
import {
  canStudentSubmitAssignment,
  isNonEmptyString,
  isValidAssignment,
  isValidHttpUrl,
  isValidIsoDate,
  isValidSubmission,
  removeSubmissionsForAssignment,
  removeSubmissionsForUnassignedStudents,
} from '../data/models.js'

/**
 * Pure, role-enforced domain mutation operations used by AppContext and verified
 * directly by automated tests.
 */

function generateUniqueId(prefix, existingIds) {
  const idSet = new Set(existingIds)
  let candidate = ''
  do {
    const randomPart = Math.random().toString(36).slice(2, 7)
    candidate = `${prefix}-${Date.now()}-${randomPart}`
  } while (idSet.has(candidate))
  return candidate
}

/**
 * Validates and normalizes assignment form input before create/update.
 *
 * @param {{
 *   title: string,
 *   description: string,
 *   dueDate: string,
 *   driveLink: string,
 *   assignToAll?: boolean,
 *   assignedStudentIds?: string[],
 * }} input
 * @param {import('../data/models.js').User[]} users
 */
export function validateAssignmentInput(input, users) {
  const fieldErrors = {}
  const allStudentIds = users.filter((u) => u.role === ROLES.STUDENT).map((u) => u.id)
  const validStudentIdSet = new Set(allStudentIds)

  const title = typeof input?.title === 'string' ? input.title.trim() : ''
  const description = typeof input?.description === 'string' ? input.description.trim() : ''
  const dueDate = typeof input?.dueDate === 'string' ? input.dueDate.trim() : ''
  const driveLink = typeof input?.driveLink === 'string' ? input.driveLink.trim() : ''

  if (!isNonEmptyString(title)) {
    fieldErrors.title = 'Assignment title is required.'
  }
  if (!isNonEmptyString(description)) {
    fieldErrors.description = 'Assignment description is required.'
  }
  if (!isValidIsoDate(dueDate)) {
    fieldErrors.dueDate = 'Please provide a valid due date.'
  }
  if (!isValidHttpUrl(driveLink)) {
    fieldErrors.driveLink = 'Please enter a valid HTTP or HTTPS Google Drive URL.'
  }

  let resolvedStudentIds = []
  if (input?.assignToAll) {
    resolvedStudentIds = [...allStudentIds]
  } else if (Array.isArray(input?.assignedStudentIds)) {
    const deduped = [...new Set(input.assignedStudentIds)]
    const invalidIds = deduped.filter((id) => !validStudentIdSet.has(id))
    if (invalidIds.length > 0) {
      fieldErrors.assignedStudentIds = 'Selection contains one or more invalid student IDs.'
    } else {
      resolvedStudentIds = deduped
    }
  }

  if (!fieldErrors.assignedStudentIds && resolvedStudentIds.length === 0) {
    fieldErrors.assignedStudentIds = 'Assign this assignment to at least one student.'
  }

  const valid = Object.keys(fieldErrors).length === 0
  return {
    valid,
    fieldErrors,
    normalized: {
      title,
      description,
      dueDate: valid ? new Date(dueDate).toISOString() : dueDate,
      driveLink,
      assignedStudentIds: resolvedStudentIds,
    },
  }
}

/**
 * Creates a new assignment owned by the currently logged-in admin.
 */
export function createAssignmentOp({
  users,
  assignments,
  currentUser,
  input,
  now = new Date(),
}) {
  if (!currentUser || currentUser.role !== ROLES.ADMIN) {
    return {
      ok: false,
      error: 'Only an admin can create assignments.',
      fieldErrors: {},
    }
  }

  const validation = validateAssignmentInput(input, users)
  if (!validation.valid) {
    return {
      ok: false,
      error: 'Please fix the highlighted assignment fields.',
      fieldErrors: validation.fieldErrors,
    }
  }

  const timestamp = now.toISOString()
  const newAssignment = {
    id: generateUniqueId(
      'asgn',
      assignments.map((a) => a.id),
    ),
    title: validation.normalized.title,
    description: validation.normalized.description,
    dueDate: validation.normalized.dueDate,
    driveLink: validation.normalized.driveLink,
    createdBy: currentUser.id,
    assignedStudentIds: validation.normalized.assignedStudentIds,
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  if (!isValidAssignment(newAssignment)) {
    return {
      ok: false,
      error: 'Assignment data failed validation.',
      fieldErrors: {},
    }
  }

  return {
    ok: true,
    assignment: newAssignment,
    assignments: [...assignments, newAssignment],
    error: null,
    fieldErrors: {},
  }
}

/**
 * Updates an assignment owned by the currently logged-in admin and cleans up
 * submission records for any removed students while preserving remaining ones.
 */
export function updateAssignmentOp({
  users,
  assignments,
  submissions,
  currentUser,
  assignmentId,
  input,
  now = new Date(),
}) {
  if (!currentUser || currentUser.role !== ROLES.ADMIN) {
    return {
      ok: false,
      error: 'Only an admin can edit assignments.',
      fieldErrors: {},
    }
  }

  const existing = assignments.find((a) => a.id === assignmentId)
  if (!existing) {
    return {
      ok: false,
      error: 'Assignment not found.',
      fieldErrors: {},
    }
  }

  if (existing.createdBy !== currentUser.id) {
    return {
      ok: false,
      error: 'Unauthorized: you can only edit assignments you created.',
      fieldErrors: {},
    }
  }

  const validation = validateAssignmentInput(input, users)
  if (!validation.valid) {
    return {
      ok: false,
      error: 'Please fix the highlighted assignment fields.',
      fieldErrors: validation.fieldErrors,
    }
  }

  const updatedAssignment = {
    ...existing,
    title: validation.normalized.title,
    description: validation.normalized.description,
    dueDate: validation.normalized.dueDate,
    driveLink: validation.normalized.driveLink,
    assignedStudentIds: validation.normalized.assignedStudentIds,
    updatedAt: now.toISOString(),
  }

  if (!isValidAssignment(updatedAssignment)) {
    return {
      ok: false,
      error: 'Updated assignment data failed validation.',
      fieldErrors: {},
    }
  }

  const nextAssignments = assignments.map((a) =>
    a.id === assignmentId ? updatedAssignment : a,
  )
  const nextSubmissions = removeSubmissionsForUnassignedStudents(
    submissions,
    assignmentId,
    updatedAssignment.assignedStudentIds,
  )

  return {
    ok: true,
    assignment: updatedAssignment,
    assignments: nextAssignments,
    submissions: nextSubmissions,
    removedSubmissionsCount: submissions.length - nextSubmissions.length,
    error: null,
    fieldErrors: {},
  }
}

/**
 * Deletes an assignment owned by the currently logged-in admin and removes all
 * associated submission records.
 */
export function deleteAssignmentOp({
  assignments,
  submissions,
  currentUser,
  assignmentId,
}) {
  if (!currentUser || currentUser.role !== ROLES.ADMIN) {
    return {
      ok: false,
      error: 'Only an admin can delete assignments.',
    }
  }

  const existing = assignments.find((a) => a.id === assignmentId)
  if (!existing) {
    return {
      ok: false,
      error: 'Assignment not found.',
    }
  }

  if (existing.createdBy !== currentUser.id) {
    return {
      ok: false,
      error: 'Unauthorized: you can only delete assignments you created.',
    }
  }

  const nextAssignments = assignments.filter((a) => a.id !== assignmentId)
  const nextSubmissions = removeSubmissionsForAssignment(submissions, assignmentId)

  return {
    ok: true,
    deletedAssignment: existing,
    assignments: nextAssignments,
    submissions: nextSubmissions,
    removedSubmissionsCount: submissions.length - nextSubmissions.length,
    error: null,
  }
}

/**
 * Confirms a student's submission after the two-step confirmation dialog.
 * Prevents unassigned submissions and duplicate submission records.
 */
export function confirmSubmissionOp({
  assignments,
  submissions,
  currentUser,
  assignmentId,
  now = new Date(),
}) {
  if (!currentUser || currentUser.role !== ROLES.STUDENT) {
    return {
      ok: false,
      error: 'Only a student can submit an assignment.',
    }
  }

  const assignment = assignments.find((a) => a.id === assignmentId)
  const eligibility = canStudentSubmitAssignment(assignment, currentUser.id, submissions)
  if (!eligibility.valid) {
    return {
      ok: false,
      error: eligibility.error,
    }
  }

  const newSubmission = {
    id: generateUniqueId(
      'sub',
      submissions.map((s) => s.id),
    ),
    assignmentId,
    studentId: currentUser.id,
    status: SUBMISSION_STATUS.SUBMITTED,
    submittedAt: now.toISOString(),
  }

  if (!isValidSubmission(newSubmission)) {
    return {
      ok: false,
      error: 'Submission record failed validation.',
    }
  }

  return {
    ok: true,
    submission: newSubmission,
    submissions: [...submissions, newSubmission],
    error: null,
  }
}
