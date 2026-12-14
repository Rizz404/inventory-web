import { useTranslation } from 'react-i18next'
import type {
  AssetCondition,
  AssetStatus,
  IssuePriority,
  IssueStatus,
  MaintenanceResult,
  NotificationPriority,
  ScanResult,
  ScheduleState,
  UserRole,
} from '@/api/types'

// Waybill palette: ledger green = OK, sticker orange = attention, solid black = gone (disposed/lost).
const OK = 'bg-ledger-tint text-ledger'
const NEUTRAL = 'bg-kraft-100 text-kraft-ink'
const ATTENTION = 'bg-sticker-tint text-sticker-ink'
const STICKER = 'bg-sticker text-ink'
const GONE = 'bg-ink text-paper'
const BAD = 'bg-danger-tint text-danger'
const OUTLINE = 'border border-rule-strong text-ink-2'

export function Chip({ tone, children }: { tone: string; children: string }) {
  return (
    <span className={`inline-flex h-6 items-center rounded-sm px-2 text-xs font-semibold whitespace-nowrap ${tone}`}>
      {children}
    </span>
  )
}

const STATUS: Record<AssetStatus, string> = { Active: OK, Maintenance: ATTENTION, Disposed: GONE, Lost: GONE }
const CONDITION: Record<AssetCondition, string> = { Good: OK, Fair: NEUTRAL, Poor: ATTENTION, Damaged: BAD }
const PRIORITY: Record<IssuePriority, string> = { Low: NEUTRAL, Medium: NEUTRAL, High: ATTENTION, Critical: STICKER }
const ISSUE: Record<IssueStatus, string> = { Open: ATTENTION, 'In Progress': NEUTRAL, Resolved: OK, Closed: OUTLINE }
const STATE: Record<ScheduleState, string> = { Active: OK, Paused: NEUTRAL, Stopped: GONE, Completed: OUTLINE }
const RESULT: Record<MaintenanceResult, string> = { Success: OK, Partial: NEUTRAL, Failed: BAD, Rescheduled: ATTENTION }
const SCAN: Record<ScanResult, string> = { Success: OK, 'Invalid ID': BAD, 'Asset Not Found': ATTENTION }
const NTF: Record<NotificationPriority, string> = { LOW: OUTLINE, NORMAL: NEUTRAL, HIGH: ATTENTION, URGENT: STICKER }
const ROLE: Record<UserRole, string> = { Admin: GONE, Staff: NEUTRAL, Employee: OUTLINE }

export function StatusChip({ value }: { value: AssetStatus }) {
  const { t } = useTranslation()
  return <Chip tone={STATUS[value]}>{t(`assetStatus.${value}`)}</Chip>
}
export function ConditionChip({ value }: { value: AssetCondition }) {
  const { t } = useTranslation()
  return <Chip tone={CONDITION[value]}>{t(`condition.${value}`)}</Chip>
}
export function PriorityChip({ value }: { value: IssuePriority }) {
  const { t } = useTranslation()
  return <Chip tone={PRIORITY[value]}>{t(`priority.${value}`)}</Chip>
}
export function IssueStatusChip({ value }: { value: IssueStatus }) {
  const { t } = useTranslation()
  return <Chip tone={ISSUE[value]}>{t(`issueStatus.${value}`)}</Chip>
}
export function ScheduleStateChip({ value }: { value: ScheduleState }) {
  const { t } = useTranslation()
  return <Chip tone={STATE[value]}>{t(`scheduleState.${value}`)}</Chip>
}
export function ResultChip({ value }: { value: MaintenanceResult }) {
  const { t } = useTranslation()
  return <Chip tone={RESULT[value]}>{t(`maintenanceResult.${value}`)}</Chip>
}
export function ScanResultChip({ value }: { value: ScanResult }) {
  const { t } = useTranslation()
  return <Chip tone={SCAN[value] ?? NEUTRAL}>{t(`scanResult.${value}`)}</Chip>
}
export function NotificationPriorityChip({ value }: { value: NotificationPriority }) {
  const { t } = useTranslation()
  return <Chip tone={NTF[value] ?? NEUTRAL}>{t(`notificationPriority.${value}`)}</Chip>
}
export function RoleChip({ value }: { value: UserRole }) {
  const { t } = useTranslation()
  return <Chip tone={ROLE[value]}>{t(`role.${value}`)}</Chip>
}
export function ActiveChip({ value }: { value: boolean }) {
  const { t } = useTranslation()
  return <Chip tone={value ? OK : OUTLINE}>{t(value ? 'users.active' : 'users.inactive')}</Chip>
}
export function StickerChip({ children }: { children: string }) {
  return <Chip tone={STICKER}>{children}</Chip>
}
