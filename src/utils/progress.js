import { SUBMISSION_STATUS } from '../constants/index.js'

/**
 * Pure progress-calculation utilities.
 * All metrics are derived dynamically from assignments and submission records
 * with safe zero-division guards.
 */

/**
 * Safely computes a rounded whole-number percentage (0–100).
 * @param {number} completed
 * @param {number} total
 * @returns {number}
 */
export function toPercentage(completed, total) {
  if (!total || total <= 0) return 0
  return Math.round((completed / total) * 100)
}

/**
 * Finds the submission record for a specific (assignmentId, studentId) pair.
 * @param {import('../data/models.js').Submission[]} submissions
 * @param {string} assignmentId
 * @param {string} studentId
 * @returns {import('../data/models.js').Submission | undefined}
 */
export function findSubmission(submissions, assignmentId, studentId) {
  if (!Array.isArray(submissions)) return undefined
  return submissions.find(
    (s) => s.assignmentId === assignmentId && s.studentId === studentId,
  )
}

/**
 * Derives a student's submission status for an assignment.
 * No stored record means Not Submitted.
 *
 * @param {import('../data/models.js').Submission[]} submissions
 * @param {string} assignmentId
 * @param {string} studentId
 * @returns {import('../data/models.js').SubmissionStatus}
 */
export function getSubmissionStatus(submissions, assignmentId, studentId) {
  const record = findSubmission(submissions, assignmentId, studentId)
  return record ? record.status : SUBMISSION_STATUS.NOT_SUBMITTED
}

/**
 * Returns true if the assignment's due date is strictly earlier than `now`.
 * @param {import('../data/models.js').Assignment} assignment
 * @param {Date} [now=new Date()]
 * @returns {boolean}
 */
export function isAssignmentOverdue(assignment, now = new Date()) {
  const dueMs = Date.parse(assignment?.dueDate)
  if (Number.isNaN(dueMs)) return false
  return dueMs < now.getTime()
}

/**
 * Calculates derived progress metrics for a single student.
 * Pass the student's scoped assignments and scoped submissions.
 *
 * @param {import('../data/models.js').Assignment[]} studentAssignments
 * @param {import('../data/models.js').Submission[]} studentSubmissions
 * @param {string} studentId
 * @param {Date} [now=new Date()]
 * @returns {{
 *   totalAssigned: number,
 *   submitted: number,
 *   pending: number,
 *   overdue: number,
 *   completionPercentage: number,
 * }}
 */
export function getStudentProgress(
  studentAssignments,
  studentSubmissions,
  studentId,
  now = new Date(),
) {
  const assignments = Array.isArray(studentAssignments) ? studentAssignments : []
  const submissions = Array.isArray(studentSubmissions) ? studentSubmissions : []

  const totalAssigned = assignments.length
  let submitted = 0
  let overdue = 0

  for (const assignment of assignments) {
    const status = getSubmissionStatus(submissions, assignment.id, studentId)
    if (status === SUBMISSION_STATUS.SUBMITTED) {
      submitted += 1
    } else if (isAssignmentOverdue(assignment, now)) {
      overdue += 1
    }
  }

  const pending = totalAssigned - submitted

  return {
    totalAssigned,
    submitted,
    pending,
    overdue,
    completionPercentage: toPercentage(submitted, totalAssigned),
  }
}

/**
 * Calculates class completion metrics for a single assignment.
 * Only students currently present in `assignment.assignedStudentIds` are counted.
 *
 * @param {import('../data/models.js').Assignment} assignment
 * @param {import('../data/models.js').Submission[]} submissions
 * @returns {{
 *   assignmentId: string,
 *   totalAssigned: number,
 *   submitted: number,
 *   pending: number,
 *   completionPercentage: number,
 * }}
 */
export function getAssignmentCompletion(assignment, submissions) {
  const assignedIds = Array.isArray(assignment?.assignedStudentIds)
    ? assignment.assignedStudentIds
    : []
  const totalAssigned = assignedIds.length

  const submitted = assignedIds.filter(
    (studentId) =>
      getSubmissionStatus(submissions, assignment.id, studentId) === SUBMISSION_STATUS.SUBMITTED,
  ).length

  return {
    assignmentId: assignment.id,
    totalAssigned,
    submitted,
    pending: totalAssigned - submitted,
    completionPercentage: toPercentage(submitted, totalAssigned),
  }
}

/**
 * Calculates overall and assignment-wise progress metrics for an admin.
 * Pass the admin's scoped assignments and scoped submissions.
 *
 * @param {import('../data/models.js').Assignment[]} adminAssignments
 * @param {import('../data/models.js').Submission[]} adminSubmissions
 * @returns {{
 *   totalAssignmentsCreated: number,
 *   totalAssignedSlots: number,
 *   totalSubmissions: number,
 *   pendingSubmissions: number,
 *   overallCompletionPercentage: number,
 *   assignmentCompletions: Array<{
 *     assignmentId: string,
 *     totalAssigned: number,
 *     submitted: number,
 *     pending: number,
 *     completionPercentage: number,
 *   }>,
 * }}
 */
export function getAdminProgress(adminAssignments, adminSubmissions) {
  const assignments = Array.isArray(adminAssignments) ? adminAssignments : []
  const submissions = Array.isArray(adminSubmissions) ? adminSubmissions : []

  const assignmentCompletions = assignments.map((assignment) =>
    getAssignmentCompletion(assignment, submissions),
  )

  const totalAssignmentsCreated = assignments.length
  const totalAssignedSlots = assignmentCompletions.reduce((sum, item) => sum + item.totalAssigned, 0)
  const totalSubmissions = assignmentCompletions.reduce((sum, item) => sum + item.submitted, 0)
  const pendingSubmissions = totalAssignedSlots - totalSubmissions

  return {
    totalAssignmentsCreated,
    totalAssignedSlots,
    totalSubmissions,
    pendingSubmissions,
    overallCompletionPercentage: toPercentage(totalSubmissions, totalAssignedSlots),
    assignmentCompletions,
  }
}
