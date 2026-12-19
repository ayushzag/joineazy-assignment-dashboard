import { useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useDialogA11y } from '../../hooks/useDialogA11y.js'
import { fromDateTimeLocalValue, toDateTimeLocalValue } from '../../utils/dateFormat.js'

/**
 * Accessible create/edit assignment modal with focus trap, Escape handling,
 * dark mode styling, and student allocation controls.
 */
export default function AssignmentForm({
  mode = 'create',
  initialAssignment = null,
  students = [],
  onSubmit,
  onCancel,
}) {
  const allStudentIds = students.map((s) => s.id)
  const initialSelectedIds = initialAssignment
    ? [...initialAssignment.assignedStudentIds]
    : [...allStudentIds]

  const startsAssignedToAll =
    initialAssignment === null ||
    (allStudentIds.length > 0 &&
      allStudentIds.every((id) => initialSelectedIds.includes(id)))

  const [title, setTitle] = useState(initialAssignment?.title ?? '')
  const [description, setDescription] = useState(initialAssignment?.description ?? '')
  const [dueDateLocal, setDueDateLocal] = useState(
    initialAssignment ? toDateTimeLocalValue(initialAssignment.dueDate) : '',
  )
  const [driveLink, setDriveLink] = useState(initialAssignment?.driveLink ?? '')
  const [allocationMode, setAllocationMode] = useState(
    startsAssignedToAll ? 'all' : 'selected',
  )
  const [selectedStudentIds, setSelectedStudentIds] = useState(initialSelectedIds)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const submittingRef = useRef(false)
  const panelRef = useRef(null)

  useDialogA11y(true, panelRef, () => {
    if (!submittingRef.current) onCancel()
  })

  const toggleStudent = (studentId) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId],
    )
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (submittingRef.current) return
    submittingRef.current = true
    try {
      setFieldErrors({})
      setFormError('')

      const isoDueDate = fromDateTimeLocalValue(dueDateLocal)
      const result = onSubmit({
        title,
        description,
        dueDate: isoDueDate,
        driveLink,
        assignToAll: allocationMode === 'all',
        assignedStudentIds: allocationMode === 'all' ? allStudentIds : selectedStudentIds,
      })

      if (!result.ok) {
        setFieldErrors(result.fieldErrors || {})
        setFormError(result.error || 'Could not save assignment.')
      }
    } finally {
      submittingRef.current = false
    }
  }

  const effectiveSelectedCount =
    allocationMode === 'all' ? allStudentIds.length : selectedStudentIds.length

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-[1px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assignment-form-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submittingRef.current) {
          onCancel()
        }
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="animate-modal-in surface-card my-4 w-full max-w-xl p-5 shadow-xl outline-none sm:p-6"
      >
        <div className="flex items-center justify-between gap-3 border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <div>
            <h3
              id="assignment-form-title"
              className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
            >
              {mode === 'edit' ? 'Edit Assignment' : 'Create New Assignment'}
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {mode === 'edit'
                ? 'Update assignment details or adjust assigned students.'
                : 'Publish a new assignment and assign it to your students.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close form"
            className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {formError && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
          >
            {formError}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <div>
            <label
              htmlFor="asgn-title"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Assignment Title *
            </label>
            <input
              id="asgn-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Dynamic Programming Problem Set"
              aria-invalid={Boolean(fieldErrors.title)}
              className="input-field mt-1.5"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.title}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="asgn-desc"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Description *
            </label>
            <textarea
              id="asgn-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe submission expectations, deliverables, and format…"
              aria-invalid={Boolean(fieldErrors.description)}
              className="input-field mt-1.5"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="asgn-due"
                className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                Due Date *
              </label>
              <input
                id="asgn-due"
                type="datetime-local"
                value={dueDateLocal}
                onChange={(e) => setDueDateLocal(e.target.value)}
                aria-invalid={Boolean(fieldErrors.dueDate)}
                className="input-field mt-1.5"
              />
              {fieldErrors.dueDate && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {fieldErrors.dueDate}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="asgn-drive"
                className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                Google Drive Submission Link *
              </label>
              <input
                id="asgn-drive"
                type="url"
                value={driveLink}
                onChange={(e) => setDriveLink(e.target.value)}
                placeholder="https://drive.google.com/drive/folders/…"
                aria-invalid={Boolean(fieldErrors.driveLink)}
                className="input-field mt-1.5"
              />
              {fieldErrors.driveLink && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {fieldErrors.driveLink}
                </p>
              )}
            </div>
          </div>

          <fieldset className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
            <legend className="px-1 text-sm font-medium text-zinc-800 dark:text-zinc-200">
              Student Allocation * ({effectiveSelectedCount} selected)
            </legend>

            <div className="mt-2 flex flex-wrap gap-4 text-sm text-zinc-700 dark:text-zinc-300">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="allocationMode"
                  value="all"
                  checked={allocationMode === 'all'}
                  onChange={() => setAllocationMode('all')}
                  className="accent-indigo-600"
                />
                <span>Assign to all students ({allStudentIds.length})</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="allocationMode"
                  value="selected"
                  checked={allocationMode === 'selected'}
                  onChange={() => setAllocationMode('selected')}
                  className="accent-indigo-600"
                />
                <span>Assign to selected students</span>
              </label>
            </div>

            {allocationMode === 'selected' && (
              <div className="mt-3 space-y-2.5 border-t border-zinc-200 pt-3 dark:border-zinc-800">
                <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
                  <span>Select one or more students:</span>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedStudentIds([...allStudentIds])}
                      className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedStudentIds([])}
                      className="font-medium text-zinc-600 hover:underline dark:text-zinc-400"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {students.map((student) => {
                    const checked = selectedStudentIds.includes(student.id)
                    return (
                      <label
                        key={student.id}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                          checked
                            ? 'border-indigo-300 bg-indigo-50/70 dark:border-indigo-700 dark:bg-indigo-950/40'
                            : 'border-zinc-200 bg-white hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800/70'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStudent(student.id)}
                          className="accent-indigo-600"
                        />
                        <span className="min-w-0 truncate">
                          <span className="block truncate font-medium text-zinc-900 dark:text-zinc-100">
                            {student.name}
                          </span>
                          <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
                            {student.email}
                          </span>
                        </span>
                      </label>
                    )
                  })}
                </div>
              </div>
            )}

            {mode === 'edit' && (
              <p className="mt-2.5 text-xs text-zinc-500 dark:text-zinc-400">
                Existing assigned students keep their submissions. Removing a student deletes their
                submission record for this assignment.
              </p>
            )}

            {fieldErrors.assignedStudentIds && (
              <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.assignedStudentIds}
              </p>
            )}
          </fieldset>

          <div className="flex flex-col-reverse gap-2 border-t border-zinc-200 pt-4 sm:flex-row sm:justify-end dark:border-zinc-800">
            <button type="button" onClick={onCancel} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {mode === 'edit' ? 'Save Changes' : 'Create Assignment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
