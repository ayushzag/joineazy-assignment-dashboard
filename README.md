# Joineazy — Assignment & Review Dashboard

A responsive, frontend-only **Student & Professor Assignment Management Dashboard** built with React, Vite, and Tailwind CSS for the Joineazy Frontend Internship Assessment (Task 1).

## Project Overview

Joineazy streamlines coursework distribution and submission tracking between professors (Admins) and students in a single interface. Professors can publish assignments with external Google Drive submission links, allocate them to the full class or specific students, and monitor real-time completion rates. Students see only their assigned coursework, track upcoming and overdue deadlines, open submission links, and confirm submissions through a two-step confirmation workflow.

---

## Features

### Student Dashboard
- Personalized overview with current date, summary cards (**Total Assignments**, **Submitted**, **Pending**, **Overdue**, **Overall Completion**), and a live progress bar (`"X of Y assignments completed"`).
- Role-scoped assignment cards showing title, description, due date, submission status (`Submitted` / `Pending`), separate timing indicators (`Overdue` / `Upcoming`), and validated external Google Drive links.
- Mandatory **two-step submission confirmation**: clicking **"Yes, I have submitted"** opens an accessible confirmation dialog (*"Are you sure you have submitted this assignment?"*) with **Confirm Submission** and **Cancel** actions, duplicate-submission prevention, and rapid-click protection.
- Real-time search by title, status filters (`All`, `Submitted`, `Pending`, `Overdue`), due-date sorting, and contextual empty states.

### Admin (Professor) Dashboard
- Professor-scoped overview displaying **Assignments Created**, **Assigned Student Slots**, **Total Submissions**, **Pending Submissions**, and **Overall Class Completion**.
- Full assignment CRUD:
  - **Create** assignments with title, description, due date, Google Drive URL, and flexible allocation (**Assign to all students** or **Assign to selected students** with select-all/clear and live selection count).
  - **Edit** owned assignments while preserving submission records for students who remain assigned, automatically removing records for unassigned students, and starting newly assigned students as `Not Submitted`.
  - **Delete** owned assignments via a destructive confirmation dialog that cascades cleanup to all associated submission records.
- **Assignment-wise Student Tracking**: detailed view with completion progress bar, per-student status table (`Student`, `Email`, `Status`, `Submitted At`) that adapts into stacked cards on narrow mobile viewports, separate `Overdue` badges for past-due pending students, and student status filters (`All`, `Submitted`, `Not Submitted`, `Overdue`).
- Assignment search by title, filters (`All`, `Upcoming`, `Overdue`, `Completed`), and sorting by due date or creation date.

### Platform & UX Features
- **Role-Based Data Isolation**: students see only their assigned coursework and own submissions; admins see only assignments they created and submissions for those assignments.
- **Atomic `localStorage` Persistence**: related collections are validated for schema and relational integrity and persisted atomically under a versioned snapshot key (`joineazy:v1:appData`), with fail-closed mutation handling and automatic migration from legacy split keys.
- **Dark Mode**: persistent theme toggle (`joineazy:v1:theme`) with system preference detection and flash-free initialization.
- **Responsive Design & Accessibility**: desktop sidebar + mobile slide-over drawer, responsive cards/tables across `390px`–`1440px`, focus-trapped modals with Escape handling and focus restoration, visible focus rings, icon-paired status badges, and `prefers-reduced-motion` support.

---

## Technology Stack

- **React 18** (`react`, `react-dom`) with Hooks (`useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`) and Context API
- **Vite 5** (`vite`, `@vitejs/plugin-react`)
- **Tailwind CSS 3** (`tailwindcss`, `postcss`, `autoprefixer`)
- **Lucide React** (`lucide-react`) for UI icons
- **Browser `localStorage`** for client-side persistence (no backend)
- **Node.js Built-in Test Runner** (`node:test`, `node:assert/strict`) for automated verification

---

## Installation & Setup

```bash
# 1. Clone the repository
git clone <your-public-github-repo-url>
cd joineazy-dashboard

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev

# 4. Run automated verification suites (Step 1 + Step 2)
npm test
# Or individually:
npm run verify:step1
npm run verify:step2

# 5. Build for production
npm run build

# 6. Preview the production build locally
npm run preview
```

---

## Folder Structure

```text
joineazy-dashboard/
├── index.html
├── package.json
├── package-lock.json
├── postcss.config.js
├── tailwind.config.js
├── vercel.json
├── vite.config.js
├── README.md
├── .gitignore
├── scripts/
│   ├── verifyStep1.mjs             # Step 1 foundation, RBAC, progress & storage tests
│   └── verifyStep2.mjs             # Step 2 CRUD, submission, sync & atomic storage tests
└── src/
    ├── App.jsx                     # Role switcher landing, shell wiring & banners
    ├── main.jsx                    # ThemeProvider + AppProvider root
    ├── index.css                   # Tailwind layers, component classes & reduced motion
    ├── constants/
    │   └── index.js                # ROLES, SUBMISSION_STATUS, versioned STORAGE_KEYS
    ├── contexts/
    │   ├── AppContext.jsx          # Role-scoped state & fail-closed atomic mutations
    │   └── ThemeContext.jsx        # Persistent light/dark theme context
    ├── data/
    │   ├── models.js               # JSDoc models, schema/relational validators & cleanups
    │   └── seedData.js             # Deterministic 7 users, 7 assignments, 14 submissions
    ├── hooks/
    │   └── useDialogA11y.js        # Accessible modal focus trap, Escape & focus restore
    ├── services/
    │   ├── dashboardOperations.js  # Pure role-enforced create/update/delete/submit ops
    │   └── storageService.js       # Atomic snapshot persistence, migration & recovery
    ├── utils/
    │   ├── accessControl.js        # Centralized student/admin data scoping
    │   ├── dateFormat.js           # Date formatting & sample Drive URL detection
    │   ├── filters.js              # Centralized search, filter, sort & tracking rows
    │   └── progress.js             # Pure student & admin progress calculations
    ├── components/
    │   ├── common/
    │   │   ├── ConfirmDialog.jsx
    │   │   ├── EmptyState.jsx
    │   │   ├── FeedbackBanner.jsx
    │   │   └── ProgressBar.jsx
    │   ├── layout/
    │   │   ├── AppShell.jsx
    │   │   ├── Header.jsx
    │   │   ├── Sidebar.jsx
    │   │   └── UserSwitcher.jsx
    │   ├── student/
    │   │   ├── AssignmentCard.jsx
    │   │   ├── AssignmentList.jsx
    │   │   ├── StudentStats.jsx
    │   │   └── SubmissionDialog.jsx
    │   └── admin/
    │       ├── AdminStats.jsx
    │       ├── AssignmentCard.jsx
    │       ├── AssignmentDetails.jsx
    │       ├── AssignmentForm.jsx
    │       └── StudentSubmissionTable.jsx
    └── pages/
        ├── AdminDashboard.jsx
        └── StudentDashboard.jsx
```

---

## Architecture

- **Component Organization**: Pages (`StudentDashboard`, `AdminDashboard`) orchestrate filters, dialogs, and feedback, while focused presentational components handle stats, cards, forms, and tables.
- **`AppContext`**: Holds `users`, `assignments`, `submissions`, and `currentUserId` internally. It never exposes raw `assignments` or `submissions` to components—only `visibleAssignments`, `visibleSubmissions`, and derived progress objects. Every mutation runs through `commitDataset()`, which validates and persists atomically before updating React state.
- **`dashboardOperations.js`**: Pure functions (`createAssignmentOp`, `updateAssignmentOp`, `deleteAssignmentOp`, `confirmSubmissionOp`) enforce role permissions, input validation, duplicate prevention, and cascade cleanup independently of React so they can be verified directly in automated tests.
- **`storageService.js`**: Centralizes all `localStorage` access under versioned keys (`joineazy:v1:*`), handles missing/corrupted JSON and unavailable storage gracefully, and migrates legacy split-key data into the atomic `joineazy:v1:appData` snapshot.
- **`accessControl.js` & `progress.js`**: Single source of truth for role filtering and zero-division-safe progress calculations.

---

## Data Model

- **User**: `{ id, name, email, role: 'admin' | 'student' }`
- **Assignment**: `{ id, title, description, dueDate, driveLink, createdBy, assignedStudentIds, createdAt, updatedAt }`
- **Submission**: `{ id, assignmentId, studentId, status: 'submitted', submittedAt }`

**Relationships**:
- One admin (`createdBy`) can own many assignments.
- Each assignment references 1..N unique student IDs (`assignedStudentIds`).
- Each submission belongs to one unique `(assignmentId, studentId)` pair. Pending assignments intentionally have **no** submission record; absence of a record resolves to `not_submitted`.

---

## Seeded Mock Accounts

> **Security Note:** This application uses a mock user switcher with client-side role separation for demonstration purposes only. It is **not** a production authentication or authorization system.

| ID | Name | Email | Role |
| :--- | :--- | :--- | :--- |
| `admin-1` | Dr. Meera Iyer | `meera.iyer@joineazy-demo.edu` | Admin (Professor) |
| `admin-2` | Prof. Rahul Verma | `rahul.verma@joineazy-demo.edu` | Admin (Professor) |
| `student-1` | Aarav Sharma | `aarav.sharma@joineazy-demo.edu` | Student |
| `student-2` | Diya Patel | `diya.patel@joineazy-demo.edu` | Student |
| `student-3` | Kabir Singh | `kabir.singh@joineazy-demo.edu` | Student |
| `student-4` | Ananya Rao | `ananya.rao@joineazy-demo.edu` | Student |
| `student-5` | Rohan Mehta | `rohan.mehta@joineazy-demo.edu` | Student |

---

## Key Design Decisions

1. **No Backend / Atomic `localStorage` Snapshot**: Persisting `{ version, users, assignments, submissions }` under a single key (`joineazy:v1:appData`) guarantees that multi-collection changes (such as deleting an assignment and its submissions, or removing a student and their submission) either succeed or fail together.
2. **Fail-Closed Mutations**: React state is updated only after `saveAppDataset()` validates relational integrity and writes successfully, preventing the UI from reporting unsaved changes if storage is full or unavailable.
3. **No Records for Pending Assignments**: Storing submission records only upon confirmed submission eliminates stale `"pending"` rows and simplifies duplicate prevention and cascade cleanup.
4. **Derived Progress Metrics**: All counts and percentages are computed dynamically from current assignments and submissions so statistics never drift out of sync.
5. **Overdue as a Timing Condition**: Overdue status is computed relative to `dueDate` for unsubmitted items only—submitted assignments always remain `Submitted` even after the deadline passes.

---

## Known Limitations

- **Client-Side Only**: Data lives in the user's browser `localStorage` and does not sync across different browsers or devices.
- **Mock Role Switching**: Role isolation is enforced at the application layer for demo purposes; any user with browser DevTools access can inspect or clear `localStorage`.
- **Sample Drive Links**: Seeded assignments use clearly labeled placeholder URLs (`sample-only-*`) rather than live Google Drive folders.
