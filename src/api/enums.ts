import type {
  AssetCondition,
  AssetStatus,
  IntervalUnit,
  IssuePriority,
  IssueStatus,
  MaintenanceResult,
  MaintenanceType,
  NotificationPriority,
  NotificationType,
  ScanMethod,
  ScanResult,
  ScheduleState,
  UserRole,
} from './types'

// Enum values exactly as inventory-api validates them (`oneof=` tags).
export const ROLES: UserRole[] = ['Admin', 'Staff', 'Employee']
export const ASSET_STATUSES: AssetStatus[] = ['Active', 'Maintenance', 'Disposed', 'Lost']
export const CONDITIONS: AssetCondition[] = ['Good', 'Fair', 'Poor', 'Damaged']
export const PRIORITIES: IssuePriority[] = ['Low', 'Medium', 'High', 'Critical']
export const ISSUE_STATUSES: IssueStatus[] = ['Open', 'In Progress', 'Resolved', 'Closed']
export const MAINTENANCE_TYPES: MaintenanceType[] = ['Preventive', 'Corrective', 'Inspection', 'Calibration']
export const SCHEDULE_STATES: ScheduleState[] = ['Active', 'Paused', 'Stopped', 'Completed']
export const INTERVAL_UNITS: IntervalUnit[] = ['Minutes', 'Hours', 'Days', 'Weeks', 'Months', 'Years']
export const RESULTS: MaintenanceResult[] = ['Success', 'Partial', 'Failed', 'Rescheduled']
export const SCAN_METHODS: ScanMethod[] = ['DATA_MATRIX', 'MANUAL_INPUT']
export const SCAN_RESULTS: ScanResult[] = ['Success', 'Invalid ID', 'Asset Not Found']
export const NOTIFICATION_TYPES: NotificationType[] = [
  'MAINTENANCE',
  'WARRANTY',
  'ISSUE',
  'MOVEMENT',
  'STATUS_CHANGE',
  'LOCATION_CHANGE',
  'CATEGORY_CHANGE',
]
export const NOTIFICATION_PRIORITIES: NotificationPriority[] = ['LOW', 'NORMAL', 'HIGH', 'URGENT']
