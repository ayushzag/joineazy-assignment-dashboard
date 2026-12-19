import { useMemo, useRef, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import AdminStats from '../components/admin/AdminStats.jsx'
import AssignmentCard from '../components/admin/AssignmentCard.jsx'
import AssignmentDetails from '../components/admin/AssignmentDetails.jsx'
import AssignmentForm from '../components/admin/AssignmentForm.jsx'
import ConfirmDialog from '../components/common/ConfirmDialog.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import FeedbackBanner from '../components/common/FeedbackBanner.jsx'
import { useApp } from '../contexts/AppContext.jsx'
import { filterAndSortAdminAssignments } from '../utils/filters.js'
import { getAssignmentCompletion } from '../utils/progress.js'

const ADMIN_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'completed', label: 'Completed' },
]

export default function AdminDashboard({ activeSection = 'overview' }) {
  const {
    currentUser,
    students,
    visibleAssignments,
    visibleSubmissions,
    adminProgress,
    createAssignment,
    updateAssignment,
    deleteAssignment,
  } = useApp()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('due_asc')

  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null)
  const [isCreating, setIsCreating] = useState(false)
  const [editingAssignment, setEditingAssignment] = useState(null)
  const [deletingAssignment, setDeletingAssignment] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const deletingRef = useRef(false)

  const filteredAssignments = useMemo(
    () =>
      filterAndSortAdminAssignments(visibleAssignments, visibleSubmissions, {
        search,
        statusFilter,
        sortBy,
      }),
    [visibleAssignments, visibleSubmissions, search, statusFilter, sortBy],
  )

  const selectedAssignment = useMemo(
    () => visibleAssignments.find((a) => a.id === selectedAssignmentId) ?? null,
    [visibleAssignments, selectedAssignmentId],
  )

  const handleCreateSubmit = (formData) => {
    const result = createAssignment(formData)
    if (result.ok) {
      setIsCreating(false)
      setSelectedAssignmentId(result.assignment.id)
      setFeedback({
        type: 'success',
        message: `Created assignment "${result.assignment.title}".`,
      })
    }
    return result
  }

  const handleEditSubmit = (formData) => {
    if (!editingAssignment) return { ok: false, error: 'No assignment selected.' }
    const result = updateAssignment(editingAssignment.id, formData)
    if (result.ok) {
      setEditingAssignment(null)
      const cleanupNote =
        result.removedSubmissionsCount > 0
          ? ` Removed ${result.removedSubmissionsCount} submission record(s) for unassigned students.`
          : ''
      setFeedback({
        type: 'success',
        message: `Updated assignment "${result.assignment.title}".${cleanupNote}`,
      })
    }
    return result
  }

  const handleConfirmDelete = () => {
    if (!deletingAssignment || deletingRef.current) return
    deletingRef.current = true
    try {
      const result = deleteAssignment(deletingAssignment.id)
      if (result.ok) {
        if (selectedAssignmentId === deletingAssignment.id) {
          setSelectedAssignmentId(null)
        }
        setFeedback({
          type: 'success',
          message: `Deleted "${deletingAssignment.title}" and ${result.removedSubmissionsCount} associated submission record(s).`,
        })
      } else {
        setFeedback({
          type: 'error',
          message: result.error || 'Could not delete assignment.',
        })
      }
      setDeletingAssignment(null)
    } finally {
      deletingRef.current = false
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
        <AdminStats admin={currentUser} progress={adminProgress} />
      ) : (
        <section className="surface-card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              Manage Assignments
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Create, edit, delete, and track student submission progress for your coursework.
            </p>
          </div>
          <span className="shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
            {adminProgress.totalSubmissions} of {adminProgress.totalAssignedSlots} student
            submissions ({adminProgress.overallCompletionPercentage}%)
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

      <section className="space-y-4" aria-label="Assignment management">
        <div className="surface-card flex flex-col gap-3 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Your Assignments ({visibleAssignments.length})
            </h3>
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Assignment</span>
            </button>
          </div>

          <div className="flex flex-col gap-3 border-t border-zinc-100 pt-3 lg:flex-row lg:items-center lg:justify-between dark:border-zinc-800">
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
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter assignments">
                {ADMIN_FILTERS.map((filter) => {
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
                <option value="created_desc">Created (newest)</option>
                <option value="created_asc">Created (oldest)</option>
              </select>
            </div>
          </div>
        </div>

        {selectedAssignment && (
          <AssignmentDetails
            key={selectedAssignment.id}
            assignment={selectedAssignment}
            students={students}
            submissions={visibleSubmissions}
            onClose={() => setSelectedAssignmentId(null)}
          />
        )}

        {visibleAssignments.length === 0 ? (
          <EmptyState
            title="No assignments created yet"
            description="Create your first assignment to allocate it to students and track submissions."
            actionLabel="Create Assignment"
            onAction={() => setIsCreating(true)}
          />
        ) : filteredAssignments.length === 0 ? (
          <EmptyState
            title="No assignments match your current filters"
            description="Try clearing your search term or switching the status filter."
            actionLabel="Clear filters"
            onAction={handleClearFilters}
          />
        ) : (
          <div className="space-y-4">
            {filteredAssignments.map((assignment) => (
              <AssignmentCard
                key={assignment.id}
                assignment={assignment}
                completion={getAssignmentCompletion(assignment, visibleSubmissions)}
                isSelected={selectedAssignmentId === assignment.id}
                onSelect={(id) =>
                  setSelectedAssignmentId((prev) => (prev === id ? null : id))
                }
                onEdit={(target) => setEditingAssignment(target)}
                onDelete={(target) => setDeletingAssignment(target)}
              />
            ))}
          </div>
        )}
      </section>

      {isCreating && (
        <AssignmentForm
          mode="create"
          students={students}
          onSubmit={handleCreateSubmit}
          onCancel={() => setIsCreating(false)}
        />
      )}

      {editingAssignment && (
        <AssignmentForm
          mode="edit"
          initialAssignment={editingAssignment}
          students={students}
          onSubmit={handleEditSubmit}
          onCancel={() => setEditingAssignment(null)}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deletingAssignment)}
        title="Delete Assignment"
        message={`Are you sure you want to delete "${deletingAssignment?.title ?? ''}"?`}
        detail="This action cannot be undone. Deleting this assignment permanently removes it along with all associated student submission records."
        confirmLabel="Delete Assignment"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingAssignment(null)}
      />
    </div>
  )
}
