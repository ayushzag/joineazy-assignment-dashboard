import { SUBMISSION_STATUS } from '../constants/index.js'
import {
  findSubmission,
  getAssignmentCompletion,
  getSubmissionStatus,
  isAssignmentOverdue,
} from './progress.js'

/**
 * Centralized search, filter, and sort utilities for Student and Admin dashboards.
 */

/**
 * Filters and sorts assignments for the Student Dashboard.
 *
 * @param {import('../data/models.js').Assignment[]} assignments
 * @param {import('../data/models.js').Submission[]} submissions
 * @param {string} studentId
 * @param {{ search?: string, statusFilter?: 'all'|'submitted'|'pending'|'overdue', sortBy?: 'due_asc'|'due_desc' }} options
 * @param {Date} [now=new Date()]
 */
export function filterAndSortStudentAssignments(
  assignments,
  submissions,
  studentId,
  { search = '', statusFilter = 'all', sortBy = 'due_asc' } = {},
  now = new Date(),
) {
  const query = search.trim().toLowerCase()

  const filtered = assignments.filter((assignment) => {
    if (query && !assignment.title.toLowerCase().includes(query)) {
      return false
    }

    const status = getSubmissionStatus(submissions, assignment.id, studentId)
    const isSubmitted = status === SUBMISSION_STATUS.SUBMITTED
    const overdue = !isSubmitted && isAssignmentOverdue(assignment, now)

    if (statusFilter === 'submitted') return isSubmitted
    if (statusFilter === 'pending') return !isSubmitted
    if (statusFilter === 'overdue') return overdue
    return true
  })

  return [...filtered].sort((a, b) => {
    const aDue = Date.parse(a.dueDate)
    const bDue = Date.parse(b.dueDate)
    return sortBy === 'due_desc' ? bDue - aDue : aDue - bDue
  })
}

/**
 * Filters and sorts assignments for the Admin Dashboard.
 *
 * @param {import('../data/models.js').Assignment[]} assignments
 * @param {import('../data/models.js').Submission[]} submissions
 * @param {{ search?: string, statusFilter?: 'all'|'upcoming'|'overdue'|'completed', sortBy?: 'due_asc'|'due_desc'|'created_desc'|'created_asc' }} options
 * @param {Date} [now=new Date()]
 */
export function filterAndSortAdminAssignments(
  assignments,
  submissions,
  { search = '', statusFilter = 'all', sortBy = 'due_asc' } = {},
  now = new Date(),
) {
  const query = search.trim().toLowerCase()

  const filtered = assignments.filter((assignment) => {
    if (query && !assignment.title.toLowerCase().includes(query)) {
      return false
    }

    const completion = getAssignmentCompletion(assignment, submissions)
    const isCompleted =
      completion.totalAssigned > 0 && completion.submitted === completion.totalAssigned
    const pastDue = isAssignmentOverdue(assignment, now)

    if (statusFilter === 'completed') return isCompleted
    if (statusFilter === 'overdue') return pastDue && !isCompleted
    if (statusFilter === 'upcoming') return !pastDue
    return true
  })

  return [...filtered].sort((a, b) => {
    if (sortBy === 'due_desc') return Date.parse(b.dueDate) - Date.parse(a.dueDate)
    if (sortBy === 'created_desc') return Date.parse(b.createdAt) - Date.parse(a.createdAt)
    if (sortBy === 'created_asc') return Date.parse(a.createdAt) - Date.parse(b.createdAt)
    return Date.parse(a.dueDate) - Date.parse(b.dueDate)
  })
}

/**
 * Derives per-student submission tracking rows strictly from `assignment.assignedStudentIds`.
 * Retains underlying `not_submitted` status while flagging `isOverdue` separately.
 *
 * @param {import('../data/models.js').Assignment} assignment
 * @param {import('../data/models.js').User[]} students
 * @param {import('../data/models.js').Submission[]} submissions
 * @param {Date} [now=new Date()]
 */
export function buildStudentTrackingRows(assignment, students, submissions, now = new Date()) {
  if (!assignment) return []
  const studentById = new Map(students.map((s) => [s.id, s]))
  const pastDue = isAssignmentOverdue(assignment, now)

  return assignment.assignedStudentIds.map((studentId) => {
    const student = studentById.get(studentId)
    const submission = findSubmission(submissions, assignment.id, studentId)
    const status = submission ? submission.status : SUBMISSION_STATUS.NOT_SUBMITTED

    return {
      studentId,
      name: student?.name ?? studentId,
      email: student?.email ?? '—',
      status,
      isOverdue: status === SUBMISSION_STATUS.NOT_SUBMITTED && pastDue,
      submittedAt: submission?.submittedAt ?? null,
    }
  })
}

/**
 * Filters student tracking rows by submission status.
 * @param {ReturnType<typeof buildStudentTrackingRows>} rows
 * @param {'all'|'submitted'|'not_submitted'|'overdue'} statusFilter
 */
export function filterStudentTrackingRows(rows, statusFilter = 'all') {
  if (statusFilter === 'submitted') {
    return rows.filter((row) => row.status === SUBMISSION_STATUS.SUBMITTED)
  }
  if (statusFilter === 'not_submitted') {
    return rows.filter((row) => row.status === SUBMISSION_STATUS.NOT_SUBMITTED)
  }
  if (statusFilter === 'overdue') {
    return rows.filter((row) => row.isOverdue)
  }
  return rows
}
