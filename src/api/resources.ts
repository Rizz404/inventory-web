import { request, type Query } from './client'
import type * as S from './statistics'
import type * as T from './types'

type Params<F> = T.ListParams & Partial<F>
const enc = encodeURIComponent

/** The CRUD + list surface every inventory-api resource exposes. */
function resource<Item, Create, Update, Filters, Stats, BulkKey extends string>(base: string, bulkKey: BulkKey) {
  return {
    list: (query: Params<Filters> = {}) => request<T.ApiOffset<Item>>(base, { query: query as Query }),
    cursor: (query: Params<Filters> = {}) => request<T.ApiCursor<Item>>(`${base}/cursor`, { query: query as Query }),
    count: (query: Partial<Filters> & { search?: string } = {}) =>
      request<T.ApiSuccess<number>>(`${base}/count`, { query: query as Query }),
    get: (id: string) => request<T.ApiSuccess<Item>>(`${base}/${enc(id)}`),
    exists: (id: string) => request<T.ApiSuccess<T.Exists>>(`${base}/check/${enc(id)}`),
    create: (body: Create | FormData) => request<T.ApiSuccess<Item>>(base, { method: 'POST', body }),
    bulkCreate: (items: Create[]) =>
      request<T.ApiSuccess<Record<BulkKey, Item[]>>>(`${base}/bulk`, { method: 'POST', body: { [bulkKey]: items } }),
    update: (id: string, body: Update | FormData) => request<T.ApiSuccess<Item>>(`${base}/${enc(id)}`, { method: 'PATCH', body }),
    remove: (id: string) => request<T.ApiSuccess<null>>(`${base}/${enc(id)}`, { method: 'DELETE' }),
    bulkDelete: (ids: string[]) =>
      request<T.ApiSuccess<T.BulkDeleteResult>>(`${base}/bulk-delete`, { method: 'POST', body: { ids } }),
    statistics: () => request<T.ApiSuccess<Stats>>(`${base}/statistics`),
    exportList: (body: T.ExportBody) => request<Response>(`${base}/export/list`, { method: 'POST', body, raw: true }),
  }
}

export const api = {
  auth: {
    login: (body: { email: string; password: string }) =>
      request<T.ApiSuccess<T.AuthResponse>>('/auth/login', { method: 'POST', body }),
    forgotPassword: (email: string) =>
      request<T.ApiSuccess<null>>('/auth/forgot-password', { method: 'POST', body: { email } }),
    verifyResetCode: (email: string, code: string) =>
      request<T.ApiSuccess<{ valid: boolean }>>('/auth/verify-reset-code', { method: 'POST', body: { email, code } }),
    resetPassword: (body: { email: string; code: string; newPassword: string }) =>
      request<T.ApiSuccess<null>>('/auth/reset-password', { method: 'POST', body }),
  },
  profile: {
    get: () => request<T.ApiSuccess<T.User>>('/users/profile'),
    update: (body: T.UpdateUserPayload | FormData) =>
      request<T.ApiSuccess<T.User>>('/users/profile', { method: 'PATCH', body }),
    changePassword: (body: T.ChangePasswordPayload) =>
      request<T.ApiSuccess<null>>('/users/profile/password', { method: 'PATCH', body }),
    statistics: () => request<T.ApiSuccess<S.PersonalStatistics>>('/users/profile/statistics'),
  },
  users: {
    ...resource<T.User, T.CreateUserPayload, T.UpdateUserPayload, T.UserFilters, S.UserStatistics, 'users'>('/users', 'users'),
    byName: (name: string) => request<T.ApiSuccess<T.User>>(`/users/name/${enc(name)}`),
    byEmail: (email: string) => request<T.ApiSuccess<T.User>>(`/users/email/${enc(email)}`),
    nameExists: (name: string) => request<T.ApiSuccess<T.Exists>>(`/users/check/name/${enc(name)}`),
    emailExists: (email: string) => request<T.ApiSuccess<T.Exists>>(`/users/check/email/${enc(email)}`),
    /** The backend still requires `oldPassword` but ignores it for admins (gap B4). */
    setPassword: (id: string, newPassword: string) =>
      request<T.ApiSuccess<null>>(`/users/${enc(id)}/password`, {
        method: 'PATCH',
        body: { oldPassword: 'admin-reset', newPassword },
      }),
  },
  categories: {
    ...resource<T.Category, T.CategoryPayload, Partial<T.CategoryPayload>, T.CategoryFilters, S.CategoryStatistics, 'categories'>(
      '/categories',
      'categories',
    ),
    byCode: (code: string) => request<T.ApiSuccess<T.Category>>(`/categories/code/${enc(code)}`),
    codeExists: (code: string) => request<T.ApiSuccess<T.Exists>>(`/categories/check/code/${enc(code)}`),
  },
  locations: {
    ...resource<T.Location, T.LocationPayload, Partial<T.LocationPayload>, object, S.LocationStatistics, 'locations'>(
      '/locations',
      'locations',
    ),
    byCode: (code: string) => request<T.ApiSuccess<T.Location>>(`/locations/code/${enc(code)}`),
    codeExists: (code: string) => request<T.ApiSuccess<T.Exists>>(`/locations/check/code/${enc(code)}`),
  },
  assets: {
    ...resource<T.Asset, T.AssetPayload, Partial<T.AssetPayload>, T.AssetFilters, S.AssetStatistics, 'assets'>('/assets', 'assets'),
    byTag: (tag: string) => request<T.ApiSuccess<T.Asset>>(`/assets/tag/${enc(tag)}`),
    tagExists: (tag: string) => request<T.ApiSuccess<T.Exists>>(`/assets/check/tag/${enc(tag)}`),
    serialExists: (serial: string) => request<T.ApiSuccess<T.Exists>>(`/assets/check/serial/${enc(serial)}`),
    generateTag: (categoryId: string) =>
      request<T.ApiSuccess<T.GeneratedTag>>('/assets/generate-tag', { method: 'POST', body: { categoryId } }),
    generateBulkTags: (categoryId: string, quantity: number) =>
      request<T.ApiSuccess<T.GeneratedTags>>('/assets/generate-bulk-tags', { method: 'POST', body: { categoryId, quantity } }),
    templateImages: (query: { limit?: number; cursor?: string } = {}) =>
      request<T.ApiCursor<T.TemplateImage>>('/assets/images', { query: query as Query }),
    uploadTemplateImages: (files: File[]) => {
      const fd = new FormData()
      files.forEach((f) => fd.append('templateImages', f))
      return request<T.ApiSuccess<T.UploadedTemplateImages>>('/assets/upload/template-images', { method: 'POST', body: fd })
    },
    /** One file per tag, index-aligned. Uploads only; the asset rows are not touched. */
    uploadDataMatrix: (items: { tag: string; file: Blob }[]) => {
      const fd = new FormData()
      for (const { tag, file } of items) {
        fd.append('dataMatrixImages', file, `${tag}.png`)
        fd.append('assetTags', tag)
      }
      return request<T.ApiSuccess<T.UploadedDataMatrix>>('/assets/upload/bulk-datamatrix', { method: 'POST', body: fd })
    },
    deleteDataMatrix: (assetTags: string[]) =>
      request<T.ApiSuccess<T.DeletedDataMatrix>>('/assets/delete/bulk-datamatrix', { method: 'POST', body: { assetTags } }),
    /** One file per asset id, index-aligned. */
    uploadImages: (items: { assetId: string; file: File }[]) => {
      const fd = new FormData()
      for (const { assetId, file } of items) {
        fd.append('assetImages', file)
        fd.append('assetIds', assetId)
      }
      return request<T.ApiSuccess<T.UploadedAssetImages>>('/assets/upload/bulk-images', { method: 'POST', body: fd })
    },
    deleteImages: (assetImageIds: string[]) =>
      request<T.ApiSuccess<T.DeletedAssetImages>>('/assets/delete/bulk-images', { method: 'POST', body: { assetImageIds } }),
    exportDataMatrix: (body: Omit<T.ExportBody, 'format'>) =>
      request<Response>('/assets/export/datamatrix', { method: 'POST', body, raw: true }),
  },
  scanLogs: {
    ...resource<T.ScanLog, T.ScanLogPayload, never, T.ScanLogFilters, S.ScanLogStatistics, 'scanLogs'>('/scan-logs', 'scanLogs'),
    /** No pagination metadata on by-parent lists (gap B9). */
    byAsset: (assetId: string, query: Params<T.ScanLogFilters> = {}) =>
      request<T.ApiSuccess<T.ScanLog[] | null>>(`/scan-logs/asset/${enc(assetId)}`, { query: query as Query }),
    byUser: (userId: string, query: Params<T.ScanLogFilters> = {}) =>
      request<T.ApiSuccess<T.ScanLog[] | null>>(`/scan-logs/user/${enc(userId)}`, { query: query as Query }),
  },
  movements: {
    ...resource<T.AssetMovement, T.AssetMovementPayload, T.UpdateAssetMovementPayload, T.MovementFilters, S.MovementStatistics, 'assetMovements'>(
      '/asset-movements',
      'assetMovements',
    ),
    byAsset: (assetId: string, query: Params<T.MovementFilters> = {}) =>
      request<T.ApiSuccess<T.AssetMovement[] | null>>(`/asset-movements/asset/${enc(assetId)}`, { query: query as Query }),
  },
  schedules: resource<
    T.MaintenanceSchedule,
    T.MaintenanceSchedulePayload,
    T.UpdateMaintenanceSchedulePayload,
    T.ScheduleFilters,
    S.ScheduleStatistics,
    'maintenanceSchedules'
  >('/maintenance/schedules', 'maintenanceSchedules'),
  records: resource<
    T.MaintenanceRecord,
    T.MaintenanceRecordPayload,
    Partial<T.MaintenanceRecordPayload>,
    T.RecordFilters,
    S.RecordStatistics,
    'maintenanceRecords'
  >('/maintenance/records', 'maintenanceRecords'),
  issues: resource<T.IssueReport, T.CreateIssueReportPayload, T.UpdateIssueReportPayload, T.IssueFilters, S.IssueStatistics, 'issueReports'>(
    '/issue-reports',
    'issueReports',
  ),
  notifications: {
    ...resource<T.Notification, T.NotificationPayload, T.UpdateNotificationPayload, T.NotificationFilters, S.NotificationStatistics, 'notifications'>(
      '/notifications',
      'notifications',
    ),
    markRead: (notificationIds: string[]) =>
      request<T.ApiSuccess<null>>('/notifications/mark-read', { method: 'PATCH', body: { notificationIds } }),
    markUnread: (notificationIds: string[]) =>
      request<T.ApiSuccess<null>>('/notifications/mark-unread', { method: 'PATCH', body: { notificationIds } }),
  },
}
