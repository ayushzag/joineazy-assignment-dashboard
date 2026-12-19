import { useState } from 'react'
import { LogOut, Menu, Moon, RotateCcw, Sun } from 'lucide-react'
import ConfirmDialog from '../common/ConfirmDialog.jsx'
import UserSwitcher from './UserSwitcher.jsx'
import { useApp } from '../../contexts/AppContext.jsx'
import { useTheme } from '../../contexts/ThemeContext.jsx'

export default function Header({ pageTitle, pageSubtitle, onOpenMobileMenu }) {
  const { currentUser, switchUser, resetDemoData } = useApp()
  const { isDark, toggleTheme } = useTheme()
  const [confirmResetOpen, setConfirmResetOpen] = useState(false)

  const handleConfirmReset = () => {
    resetDemoData()
    setConfirmResetOpen(false)
  }

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95">
      <div className="mx-auto flex min-h-[64px] max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 lg:hidden dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-zinc-900 sm:text-base dark:text-zinc-100">
              {pageTitle}
            </h1>
            {pageSubtitle && (
              <p className="hidden truncate text-xs text-zinc-500 sm:block dark:text-zinc-400">
                {pageSubtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <UserSwitcher />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={isDark}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 shadow-sm transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {currentUser && (
            <button
              type="button"
              onClick={() => switchUser(null)}
              aria-label="Sign Out"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-medium text-zinc-700 shadow-sm transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            aria-label="Reset Demo Data"
            title="Reset Demo Data"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-medium text-zinc-700 shadow-sm transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Reset Demo Data</span>
          </button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmResetOpen}
        title="Reset Demo Data"
        message="Are you sure you want to reset all assignments and submissions back to the default seeded data?"
        detail="All custom assignments, edits, and new submissions stored in this browser will be cleared. Your theme preference will be preserved."
        confirmLabel="Reset Data"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </header>
  )
}
