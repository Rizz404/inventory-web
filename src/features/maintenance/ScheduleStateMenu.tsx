import { CheckCircle2, Pause, Play, Square } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/resources'
import type { MaintenanceSchedule, ScheduleState } from '@/api/types'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { useInvalidate } from '@/lib/mutations'

// Allowed transitions; Stopped and Completed are final in the UI (they can still be edited).
const ACTIONS: Record<ScheduleState, { to: ScheduleState; key: 'pause' | 'resume' | 'stop' | 'complete' }[]> = {
  Active: [
    { to: 'Paused', key: 'pause' },
    { to: 'Completed', key: 'complete' },
    { to: 'Stopped', key: 'stop' },
  ],
  Paused: [
    { to: 'Active', key: 'resume' },
    { to: 'Stopped', key: 'stop' },
  ],
  Stopped: [{ to: 'Active', key: 'resume' }],
  Completed: [],
}
const ICON = { pause: Pause, resume: Play, stop: Square, complete: CheckCircle2 }

/** State controls (MNT-3) via `PATCH /maintenance/schedules/:id { state }`. Stop asks for confirmation. */
export function ScheduleStateMenu({ schedule }: { schedule: MaintenanceSchedule }) {
  const { t } = useTranslation()
  const invalidate = useInvalidate()
  const [confirm, setConfirm] = useState<ScheduleState | null>(null)
  const [busy, setBusy] = useState(false)

  async function change(state: ScheduleState) {
    setBusy(true)
    try {
      await api.schedules.update(schedule.id, { state })
      await invalidate('schedules')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {ACTIONS[schedule.state].map(({ to, key }) => {
        const Icon = ICON[key]
        const label = t(`scheduleAction.${key}`, { title: schedule.title })
        return (
          <button
            key={key}
            type="button"
            className="btn btn-ghost h-8 w-8 px-0"
            aria-label={label}
            title={label}
            disabled={busy}
            onClick={() => (to === 'Stopped' ? setConfirm(to) : change(to))}
          >
            <Icon size={15} />
          </button>
        )
      })}
      {confirm && (
        <ConfirmDialog
          title={t('scheduleAction.stop', { title: schedule.title })}
          body={t('scheduleAction.stopBody')}
          confirmLabel={t('scheduleAction.stopShort')}
          onClose={() => setConfirm(null)}
          onConfirm={() => change(confirm)}
        />
      )}
    </>
  )
}
