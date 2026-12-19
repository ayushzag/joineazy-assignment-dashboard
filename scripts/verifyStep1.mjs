import test from 'node:test'
import assert from 'node:assert/strict'

import { ROLES, STORAGE_KEYS, SUBMISSION_STATUS } from '../src/constants/index.js'
import {
  canStudentSubmitAssignment,
  removeSubmissionForStudent,
  removeSubmissionsForAssignment,
  removeSubmissionsForUnassignedStudents,
  validateDatasetIntegrity,
} from '../src/data/models.js'
import { buildSeedData } from '../src/data/seedData.js'
import {
  loadAppData,
  resetStorage,
  saveAssignments,
  saveCurrentUserId,
} from '../src/services/storageService.js'
import {
  getAssignmentsForUser,
  getSubmissionsForUser,
} from '../src/utils/accessControl.js'
import {
  getAdminProgress,
  getAssignmentCompletion,
  getStudentProgress,
} from '../src/utils/progress.js'

const FIXED_NOW = new Date('2026-12-19T12:00:00.000Z')

function createMemoryStorage() {
  const store = new Map()
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null
    },
    setItem(key, value) {
      store.set(key, String(value))
    },
    removeItem(key) {
      store.delete(key)
    },
    clear() {
      store.clear()
    },
    _dump() {
      return Object.fromEntries(store.entries())
    },
  }
}

function createUnavailableStorage() {
  const fail = () => {
    throw new Error('SecurityError: localStorage is disabled')
  }
  return {
    getItem: fail,
    setItem: fail,
    removeItem: fail,
  }
}

test('1. Seed data has 7 users (2 admins, 5 students), 7 assignments, and valid relationships', () => {
  const data = buildSeedData(FIXED_NOW)
  assert.equal(data.users.length, 7)
  assert.equal(data.users.filter((u) => u.role === ROLES.ADMIN).length, 2)
  assert.equal(data.users.filter((u) => u.role === ROLES.STUDENT).length, 5)
  assert.equal(data.assignments.length, 7)
  assert.equal(data.submissions.length, 14)

  const integrity = validateDatasetIntegrity(data)
  assert.equal(integrity.valid, true, `Integrity errors: ${integrity.errors.join('; ')}`)
})

test('2. Role-based access control isolates assignments and submissions per admin', () => {
  const { users, assignments, submissions } = buildSeedData(FIXED_NOW)
  const admin1 = users.find((u) => u.id === 'admin-1')
  const admin2 = users.find((u) => u.id === 'admin-2')

  const admin1Assignments = getAssignmentsForUser(assignments, admin1)
  const admin2Assignments = getAssignmentsForUser(assignments, admin2)

  assert.deepEqual(
    admin1Assignments.map((a) => a.id),
    ['asgn-1', 'asgn-2', 'asgn-3', 'asgn-4'],
  )
  assert.deepEqual(
    admin2Assignments.map((a) => a.id),
    ['asgn-5', 'asgn-6', 'asgn-7'],
  )

  const admin1Submissions = getSubmissionsForUser(submissions, admin1, admin1Assignments)
  const admin2Submissions = getSubmissionsForUser(submissions, admin2, admin2Assignments)

  assert.equal(admin1Submissions.length, 9)
  assert.equal(admin2Submissions.length, 5)
  assert.ok(admin1Submissions.every((s) => ['asgn-1', 'asgn-2', 'asgn-3', 'asgn-4'].includes(s.assignmentId)))
  assert.ok(admin2Submissions.every((s) => ['asgn-5', 'asgn-6', 'asgn-7'].includes(s.assignmentId)))
})

test('3. Role-based access control isolates assignments and submissions per student', () => {
  const { users, assignments, submissions } = buildSeedData(FIXED_NOW)
  const students = users.filter((u) => u.role === ROLES.STUDENT)

  for (const student of students) {
    const visibleAssignments = getAssignmentsForUser(assignments, student)
    const visibleSubmissions = getSubmissionsForUser(submissions, student, visibleAssignments)

    assert.ok(
      visibleAssignments.every((a) => a.assignedStudentIds.includes(student.id)),
      `Student ${student.id} received an unassigned assignment`,
    )
    assert.ok(
      visibleSubmissions.every((s) => s.studentId === student.id),
      `Student ${student.id} received another student's submission`,
    )
  }

  const student4 = users.find((u) => u.id === 'student-4')
  const s4Assignments = getAssignmentsForUser(assignments, student4)
  assert.deepEqual(
    s4Assignments.map((a) => a.id),
    ['asgn-1', 'asgn-3', 'asgn-4', 'asgn-5', 'asgn-6'],
  )
})

test('4. Student progress calculations return accurate counts, overdue counts, and percentages', () => {
  const { users, assignments, submissions } = buildSeedData(FIXED_NOW)

  // student-1: assigned [asgn-1, asgn-2, asgn-3, asgn-6, asgn-7] -> submitted 4, pending 1 (asgn-7, upcoming), overdue 0
  const student1 = users.find((u) => u.id === 'student-1')
  const s1Assignments = getAssignmentsForUser(assignments, student1)
  const s1Submissions = getSubmissionsForUser(submissions, student1, s1Assignments)
  assert.deepEqual(getStudentProgress(s1Assignments, s1Submissions, student1.id, FIXED_NOW), {
    totalAssigned: 5,
    submitted: 4,
    pending: 1,
    overdue: 0,
    completionPercentage: 80,
  })

  // student-4: assigned [asgn-1, asgn-3, asgn-4, asgn-5, asgn-6] -> submitted 3 (asgn-1, asgn-4, asgn-6), pending 2 (asgn-3 overdue, asgn-5 upcoming)
  const student4 = users.find((u) => u.id === 'student-4')
  const s4Assignments = getAssignmentsForUser(assignments, student4)
  const s4Submissions = getSubmissionsForUser(submissions, student4, s4Assignments)
  assert.deepEqual(getStudentProgress(s4Assignments, s4Submissions, student4.id, FIXED_NOW), {
    totalAssigned: 5,
    submitted: 3,
    pending: 2,
    overdue: 1,
    completionPercentage: 60,
  })

  // Empty assignment list safely returns 0 without division-by-zero
  assert.deepEqual(getStudentProgress([], [], 'student-1', FIXED_NOW), {
    totalAssigned: 0,
    submitted: 0,
    pending: 0,
    overdue: 0,
    completionPercentage: 0,
  })
})

test('5. Admin progress calculations return accurate totals and handle zero-student allocations safely', () => {
  const { users, assignments, submissions } = buildSeedData(FIXED_NOW)
  const admin1 = users.find((u) => u.id === 'admin-1')
  const admin2 = users.find((u) => u.id === 'admin-2')

  const a1Assignments = getAssignmentsForUser(assignments, admin1)
  const a1Submissions = getSubmissionsForUser(submissions, admin1, a1Assignments)
  const a1Progress = getAdminProgress(a1Assignments, a1Submissions)

  assert.equal(a1Progress.totalAssignmentsCreated, 4)
  assert.equal(a1Progress.totalAssignedSlots, 15) // 5 + 3 + 5 + 2
  assert.equal(a1Progress.totalSubmissions, 9) // 3 + 1 + 4 + 1
  assert.equal(a1Progress.pendingSubmissions, 6)
  assert.equal(a1Progress.overallCompletionPercentage, 60)

  const a2Assignments = getAssignmentsForUser(assignments, admin2)
  const a2Submissions = getSubmissionsForUser(submissions, admin2, a2Assignments)
  const a2Progress = getAdminProgress(a2Assignments, a2Submissions)

  assert.equal(a2Progress.totalAssignmentsCreated, 3)
  assert.equal(a2Progress.totalAssignedSlots, 9) // 4 + 3 + 2
  assert.equal(a2Progress.totalSubmissions, 5) // 2 + 3 + 0
  assert.equal(a2Progress.pendingSubmissions, 4)
  assert.equal(a2Progress.overallCompletionPercentage, 56) // Math.round(5/9 * 100)

  // Division-by-zero safety for empty admin & zero-student assignment
  assert.deepEqual(getAdminProgress([], []), {
    totalAssignmentsCreated: 0,
    totalAssignedSlots: 0,
    totalSubmissions: 0,
    pendingSubmissions: 0,
    overallCompletionPercentage: 0,
    assignmentCompletions: [],
  })

  assert.deepEqual(
    getAssignmentCompletion({ id: 'empty-asgn', assignedStudentIds: [] }, []),
    {
      assignmentId: 'empty-asgn',
      totalAssigned: 0,
      submitted: 0,
      pending: 0,
      completionPercentage: 0,
    },
  )
})

test('6. Data integrity validators block invalid references, unassigned submissions, and duplicates', () => {
  const base = buildSeedData(FIXED_NOW)

  // Unassigned student submission check
  const asgn4 = base.assignments.find((a) => a.id === 'asgn-4') // assigned to student-4, student-5
  assert.equal(canStudentSubmitAssignment(asgn4, 'student-1', base.submissions).valid, false)
  // Duplicate submission check (student-4 already submitted asgn-4)
  assert.equal(canStudentSubmitAssignment(asgn4, 'student-4', base.submissions).valid, false)
  // Valid new submission (student-5 is assigned to asgn-4 and has not submitted)
  assert.equal(canStudentSubmitAssignment(asgn4, 'student-5', base.submissions).valid, true)

  // Duplicate submission pair in dataset fails integrity check
  const withDuplicate = {
    ...base,
    submissions: [
      ...base.submissions,
      {
        id: 'sub-dup',
        assignmentId: 'asgn-1',
        studentId: 'student-1',
        status: SUBMISSION_STATUS.SUBMITTED,
        submittedAt: FIXED_NOW.toISOString(),
      },
    ],
  }
  assert.equal(validateDatasetIntegrity(withDuplicate).valid, false)

  // Cleanup helpers remove orphaned submissions accurately
  const afterDeleteAssignment = removeSubmissionsForAssignment(base.submissions, 'asgn-1')
  assert.equal(afterDeleteAssignment.length, base.submissions.length - 3)
  assert.ok(afterDeleteAssignment.every((s) => s.assignmentId !== 'asgn-1'))

  const afterRemoveStudent = removeSubmissionsForUnassignedStudents(
    base.submissions,
    'asgn-1',
    ['student-2', 'student-3', 'student-4', 'student-5'],
  )
  assert.equal(afterRemoveStudent.length, base.submissions.length - 1)
  assert.equal(
    afterRemoveStudent.some((s) => s.assignmentId === 'asgn-1' && s.studentId === 'student-1'),
    false,
  )

  const afterSingleRemoval = removeSubmissionForStudent(base.submissions, 'asgn-6', 'student-2')
  assert.equal(afterSingleRemoval.length, base.submissions.length - 1)
})

test('7. Storage service initializes missing data, preserves valid data, recovers from corruption, handles unavailable storage, and persists selected user', () => {
  const storage = createMemoryStorage()

  // Missing storage triggers initial seeding
  const firstLoad = loadAppData(storage)
  assert.equal(firstLoad.source, 'seed')
  assert.equal(firstLoad.recoveredFromCorruption, false)
  assert.equal(firstLoad.storageAvailable, true)
  assert.equal(firstLoad.users.length, 7)
  assert.ok(storage.getItem(STORAGE_KEYS.USERS))
  assert.ok(storage.getItem(STORAGE_KEYS.ASSIGNMENTS))
  assert.ok(storage.getItem(STORAGE_KEYS.SUBMISSIONS))

  // Persist a valid edit and selected user, then simulate reload
  const updatedAssignments = firstLoad.assignments.map((a) =>
    a.id === 'asgn-1' ? { ...a, title: 'Updated BST Title' } : a,
  )
  assert.equal(saveAssignments(updatedAssignments, storage).ok, true)
  assert.equal(saveCurrentUserId('student-3', storage).ok, true)

  const reload = loadAppData(storage)
  assert.equal(reload.source, 'storage')
  assert.equal(reload.recoveredFromCorruption, false)
  assert.equal(reload.currentUserId, 'student-3')
  assert.equal(reload.assignments.find((a) => a.id === 'asgn-1').title, 'Updated BST Title')

  // Corrupted JSON triggers graceful recovery
  storage.setItem(STORAGE_KEYS.ASSIGNMENTS, '{invalid-json')
  const recovered = loadAppData(storage)
  assert.equal(recovered.source, 'seed')
  assert.equal(recovered.recoveredFromCorruption, true)
  assert.equal(recovered.assignments.length, 7)

  // Unavailable localStorage falls back cleanly to in-memory seed data
  const brokenStorage = createUnavailableStorage()
  const fallback = loadAppData(brokenStorage)
  assert.equal(fallback.storageAvailable, false)
  assert.equal(fallback.source, 'seed')
  assert.equal(fallback.users.length, 7)

  // Reset clears keys cleanly
  assert.equal(resetStorage(storage), true)
  assert.equal(storage.getItem(STORAGE_KEYS.USERS), null)
})
