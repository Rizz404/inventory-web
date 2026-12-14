import { Pencil, Plus } from 'lucide-react'
import type { ReactNode } from 'react'

/** Icon-only edit action for table rows; the label names the row for screen readers. */
export function EditRowButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="btn btn-ghost h-8 w-8 px-0" aria-label={label} title={label} onClick={onClick}>
      <Pencil size={15} />
    </button>
  )
}

/** Primary "New …" action for page headers. */
export function NewButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className="btn btn-primary" onClick={onClick}>
      <Plus size={16} aria-hidden />
      {children}
    </button>
  )
}
