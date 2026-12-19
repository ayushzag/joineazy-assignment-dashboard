/**
 * Reusable progress bar with smooth width transition and dark mode styling.
 */
export default function ProgressBar({ percentage = 0, label, showPercent = true }) {
  const safePercent = Math.max(0, Math.min(100, Number(percentage) || 0))
  const barColor =
    safePercent === 100
      ? 'bg-emerald-600 dark:bg-emerald-500'
      : 'bg-indigo-600 dark:bg-indigo-500'

  return (
    <div className="w-full">
      {(label || showPercent) && (
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
          {label ? (
            <span className="font-medium text-zinc-600 dark:text-zinc-400">{label}</span>
          ) : (
            <span />
          )}
          {showPercent && (
            <span className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {safePercent}%
            </span>
          )}
        </div>
      )}
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
        role="progressbar"
        aria-label={label || 'Completion progress'}
        aria-valuenow={safePercent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ease-out ${barColor}`}
          style={{ width: `${safePercent}%` }}
        />
      </div>
    </div>
  )
}
