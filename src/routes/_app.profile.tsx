import { zodResolver } from '@hookform/resolvers/zod'
import { createFileRoute } from '@tanstack/react-router'
import { LoaderCircle, LogOut } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { ApiError, toFormData } from '@/api/client'
import { api } from '@/api/resources'
import { LANGS, type User } from '@/api/types'
import { auth, useUser } from '@/auth'
import { Avatar } from '@/components/AppShell'
import { ActiveChip, RoleChip } from '@/components/Chip'
import { Field } from '@/components/Field'
import { ImageField } from '@/components/ImageField'
import { PageHeader } from '@/components/PageHeader'
import { PersonalStats } from '@/components/PersonalStats'
import { LANG_NAMES } from '@/i18n/names'
import { useErrorMessage } from '@/lib/errors'
import { applyServerErrors } from '@/lib/formErrors'
import { useInvalidate } from '@/lib/mutations'
import { LIMITS } from '@/lib/upload'

export const Route = createFileRoute('/_app/profile')({
  component: ProfilePage,
})

function ProfilePage() {
  const { t } = useTranslation()
  const user = useUser()!
  return (
    <>
      <PageHeader
        title={t('nav.profile')}
        actions={
          <button type="button" className="btn" onClick={() => auth.logout()} title={t('profile.signOutNote')}>
            <LogOut size={15} aria-hidden />
            {t('shell.signOut')}
          </button>
        }
      >
        {t('profile.signOutNote')}
      </PageHeader>
      <div className="grid gap-8 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <div className="space-y-8">
          <AvatarForm user={user} />
          <ProfileForm user={user} />
          <PasswordForm />
        </div>
        <PersonalStats />
      </div>
    </>
  )
}

const profileSchema = z.object({
  name: z.string().trim().min(3).max(50),
  fullName: z.string().trim().min(3).max(100),
  email: z.email().max(255),
  preferredLang: z.enum(LANGS),
})
type ProfileValues = z.infer<typeof profileSchema>
const PROFILE_FIELDS = ['name', 'fullName', 'email', 'preferredLang'] as const

/** Own avatar (multipart `avatar`, 5 MB). */
function AvatarForm({ user }: { user: User }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const [file, setFile] = useState<File | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  return (
    <section aria-label={t('userForm.avatar')} className="panel space-y-3 p-4">
      <ImageField label={t('userForm.avatar')} current={user.avatarUrl} value={file} onChange={setFile} max={LIMITS.avatar} shape="round" removable={false} />
      {file instanceof File && (
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            setStatus(null)
            try {
              const res = await api.profile.update(toFormData({}, { avatar: file }))
              auth.setUser(res.data)
              setFile(undefined)
              setStatus({ ok: true, text: t('userForm.avatarSaved') })
            } catch (e) {
              setStatus({ ok: false, text: message(e) })
            } finally {
              setBusy(false)
            }
          }}
        >
          {busy && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
          {t('userForm.saveAvatar')}
        </button>
      )}
      <FormStatus status={status} />
    </section>
  )
}

function ProfileForm({ user }: { user: User }) {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const invalidate = useInvalidate()
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user.name,
      fullName: user.fullName,
      email: user.email,
      preferredLang: (LANGS as readonly string[]).includes(user.preferredLang) ? (user.preferredLang as ProfileValues['preferredLang']) : 'en-US',
    },
  })
  const { errors, isSubmitting, isDirty } = form.formState

  async function onSubmit(v: ProfileValues) {
    setStatus(null)
    try {
      // role and isActive are never sent: the backend nulls them for self-updates anyway.
      const res = await api.profile.update(v)
      auth.setUser(res.data)
      form.reset(v)
      await invalidate('users')
      setStatus({ ok: true, text: t('profile.saved') })
    } catch (e) {
      const rest = applyServerErrors(e, form.setError, PROFILE_FIELDS)
      setStatus({ ok: false, text: rest[0] ?? message(e) })
    }
  }

  return (
    <section aria-labelledby="profile-account">
      <h2 id="profile-account" className="mb-2 font-semibold">
        {t('profile.account')}
      </h2>
      <div className="panel p-4">
        <div className="mb-4 flex items-center gap-3">
          <Avatar user={user} size={48} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{user.fullName}</p>
            <p className="mt-1 flex flex-wrap gap-1.5">
              <RoleChip value={user.role} />
              <ActiveChip value={user.isActive} />
            </p>
          </div>
        </div>
        <p className="mb-4 text-sm text-ink-2">{t('profile.readOnly')}</p>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Field label={t('users.fullName')} error={errors.fullName && (errors.fullName.message ?? t('validation.min', { count: 3 }))}>
            <input className="field" autoComplete="name" {...form.register('fullName')} />
          </Field>
          <Field label={t('users.name')} error={errors.name && (errors.name.message ?? t('validation.min', { count: 3 }))}>
            <input className="field" autoComplete="username" {...form.register('name')} />
          </Field>
          <Field label={t('users.email')} error={errors.email && t('validation.email')}>
            <input type="email" className="field" autoComplete="email" {...form.register('email')} />
          </Field>
          {/* The API ignores phoneNumber on update (backend gap B14), so it is shown read-only. */}
          <div>
            <p className="mb-1.5 text-sm font-medium">{t('users.phone')}</p>
            <p className="text-sm">{user.phoneNumber ?? <span className="text-ink-3">{t('common.none')}</span>}</p>
          </div>
          <Field label={t('profile.language')} hint={t('profile.languageHint')}>
            <select className="field" {...form.register('preferredLang')}>
              {LANGS.map((l) => (
                <option key={l} value={l} lang={l}>
                  {LANG_NAMES[l]}
                </option>
              ))}
            </select>
          </Field>
          <FormStatus status={status} />
          <button type="submit" className="btn btn-primary" disabled={isSubmitting || !isDirty}>
            {isSubmitting && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
            {t('common.save')}
          </button>
        </form>
      </div>
    </section>
  )
}

const passwordSchema = z
  .object({
    oldPassword: z.string().min(1),
    newPassword: z.string().min(8).max(72),
    confirm: z.string(),
  })
  .refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'mismatch' })
type PasswordValues = z.infer<typeof passwordSchema>

function PasswordForm() {
  const { t } = useTranslation()
  const message = useErrorMessage()
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const form = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema), defaultValues: { oldPassword: '', newPassword: '', confirm: '' } })
  const { errors, isSubmitting } = form.formState

  async function onSubmit(v: PasswordValues) {
    setStatus(null)
    try {
      await api.profile.changePassword({ oldPassword: v.oldPassword, newPassword: v.newPassword })
      form.reset()
      setStatus({ ok: true, text: t('profile.passwordChanged') })
    } catch (e) {
      const rest = applyServerErrors(e, form.setError, ['oldPassword', 'newPassword'])
      // A wrong current password comes back as a plain 400 without field details.
      if (e instanceof ApiError && e.status === 400 && e.fields.length === 0) {
        form.setError('oldPassword', { type: 'server', message: t('profile.wrongPassword') })
      } else setStatus({ ok: false, text: rest[0] ?? message(e) })
    }
  }

  return (
    <section aria-labelledby="profile-password">
      <h2 id="profile-password" className="mb-2 font-semibold">
        {t('profile.password')}
      </h2>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="panel space-y-4 p-4">
        {/* Hidden username helps password managers pair the new password with the account. */}
        <input type="text" autoComplete="username" value={useUser()?.email ?? ''} readOnly hidden />
        <Field label={t('profile.currentPassword')} error={errors.oldPassword && (errors.oldPassword.message || t('validation.required'))}>
          <input type="password" className="field" autoComplete="current-password" {...form.register('oldPassword')} />
        </Field>
        <Field label={t('profile.newPassword')} error={errors.newPassword && t('validation.min', { count: 8 })}>
          <input type="password" className="field" autoComplete="new-password" {...form.register('newPassword')} />
        </Field>
        <Field label={t('profile.confirmPassword')} error={errors.confirm && t('profile.passwordMismatch')}>
          <input type="password" className="field" autoComplete="new-password" {...form.register('confirm')} />
        </Field>
        <FormStatus status={status} />
        <button type="submit" className="btn" disabled={isSubmitting}>
          {isSubmitting && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
          {t('profile.password')}
        </button>
      </form>
    </section>
  )
}

function FormStatus({ status }: { status: { ok: boolean; text: string } | null }) {
  return (
    <p
      role={status && !status.ok ? 'alert' : 'status'}
      aria-live="polite"
      className={status ? `rounded-md px-3 py-2 text-sm ${status.ok ? 'bg-ledger-tint text-ledger' : 'bg-danger-tint text-danger'}` : 'sr-only'}
    >
      {status?.text}
    </p>
  )
}
