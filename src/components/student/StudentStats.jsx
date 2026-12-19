import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  TrendingUp,
} from 'lucide-react'
import ProgressBar from '../common/ProgressBar.jsx'

/**
 * Polished Student Overview header + 5 dynamic stat cards + progress bar.
 */
export default function StudentStats({ student, progress }) {
  const todayFormatted = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const stats = [
    {
      label: 'Total Assignments',
      value: progress.totalAssigned,
      icon: BookOpen,
      iconClass: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
      valueClass: 'text-zinc-900 dark:text-zinc-100',
    },
    {
      label: 'Submitted',
      value: progress.submitted,
      icon: CheckCircle2,
      iconClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400',
      valueClass: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: 'Pending',
      value: progress.pending,
      icon: Clock,
      iconClass: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-400',
      valueClass: 'text-amber-700 dark:text-amber-400',
    },
    {
      label: 'Overdue',
      value: progress.overdue,
      icon: AlertTriangle,
      iconClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-400',
      valueClass: 'text-rose-700 dark:text-rose-400',
    },
    {
      label: 'Overall Completion',
      value: `${progress.completionPercentage}%`,
      icon: TrendingUp,
      iconClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-400',
      valueClass: 'text-indigo-700 dark:text-indigo-400',
    },
  ]

  return (
    <section className="space-y-5" aria-label="Student overview">
      <div className="surface-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{todayFormatted}</span>
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Welcome, {student.name}
            </h2>
            <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
              Track your upcoming coursework, open submission links, and confirm completed assignments.
            </p>
          </div>

          <div className="shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
              {progress.submitted} of {progress.totalAssigned}
            </span>{' '}
            assignments completed ({progress.completionPercentage}%)
          </div>
        </div>

        <div className="mt-5">
          <ProgressBar
            percentage={progress.completionPercentage}
            label={`${progress.submitted} of ${progress.totalAssigned} submitted`}
          />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="surface-card p-4">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {stat.label}
                </dt>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${stat.iconClass}`}
                  aria-hidden="true"
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <dd className={`mt-2 text-2xl font-semibold tabular-nums ${stat.valueClass}`}>
                {stat.value}
              </dd>
            </div>
          )
        })}
      </dl>
    </section>
  )
}
