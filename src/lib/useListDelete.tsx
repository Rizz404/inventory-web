import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { BulkDeleteResult } from '@/api/types'
import { BulkBar } from '@/components/DataTable'
import { BulkDeleteButton, DeleteResult, DeleteRowButton } from '@/components/DeleteActions'
import { useSelection } from './selection'

type Resource = 'assets' | 'users' | 'categories' | 'locations' | 'issues' | 'movements' | 'schedules' | 'records' | 'scanLogs'

/**
 * Selection, bulk bar, result banner and per-row delete for one list. Everything is inert when the
 * role lacks the delete permission (`enabled`), so callers can pass the pieces through unconditionally.
 */
export function useListDelete({
  resource,
  enabled,
  bulkDelete,
  remove,
  rowBody,
}: {
  resource: Resource
  enabled: boolean
  bulkDelete: (ids: string[]) => Promise<{ data: BulkDeleteResult }>
  remove: (id: string) => Promise<unknown>
  rowBody?: string
}) {
  const { t } = useTranslation()
  const selection = useSelection()
  const [result, setResult] = useState<BulkDeleteResult | null>(null)
  const ids = [...selection.ids]

  return {
    selection: enabled ? selection : undefined,
    banner: <DeleteResult result={result} />,
    bar: enabled ? (
      <BulkBar count={ids.length} onClear={selection.clear}>
        <BulkDeleteButton
          ids={ids}
          resource={resource}
          noun={t(`nouns.${resource}`)}
          remove={bulkDelete}
          onDone={(r) => {
            setResult(r)
            selection.clear()
          }}
        />
      </BulkBar>
    ) : null,
    row: (id: string, label: string) =>
      enabled ? (
        <DeleteRowButton
          label={label}
          resource={resource}
          body={rowBody}
          remove={() => remove(id)}
          onDone={() => selection.setMany([id], false)}
        />
      ) : null,
  }
}
