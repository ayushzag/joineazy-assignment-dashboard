import EmptyState from '../common/EmptyState.jsx'
import AssignmentCard from './AssignmentCard.jsx'
import { findSubmission } from '../../utils/progress.js'

/**
 * Renders the filtered list of assignments for a student, or a contextual empty state.
 */
export default function AssignmentList({
  assignments,
  totalAssignedCount,
  submissions,
  studentId,
  statusFilter,
  hasActiveFilters,
  onClearFilters,
  onRequestSubmit,
}) {
  if (totalAssignedCount === 0) {
    return (
      <EmptyState
        title="No assignments assigned yet"
        description="You currently have no assignments allocated to your account."
      />
    )
  }

  if (assignments.length === 0) {
    if (statusFilter === 'pending' && !hasActiveFilters) {
      return (
        <EmptyState
          title="No pending assignments"
          description="You have submitted all of your assigned work."
          actionLabel="Show all assignments"
          onAction={onClearFilters}
        />
      )
    }

    return (
      <EmptyState
        title="No matching assignments"
        description="Try adjusting your search term or status filter."
        actionLabel="Clear filters"
        onAction={onClearFilters}
      />
    )
  }

  return (
    <div className="space-y-4">
      {assignments.map((assignment) => (
        <AssignmentCard
          key={assignment.id}
          assignment={assignment}
          submission={findSubmission(submissions, assignment.id, studentId)}
          onRequestSubmit={onRequestSubmit}
        />
      ))}
    </div>
  )
}
