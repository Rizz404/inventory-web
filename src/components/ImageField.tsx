import { ImagePlus, Trash2 } from 'lucide-react'
import { useEffect, useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { checkImage, formatMB, type FileProblem } from '@/lib/upload'

/**
 * Single image picker with preview (FND-7). `current` is the stored URL; the value is either a new
 * File, `null` (remove the current image) or `undefined` (leave it unchanged).
 */
export function ImageField({
  label,
  current,
  value,
  onChange,
  max,
  shape = 'square',
  removable = true,
}: {
  label: string
  current?: string | null
  value: File | null | undefined
  onChange: (v: File | null | undefined) => void
  max: number
  shape?: 'square' | 'round'
  /** Offer removing the stored image (only when the API supports clearing it). */
  removable?: boolean
}) {
  const { t } = useTranslation()
  const id = useId()
  const [problem, setProblem] = useState<FileProblem | null>(null)
  const preview = useMemo(() => (value instanceof File ? URL.createObjectURL(value) : null), [value])
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])

  const shown = preview ?? (value === null ? null : current)
  const round = shape === 'round' ? 'rounded-full' : 'rounded-md'

  return (
    <div>
      <p id={`${id}-label`} className="mb-1.5 text-sm font-medium">
        {label}
      </p>
      <div className="flex items-center gap-4">
        <div className={`grid size-20 shrink-0 place-items-center overflow-hidden border border-rule bg-paper ${round}`}>
          {shown ? <img src={shown} alt="" className="size-full object-cover" /> : <ImagePlus size={22} className="text-ink-3" aria-hidden />}
        </div>
        <div className="space-y-2">
          <label className="btn h-8 cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
            <ImagePlus size={15} aria-hidden />
            {shown ? t('upload.replace') : t('upload.choose')}
            <input
              id={id}
              type="file"
              accept="image/*"
              className="sr-only"
              aria-labelledby={`${id}-label`}
              aria-describedby={`${id}-hint`}
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                const p = checkImage(file, max)
                setProblem(p)
                if (!p) onChange(file)
              }}
            />
          </label>
          {shown && (removable || value instanceof File) && (
            <button type="button" className="btn btn-ghost h-8 text-danger" onClick={() => {
                setProblem(null)
                onChange(value instanceof File ? undefined : current ? null : undefined)
              }}>
              <Trash2 size={15} aria-hidden />
              {t('upload.remove')}
            </button>
          )}
          <p id={`${id}-hint`} className={`text-xs ${problem ? 'text-danger' : 'text-ink-2'}`} aria-live="polite">
            {problem?.kind === 'type'
              ? t('upload.wrongType')
              : problem?.kind === 'size'
                ? t('upload.tooBig', { max: formatMB(problem.max) })
                : problem?.kind === 'empty'
                  ? t('upload.empty')
                  : t('upload.hint', { max: formatMB(max) })}
          </p>
        </div>
      </div>
    </div>
  )
}
