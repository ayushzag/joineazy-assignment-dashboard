import { useRef } from 'react'
import { AlertTriangle, CheckCircle2, X } from 'lucide-react'
import { useDialogA11y } from '../../hooks/useDialogA11y.js'

/**
 * Accessible confirmation dialog with focus trap, Escape handling,
 * dark mode support, and rapid-click guard.
 */
export default function ConfirmDialog({
  isOpen,
  title,
  message,
  detail,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  onConfirm,
  onCancel,
}) {
  const busyRef = useRef(false)
  const panelRef = useRef(null)

  useDialogA11y(isOpen, panelRef, () => {
    if (!busyRef.current) onCancel()
  })

  if (!isOpen) return null

  const handleConfirmClick = () => {
    if (busyRef.current) return
    busyRef.current = true
    try {
      onConfirm()
    } finally {
      busyRef.current = false
    }
  }

  const isDanger = variant === 'danger'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busyRef.current) {
          onCancel()
        }
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="animate-modal-in surface-card w-full max-w-md p-6 shadow-xl outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                isDanger
                  ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400'
                  : 'bg-indigo-100 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400'
              }`}
              aria-hidden="true"
            >
              {isDanger ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
            </div>
            <div>
              <h3
                id="confirm-dialog-title"
                className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
              >
                {title}
              </h3>
              <p
                id="confirm-dialog-message"
                className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300"
              >
                {message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {detail && (
          <p className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            {detail}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className="btn-secondary">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirmClick}
            className={isDanger ? 'btn-danger' : 'btn-primary'}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
