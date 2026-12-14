import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { api } from '@/api/resources'
import type { User } from '@/api/types'
import { Field } from '@/components/Field'
import { FormDialog } from '@/components/FormDialog'
import { useErrorMessage } from '@/lib/errors'

const schema = z
  .object({ newPassword: z.string().min(8).max(72), confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'mismatch' })
type Values = z.infer<typeof schema>

/** Admin sets a new password for a user (USR-3). The ignored `oldPassword` is filled by the API client (gap B4). */
export function ResetPasswordDialog({ user, onClose }: { user: User; onClose: () => void }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { newPassword: '', confirm: '' } })
  const { errors } = form.formState

  return (
    <FormDialog
      size="sm"
      title={t('userForm.resetTitle', { name: user.fullName })}
      form={form}
      onClose={onClose}
      error={error}
      submitLabel={t('userForm.resetSubmit')}
      onSubmit={async (v) => {
        setError(null)
        try {
          await api.users.setPassword(user.id, v.newPassword)
          setDone(true)
          form.reset()
        } catch (e) {
          setError(message(e))
        }
      }}
    >
      {done && (
        <p role="status" className="rounded-md bg-ledger-tint px-3 py-2 text-sm text-ledger">
          {t('userForm.resetDone')}
        </p>
      )}
      <input type="text" autoComplete="username" value={user.email} readOnly hidden />
      <Field label={t('profile.newPassword')} error={errors.newPassword && t('validation.min', { count: 8 })}>
        <input type="password" className="field" autoComplete="new-password" {...form.register('newPassword')} />
      </Field>
      <Field label={t('profile.confirmPassword')} error={errors.confirm && t('profile.passwordMismatch')}>
        <input type="password" className="field" autoComplete="new-password" {...form.register('confirm')} />
      </Field>
    </FormDialog>
  )
}
