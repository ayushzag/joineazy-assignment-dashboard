import { useEffect, useState } from 'react'
import { GraduationCap, ShieldCheck, UserCheck } from 'lucide-react'
import FeedbackBanner from './components/common/FeedbackBanner.jsx'
import AppShell from './components/layout/AppShell.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import StudentDashboard from './pages/StudentDashboard.jsx'
import { ROLES } from './constants/index.js'
import { useApp } from './contexts/AppContext.jsx'

export default function App() {
  const { users, currentUser, switchUser, storageStatus, clearStorageError } = useApp()
  const [activeSection, setActiveSection] = useState('overview')

  // Reset active sidebar section whenever the active mock user changes.
  useEffect(() => {
    setActiveSection('overview')
  }, [currentUser?.id])

  const pageMeta = (() => {
    if (!currentUser) {
      return {
        title: 'Assignment & Review Dashboard',
        subtitle: 'Select a seeded Admin or Student account to explore the workspace',
      }
    }
    if (currentUser.role === ROLES.ADMIN) {
      return activeSection === 'assignments'
        ? {
            title: 'Manage Assignments',
            subtitle: `Admin workspace · ${currentUser.name}`,
          }
        : {
            title: 'Admin Overview',
            subtitle: `Coursework & class completion · ${currentUser.name}`,
          }
    }
    return activeSection === 'assignments'
      ? {
          title: 'My Assignments',
          subtitle: `Student workspace · ${currentUser.name}`,
        }
      : {
          title: 'Student Overview',
          subtitle: `Assignments & submission progress · ${currentUser.name}`,
        }
  })()

  const admins = users.filter((u) => u.role === ROLES.ADMIN)
  const students = users.filter((u) => u.role === ROLES.STUDENT)

  return (
    <AppShell
      currentUser={currentUser}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      pageTitle={pageMeta.title}
      pageSubtitle={pageMeta.subtitle}
    >
      {!storageStatus.storageAvailable && (
        <FeedbackBanner
          type="warning"
          message="localStorage is unavailable in this browser session. Persistence is disabled."
        />
      )}

      {storageStatus.recoveredFromCorruption && (
        <FeedbackBanner
          type="warning"
          message="Stored data was corrupted or incomplete and has been restored to default seed data."
        />
      )}

      {storageStatus.lastWriteError && (
        <FeedbackBanner
          type="error"
          message={`Storage write error: ${storageStatus.lastWriteError}`}
          onDismiss={clearStorageError}
        />
      )}

      {!currentUser && (
        <section className="space-y-6">
          <div className="surface-card p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm dark:bg-indigo-500"
                aria-hidden="true"
              >
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                  Select a Mock User to Get Started
                </h2>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Choose any seeded professor or student below—or use the Active User selector in
                  the header. Each account sees only its own role-scoped assignments and
                  submissions, persisted in your browser&apos;s localStorage.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <span>Admins (Professors)</span>
                </div>
                <div className="mt-3 space-y-2">
                  {admins.map((admin) => (
                    <button
                      key={admin.id}
                      type="button"
                      onClick={() => switchUser(admin.id)}
                      className="flex w-full items-center justify-between rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/30"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {admin.name}
                        </span>
                        <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
                          {admin.email}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        Admin
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Students</span>
                </div>
                <div className="mt-3 space-y-2">
                  {students.map((student) => (
                    <button
                      key={student.id}
                      type="button"
                      onClick={() => switchUser(student.id)}
                      className="flex w-full items-center justify-between rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/30"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {student.name}
                        </span>
                        <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
                          {student.email}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        Student
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {currentUser?.role === ROLES.STUDENT && (
        <StudentDashboard key={currentUser.id} activeSection={activeSection} />
      )}
      {currentUser?.role === ROLES.ADMIN && (
        <AdminDashboard key={currentUser.id} activeSection={activeSection} />
      )}
    </AppShell>
  )
}
