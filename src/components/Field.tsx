import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react'

/** Label + control + error, wired with id/aria so screen readers announce the error. */
export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: ReactNode
  error?: ReactNode
  hint?: ReactNode
  children: ReactElement<Record<string, unknown>>
}) {
  const id = useId()
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  const control = isValidElement(children)
    ? cloneElement(children, { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })
    : children

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {control}
      {error ? (
        <p id={`${id}-err`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-sm text-ink-2">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
