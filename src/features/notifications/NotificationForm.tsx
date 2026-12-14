import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { NOTIFICATION_PRIORITIES, NOTIFICATION_TYPES } from '@/api/enums'
import { api } from '@/api/resources'
import type { Notification } from '@/api/types'
import { EntityPicker } from '@/components/EntityPicker'
import { Field } from '@/components/Field'
import { FormDialog } from '@/components/FormDialog'
import { TranslationFields } from '@/components/TranslationFields'
import { useErrorMessage } from '@/lib/errors'
import { chunk } from '@/lib/list'
import { useInvalidate } from '@/lib/mutations'
import { optionalDate, translationsSchema } from '@/lib/schema'
import { emptyTranslations, fromTranslations, toTranslations, toTranslationUpdates } from '@/lib/translations'
import i18n from '@/i18n'

const TR = { title: { max: 200 }, message: { max: 2000 } }

// CreateNotificationPayload has no validation tags (gap B7), so the client is strict.
const schema = z
  .object({
    userIds: z.array(z.string()).min(1),
    type: z.enum(NOTIFICATION_TYPES),
    priority: z.enum(NOTIFICATION_PRIORITIES),
    expiresAt: optionalDate,
    translations: translationsSchema(TR, 'title'),
  })
  .superRefine((v, ctx) => {
    // Title and message are both required wherever a language is filled.
    for (const [lang, row] of Object.entries(v.translations) as [string, { title: string; message: string }][]) {
      if (row.title.trim() && !row.message.trim()) ctx.addIssue({ code: 'custom', path: ['translations', lang, 'message'], message: i18n.t('validation.required') })
    }
  })
type Input = z.input<typeof schema>
type Output = z.output<typeof schema>

/** Admin: send a notification to one or more users, or edit one (NTF-3). */
export function NotificationForm({ notification, userId, onClose }: { notification?: Notification; userId?: string; onClose: () => void }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const [error, setError] = useState<string | null>(null)
  const [adding, setAdding] = useState<string | undefined>()
  const initial = fromTranslations(['title', 'message'], notification?.translations)
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: {
      userIds: notification ? [notification.userId] : userId ? [userId] : [],
      type: notification?.type ?? 'STATUS_CHANGE',
      priority: notification?.priority ?? 'NORMAL',
      expiresAt: notification?.expiresAt?.slice(0, 10) ?? '',
      translations: notification ? initial : emptyTranslations(['title', 'message']),
    },
  })
  const { errors } = form.formState
  const ids = useWatch({ control: form.control, name: 'userIds' })

  async function onSubmit(v: Output) {
    setError(null)
    const translations = toTranslations(v.translations, 'title') as { langCode: string; title: string; message: string }[]
    const expiresAt = v.expiresAt ? new Date(`${v.expiresAt}T23:59:59`).toISOString() : undefined
    try {
      if (notification) {
        const changed = toTranslationUpdates(v.translations, initial) as { langCode: string; title: string; message: string }[]
        await api.notifications.update(notification.id, { priority: v.priority, expiresAt, translations: changed.length ? changed : undefined })
      } else {
        const items = v.userIds.map((u) => ({ userId: u, type: v.type, priority: v.priority, expiresAt, translations }))
        if (items.length === 1) await api.notifications.create(items[0])
        else for (const part of chunk(items, 100)) await api.notifications.bulkCreate(part)
      }
      await invalidate('notifications')
      onClose()
    } catch (e) {
      setError(message(e))
    }
  }

  return (
    <FormDialog
      title={notification ? t('notificationForm.edit') : t('notificationForm.new')}
      form={form}
      onSubmit={onSubmit}
      onClose={onClose}
      error={error}
      submitLabel={notification ? undefined : t('notificationForm.send')}
    >
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{t('notificationForm.recipients')} *</legend>
        {ids.length > 0 && (
          <ul className="mb-2 flex flex-wrap gap-1.5">
            {ids.map((id) => (
              <li key={id}>
                <Recipient id={id} onRemove={notification || userId ? undefined : () => form.setValue('userIds', ids.filter((x) => x !== id), { shouldValidate: true })} />
              </li>
            ))}
          </ul>
        )}
        {!notification && !userId && (
          <EntityPicker
            kind="user"
            label={ids.length ? t('notificationForm.addRecipient') : t('notificationForm.recipient')}
            value={adding}
            exclude={ids}
            onChange={(id) => {
              setAdding(undefined)
              if (id) form.setValue('userIds', [...ids, id], { shouldValidate: true })
            }}
            error={errors.userIds && t('validation.required')}
          />
        )}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t('notifications.type')}>
          <select className="field" disabled={!!notification} {...form.register('type')}>
            {NOTIFICATION_TYPES.map((v) => (
              <option key={v} value={v}>
                {t(`notificationType.${v}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('notifications.priority')}>
          <select className="field" {...form.register('priority')}>
            {NOTIFICATION_PRIORITIES.map((v) => (
              <option key={v} value={v}>
                {t(`notificationPriority.${v}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('notificationForm.expires')} hint={t('form.optional')}>
          <input type="date" className="field" {...form.register('expiresAt')} />
        </Field>
      </div>
      <TranslationFields
        legend={t('notificationForm.content')}
        fields={[
          { name: 'title', label: t('maintenance.title'), max: 200, required: true },
          { name: 'message', label: t('notificationForm.message'), multiline: true, max: 2000, required: true },
        ]}
      />
    </FormDialog>
  )
}

function Recipient({ id, onRemove }: { id: string; onRemove?: () => void }) {
  const { t } = useTranslation()
  const name = useQuery({ queryKey: ['users', 'detail', id], queryFn: () => api.users.get(id), select: (r) => r.data.fullName }).data
  return (
    <span className="inline-flex h-7 items-center gap-1 rounded-sm border border-rule-strong bg-label pr-1 pl-2 text-sm">
      {name ?? '…'}
      {onRemove && (
        <button type="button" className="grid size-5 place-items-center rounded-sm hover:bg-kraft-100" aria-label={t('moveForm.remove', { tag: name ?? '' })} onClick={onRemove}>
          <X size={12} />
        </button>
      )}
    </span>
  )
}
