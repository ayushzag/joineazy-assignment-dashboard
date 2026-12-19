import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Eye,
  Pencil,
  Trash2,
  Users,
} from 'lucide-react'
import ProgressBar from '../common/ProgressBar.jsx'
import { isValidHttpUrl } from '../../data/models.js'
import { formatDateTime, isSampleDriveLink } from '../../utils/dateFormat.js'
import { isAssignmentOverdue } from '../../utils/progress.js'

/**
 * Polished Admin AssignmentCard with class completion bar and CRUD controls.
 */
export default function AssignmentCard({
  assignment,
  completion,
  isSelected,
  onSelect,
  onEdit,
  onDelete,
}) {
  const pastDue = isAssignmentOverdue(assignment)
  const isFullyCompleted =
    completion.totalAssigned > 0 && completion.submitted === completion.totalAssigned
  const hasValidLink = isValidHttpUrl(assignment.driveLink)

  return (
    <article
      className={`surface-card p-5 transition-colors ${
        isSelected
          ? 'border-indigo-500 ring-1 ring-indigo-500 dark:border-indigo-400 dark:ring-indigo-400'
          : 'hover:border-zinc-300 dark:hover:border-zinc-700'
      }`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              {assignment.title}
            </h3>

            {isFullyCompleted && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Completed
              </span>
            )}
            {!isFullyCompleted && pastDue && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-800 dark:bg-rose-950/80 dark:text-rose-300">
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                Overdue
              </span>
            )}
            {!isFullyCompleted && !pastDue && (
              <span className="inline-flex items-center rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                Upcoming
              </span>
            )}
          </div>

          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {assignment.description}
          </p>

          <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              <strong className="font-medium text-zinc-800 dark:text-zinc-200">Due:</strong>{' '}
              {formatDateTime(assignment.dueDate)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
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
            {hasValidLink && (
              <a
                href={assignment.driveLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <span>
                  {isSampleDriveLink(assignment.driveLink) ? 'Sample Drive Link' : 'Drive Link'}
                </span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSelect(assignment.id)}
            className={isSelected ? 'btn-primary px-3 py-1.5 text-xs' : 'btn-secondary px-3 py-1.5 text-xs'}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isSelected ? 'Viewing Details' : 'Track Students'}</span>
          </button>
          <button
            type="button"
            onClick={() => onEdit(assignment)}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => onDelete(assignment)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 shadow-sm transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:border-rose-900/70 dark:bg-zinc-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      <div className="mt-4 border-t border-zinc-100 pt-4 dark:border-zinc-800">
        <ProgressBar
          percentage={completion.completionPercentage}
          label={`Class completion (${completion.submitted} of ${completion.totalAssigned} submitted)`}
        />
      </div>
    </article>
  )
}
