// sortBy whitelists from inventory-api `internal/postgresql/mapper/*` (unknown values are silently ignored).

export const SORT = {
  assets: ['assetTag', 'assetName', 'brand', 'model', 'serialNumber', 'purchaseDate', 'purchasePrice', 'vendorName', 'warrantyEnd', 'status', 'condition', 'createdAt', 'updatedAt'],
  users: ['name', 'fullName', 'email', 'role', 'employeeId', 'isActive', 'createdAt', 'updatedAt'],
  categories: ['categoryCode', 'categoryName', 'createdAt', 'updatedAt'],
  locations: ['locationCode', 'locationName', 'building', 'floor', 'createdAt', 'updatedAt'],
  scanLogs: ['scannedValue', 'scanMethod', 'scanTimestamp', 'scanResult'],
  movements: ['movementDate', 'createdAt', 'updatedAt'],
  schedules: ['nextScheduledDate', 'maintenanceType', 'state', 'createdAt', 'updatedAt'],
  records: ['maintenanceDate', 'actualCost', 'createdAt', 'updatedAt'],
  issues: ['reportedDate', 'priority', 'status'],
  notifications: ['type', 'priority', 'title', 'message', 'isRead', 'createdAt'],
} as const satisfies Record<string, readonly string[]>
