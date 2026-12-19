import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { ROLES } from '../constants/index.js'
import {
  confirmSubmissionOp,
  createAssignmentOp,
  deleteAssignmentOp,
  updateAssignmentOp,
} from '../services/dashboardOperations.js'
import {
  loadAppData,
  resetStorage,
  saveAppDataset,
  saveCurrentUserId,
} from '../services/storageService.js'
import { getAssignmentsForUser, getSubmissionsForUser } from '../utils/accessControl.js'
import { getAdminProgress, getStudentProgress } from '../utils/progress.js'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  // Load and validate stored data (or initialize seed data) once on startup.
  const [initialData] = useState(() => loadAppData())

  const [users, setUsers] = useState(initialData.users)
  const [assignments, setAssignments] = useState(initialData.assignments)
  const [submissions, setSubmissions] = useState(initialData.submissions)
  const [currentUserId, setCurrentUserId] = useState(initialData.currentUserId)
  const [storageStatus, setStorageStatus] = useState({
    source: initialData.source,
    recoveredFromCorruption: initialData.recoveredFromCorruption,
    storageAvailable: initialData.storageAvailable,
    lastWriteError: null,
  })

  // Persist the currently selected mock user across page refreshes.
  useEffect(() => {
    if (!storageStatus.storageAvailable) return
    const result = saveCurrentUserId(currentUserId)
    if (!result.ok) {
      setStorageStatus((prev) => ({ ...prev, lastWriteError: result.error }))
    }
  }, [currentUserId, storageStatus.storageAvailable])

  const currentUser = useMemo(
    () => users.find((user) => user.id === currentUserId) ?? null,
    [users, currentUserId],
  )

  const switchUser = useCallback(
    (nextUserId) => {
      if (!nextUserId) {
        setCurrentUserId(null)
        return
      }
      const exists = users.some((user) => user.id === nextUserId)
      setCurrentUserId(exists ? nextUserId : null)
    },
    [users],
  )

  const clearStorageError = useCallback(() => {
    setStorageStatus((prev) => ({ ...prev, lastWriteError: null }))
  }, [])

  /**
   * Fail-closed atomic commit helper:
   * 1. Validates and saves the complete next dataset atomically to localStorage.
   * 2. Updates React state ONLY if persistence succeeded.
   * 3. Never reports success when data was not saved.
   */
  const commitDataset = useCallback((nextUsers, nextAssignments, nextSubmissions) => {
    const persistResult = saveAppDataset({
      users: nextUsers,
      assignments: nextAssignments,
      submissions: nextSubmissions,
    })

    if (!persistResult.ok) {
      const errorMessage =
        persistResult.error || 'Could not save changes because localStorage is unavailable or full.'
      setStorageStatus((prev) => ({ ...prev, lastWriteError: errorMessage }))
      return {
        ok: false,
        error: `Changes were not saved: ${errorMessage}`,
      }
    }

    setUsers(nextUsers)
    setAssignments(nextAssignments)
    setSubmissions(nextSubmissions)
    setStorageStatus((prev) => ({
      ...prev,
      storageAvailable: true,
      lastWriteError: null,
    }))
    return { ok: true, error: null }
  }, [])

  const createAssignment = useCallback(
    (assignmentData) => {
      const result = createAssignmentOp({
        users,
        assignments,
        currentUser,
        input: assignmentData,
      })

      if (!result.ok) {
        return result
      }

      const commit = commitDataset(users, result.assignments, submissions)
      if (!commit.ok) {
        return { ok: false, error: commit.error, fieldErrors: {} }
      }

      return result
    },
    [users, assignments, submissions, currentUser, commitDataset],
  )

  const updateAssignment = useCallback(
    (assignmentId, updatedData) => {
      const result = updateAssignmentOp({
        users,
        assignments,
        submissions,
        currentUser,
        assignmentId,
        input: updatedData,
      })

      if (!result.ok) {
        return result
      }

      const commit = commitDataset(users, result.assignments, result.submissions)
      if (!commit.ok) {
        return { ok: false, error: commit.error, fieldErrors: {} }
      }

      return result
    },
    [users, assignments, submissions, currentUser, commitDataset],
  )

  const deleteAssignment = useCallback(
    (assignmentId) => {
      const result = deleteAssignmentOp({
        assignments,
        submissions,
        currentUser,
        assignmentId,
      })

      if (!result.ok) {
        return result
      }

      const commit = commitDataset(users, result.assignments, result.submissions)
      if (!commit.ok) {
        return { ok: false, error: commit.error }
      }

      return result
    },
    [users, assignments, submissions, currentUser, commitDataset],
  )

  const confirmSubmission = useCallback(
    (assignmentId) => {
      const result = confirmSubmissionOp({
        assignments,
        submissions,
        currentUser,
        assignmentId,
      })

      if (!result.ok) {
        return result
      }

      const commit = commitDataset(users, assignments, result.submissions)
      if (!commit.ok) {
        return { ok: false, error: commit.error }
      }

      return result
    },
    [users, assignments, submissions, currentUser, commitDataset],
  )

  const resetDemoData = useCallback(() => {
    resetStorage()
    const fresh = loadAppData()
    setUsers(fresh.users)
    setAssignments(fresh.assignments)
    setSubmissions(fresh.submissions)
    setCurrentUserId(null)
    setStorageStatus({
      source: fresh.source,
      recoveredFromCorruption: fresh.recoveredFromCorruption,
      storageAvailable: fresh.storageAvailable,
      lastWriteError: null,
    })
  }, [])

  // Centralized role-based scoping: raw assignments and submissions are never
  // exposed through context so dashboard components only read role-permitted data.
  const visibleAssignments = useMemo(
    () => getAssignmentsForUser(assignments, currentUser),
    [assignments, currentUser],
  )

  const visibleSubmissions = useMemo(
    () => getSubmissionsForUser(submissions, currentUser, visibleAssignments),
    [submissions, currentUser, visibleAssignments],
  )

  const studentProgress = useMemo(() => {
    if (currentUser?.role !== ROLES.STUDENT) return null
    return getStudentProgress(visibleAssignments, visibleSubmissions, currentUser.id)
  }, [currentUser, visibleAssignments, visibleSubmissions])

  const adminProgress = useMemo(() => {
    if (currentUser?.role !== ROLES.ADMIN) return null
    return getAdminProgress(visibleAssignments, visibleSubmissions)
  }, [currentUser, visibleAssignments, visibleSubmissions])

  const students = useMemo(
    () => users.filter((user) => user.role === ROLES.STUDENT),
    [users],
  )

  const value = useMemo(
    () => ({
      users,
      students,
      currentUser,
      switchUser,
      visibleAssignments,
      visibleSubmissions,
      studentProgress,
      adminProgress,
      storageStatus,
      clearStorageError,
      createAssignment,
      updateAssignment,
      deleteAssignment,
      confirmSubmission,
      resetDemoData,
    }),
    [
      users,
      students,
      currentUser,
      switchUser,
      visibleAssignments,
      visibleSubmissions,
      studentProgress,
      adminProgress,
      storageStatus,
      clearStorageError,
      createAssignment,
      updateAssignment,
      deleteAssignment,
      confirmSubmission,
      resetDemoData,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within an AppProvider')
  }
  return context
}
