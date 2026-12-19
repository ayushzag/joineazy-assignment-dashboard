import { Inbox } from 'lucide-react'

/**
 * Reusable empty-state block with icon, clear copy, and optional action button.
 */
export default function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="surface-card flex flex-col items-center justify-center border-dashed px-6 py-10 text-center">
      <div
        className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
        aria-hidden="true"
      >
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
      )}
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="btn-secondary mt-4">
          {actionLabel}
        </button>
      )}
    </div>
  )
}
