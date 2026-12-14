import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { ISSUE_STATUSES, PRIORITIES } from '@/api/enums'
import { api } from '@/api/resources'
import { LANGS, type IssueReport, type LangCode } from '@/api/types'
import { Field } from '@/components/Field'
import { useErrorMessage } from '@/lib/errors'
import { applyServerErrors } from '@/lib/formErrors'
import { useInvalidate } from '@/lib/mutations'

const schema = z.object({
  status: z.enum(ISSUE_STATUSES),
  priority: z.enum(PRIORITIES),
  resolutionNotes: z.string().max(5000),
})
type Values = z.infer<typeof schema>

/**
 * Admin/Staff triage (ISS-3): status, priority and resolution notes in the current UI language.
 * The backend sets resolver and resolved date itself when the status becomes Resolved.
 */
export function TriagePanel({ issue }: { issue: IssueReport }) {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const lang = (LANGS.find((l) => l === i18n.language) ?? 'en-US') as LangCode
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    values: { status: issue.status, priority: issue.priority, resolutionNotes: issue.resolutionNotes ?? '' },
  })
  const { errors, isSubmitting, isDirty } = form.formState

  async function onSubmit(v: Values) {
    setStatus(null)
    try {
      const notesChanged = v.resolutionNotes.trim() !== (issue.resolutionNotes ?? '').trim()
      await api.issues.update(issue.id, {
        status: v.status,
        priority: v.priority,
        translations: notesChanged ? [{ langCode: lang, resolutionNotes: v.resolutionNotes.trim() }] : undefined,
      })
      await Promise.all([invalidate('issues'), qc.invalidateQueries({ queryKey: ['issues', 'detail', issue.id] })])
      setStatus({ ok: true, text: t('form.saved') })
    } catch (e) {
      const rest = applyServerErrors(e, form.setError, ['status', 'priority', 'resolutionNotes'])
      setStatus({ ok: false, text: rest[0] ?? message(e) })
    }
  }

  return (
    <section aria-labelledby="issue-triage">
      <h2 id="issue-triage" className="mb-2 font-semibold">
        {t('triage.title')}
      </h2>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="panel space-y-4 p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('issues.status')}>
            <select className="field" {...form.register('status')}>
              {ISSUE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`issueStatus.${s}`)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t('issues.priority')}>
            <select className="field" {...form.register('priority')}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {t(`priority.${p}`)}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label={t('issues.resolution')} hint={t('triage.notesHint')} error={errors.resolutionNotes && t('validation.max', { count: 5000 })}>
          <textarea className="field" rows={4} lang={lang} {...form.register('resolutionNotes')} />
        </Field>
        <p className="text-xs text-ink-2">{t('triage.resolverNote')}</p>
        <p
          role={status && !status.ok ? 'alert' : 'status'}
          aria-live="polite"
          className={status ? `rounded-md px-3 py-2 text-sm ${status.ok ? 'bg-ledger-tint text-ledger' : 'bg-danger-tint text-danger'}` : 'sr-only'}
        >
          {status?.text}
        </p>
        <button type="submit" className="btn btn-primary" disabled={isSubmitting || !isDirty}>
          {isSubmitting && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
          {t('triage.save')}
        </button>
      </form>
    </section>
  )
}
