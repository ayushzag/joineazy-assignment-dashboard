import { ROLES } from '../constants/index.js'

/**
 * Client-side role-based data scoping utilities for this mock application.
 * Note: This enforces UI/state isolation between mock personas and is not
 * backend authentication or server-side security.
 */

/**
 * Returns only assignments where the student's ID appears in `assignedStudentIds`.
 * @param {import('../data/models.js').Assignment[]} assignments
 * @param {string} studentId
 * @returns {import('../data/models.js').Assignment[]}
 */
export function getAssignmentsForStudent(assignments, studentId) {
  if (!Array.isArray(assignments) || !studentId) return []
  return assignments.filter((assignment) => assignment.assignedStudentIds.includes(studentId))
}

/**
 * Returns only assignments created by the specified admin.
 * @param {import('../data/models.js').Assignment[]} assignments
 * @param {string} adminId
 * @returns {import('../data/models.js').Assignment[]}
 */
export function getAssignmentsForAdmin(assignments, adminId) {
  if (!Array.isArray(assignments) || !adminId) return []
  return assignments.filter((assignment) => assignment.createdBy === adminId)
}

/**
 * Returns role-scoped assignments for the active user.
 * @param {import('../data/models.js').Assignment[]} assignments
 * @param {import('../data/models.js').User | null} user
 * @returns {import('../data/models.js').Assignment[]}
 */
export function getAssignmentsForUser(assignments, user) {
  if (!user) return []
  if (user.role === ROLES.STUDENT) return getAssignmentsForStudent(assignments, user.id)
  if (user.role === ROLES.ADMIN) return getAssignmentsForAdmin(assignments, user.id)
  return []
}

/**
 * Returns only submission records belonging to the specified student
 * (and optionally restricted to their currently assigned assignments).
 *
 * @param {import('../data/models.js').Submission[]} submissions
 * @param {string} studentId
 * @param {import('../data/models.js').Assignment[]} [studentAssignments]
 * @returns {import('../data/models.js').Submission[]}
 */
export function getSubmissionsForStudent(submissions, studentId, studentAssignments) {
  if (!Array.isArray(submissions) || !studentId) return []
  const allowedAssignmentIds = Array.isArray(studentAssignments)
    ? new Set(studentAssignments.map((a) => a.id))
    : null

  return submissions.filter(
    (submission) =>
      submission.studentId === studentId &&
      (allowedAssignmentIds === null || allowedAssignmentIds.has(submission.assignmentId)),
  )
}

/**
 * Returns only submission records associated with assignments created by the admin.
 * @param {import('../data/models.js').Submission[]} submissions
 * @param {import('../data/models.js').Assignment[]} adminAssignments
 * @returns {import('../data/models.js').Submission[]}
 */
export function getSubmissionsForAdmin(submissions, adminAssignments) {
  if (!Array.isArray(submissions) || !Array.isArray(adminAssignments)) return []
  const ownedAssignmentIds = new Set(adminAssignments.map((a) => a.id))
  return submissions.filter((submission) => ownedAssignmentIds.has(submission.assignmentId))
}

/**
 * Returns role-scoped submissions for the active user so the unrestricted
 * submissions array is never exposed to components via shared context.
 *
 * @param {import('../data/models.js').Submission[]} submissions
 * @param {import('../data/models.js').User | null} user
 * @param {import('../data/models.js').Assignment[]} visibleAssignments
 * @returns {import('../data/models.js').Submission[]}
 */
export function getSubmissionsForUser(submissions, user, visibleAssignments) {
  if (!user) return []
  if (user.role === ROLES.STUDENT) {
    return getSubmissionsForStudent(submissions, user.id, visibleAssignments)
  }
  if (user.role === ROLES.ADMIN) {
    return getSubmissionsForAdmin(submissions, visibleAssignments)
  }
  return []
}

/**
 * Checks whether a user is permitted to access a specific assignment.
 * @param {import('../data/models.js').User | null} user
 * @param {import('../data/models.js').Assignment | null | undefined} assignment
 * @returns {boolean}
 */
export function canUserAccessAssignment(user, assignment) {
  if (!user || !assignment) return false
  if (user.role === ROLES.ADMIN) return assignment.createdBy === user.id
  if (user.role === ROLES.STUDENT) return assignment.assignedStudentIds.includes(user.id)
  return false
}
