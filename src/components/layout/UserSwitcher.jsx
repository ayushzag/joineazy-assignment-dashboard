import { useApp } from '../../contexts/AppContext.jsx'
import { ROLES } from '../../constants/index.js'

/**
 * Accessible mock user switcher for demonstrating both roles without real auth.
 */
export default function UserSwitcher() {
  const { users, currentUser, switchUser } = useApp()
  const admins = users.filter((user) => user.role === ROLES.ADMIN)
  const students = users.filter((user) => user.role === ROLES.STUDENT)

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="mock-user-select" className="sr-only">
        Select mock user
      </label>
      <select
        id="mock-user-select"
        aria-label="Select mock user"
        value={currentUser?.id ?? ''}
        onChange={(event) => switchUser(event.target.value || null)}
        className="h-9 max-w-[190px] rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-medium text-zinc-800 shadow-sm transition-colors hover:border-zinc-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:max-w-[220px] sm:text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-600"
      >
        <option value="">Select a mock user…</option>
        <optgroup label="Admins (Professors)">
          {admins.map((admin) => (
            <option key={admin.id} value={admin.id}>
              {admin.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="Students">
          {students.map((student) => (
            <option key={student.id} value={student.id}>
              {student.name}
            </option>
          ))}
        </optgroup>
      </select>
    </div>
  )
}
