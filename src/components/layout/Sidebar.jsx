import { useEffect } from 'react'
import {
  BookOpenCheck,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  X,
} from 'lucide-react'
import { ROLES } from '../../constants/index.js'

function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

/**
 * Role-appropriate navigation sidebar (desktop static + mobile slide-over drawer).
 */
export default function Sidebar({
  currentUser,
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
}) {
  useEffect(() => {
    if (!mobileOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onCloseMobile()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mobileOpen, onCloseMobile])

  const navItems =
    currentUser?.role === ROLES.ADMIN
      ? [
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          { id: 'assignments', label: 'Manage Assignments', icon: ClipboardList },
        ]
      : currentUser?.role === ROLES.STUDENT
        ? [
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'assignments', label: 'My Assignments', icon: BookOpenCheck },
          ]
        : []

  const handleNavClick = (sectionId) => {
    onSelectSection(sectionId)
    onCloseMobile()
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-zinc-900">
      <div className="flex h-16 items-center justify-between border-b border-zinc-200 px-5 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm dark:bg-indigo-500"
            aria-hidden="true"
          >
            <GraduationCap className="h-4.5 w-4.5" />
          </div>
          <div>
            <span className="block text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Joineazy
            </span>
            <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
              Academic Portal
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 lg:hidden dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Primary navigation">
        {navItems.length > 0 ? (
          <>
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Workspace
            </p>
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = activeSection === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </>
        ) : (
          <p className="px-3 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            Select a mock Admin or Student account from the top bar to open your role workspace.
          </p>
        )}
      </nav>

      {currentUser && (
        <div className="border-t border-zinc-200 p-4 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
              aria-hidden="true"
            >
              {getInitials(currentUser.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {currentUser.name}
              </p>
              <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                {currentUser.role === ROLES.ADMIN ? 'Admin (Professor)' : 'Student'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-zinc-200 lg:block dark:border-zinc-800">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <div
            className="fixed inset-0 bg-zinc-950/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] border-r border-zinc-200 shadow-xl dark:border-zinc-800">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  )
}
