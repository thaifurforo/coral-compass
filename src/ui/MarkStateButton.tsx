type MarkStateButtonProps = {
  completed: boolean
  label: string
  onClick: () => void
}

function MarkStateIcon({ completed }: { completed: boolean }) {
  if (completed) {
    return (
      <svg className="mark-button__icon" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.5"
          d="M5 13l4 4L19 7"
        />
      </svg>
    )
  }

  return (
    <svg className="mark-button__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.5"
        d="M6 6l12 12M18 6L6 18"
      />
    </svg>
  )
}

export function MarkStateButton({ completed, label, onClick }: MarkStateButtonProps) {
  return (
    <button
      className={`button mark-button ${completed ? 'mark-button--completed' : 'mark-button--pending'}`}
      type="button"
      onClick={onClick}
    >
      <MarkStateIcon completed={completed} />
      <span>{label}</span>
    </button>
  )
}