import ConfirmDialog from '../common/ConfirmDialog.jsx'

/**
 * Step 2 of the mandatory two-step student submission confirmation workflow.
 */
export default function SubmissionDialog({ assignment, onConfirm, onCancel }) {
  return (
    <ConfirmDialog
      isOpen={Boolean(assignment)}
      title="Confirm Assignment Submission"
      message="Are you sure you have submitted this assignment?"
      detail={
        assignment
          ? `Assignment: ${assignment.title}. Once confirmed, this assignment will be marked as Submitted.`
          : ''
      }
      confirmLabel="Confirm Submission"
      cancelLabel="Cancel"
      variant="primary"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  )
}
