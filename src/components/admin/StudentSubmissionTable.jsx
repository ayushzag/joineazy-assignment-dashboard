import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react'
import { SUBMISSION_STATUS } from '../../constants/index.js'
import EmptyState from '../common/EmptyState.jsx'
import { formatDateTime } from '../../utils/dateFormat.js'

const STUDENT_STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'submitted', label: 'Submitted' },
  { id: 'not_submitted', label: 'Not Submitted' },
  { id: 'overdue', label: 'Overdue' },
]

function StatusBadges({ row }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {row.status === SUBMISSION_STATUS.SUBMITTED ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          Submitted
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
          <Clock className="h-3 w-3" aria-hidden="true" />
          Not Submitted
        </span>
      )}
      {row.isOverdue && (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-800 dark:bg-rose-950/80 dark:text-rose-300">
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          Overdue
        </span>
      )}
    </div>
  )
}

/**
 * Responsive per-student submission tracking view:
 * - Semantic table on sm+ viewports
 * - Clean stacked cards on narrow mobile viewports (no horizontal overflow)
 */
export default function StudentSubmissionTable({
  rows,
  totalAssignedCount,
  statusFilter,
  onStatusFilterChange,
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Student Submission Tracking ({rows.length} shown)
        </h4>
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Filter students by status"
        >
          {STUDENT_STATUS_FILTERS.map((filter) => {
            const isActive = statusFilter === filter.id
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onStatusFilterChange(filter.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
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
      </div>

      {totalAssignedCount === 0 ? (
        <EmptyState
          title="No students assigned"
          description="Edit this assignment to allocate students."
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title={
            statusFilter === 'not_submitted' || statusFilter === 'overdue'
              ? 'No pending submissions'
              : 'No students match this filter'
          }
          description="Try switching the student status filter to view all assigned students."
          actionLabel="Show all students"
          onAction={() => onStatusFilterChange('all')}
        />
      ) : (
        <>
          {/* Mobile card layout (< 640px) */}
          <div className="space-y-2.5 sm:hidden">
            {rows.map((row) => (
              <div
                key={row.studentId}
                className="rounded-lg border border-zinc-200 bg-zinc-50/60 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {row.name}
                    </p>
                    <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{row.email}</p>
                  </div>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <StatusBadges row={row} />
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {row.submittedAt ? formatDateTime(row.submittedAt) : 'Not submitted yet'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Tablet/Desktop semantic table (>= 640px) */}
          <div className="hidden overflow-x-auto rounded-lg border border-zinc-200 sm:block dark:border-zinc-800">
            <table className="min-w-full divide-y divide-zinc-200 text-left text-sm dark:divide-zinc-800">
              <thead className="bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:bg-zinc-950 dark:text-zinc-400">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Student
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Email
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Submitted At
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 bg-white dark:divide-zinc-800 dark:bg-zinc-900">
                {rows.map((row) => (
                  <tr
                    key={row.studentId}
                    className="transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40"
                  >
                    <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">
                      {row.name}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{row.email}</td>
                    <td className="px-4 py-3">
                      <StatusBadges row={row} />
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                      {row.submittedAt ? formatDateTime(row.submittedAt) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
