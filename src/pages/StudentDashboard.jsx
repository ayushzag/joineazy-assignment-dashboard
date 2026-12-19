import { useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import FeedbackBanner from '../components/common/FeedbackBanner.jsx'
import AssignmentList from '../components/student/AssignmentList.jsx'
import StudentStats from '../components/student/StudentStats.jsx'
import SubmissionDialog from '../components/student/SubmissionDialog.jsx'
import { useApp } from '../contexts/AppContext.jsx'
import { filterAndSortStudentAssignments } from '../utils/filters.js'

const STUDENT_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'submitted', label: 'Submitted' },
  { id: 'pending', label: 'Pending' },
  { id: 'overdue', label: 'Overdue' },
]

export default function StudentDashboard({ activeSection = 'overview' }) {
  const {
    currentUser,
    visibleAssignments,
    visibleSubmissions,
    studentProgress,
    confirmSubmission,
  } = useApp()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('due_asc')
  const [pendingAssignment, setPendingAssignment] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const submittingRef = useRef(false)

  const filteredAssignments = useMemo(
    () =>
      filterAndSortStudentAssignments(
        visibleAssignments,
        visibleSubmissions,
        currentUser.id,
        { search, statusFilter, sortBy },
      ),
    [visibleAssignments, visibleSubmissions, currentUser.id, search, statusFilter, sortBy],
  )

  const handleConfirmSubmission = () => {
    if (!pendingAssignment || submittingRef.current) return
    submittingRef.current = true
    try {
      const result = confirmSubmission(pendingAssignment.id)
      if (result.ok) {
        setFeedback({
          type: 'success',
          message: `"${pendingAssignment.title}" has been marked as Submitted.`,
        })
      } else {
        setFeedback({
          type: 'error',
          message: result.error || 'Could not confirm submission.',
        })
      }
      setPendingAssignment(null)
    } finally {
      submittingRef.current = false
    }
  }

  const handleClearFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setSortBy('due_asc')
  }

  return (
    <div className="space-y-6">
      {activeSection === 'overview' ? (
        <StudentStats student={currentUser} progress={studentProgress} />
      ) : (
        <section className="surface-card flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              My Assignments
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Filter by status, open Drive links, and confirm completed submissions.
            </p>
          </div>
          <span className="shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
            {studentProgress.submitted} of {studentProgress.totalAssigned} submitted (
            {studentProgress.completionPercentage}%)
          </span>
        </section>
      )}

      {feedback && (
        <FeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <section className="space-y-4" aria-label="Assigned coursework">
        <div className="surface-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assignments by title…"
              aria-label="Search assignments by title"
              className="input-field pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
              {STUDENT_FILTERS.map((filter) => {
                const isActive = statusFilter === filter.id
                return (
                  <button
                    key={filter.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setStatusFilter(filter.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-500'
                        : 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {filter.label}
                  </button>
                )
              })}
            </div>

            <select
              aria-label="Sort assignments"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-8 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-medium text-zinc-700 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <option value="due_asc">Due date (earliest)</option>
              <option value="due_desc">Due date (latest)</option>
            </select>
          </div>
        </div>

        <AssignmentList
          assignments={filteredAssignments}
          totalAssignedCount={visibleAssignments.length}
          submissions={visibleSubmissions}
          studentId={currentUser.id}
          statusFilter={statusFilter}
          hasActiveFilters={Boolean(search.trim())}
          onClearFilters={handleClearFilters}
          onRequestSubmit={(assignment) => setPendingAssignment(assignment)}
        />
      </section>

      <SubmissionDialog
        assignment={pendingAssignment}
        onConfirm={handleConfirmSubmission}
        onCancel={() => setPendingAssignment(null)}
      />
    </div>
  )
}
