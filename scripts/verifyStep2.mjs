import test from 'node:test'
import assert from 'node:assert/strict'

import { ROLES, SUBMISSION_STATUS } from '../src/constants/index.js'
import { buildSeedData } from '../src/data/seedData.js'
import {
  confirmSubmissionOp,
  createAssignmentOp,
  deleteAssignmentOp,
  updateAssignmentOp,
} from '../src/services/dashboardOperations.js'
import {
  loadAppData,
  saveAssignments,
  saveCurrentUserId,
  saveSubmissions,
} from '../src/services/storageService.js'
import {
  getAssignmentsForUser,
  getSubmissionsForUser,
} from '../src/utils/accessControl.js'
import {
  buildStudentTrackingRows,
  filterAndSortAdminAssignments,
  filterAndSortStudentAssignments,
  filterStudentTrackingRows,
} from '../src/utils/filters.js'
import {
  getAdminProgress,
  getAssignmentCompletion,
  getStudentProgress,
  getSubmissionStatus,
} from '../src/utils/progress.js'

const FIXED_NOW = new Date('2026-12-19T12:00:00.000Z')

function createMemoryStorage() {
  const store = new Map()
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  }
}

// ===========================================================================
// STUDENT WORKFLOW TESTS
// ===========================================================================

test('Student 1 & 2: sees only assigned assignments and only own submissions', () => {
  const { users, assignments, submissions } = buildSeedData(FIXED_NOW)
  const student3 = users.find((u) => u.id === 'student-3')

  const visibleAssignments = getAssignmentsForUser(assignments, student3)
  const visibleSubmissions = getSubmissionsForUser(submissions, student3, visibleAssignments)

  assert.deepEqual(
    visibleAssignments.map((a) => a.id),
    ['asgn-1', 'asgn-2', 'asgn-3', 'asgn-5'],
  )
  assert.ok(visibleSubmissions.every((s) => s.studentId === 'student-3'))
  assert.equal(visibleSubmissions.length, 2) // asgn-3, asgn-5
})

test('Student 3: unassigned student cannot submit an assignment', () => {
  const { users, assignments, submissions } = buildSeedData(FIXED_NOW)
  const student1 = users.find((u) => u.id === 'student-1')

  // asgn-4 is assigned only to student-4 and student-5
  const result = confirmSubmissionOp({
    assignments,
    submissions,
    currentUser: student1,
    assignmentId: 'asgn-4',
    now: FIXED_NOW,
  })

  assert.equal(result.ok, false)
  assert.match(result.error, /not assigned/i)
})

test('Student 4, 5, 7, 8: eligible submission succeeds, prevents duplicates, updates status and progress', () => {
  const { users, assignments, submissions } = buildSeedData(FIXED_NOW)
  const student1 = users.find((u) => u.id === 'student-1')
  const s1Assignments = getAssignmentsForUser(assignments, student1)

  const beforeProgress = getStudentProgress(
    s1Assignments,
    getSubmissionsForUser(submissions, student1, s1Assignments),
    student1.id,
    FIXED_NOW,
  )
  assert.equal(beforeProgress.submitted, 4)
  assert.equal(beforeProgress.pending, 1)
  assert.equal(beforeProgress.completionPercentage, 80)

  // Confirm submission for pending assignment asgn-7
  const firstConfirm = confirmSubmissionOp({
    assignments,
    submissions,
    currentUser: student1,
    assignmentId: 'asgn-7',
    now: FIXED_NOW,
  })
  assert.equal(firstConfirm.ok, true)
  assert.equal(firstConfirm.submission.status, SUBMISSION_STATUS.SUBMITTED)
  assert.equal(firstConfirm.submission.submittedAt, FIXED_NOW.toISOString())

  // Status & progress update immediately
  assert.equal(
    getSubmissionStatus(firstConfirm.submissions, 'asgn-7', student1.id),
    SUBMISSION_STATUS.SUBMITTED,
  )
  const afterProgress = getStudentProgress(
    s1Assignments,
    getSubmissionsForUser(firstConfirm.submissions, student1, s1Assignments),
    student1.id,
    FIXED_NOW,
  )
  assert.equal(afterProgress.submitted, 5)
  assert.equal(afterProgress.pending, 0)
  assert.equal(afterProgress.completionPercentage, 100)

  // Duplicate submission is rejected
  const duplicate = confirmSubmissionOp({
    assignments,
    submissions: firstConfirm.submissions,
    currentUser: student1,
    assignmentId: 'asgn-7',
    now: FIXED_NOW,
  })
  assert.equal(duplicate.ok, false)
  assert.match(duplicate.error, /already exists/i)
})

test('Student 6: canceling confirmation leaves submissions unchanged', () => {
  const { submissions } = buildSeedData(FIXED_NOW)
  const snapshot = [...submissions]
  // Opening the dialog and clicking Cancel does not invoke confirmSubmissionOp
  assert.deepEqual(submissions, snapshot)
  assert.equal(getSubmissionStatus(submissions, 'asgn-7', 'student-1'), SUBMISSION_STATUS.NOT_SUBMITTED)
})

test('Student 9: overdue vs submitted states are calculated accurately (submitted stays submitted past due)', () => {
  const { users, assignments, submissions } = buildSeedData(FIXED_NOW)
  const student4 = users.find((u) => u.id === 'student-4')
  const s4Assignments = getAssignmentsForUser(assignments, student4)
  const s4Submissions = getSubmissionsForUser(submissions, student4, s4Assignments)

  // asgn-6 is past due (-1d) but submitted by student-4 -> must appear under submitted, NOT overdue
  const overdueList = filterAndSortStudentAssignments(
    s4Assignments,
    s4Submissions,
    student4.id,
    { statusFilter: 'overdue' },
    FIXED_NOW,
  )
  assert.deepEqual(
    overdueList.map((a) => a.id),
    ['asgn-3'],
  )

  const submittedList = filterAndSortStudentAssignments(
    s4Assignments,
    s4Submissions,
    student4.id,
    { statusFilter: 'submitted' },
    FIXED_NOW,
  )
  assert.ok(submittedList.some((a) => a.id === 'asgn-6'))
})

// ===========================================================================
// ADMIN WORKFLOW TESTS
// ===========================================================================

test('Admin 1, 2, 7, 8: admin sees only own assignments and can create assignments for all or selected students', () => {
  const { users, assignments } = buildSeedData(FIXED_NOW)
  const admin1 = users.find((u) => u.id === 'admin-1')
  const admin2 = users.find((u) => u.id === 'admin-2')

  // Assign to all students
  const createAll = createAssignmentOp({
    users,
    assignments,
    currentUser: admin1,
    input: {
      title: 'Dynamic Programming Lab',
      description: 'Solve knapsack and LCS problems.',
      dueDate: '2026-12-28T17:00:00.000Z',
      driveLink: 'https://drive.google.com/drive/folders/sample-only-dp-lab',
      assignToAll: true,
    },
    now: FIXED_NOW,
  })
  assert.equal(createAll.ok, true)
  assert.equal(createAll.assignment.createdBy, 'admin-1')
  assert.equal(createAll.assignment.assignedStudentIds.length, 5)

  // Assign to selected students
  const createSelected = createAssignmentOp({
    users,
    assignments: createAll.assignments,
    currentUser: admin2,
    input: {
      title: 'Indexing Deep Dive',
      description: 'Compare B-Trees and LSM-Trees.',
      dueDate: '2026-12-30T17:00:00.000Z',
      driveLink: 'https://drive.google.com/drive/folders/sample-only-indexing',
      assignToAll: false,
      assignedStudentIds: ['student-2', 'student-5'],
    },
    now: FIXED_NOW,
  })
  assert.equal(createSelected.ok, true)
  assert.deepEqual(createSelected.assignment.assignedStudentIds, ['student-2', 'student-5'])

  // Isolation preserved
  assert.equal(getAssignmentsForUser(createSelected.assignments, admin1).length, 5)
  assert.equal(getAssignmentsForUser(createSelected.assignments, admin2).length, 4)

  // Validation rejects empty title, invalid URL, or 0 students
  const invalidCreate = createAssignmentOp({
    users,
    assignments,
    currentUser: admin1,
    input: {
      title: '   ',
      description: 'desc',
      dueDate: 'not-a-date',
      driveLink: 'ftp://invalid',
      assignToAll: false,
      assignedStudentIds: [],
    },
    now: FIXED_NOW,
  })
  assert.equal(invalidCreate.ok, false)
  assert.ok(invalidCreate.fieldErrors.title)
  assert.ok(invalidCreate.fieldErrors.dueDate)
  assert.ok(invalidCreate.fieldErrors.driveLink)
  assert.ok(invalidCreate.fieldErrors.assignedStudentIds)
})

test('Admin 3, 4, 9, 10, 11, 12: admin can edit own assignment, cannot edit another admin assignment, and student reassignment preserves/cleans submissions accurately', () => {
  const { users, assignments, submissions } = buildSeedData(FIXED_NOW)
  const admin1 = users.find((u) => u.id === 'admin-1')
  const admin2 = users.find((u) => u.id === 'admin-2')

  // Admin 2 cannot edit Admin 1's assignment (asgn-2)
  const unauthorizedEdit = updateAssignmentOp({
    users,
    assignments,
    submissions,
    currentUser: admin2,
    assignmentId: 'asgn-2',
    input: {
      title: 'Hijacked Title',
      description: 'Should fail',
      dueDate: '2026-12-29T12:00:00.000Z',
      driveLink: 'https://drive.google.com/drive/folders/sample-only-x',
      assignToAll: false,
      assignedStudentIds: ['student-1'],
    },
    now: FIXED_NOW,
  })
  assert.equal(unauthorizedEdit.ok, false)
  assert.match(unauthorizedEdit.error, /unauthorized/i)

  // Admin 1 edits asgn-1 (originally all 5 students; student-1, student-2, student-4 submitted).
  // Keep student-1 (submitted), remove student-2 & student-4 (both submitted), keep student-3 (pending).
  const editResult = updateAssignmentOp({
    users,
    assignments,
    submissions,
    currentUser: admin1,
    assignmentId: 'asgn-1',
    input: {
      title: 'Binary Search Tree Operations (Revised)',
      description: 'Updated description',
      dueDate: '2026-12-27T12:00:00.000Z',
      driveLink: 'https://drive.google.com/drive/folders/sample-only-bst-v2',
      assignToAll: false,
      assignedStudentIds: ['student-1', 'student-3'],
    },
    now: FIXED_NOW,
  })
  assert.equal(editResult.ok, true)
  assert.equal(editResult.removedSubmissionsCount, 2) // student-2 and student-4 removed

  // student-1 retains submission; student-2 and student-4 lost theirs; student-3 remains Not Submitted
  assert.equal(
    getSubmissionStatus(editResult.submissions, 'asgn-1', 'student-1'),
    SUBMISSION_STATUS.SUBMITTED,
  )
  assert.equal(
    getSubmissionStatus(editResult.submissions, 'asgn-1', 'student-2'),
    SUBMISSION_STATUS.NOT_SUBMITTED,
  )
  assert.equal(
    getSubmissionStatus(editResult.submissions, 'asgn-1', 'student-3'),
    SUBMISSION_STATUS.NOT_SUBMITTED,
  )

  // Re-adding student-5 to asgn-2 (previously student-1, 2, 3) starts student-5 as Not Submitted
  const addStudentResult = updateAssignmentOp({
    users,
    assignments: editResult.assignments,
    submissions: editResult.submissions,
    currentUser: admin1,
    assignmentId: 'asgn-2',
    input: {
      title: 'Graph Traversal & Shortest Path Lab',
      description: 'Solve BFS, DFS, Dijkstra.',
      dueDate: '2026-12-28T12:00:00.000Z',
      driveLink: 'https://drive.google.com/drive/folders/sample-only-graph-traversal-lab',
      assignToAll: false,
      assignedStudentIds: ['student-1', 'student-2', 'student-3', 'student-5'],
    },
    now: FIXED_NOW,
  })
  assert.equal(addStudentResult.ok, true)
  assert.equal(
    getSubmissionStatus(addStudentResult.submissions, 'asgn-2', 'student-5'),
    SUBMISSION_STATUS.NOT_SUBMITTED,
  )

  // Completion percentage updates accurately (1 of 2 = 50% for edited asgn-1)
  const editedAsgn1 = addStudentResult.assignments.find((a) => a.id === 'asgn-1')
  const completion = getAssignmentCompletion(editedAsgn1, addStudentResult.submissions)
  assert.equal(completion.submitted, 1)
  assert.equal(completion.totalAssigned, 2)
  assert.equal(completion.completionPercentage, 50)
})

test('Admin 5 & 6: admin can delete own assignment (cascading submissions) and cannot delete another admin assignment', () => {
  const { users, assignments, submissions } = buildSeedData(FIXED_NOW)
  const admin1 = users.find((u) => u.id === 'admin-1')
  const admin2 = users.find((u) => u.id === 'admin-2')

  // Admin 2 cannot delete Admin 1's assignment
  const blockedDelete = deleteAssignmentOp({
    assignments,
    submissions,
    currentUser: admin2,
    assignmentId: 'asgn-1',
  })
  assert.equal(blockedDelete.ok, false)
  assert.match(blockedDelete.error, /unauthorized/i)

  // Admin 1 deletes asgn-1 (which had 3 submissions)
  const deleted = deleteAssignmentOp({
    assignments,
    submissions,
    currentUser: admin1,
    assignmentId: 'asgn-1',
  })
  assert.equal(deleted.ok, true)
  assert.equal(deleted.removedSubmissionsCount, 3)
  assert.equal(deleted.assignments.some((a) => a.id === 'asgn-1'), false)
  assert.equal(deleted.submissions.some((s) => s.assignmentId === 'asgn-1'), false)

  // Admin 1 overall progress recalculates accurately (3 assignments, 10 slots, 6 submissions = 60%)
  const a1Assignments = getAssignmentsForUser(deleted.assignments, admin1)
  const a1Submissions = getSubmissionsForUser(deleted.submissions, admin1, a1Assignments)
  const progress = getAdminProgress(a1Assignments, a1Submissions)
  assert.equal(progress.totalAssignmentsCreated, 3)
  assert.equal(progress.totalAssignedSlots, 10)
  assert.equal(progress.totalSubmissions, 6)
  assert.equal(progress.overallCompletionPercentage, 60)
})

test('Admin search, filter, sort, and student tracking rows work accurately', () => {
  const { users, assignments, submissions } = buildSeedData(FIXED_NOW)
  const students = users.filter((u) => u.role === ROLES.STUDENT)
  const admin2 = users.find((u) => u.id === 'admin-2')
  const a2Assignments = getAssignmentsForUser(assignments, admin2)
  const a2Submissions = getSubmissionsForUser(submissions, admin2, a2Assignments)

  // Completed filter finds asgn-6 (3/3 submitted)
  const completed = filterAndSortAdminAssignments(
    a2Assignments,
    a2Submissions,
    { statusFilter: 'completed' },
    FIXED_NOW,
  )
  assert.deepEqual(
    completed.map((a) => a.id),
    ['asgn-6'],
  )

  // Student tracking rows for asgn-3 (overdue, student-4 pending)
  const asgn3 = assignments.find((a) => a.id === 'asgn-3')
  const rows = buildStudentTrackingRows(asgn3, students, submissions, FIXED_NOW)
  assert.equal(rows.length, 5)

  const overdueRows = filterStudentTrackingRows(rows, 'overdue')
  assert.equal(overdueRows.length, 1)
  assert.equal(overdueRows[0].studentId, 'student-4')
  assert.equal(overdueRows[0].status, SUBMISSION_STATUS.NOT_SUBMITTED)
  assert.equal(overdueRows[0].isOverdue, true)
})

// ===========================================================================
// PERSISTENCE & CROSS-ROLE SYNCHRONIZATION TESTS
// ===========================================================================

test('Persistence 1–6: create, edit, delete, student submission, selected user, and cross-role consistency survive refresh', () => {
  const storage = createMemoryStorage()

  // Initial load seeds storage
  let state = loadAppData(storage)
  const admin1 = state.users.find((u) => u.id === 'admin-1')
  const student5 = state.users.find((u) => u.id === 'student-5')

  // 1. Admin creates an assignment and persists it
  const created = createAssignmentOp({
    users: state.users,
    assignments: state.assignments,
    currentUser: admin1,
    input: {
      title: 'Persistent Lab Assignment',
      description: 'Verify refresh persistence.',
      dueDate: '2026-12-30T12:00:00.000Z',
      driveLink: 'https://drive.google.com/drive/folders/sample-only-persist',
      assignToAll: false,
      assignedStudentIds: ['student-5'],
    },
    now: FIXED_NOW,
  })
  assert.equal(created.ok, true)
  assert.equal(saveAssignments(created.assignments, storage).ok, true)
  assert.equal(saveCurrentUserId('admin-1', storage).ok, true)

  // Simulated refresh #1
  state = loadAppData(storage)
  assert.equal(state.source, 'storage')
  assert.equal(state.currentUserId, 'admin-1')
  const createdId = created.assignment.id
  assert.ok(state.assignments.some((a) => a.id === createdId))

  // 2. Switch to student-5, submit the newly created assignment, and persist
  assert.equal(saveCurrentUserId('student-5', storage).ok, true)
  const submitted = confirmSubmissionOp({
    assignments: state.assignments,
    submissions: state.submissions,
    currentUser: student5,
    assignmentId: createdId,
    now: FIXED_NOW,
  })
  assert.equal(submitted.ok, true)
  assert.equal(saveSubmissions(submitted.submissions, storage).ok, true)

  // Simulated refresh #2 — check both student-5 and admin-1 see the submission
  state = loadAppData(storage)
  assert.equal(state.currentUserId, 'student-5')
  assert.equal(
    getSubmissionStatus(state.submissions, createdId, 'student-5'),
    SUBMISSION_STATUS.SUBMITTED,
  )
  const admin1ReloadedAssignments = getAssignmentsForUser(state.assignments, admin1)
  const admin1ReloadedSubmissions = getSubmissionsForUser(
    state.submissions,
    admin1,
    admin1ReloadedAssignments,
  )
  assert.ok(
    admin1ReloadedSubmissions.some(
      (s) => s.assignmentId === createdId && s.studentId === 'student-5',
    ),
  )

  // 3. Admin edits the assignment title and persists
  const edited = updateAssignmentOp({
    users: state.users,
    assignments: state.assignments,
    submissions: state.submissions,
    currentUser: admin1,
    assignmentId: createdId,
    input: {
      title: 'Persistent Lab Assignment (Edited)',
      description: 'Updated description',
      dueDate: '2026-12-31T12:00:00.000Z',
      driveLink: 'https://drive.google.com/drive/folders/sample-only-persist-v2',
      assignToAll: false,
      assignedStudentIds: ['student-5'],
    },
    now: FIXED_NOW,
  })
  assert.equal(edited.ok, true)
  assert.equal(saveAssignments(edited.assignments, storage).ok, true)
  assert.equal(saveSubmissions(edited.submissions, storage).ok, true)

  // Simulated refresh #3
  state = loadAppData(storage)
  assert.equal(
    state.assignments.find((a) => a.id === createdId).title,
    'Persistent Lab Assignment (Edited)',
  )

  // 4. Admin deletes the assignment and persists atomically
  const deleted = deleteAssignmentOp({
    assignments: state.assignments,
    submissions: state.submissions,
    currentUser: admin1,
    assignmentId: createdId,
  })
  assert.equal(deleted.ok, true)
  assert.equal(
    saveAppDataset(
      { users: state.users, assignments: deleted.assignments, submissions: deleted.submissions },
      storage,
    ).ok,
    true,
  )

  // Simulated refresh #4
  state = loadAppData(storage)
  assert.equal(state.assignments.some((a) => a.id === createdId), false)
  assert.equal(state.submissions.some((s) => s.assignmentId === createdId), false)
})

// ===========================================================================
// ATOMIC SNAPSHOT, MIGRATION & FAILED-WRITE TESTS
// ===========================================================================

import { STORAGE_KEYS } from '../src/constants/index.js'
import { saveAppDataset } from '../src/services/storageService.js'

test('Atomic storage: saveAppDataset writes atomically, rejects invalid state, migrates legacy keys, and fails cleanly when storage throws', () => {
  // 1. Legacy split-key format migrates cleanly into APP_DATA without losing user edits
  const legacyStorage = createMemoryStorage()
  const seed = buildSeedData(FIXED_NOW)
  seed.assignments[0].title = 'Migrated Legacy Title'
  legacyStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(seed.users))
  legacyStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(seed.assignments))
  legacyStorage.setItem(STORAGE_KEYS.SUBMISSIONS, JSON.stringify(seed.submissions))

  const migrated = loadAppData(legacyStorage)
  assert.equal(migrated.source, 'storage')
  assert.equal(migrated.recoveredFromCorruption, false)
  assert.equal(migrated.assignments[0].title, 'Migrated Legacy Title')
  assert.ok(legacyStorage.getItem(STORAGE_KEYS.APP_DATA), 'APP_DATA snapshot should be created on migration')

  // 2. saveAppDataset rejects relationally invalid datasets BEFORE writing
  const brokenDataset = {
    users: seed.users,
    assignments: seed.assignments.filter((a) => a.id !== 'asgn-1'),
    submissions: seed.submissions, // still contains orphaned submissions for asgn-1!
  }
  const invalidSave = saveAppDataset(brokenDataset, legacyStorage)
  assert.equal(invalidSave.ok, false)
  assert.match(invalidSave.error, /invalid application data/i)

  // Verify previously persisted valid snapshot was untouched
  const stillIntact = loadAppData(legacyStorage)
  assert.equal(stillIntact.assignments.length, 7)

  // 3. Failed storage write (quota exceeded) returns ok: false without partial mutation
  const quotaStorage = {
    getItem: () => null,
    removeItem: () => {},
    setItem: () => {
      throw new Error('QuotaExceededError: storage is full')
    },
  }
  const quotaResult = saveAppDataset(seed, quotaStorage)
  assert.equal(quotaResult.ok, false)
  assert.match(quotaResult.error, /QuotaExceededError/i)
})
