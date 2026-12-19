import { ROLES, SUBMISSION_STATUS } from '../constants/index.js'

/**
 * Stable seeded users: 2 admins (professors) and 5 students.
 * @type {import('./models.js').User[]}
 */
export const SEED_USERS = Object.freeze([
  {
    id: 'admin-1',
    name: 'Dr. Meera Iyer',
    email: 'meera.iyer@joineazy-demo.edu',
    role: ROLES.ADMIN,
  },
  {
    id: 'admin-2',
    name: 'Prof. Rahul Verma',
    email: 'rahul.verma@joineazy-demo.edu',
    role: ROLES.ADMIN,
  },
  {
    id: 'student-1',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@joineazy-demo.edu',
    role: ROLES.STUDENT,
  },
  {
    id: 'student-2',
    name: 'Diya Patel',
    email: 'diya.patel@joineazy-demo.edu',
    role: ROLES.STUDENT,
  },
  {
    id: 'student-3',
    name: 'Kabir Singh',
    email: 'kabir.singh@joineazy-demo.edu',
    role: ROLES.STUDENT,
  },
  {
    id: 'student-4',
    name: 'Ananya Rao',
    email: 'ananya.rao@joineazy-demo.edu',
    role: ROLES.STUDENT,
  },
  {
    id: 'student-5',
    name: 'Rohan Mehta',
    email: 'rohan.mehta@joineazy-demo.edu',
    role: ROLES.STUDENT,
  },
])

const ALL_STUDENT_IDS = SEED_USERS.filter((u) => u.role === ROLES.STUDENT).map((u) => u.id)

const DAY_MS = 24 * 60 * 60 * 1000

const offsetIso = (referenceDate, daysOffset) =>
  new Date(referenceDate.getTime() + daysOffset * DAY_MS).toISOString()

// Clearly marked sample URLs — not real Google Drive submission destinations.
const sampleDriveUrl = (slug) => `https://drive.google.com/drive/folders/sample-only-${slug}`

/**
 * Builds the deterministic initial dataset with stable IDs.
 * Dates are computed relative to `referenceDate` at initial seed time so the
 * demo consistently includes both upcoming and overdue assignments.
 *
 * Distribution summary:
 * - Admin 1 (Dr. Meera Iyer): asgn-1..asgn-4 (4 assignments)
 * - Admin 2 (Prof. Rahul Verma): asgn-5..asgn-7 (3 assignments)
 * - Assigned to all students: asgn-1, asgn-3
 * - Assigned to selected students: asgn-2, asgn-4, asgn-5, asgn-6, asgn-7
 * - Overdue: asgn-3 (4/5 submitted, student-4 overdue), asgn-6 (3/3 submitted)
 * - Completion range: 0% (asgn-7), 33% (asgn-2), 50% (asgn-4, asgn-5), 60% (asgn-1), 80% (asgn-3), 100% (asgn-6)
 *
 * @param {Date} [referenceDate=new Date()]
 * @returns {import('./models.js').AppDataset}
 */
export function buildSeedData(referenceDate = new Date()) {
  /** @type {import('./models.js').User[]} */
  const users = SEED_USERS.map((u) => ({ ...u }))

  /** @type {import('./models.js').Assignment[]} */
  const assignments = [
    {
      id: 'asgn-1',
      title: 'Binary Search Tree Operations',
      description:
        'Implement insert, search, delete, and in-order traversal for a Binary Search Tree. Upload source code and 5 unit tests.',
      dueDate: offsetIso(referenceDate, 4),
      driveLink: sampleDriveUrl('bst-operations'),
      createdBy: 'admin-1',
      assignedStudentIds: [...ALL_STUDENT_IDS],
      createdAt: offsetIso(referenceDate, -10),
      updatedAt: offsetIso(referenceDate, -10),
    },
    {
      id: 'asgn-2',
      title: 'Graph Traversal & Shortest Path Lab',
      description:
        'Solve the BFS, DFS, and Dijkstra exercises from Lab Sheet 4 and submit a PDF with complexity analysis.',
      dueDate: offsetIso(referenceDate, 9),
      driveLink: sampleDriveUrl('graph-traversal-lab'),
      createdBy: 'admin-1',
      assignedStudentIds: ['student-1', 'student-2', 'student-3'],
      createdAt: offsetIso(referenceDate, -6),
      updatedAt: offsetIso(referenceDate, -5),
    },
    {
      id: 'asgn-3',
      title: 'Sorting Benchmarks Report',
      description:
        'Benchmark Merge Sort, Quick Sort, and Heap Sort across random and nearly sorted datasets of 10k and 100k items.',
      dueDate: offsetIso(referenceDate, -2),
      driveLink: sampleDriveUrl('sorting-benchmarks'),
      createdBy: 'admin-1',
      assignedStudentIds: [...ALL_STUDENT_IDS],
      createdAt: offsetIso(referenceDate, -15),
      updatedAt: offsetIso(referenceDate, -14),
    },
    {
      id: 'asgn-4',
      title: 'Hash Table Collision Analysis',
      description:
        'Compare separate chaining against open addressing (linear probing) using load-factor experiments and worked examples.',
      dueDate: offsetIso(referenceDate, 6),
      driveLink: sampleDriveUrl('hash-collision-analysis'),
      createdBy: 'admin-1',
      assignedStudentIds: ['student-4', 'student-5'],
      createdAt: offsetIso(referenceDate, -3),
      updatedAt: offsetIso(referenceDate, -3),
    },
    {
      id: 'asgn-5',
      title: 'Library Management ER Diagram',
      description:
        'Design an Entity-Relationship diagram for books, members, loans, and overdue fines with primary keys and cardinalities.',
      dueDate: offsetIso(referenceDate, 5),
      driveLink: sampleDriveUrl('library-er-diagram'),
      createdBy: 'admin-2',
      assignedStudentIds: ['student-2', 'student-3', 'student-4', 'student-5'],
      createdAt: offsetIso(referenceDate, -7),
      updatedAt: offsetIso(referenceDate, -7),
    },
    {
      id: 'asgn-6',
      title: 'SQL Joins & Aggregations Worksheet',
      description:
        'Write and verify 12 SQL queries covering INNER, LEFT, RIGHT, and GROUP BY operations against the sample schema.',
      dueDate: offsetIso(referenceDate, -1),
      driveLink: sampleDriveUrl('sql-joins-worksheet'),
      createdBy: 'admin-2',
      assignedStudentIds: ['student-1', 'student-2', 'student-4'],
      createdAt: offsetIso(referenceDate, -12),
      updatedAt: offsetIso(referenceDate, -11),
    },
    {
      id: 'asgn-7',
      title: 'REST API Contract Specification',
      description:
        'Draft an OpenAPI-style specification for a task-tracking service covering endpoints, status codes, and validation errors.',
      dueDate: offsetIso(referenceDate, 14),
      driveLink: sampleDriveUrl('rest-api-contract'),
      createdBy: 'admin-2',
      assignedStudentIds: ['student-1', 'student-5'],
      createdAt: offsetIso(referenceDate, -2),
      updatedAt: offsetIso(referenceDate, -2),
    },
  ]

  // Only confirmed submissions are stored; absence of a record means Not Submitted.
  const createConfirmedSubmission = (id, assignmentId, studentId, daysAgo) => ({
    id,
    assignmentId,
    studentId,
    status: SUBMISSION_STATUS.SUBMITTED,
    submittedAt: offsetIso(referenceDate, -daysAgo),
  })

  /** @type {import('./models.js').Submission[]} */
  const submissions = [
    // asgn-1 (5 assigned): 3 submitted (60%)
    createConfirmedSubmission('sub-1', 'asgn-1', 'student-1', 2),
    createConfirmedSubmission('sub-2', 'asgn-1', 'student-2', 1),
    createConfirmedSubmission('sub-3', 'asgn-1', 'student-4', 1),

    // asgn-2 (3 assigned): 1 submitted (33%)
    createConfirmedSubmission('sub-4', 'asgn-2', 'student-1', 1),

    // asgn-3 (5 assigned, overdue): 4 submitted (80%), student-4 is pending & overdue
    createConfirmedSubmission('sub-5', 'asgn-3', 'student-1', 4),
    createConfirmedSubmission('sub-6', 'asgn-3', 'student-2', 3),
    createConfirmedSubmission('sub-7', 'asgn-3', 'student-3', 3),
    createConfirmedSubmission('sub-8', 'asgn-3', 'student-5', 5),

    // asgn-4 (2 assigned): 1 submitted (50%)
    createConfirmedSubmission('sub-9', 'asgn-4', 'student-4', 1),

    // asgn-5 (4 assigned): 2 submitted (50%)
    createConfirmedSubmission('sub-10', 'asgn-5', 'student-2', 2),
    createConfirmedSubmission('sub-11', 'asgn-5', 'student-3', 1),

    // asgn-6 (3 assigned, overdue): 3 submitted (100%)
    createConfirmedSubmission('sub-12', 'asgn-6', 'student-1', 5),
    createConfirmedSubmission('sub-13', 'asgn-6', 'student-2', 4),
    createConfirmedSubmission('sub-14', 'asgn-6', 'student-4', 3),

    // asgn-7 (2 assigned, upcoming): 0 submitted (0%)
  ]

  return { users, assignments, submissions }
}
