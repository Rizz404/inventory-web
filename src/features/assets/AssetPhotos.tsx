import { useInfiniteQuery } from '@tanstack/react-query'
import { ImagePlus, LoaderCircle, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'
import type { Asset } from '@/api/types'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Dialog } from '@/components/Dialog'
import { useErrorMessage } from '@/lib/errors'
import { useInvalidate } from '@/lib/mutations'
import { batchBySize, checkImage, formatMB, LIMITS } from '@/lib/upload'

/**
 * Asset photos (AST-3): attach new files (`upload/bulk-images`, batched under 10 MB), remove
 * (`delete/bulk-images`), and browse/upload shared template images (`/assets/images`).
 */
export function AssetPhotos({ asset, canEdit }: { asset: Asset; canEdit: boolean }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [gallery, setGallery] = useState(false)
  const images = [...(asset.images ?? [])].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.displayOrder - b.displayOrder)

  async function upload(files: File[]) {
    setError(null)
    const bad = files.map((f) => ({ f, p: checkImage(f, LIMITS.image) })).find((x) => x.p)
    if (bad) return setError(`${bad.f.name}: ${bad.p!.kind === 'size' ? t('upload.tooBig', { max: formatMB(LIMITS.image) }) : t('upload.wrongType')}`)
    const batches = batchBySize(files, (f) => f.size)
    setProgress({ done: 0, total: files.length })
    try {
      let done = 0
      const failed: string[] = []
      for (const batch of batches) {
        const res = await api.assets.uploadImages(batch.map((file) => ({ assetId: asset.id, file })))
        res.data.results.forEach((r, i) => !r.success && failed.push(`${batch[i].name}: ${r.error ?? ''}`))
        done += batch.length
        setProgress({ done, total: files.length })
      }
      if (failed.length) setError(failed.join('\n'))
    } catch (e) {
      setError(message(e))
    } finally {
      setProgress(null)
      await invalidate('assets')
    }
  }

  return (
    <section aria-labelledby="asset-photos">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="asset-photos" className="font-semibold">
          {t('photos.title')}
        </h2>
        {canEdit && (
          <span className="flex gap-2">
            <button type="button" className="btn h-8" onClick={() => setGallery(true)}>
              {t('photos.templates')}
            </button>
            <label className="btn h-8 cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
              {progress ? <LoaderCircle size={15} className="animate-spin" aria-hidden /> : <ImagePlus size={15} aria-hidden />}
              {t('photos.add')}
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                disabled={!!progress}
                onChange={(e) => {
                  const files = [...(e.target.files ?? [])]
                  e.target.value = ''
                  if (files.length) void upload(files)
                }}
              />
            </label>
          </span>
        )}
      </div>
      <p role="status" aria-live="polite" className={progress ? 'mb-2 text-sm text-ink-2' : 'sr-only'}>
        {progress && t('upload.uploading', progress)}
      </p>
      {error && (
        <p role="alert" className="mb-2 rounded-md bg-danger-tint px-3 py-2 text-sm whitespace-pre-line text-danger">
          {error}
        </p>
      )}
      {images.length === 0 ? (
        <p className="panel p-4 text-sm text-ink-2">{t('photos.none')}</p>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {images.map((img, i) => (
            <li key={img.id} className="group relative aspect-square overflow-hidden rounded-md border border-rule bg-paper">
              <img src={img.imageUrl} alt={t('photos.alt', { tag: asset.assetTag, n: i + 1 })} loading="lazy" className="size-full object-cover" />
              {canEdit && (
                <button
                  type="button"
                  className="btn absolute top-1 right-1 h-7 w-7 px-0 opacity-90 focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
                  aria-label={t('photos.remove', { n: i + 1 })}
                  onClick={() => setRemoving(img.id)}
                >
                  <Trash2 size={14} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {removing && (
        <ConfirmDialog
          title={t('photos.removeTitle')}
          body={t('photos.removeBody')}
          confirmLabel={t('upload.remove')}
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            await api.assets.deleteImages([removing])
            await invalidate('assets')
          }}
        />
      )}
      {gallery && <TemplateGallery onClose={() => setGallery(false)} />}
    </section>
  )
}

/** Shared template images: browse (cursor) and upload new ones for use when creating assets. */
export function TemplateGallery({ onClose, onPick }: { onClose: () => void; onPick?: (url: string) => void }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const q = useInfiniteQuery({
    queryKey: ['assets', 'templates'],
    queryFn: async ({ pageParam }) => {
      const r = await api.assets.templateImages({ limit: 24, cursor: pageParam })
      return { data: r.data ?? [], next: r.cursor.hasNextPage && r.cursor.nextCursor ? r.cursor.nextCursor : undefined }
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next,
  })
  const items = q.data?.pages.flatMap((p) => p.data) ?? []

  async function upload(files: File[]) {
    setError(null)
    const bad = files.map((f) => ({ f, p: checkImage(f, LIMITS.image) })).find((x) => x.p)
    if (bad) return setError(`${bad.f.name}: ${bad.p!.kind === 'size' ? t('upload.tooBig', { max: formatMB(LIMITS.image) }) : t('upload.wrongType')}`)
    setBusy(true)
    try {
      // Up to 10 files per request (backend limit), each batch under 10 MB.
      for (const batch of batchBySize(files, (f) => f.size, undefined, 10)) await api.assets.uploadTemplateImages(batch)
      await q.refetch()
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog title={t('photos.templates')} onClose={onClose} size="lg">
      <p className="mb-3 text-sm text-ink-2">{onPick ? t('photos.pickHint') : t('photos.templatesHint')}</p>
      <label className="btn mb-3 cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
        {busy ? <LoaderCircle size={15} className="animate-spin" aria-hidden /> : <ImagePlus size={15} aria-hidden />}
        {t('photos.uploadTemplates')}
        <input
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])]
            e.target.value = ''
            if (files.length) void upload(files)
          }}
        />
      </label>
      {error && (
        <p role="alert" className="mb-3 rounded-md bg-danger-tint px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      {q.isPending ? (
        <p className="text-sm text-ink-2">{t('common.loading')}</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-ink-2">{t('photos.noTemplates')}</p>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {items.map((img) => (
            <li key={img.id} className="aspect-square overflow-hidden rounded-md border border-rule">
              {onPick ? (
                <button type="button" className="size-full" onClick={() => onPick(img.imageUrl)} aria-label={`${t('photos.use')} ${items.indexOf(img) + 1}`}>
                  <img src={img.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
                </button>
              ) : (
                <img src={img.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
              )}
            </li>
          ))}
        </ul>
      )}
      {q.hasNextPage && (
        <button type="button" className="btn mt-3" disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
          {t('table.loadMore')}
        </button>
      )}
    </Dialog>
  )
}
