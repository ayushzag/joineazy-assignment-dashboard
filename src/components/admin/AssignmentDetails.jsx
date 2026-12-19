import { useMemo, useState } from 'react'
import { Calendar, ExternalLink, X } from 'lucide-react'
import ProgressBar from '../common/ProgressBar.jsx'
import StudentSubmissionTable from './StudentSubmissionTable.jsx'
import { isValidHttpUrl } from '../../data/models.js'
import { formatDateTime, isSampleDriveLink } from '../../utils/dateFormat.js'
import { buildStudentTrackingRows, filterStudentTrackingRows } from '../../utils/filters.js'
import { getAssignmentCompletion } from '../../utils/progress.js'

/**
 * Polished assignment tracking details panel for Admins.
 */
export default function AssignmentDetails({ assignment, students, submissions, onClose }) {
  const [studentFilter, setStudentFilter] = useState('all')

  const completion = useMemo(
    () => getAssignmentCompletion(assignment, submissions),
    [assignment, submissions],
  )

  const allRows = useMemo(
    () => buildStudentTrackingRows(assignment, students, submissions),
    [assignment, students, submissions],
  )

  const filteredRows = useMemo(
    () => filterStudentTrackingRows(allRows, studentFilter),
    [allRows, studentFilter],
  )

  return (
    <section
      className="surface-card border-indigo-200 p-5 sm:p-6 dark:border-indigo-900/70"
      aria-label="Assignment tracking details"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Assignment Tracking Details
          </p>
          <h3 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            {assignment.title}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {assignment.description}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Details"
          className="btn-secondary shrink-0 px-2.5 py-1.5 text-xs"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Close Details</span>
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-600 dark:text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
          <strong className="font-medium text-zinc-800 dark:text-zinc-200">Due Date:</strong>{' '}
          {formatDateTime(assignment.dueDate)}
        </span>
        <span>
          <strong className="font-medium text-zinc-800 dark:text-zinc-200">Assigned:</strong>{' '}
          {completion.totalAssigned}
        </span>
        <span>
          <strong className="font-medium text-zinc-800 dark:text-zinc-200">Submitted:</strong>{' '}
          {completion.submitted}
        </span>
        <span>
          <strong className="font-medium text-zinc-800 dark:text-zinc-200">Pending:</strong>{' '}
          {completion.pending}
        </span>
        {isValidHttpUrl(assignment.driveLink) && (
          <a
            href={assignment.driveLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            <span>
              {isSampleDriveLink(assignment.driveLink)
                ? 'Open Sample Drive Link'
                : 'Open Drive Link'}
            </span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
      </div>

      <div className="mt-4">
        <ProgressBar
          percentage={completion.completionPercentage}
          label="Assignment completion rate"
        />
      </div>

      <div className="mt-5 border-t border-zinc-200 pt-5 dark:border-zinc-800">
        <StudentSubmissionTable
          rows={filteredRows}
          totalAssignedCount={assignment.assignedStudentIds.length}
          statusFilter={studentFilter}
          onStatusFilterChange={setStudentFilter}
        />
      </div>
    </section>
  )
}
