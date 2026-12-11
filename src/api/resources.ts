import { request } from './client'
import type * as T from './types'

type Query = Record<string, string | number | boolean | undefined>

/** The CRUD + list surface every inventory-api resource exposes. */
function resource<Item, Create, Update = Partial<Create>>(base: string) {
  return {
    list: (query: T.ListParams & Query = {}) => request<T.ApiOffset<Item>>(base, { query }),
    get: (id: string) => request<T.ApiSuccess<Item>>(`${base}/${id}`),
    create: (body: Create) => request<T.ApiSuccess<Item>>(base, { method: 'POST', body }),
    update: (id: string, body: Update) =>
      request<T.ApiSuccess<Item>>(`${base}/${id}`, { method: 'PATCH', body }),
    remove: (id: string) => request<T.ApiSuccess<null>>(`${base}/${id}`, { method: 'DELETE' }),
    bulkDelete: (ids: string[]) =>
      request<T.ApiSuccess<T.BulkDeleteResult>>(`${base}/bulk-delete`, { method: 'POST', body: { ids } }),
    count: (query: Query = {}) => request<T.ApiSuccess<number>>(`${base}/count`, { query }),
    // Statistics shapes differ per resource; typed at the call site.
    statistics: <S>() => request<T.ApiSuccess<S>>(`${base}/statistics`),
    exportList: (body: { format: T.ExportFormat; searchQuery?: string; filters?: object }) =>
      request<Response>(`${base}/export/list`, { method: 'POST', body, raw: true }),
  }
}

export const api = {
  auth: {
    login: (body: { email: string; password: string }) =>
      request<T.ApiSuccess<T.AuthResponse>>('/auth/login', { method: 'POST', body }),
    forgotPassword: (email: string) =>
      request<T.ApiSuccess<null>>('/auth/forgot-password', { method: 'POST', body: { email } }),
    verifyResetCode: (email: string, code: string) =>
      request<T.ApiSuccess<{ valid: boolean }>>('/auth/verify-reset-code', {
        method: 'POST',
        body: { email, code },
      }),
    resetPassword: (body: { email: string; code: string; newPassword: string }) =>
      request<T.ApiSuccess<null>>('/auth/reset-password', { method: 'POST', body }),
  },
  profile: {
    get: () => request<T.ApiSuccess<T.User>>('/users/profile'),
    update: (body: T.UpdateUserPayload) =>
      request<T.ApiSuccess<T.User>>('/users/profile', { method: 'PATCH', body }),
    changePassword: (body: T.ChangePasswordPayload) =>
      request<T.ApiSuccess<null>>('/users/profile/password', { method: 'PATCH', body }),
    statistics: <S>() => request<T.ApiSuccess<S>>('/users/profile/statistics'),
  },
  users: resource<T.User, T.CreateUserPayload, T.UpdateUserPayload>('/users'),
  categories: resource<T.Category, T.CategoryPayload>('/categories'),
  locations: resource<T.Location, T.LocationPayload>('/locations'),
  assets: {
    ...resource<T.Asset, T.AssetPayload>('/assets'),
    byTag: (tag: string) => request<T.ApiSuccess<T.Asset>>(`/assets/tag/${encodeURIComponent(tag)}`),
    generateTag: (categoryId: string) =>
      request<T.ApiSuccess<{ categoryCode: string; lastAssetTag: string; suggestedTag: string }>>('/assets/generate-tag', {
        method: 'POST',
        body: { categoryId },
      }),
  },
  scanLogs: {
    ...resource<T.ScanLog, T.ScanLogPayload>('/scan-logs'),
    byAsset: (assetId: string, query: Query = {}) =>
      request<T.ApiSuccess<T.ScanLog[]>>(`/scan-logs/asset/${assetId}`, { query }),
  },
  movements: {
    ...resource<T.AssetMovement, T.AssetMovementPayload>('/asset-movements'),
    byAsset: (assetId: string, query: Query = {}) =>
      request<T.ApiSuccess<T.AssetMovement[]>>(`/asset-movements/asset/${assetId}`, { query }),
  },
  schedules: resource<T.MaintenanceSchedule, T.MaintenanceSchedulePayload>('/maintenance/schedules'),
  records: resource<T.MaintenanceRecord, T.MaintenanceRecordPayload>('/maintenance/records'),
  issues: resource<T.IssueReport, T.CreateIssueReportPayload, T.UpdateIssueReportPayload>(
    '/issue-reports',
  ),
  notifications: {
    ...resource<T.Notification, T.NotificationPayload>('/notifications'),
    markRead: (notificationIds: string[]) =>
      request<T.ApiSuccess<null>>('/notifications/mark-read', { method: 'PATCH', body: { notificationIds } }),
    markUnread: (notificationIds: string[]) =>
      request<T.ApiSuccess<null>>('/notifications/mark-unread', {
        method: 'PATCH',
        body: { notificationIds },
      }),
  },
}
