import { AlertTriangle, Calendar, CheckCircle2, Clock, ExternalLink } from 'lucide-react'
import { SUBMISSION_STATUS } from '../../constants/index.js'
import { isValidHttpUrl } from '../../data/models.js'
import { formatDateTime, isSampleDriveLink } from '../../utils/dateFormat.js'
import { isAssignmentOverdue } from '../../utils/progress.js'

/**
 * Polished Student AssignmentCard with clear status & timing badges,
 * overdue highlighting, safe Drive link, and submission trigger.
 */
export default function AssignmentCard({ assignment, submission, onRequestSubmit }) {
  const isSubmitted = submission?.status === SUBMISSION_STATUS.SUBMITTED
  const pastDue = isAssignmentOverdue(assignment)
  const isOverduePending = !isSubmitted && pastDue
  const hasValidLink = isValidHttpUrl(assignment.driveLink)
  const isSampleLink = isSampleDriveLink(assignment.driveLink)

  return (
    <article
      className={`surface-card p-5 transition-colors ${
        isOverduePending
          ? 'border-rose-300/90 bg-rose-50/30 dark:border-rose-900/70 dark:bg-rose-950/20'
          : 'hover:border-zinc-300 dark:hover:border-zinc-700'
      }`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              {assignment.title}
            </h3>

            {isSubmitted ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Submitted
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                <Clock className="h-3 w-3" aria-hidden="true" />
                Pending
              </span>
            )}

            {isOverduePending && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-800 dark:bg-rose-950/80 dark:text-rose-300">
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                Overdue
              </span>
            )}

            {!isSubmitted && !pastDue && (
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                Upcoming
              </span>
            )}
          </div>

          <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {assignment.description}
          </p>

          <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
              <strong className="font-medium text-zinc-800 dark:text-zinc-200">Due:</strong>{' '}
              <span className={isOverduePending ? 'font-medium text-rose-700 dark:text-rose-400' : ''}>
                {formatDateTime(assignment.dueDate)}
              </span>
            </span>

            {isSubmitted && submission?.submittedAt && (
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2
                  className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <strong className="font-medium text-zinc-800 dark:text-zinc-200">Submitted:</strong>{' '}
                {formatDateTime(submission.submittedAt)}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:flex-row md:flex-col md:items-end">
          {hasValidLink ? (
            <a
              href={assignment.driveLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary text-xs"
            >
              <span>{isSampleLink ? 'Open Sample Drive Link' : 'Open Drive Link'}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : (
            <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
              Invalid Drive link
            </span>
          )}

          {isSubmitted ? (
            <span className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Submission Confirmed</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onRequestSubmit(assignment)}
              className="btn-primary text-xs"
            >
              Yes, I have submitted
            </button>
          )}
        </div>
      </div>

      {isSampleLink && (
        <p className="mt-3 border-t border-zinc-100 pt-2.5 text-[11px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-500">
          Demo note: This is a sample placeholder Google Drive URL, not an active submission folder.
        </p>
      )}
    </article>
  )
}
