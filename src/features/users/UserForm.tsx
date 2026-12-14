import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { toFormData } from '@/api/client'
import { ROLES } from '@/api/enums'
import { api } from '@/api/resources'
import { LANGS, type User } from '@/api/types'
import { Field } from '@/components/Field'
import { FormDialog } from '@/components/FormDialog'
import { ImageField } from '@/components/ImageField'
import { UniqueHint } from '@/components/UniqueHint'
import { LANG_NAMES } from '@/i18n/names'
import { useErrorMessage } from '@/lib/errors'
import { applyServerErrors, fieldError } from '@/lib/formErrors'
import { useInvalidate } from '@/lib/mutations'
import { LIMITS } from '@/lib/upload'
import { useUniqueCheck } from '@/lib/useUniqueCheck'

const base = {
  name: z.string().trim().min(3).max(50),
  email: z.email().max(255),
  fullName: z.string().trim().min(3).max(100),
  role: z.enum(ROLES),
  employeeId: z.string().trim().max(20),
  preferredLang: z.enum(LANGS),
  isActive: z.boolean(),
  phoneNumber: z.string().trim().max(20),
}
const createSchema = z.object({ ...base, password: z.string().min(8).max(72) })
const editSchema = z.object({ ...base, password: z.string() })
type Values = z.infer<typeof createSchema>
const FIELDS = ['name', 'email', 'fullName', 'role', 'employeeId', 'preferredLang', 'isActive', 'phoneNumber', 'password'] as const

/** Admin user form (USR-2). Multipart only when an avatar file is attached. */
export function UserForm({ user, onClose }: { user?: User; onClose: () => void }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const [error, setError] = useState<string | null>(null)
  const [avatar, setAvatar] = useState<File | null | undefined>(undefined)
  const form = useForm<Values>({
    resolver: zodResolver(user ? editSchema : createSchema),
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      fullName: user?.fullName ?? '',
      role: user?.role ?? 'Employee',
      employeeId: user?.employeeId ?? '',
      preferredLang: (LANGS as readonly string[]).includes(user?.preferredLang ?? '') ? (user!.preferredLang as Values['preferredLang']) : 'en-US',
      isActive: user?.isActive ?? true,
      phoneNumber: user?.phoneNumber ?? '',
      password: '',
    },
  })
  const { errors } = form.formState
  const [name, email] = useWatch({ control: form.control, name: ['name', 'email'] })
  const nameCheck = useUniqueCheck('userName', name, (v) => api.users.nameExists(v), user?.name)
  const emailCheck = useUniqueCheck('userEmail', email, (v) => api.users.emailExists(v), user?.email)

  async function onSubmit(v: Values) {
    setError(null)
    if (nameCheck.taken) return form.setError('name', { type: 'server', message: t('form.taken') })
    if (emailCheck.taken) return form.setError('email', { type: 'server', message: t('form.taken') })
    const fields = {
      name: v.name,
      email: v.email,
      fullName: v.fullName,
      role: v.role,
      employeeId: v.employeeId || (user?.employeeId ? '' : undefined),
      preferredLang: v.preferredLang,
      isActive: v.isActive,
      // Phone is only persisted on create (backend gap B14).
      phoneNumber: user ? undefined : v.phoneNumber || undefined,
      password: user ? undefined : v.password,
    }
    try {
      const body = avatar instanceof File ? toFormData(fields, { avatar }) : fields
      if (user) await api.users.update(user.id, body as Parameters<typeof api.users.update>[1])
      else await api.users.create(body as Parameters<typeof api.users.create>[0])
      await invalidate('users')
      onClose()
    } catch (e) {
      const rest = applyServerErrors(e, form.setError, FIELDS, { EmployeeID: 'employeeId' })
      setError(rest[0] ?? message(e))
    }
  }

  return (
    <FormDialog title={user ? t('userForm.edit', { name: user.fullName }) : t('userForm.new')} form={form} onSubmit={onSubmit} onClose={onClose} error={error}>
      {/* The API cannot clear an avatar, so only replacing is offered. */}
      <ImageField label={t('userForm.avatar')} current={user?.avatarUrl} value={avatar} onChange={setAvatar} max={LIMITS.avatar} shape="round" removable={false} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`${t('users.fullName')} *`} error={errors.fullName && t('validation.min', { count: 3 })}>
          <input className="field" autoComplete="off" {...form.register('fullName')} />
        </Field>
        <div>
          <Field label={`${t('users.name')} *`} error={fieldError(errors.name, t('validation.min', { count: 3 }))}>
            <input className="field" autoComplete="off" {...form.register('name')} />
          </Field>
          <UniqueHint {...nameCheck} />
        </div>
        <div>
          <Field label={`${t('users.email')} *`} error={fieldError(errors.email, t('validation.email'))}>
            <input type="email" className="field" autoComplete="off" {...form.register('email')} />
          </Field>
          <UniqueHint {...emailCheck} />
        </div>
        {!user && (
          <Field label={`${t('userForm.password')} *`} hint={t('userForm.passwordHint')} error={errors.password && t('validation.min', { count: 8 })}>
            <input type="password" className="field" autoComplete="new-password" {...form.register('password')} />
          </Field>
        )}
        <Field label={`${t('users.role')} *`}>
          <select className="field" {...form.register('role')}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {t(`role.${r}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('users.employeeId')} error={errors.employeeId && t('validation.max', { count: 20 })}>
          <input className="field code" maxLength={20} {...form.register('employeeId')} />
        </Field>
        <Field label={t('profile.language')}>
          <select className="field" {...form.register('preferredLang')}>
            {LANGS.map((l) => (
              <option key={l} value={l} lang={l}>
                {LANG_NAMES[l]}
              </option>
            ))}
          </select>
        </Field>
        {user ? (
          <div>
            <p className="mb-1.5 text-sm font-medium">{t('users.phone')}</p>
            <p className="text-sm">{user.phoneNumber ?? <span className="text-ink-3">{t('common.none')}</span>}</p>
            <p className="mt-1 text-xs text-ink-2">{t('userForm.phoneFixed')}</p>
          </div>
        ) : (
          <Field label={t('users.phone')} error={errors.phoneNumber && t('validation.max', { count: 20 })}>
            <input type="tel" className="field" maxLength={20} {...form.register('phoneNumber')} />
          </Field>
        )}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-ink" {...form.register('isActive')} />
        {t('userForm.active')}
      </label>
    </FormDialog>
  )
}
