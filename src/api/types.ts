// Hand-written from inventory-api `domain/*.go` (backend swagger is incomplete).
// Go time.Time -> ISO string; NullableDecimal2 -> number | null. Dates in payloads are YYYY-MM-DD.

export const LANGS = ['en-US', 'id-ID', 'ja-JP'] as const
export type LangCode = (typeof LANGS)[number]

// --- Envelope ---

export interface OffsetInfo {
  total: number
  perPage: number
  currentPage: number
  totalPages: number
  hasPrevPage: boolean
  hasNextPage: boolean
}

export interface CursorInfo {
  nextCursor: string
  hasNextPage: boolean
  perPage: number
  total?: number
}

export interface ApiSuccess<T> {
  status: 'success'
  message: string
  data: T
}
export interface ApiOffset<T> extends ApiSuccess<T[]> {
  pagination: OffsetInfo
}
export interface ApiCursor<T> extends ApiSuccess<T[]> {
  cursor: CursorInfo
}

export interface ValidationError {
  field: string
  tag: string
  value: string
  message: string
}
export interface ApiErrorBody {
  status: 'error'
  message: string
  error?: ValidationError[] | string
}

export interface ListParams {
  limit?: number
  offset?: number
  cursor?: string
  search?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface BulkDeleteResult {
  requestedIds: string[]
  deletedIds: string[]
}
export type ExportFormat = 'pdf' | 'excel'

// --- User ---

export type UserRole = 'Admin' | 'Staff' | 'Employee'

export interface User {
  id: string
  name: string
  email: string
  fullName: string
  role: UserRole
  employeeId: string | null
  preferredLang: string
  isActive: boolean
  avatarUrl: string | null
  phoneNumber: string | null
  fcmToken?: string | null
  lastLogin: string | null
  createdAt: string
  updatedAt: string
}

export interface AuthResponse {
  user: User
  accessToken: string
  refreshToken: string
}

export interface CreateUserPayload {
  name: string
  email: string
  password: string
  fullName: string
  role: UserRole
  employeeId?: string
  preferredLang?: string
  isActive?: boolean
  avatarUrl?: string
  phoneNumber?: string
}
export type UpdateUserPayload = Partial<Omit<CreateUserPayload, 'password'>>

export interface ChangePasswordPayload {
  oldPassword: string
  newPassword: string
}

// --- Category ---

export interface CategoryTranslation {
  langCode: string
  categoryName: string
  description: string | null
}
export interface Category {
  id: string
  parentId: string | null
  categoryCode: string
  categoryName: string
  description: string | null
  imageUrl: string | null
  parent: Category | null
  createdAt: string
  updatedAt: string
  translations?: CategoryTranslation[]
}
export interface CategoryPayload {
  parentId?: string
  categoryCode: string
  imageUrl?: string
  translations: { langCode: string; categoryName: string; description?: string }[]
}

// --- Location ---

export interface LocationTranslation {
  langCode: string
  locationName: string
}
export interface Location {
  id: string
  locationName: string
  locationCode: string
  building: string | null
  floor: string | null
  latitude: number | null
  longitude: number | null
  createdAt: string
  updatedAt: string
  translations?: LocationTranslation[]
}
export interface LocationPayload {
  locationCode: string
  building?: string
  floor?: string
  latitude?: number
  longitude?: number
  translations: LocationTranslation[]
}

// --- Asset ---

export type AssetStatus = 'Active' | 'Maintenance' | 'Disposed' | 'Lost'
export type AssetCondition = 'Good' | 'Fair' | 'Poor' | 'Damaged'

export interface AssetImage {
  id: string
  imageUrl: string
  displayOrder: number
  isPrimary: boolean
  createdAt: string
  updatedAt: string
}
export interface Asset {
  id: string
  assetTag: string
  dataMatrixImageUrl: string
  assetName: string
  categoryId: string
  brand: string | null
  model: string | null
  serialNumber: string | null
  purchaseDate: string | null
  purchasePrice: number | null
  vendorName: string | null
  warrantyEnd: string | null
  status: AssetStatus
  condition: AssetCondition
  locationId: string | null
  assignedToId: string | null
  createdAt: string
  updatedAt: string
  category: Category | null
  location: Location | null
  assignedTo: User | null
  images?: AssetImage[]
}
export interface AssetPayload {
  assetTag: string
  assetName: string
  categoryId: string
  brand?: string
  model?: string
  serialNumber?: string
  purchaseDate?: string
  purchasePrice?: number
  vendorName?: string
  warrantyEnd?: string
  status?: AssetStatus
  condition?: AssetCondition
  locationId?: string
  /** user ID */
  assignedTo?: string
  imageUrls?: string[]
}
export interface AssetFilters {
  status?: AssetStatus
  condition?: AssetCondition
  categoryId?: string
  locationId?: string
  assignedTo?: string
  brand?: string
  model?: string
}

// --- Scan log ---

export type ScanMethod = 'DATA_MATRIX' | 'MANUAL_INPUT'
export type ScanResult = 'Success' | 'Invalid ID' | 'Asset Not Found'

export interface ScanLog {
  id: string
  assetId: string | null
  scannedValue: string
  scanMethod: ScanMethod
  scannedById: string
  scanTimestamp: string
  scanLocationLat: number | null
  scanLocationLng: number | null
  scanResult: ScanResult
}
export interface ScanLogPayload {
  /** Not omitempty on the backend: send null when no asset matched. */
  assetId: string | null
  scannedValue: string
  scanMethod: ScanMethod
  scanLocationLat?: number
  scanLocationLng?: number
  scanResult: ScanResult
}

// --- Asset movement ---

export interface AssetMovement {
  id: string
  assetId: string
  fromLocationId: string | null
  toLocationId: string | null
  fromUserId: string | null
  toUserId: string | null
  movedById: string
  movementDate: string
  notes: string | null
  createdAt: string
  updatedAt: string
  translations?: { langCode: string; notes: string | null }[]
  asset: Asset
  fromLocation: Location | null
  toLocation: Location | null
  fromUser: User | null
  toUser: User | null
  movedBy: User
}
export interface AssetMovementPayload {
  assetId: string
  toLocationId?: string
  toUserId?: string
  translations?: { langCode: string; notes: string }[]
}

// --- Maintenance ---

export type MaintenanceType = 'Preventive' | 'Corrective' | 'Inspection' | 'Calibration'
export type ScheduleState = 'Active' | 'Paused' | 'Stopped' | 'Completed'
export type IntervalUnit = 'Minutes' | 'Hours' | 'Days' | 'Weeks' | 'Months' | 'Years'
export type MaintenanceResult = 'Success' | 'Partial' | 'Failed' | 'Rescheduled'

export interface MaintenanceSchedule {
  id: string
  assetId: string
  maintenanceType: MaintenanceType
  isRecurring: boolean
  intervalValue: number | null
  intervalUnit: IntervalUnit | null
  scheduledTime: string | null
  nextScheduledDate: string
  lastExecutedDate: string | null
  state: ScheduleState
  autoComplete: boolean
  estimatedCost: number | null
  createdById: string
  createdAt: string
  updatedAt: string
  title: string
  description: string | null
  translations?: { langCode: string; title: string; description: string | null }[]
  asset: Asset
  createdBy: User
}
export interface MaintenanceSchedulePayload {
  assetId: string
  maintenanceType: MaintenanceType
  isRecurring?: boolean
  intervalValue?: number
  intervalUnit?: IntervalUnit
  scheduledTime?: string
  nextScheduledDate: string
  state?: ScheduleState
  autoComplete?: boolean
  estimatedCost?: number
  translations: { langCode: string; title: string; description?: string }[]
}

export interface MaintenanceRecord {
  id: string
  scheduleId: string | null
  assetId: string
  maintenanceDate: string
  completionDate: string | null
  durationMinutes: number | null
  performedByUserId: string | null
  performedByVendor: string | null
  result: MaintenanceResult
  actualCost: number | null
  title: string
  notes: string | null
  createdAt: string
  updatedAt: string
  translations?: { langCode: string; title: string; notes: string | null }[]
  schedule: MaintenanceSchedule | null
  asset: Asset
  performedByUser: User | null
}
export interface MaintenanceRecordPayload {
  scheduleId?: string
  assetId: string
  maintenanceDate: string
  completionDate?: string
  durationMinutes?: number
  performedByUser?: string
  performedByVendor?: string
  result: MaintenanceResult
  actualCost?: number
  translations: { langCode: string; title: string; notes?: string }[]
}

// --- Issue report ---

export type IssuePriority = 'Low' | 'Medium' | 'High' | 'Critical'
export type IssueStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed'

export interface IssueReport {
  id: string
  assetId: string
  reportedById: string
  reportedDate: string
  issueType: string
  priority: IssuePriority
  status: IssueStatus
  resolvedDate: string | null
  resolvedById: string | null
  title: string
  description: string | null
  resolutionNotes: string | null
  createdAt: string
  updatedAt: string
  translations?: {
    langCode: string
    title: string
    description: string | null
    resolutionNotes: string | null
  }[]
  asset: Asset
  reportedBy: User
  resolvedBy: User | null
}
export interface CreateIssueReportPayload {
  assetId: string
  issueType: string
  priority: IssuePriority
  translations: { langCode: string; title: string; description?: string }[]
}
export interface UpdateIssueReportPayload {
  priority?: IssuePriority
  status?: IssueStatus
  resolvedBy?: string
  translations?: {
    langCode: string
    title?: string
    description?: string
    resolutionNotes?: string
  }[]
}

// --- Notification ---

export type NotificationType =
  | 'MAINTENANCE'
  | 'WARRANTY'
  | 'ISSUE'
  | 'MOVEMENT'
  | 'STATUS_CHANGE'
  | 'LOCATION_CHANGE'
  | 'CATEGORY_CHANGE'
export type NotificationPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT'

export interface Notification {
  id: string
  userId: string
  relatedEntityType?: string
  relatedEntityId?: string
  relatedAssetId?: string
  type: NotificationType
  priority: NotificationPriority
  isRead: boolean
  readAt?: string
  expiresAt?: string
  createdAt: string
  title: string
  message: string
  translations?: { langCode: string; title: string; message: string }[]
}
export interface NotificationPayload {
  userId: string
  relatedEntityType?: string
  relatedEntityId?: string
  type: NotificationType
  priority: NotificationPriority
  expiresAt?: string
  translations: { langCode: string; title: string; message: string }[]
}

// --- Filters (query keys parsed by the backend handlers) ---

export interface UserFilters {
  role?: UserRole
  isActive?: boolean
  employeeId?: string
}
export interface CategoryFilters {
  parentId?: string
  hasParent?: boolean
}
export interface ScanLogFilters {
  scanMethod?: ScanMethod
  scanResult?: ScanResult
  scannedBy?: string
  assetId?: string
  /** YYYY-MM-DD */
  dateFrom?: string
  dateTo?: string
  hasCoordinates?: boolean
}
export interface MovementFilters {
  assetId?: string
  fromLocationId?: string
  toLocationId?: string
  fromUserId?: string
  toUserId?: string
  movedBy?: string
  dateFrom?: string
  dateTo?: string
}
export interface ScheduleFilters {
  assetId?: string
  maintenanceType?: MaintenanceType
  state?: ScheduleState
  createdBy?: string
  fromDate?: string
  toDate?: string
}
export interface RecordFilters {
  assetId?: string
  scheduleId?: string
  performedByUser?: string
  vendorName?: string
  fromDate?: string
  toDate?: string
}
export interface IssueFilters {
  assetId?: string
  reportedBy?: string
  resolvedBy?: string
  issueType?: string
  priority?: IssuePriority
  status?: IssueStatus
  isResolved?: boolean
  dateFrom?: string
  dateTo?: string
}
export interface NotificationFilters {
  /** Honoured for Admins only; everyone else is scoped to themselves. */
  userId?: string
  type?: NotificationType
  priority?: NotificationPriority
  isRead?: boolean
}

// --- Exports, uploads and generators ---

export interface ExportBody<F = object> {
  format: ExportFormat
  searchQuery?: string
  filters?: F
  sort?: { field: string; order: 'asc' | 'desc' }
  /** Assets only, PDF only. */
  includeDataMatrixImage?: boolean
}

export interface GeneratedTag {
  categoryCode: string
  lastAssetTag: string
  suggestedTag: string
  nextIncrement: number
}
export interface GeneratedTags {
  categoryCode: string
  lastAssetTag: string
  startTag: string
  endTag: string
  tags: string[]
  quantity: number
  startIncrement: number
  endIncrement: number
}
export interface TemplateImage {
  id: string
  imageUrl: string
  createdAt: string
  updatedAt: string
}
export interface UploadedTemplateImages {
  imageUrls: string[]
  count: number
}
export interface UploadedDataMatrix {
  /** Index-aligned with assetTags; "" for a failed upload. */
  urls: string[]
  count: number
  assetTags: string[]
}
export interface UploadedAssetImages {
  results: { assetId: string; imageUrl?: string; success: boolean; error?: string }[]
  count: number
}
export interface DeletedAssetImages {
  deletedCount: number
  failedIds?: string[]
  assetImageIds: string[]
  orphanedCleaned: number
}
export interface DeletedDataMatrix {
  deletedCount: number
  failedTags?: string[]
  assetTags: string[]
}
export interface Exists {
  exists: boolean
}
export interface UpdateAssetMovementPayload {
  toLocationId?: string
  toUserId?: string
  translations?: { langCode: string; notes?: string }[]
}
export type UpdateMaintenanceSchedulePayload = Partial<Omit<MaintenanceSchedulePayload, 'assetId'>>
export interface UpdateNotificationPayload {
  isRead?: boolean
  priority?: NotificationPriority
  expiresAt?: string
  translations?: { langCode: string; title: string; message: string }[]
}