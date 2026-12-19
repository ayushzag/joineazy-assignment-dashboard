import { useEffect } from 'react'

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Accessible dialog hook:
 * - Saves and restores previously focused element
 * - Moves initial focus into the dialog
 * - Traps Tab / Shift+Tab keyboard navigation inside the dialog
 * - Closes on Escape key
 */
export function useDialogA11y(isOpen, containerRef, onClose) {
  useEffect(() => {
    if (!isOpen) return undefined

    const previouslyFocused = document.activeElement
    const container = containerRef.current

    if (container) {
      const focusables = container.querySelectorAll(FOCUSABLE_SELECTOR)
      if (focusables.length > 0) {
        focusables[0].focus()
      } else {
        container.focus()
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }

      if (event.key !== 'Tab' || !container) return

      const focusables = Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR))
      if (focusables.length === 0) return

      const first = focusables[0]
      const last = focusables[focusables.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus()
      }
    }
  }, [isOpen, containerRef, onClose])
}
