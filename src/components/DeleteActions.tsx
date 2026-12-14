import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { BulkDeleteResult } from '@/api/types'
import { bulkDeleteAll, useInvalidate } from '@/lib/mutations'
import { ConfirmDialog } from './ConfirmDialog'

/** "Delete selected" button for the bulk bar: confirms with the count, reports partial results. */
export function BulkDeleteButton({
  ids,
  resource,
  remove,
  onDone,
  noun,
}: {
  ids: string[]
  resource: string
  remove: (part: string[]) => Promise<{ data: BulkDeleteResult }>
  onDone: (result: BulkDeleteResult) => void
  /** Plural noun for the confirmation copy, already translated. */
  noun: string
}) {
  const { t } = useTranslation()
  const invalidate = useInvalidate()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="btn btn-danger h-8" onClick={() => setOpen(true)}>
        <Trash2 size={15} aria-hidden />
        {t('delete.selected')}
      </button>
      {open && (
        <ConfirmDialog
          title={t('delete.bulkTitle', { count: ids.length, noun })}
          body={t('delete.bulkBody', { count: ids.length })}
          confirmLabel={t('delete.confirmCount', { count: ids.length })}
          onClose={() => setOpen(false)}
          onConfirm={async () => {
            const result = await bulkDeleteAll(ids, remove)
            await invalidate(resource)
            onDone(result)
          }}
        />
      )}
    </>
  )
}

/** Icon button that deletes one row after confirmation. */
export function DeleteRowButton({
  label,
  resource,
  remove,
  body,
  onDone,
}: {
  /** Accessible name and dialog title context, e.g. the asset tag. */
  label: string
  resource: string
  remove: () => Promise<unknown>
  body?: string
  onDone?: () => void
}) {
  const { t } = useTranslation()
  const invalidate = useInvalidate()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className="btn btn-ghost h-8 w-8 px-0 text-danger hover:bg-danger-tint"
        aria-label={t('delete.one', { name: label })}
        title={t('delete.one', { name: label })}
        onClick={() => setOpen(true)}
      >
        <Trash2 size={15} />
      </button>
      {open && (
        <ConfirmDialog
          title={t('delete.one', { name: label })}
          body={body ?? t('delete.oneBody')}
          confirmLabel={t('common.delete')}
          onClose={() => setOpen(false)}
          onConfirm={async () => {
            await remove()
            await invalidate(resource)
            onDone?.()
          }}
        />
      )}
    </>
  )
}

/** Live summary of the last bulk delete, e.g. "Deleted 3 of 4. 1 could not be deleted." */
export function DeleteResult({ result }: { result: BulkDeleteResult | null }) {
  const { t } = useTranslation()
  if (!result) return <p role="status" aria-live="polite" className="sr-only" />
  const failed = result.requestedIds.length - result.deletedIds.length
  return (
    <p
      role="status"
      aria-live="polite"
      className={`mb-3 rounded-md px-3 py-2 text-sm ${failed ? 'bg-sticker-tint text-sticker-ink' : 'bg-ledger-tint text-ledger'}`}
    >
      {t('delete.result', { deleted: result.deletedIds.length, requested: result.requestedIds.length })}
      {failed > 0 && ` ${t('delete.failed', { count: failed })}`}
    </p>
  )
}
