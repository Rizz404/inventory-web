// Statistics response shapes from inventory-api `domain/*StatisticsResponse` (Decimal2 marshals as a number).
import type { MaintenanceType, ScanMethod, ScanResult, UserRole } from './types'

export interface Trend {
  date: string
  count: number
}

export interface AssetStatistics {
  total: { count: number }
  byStatus: { active: number; maintenance: number; disposed: number; lost: number }
  byCondition: { good: number; fair: number; poor: number; damaged: number }
  byCategory: { categoryId: string; categoryName: string; categoryCode: string; assetCount: number; percentage: number }[]
  byLocation: { locationId: string; locationName: string; locationCode: string; assetCount: number; percentage: number }[]
  byAssignment: { assigned: number; unassigned: number }
  valueStatistics: {
    totalValue: number | null
    averageValue: number | null
    minValue: number | null
    maxValue: number | null
    assetsWithValue: number
    assetsWithoutValue: number
  }
  warrantyStatistics: { activeWarranties: number; expiredWarranties: number; noWarrantyInfo: number }
  creationTrends: Trend[] | null
  summary: {
    totalAssets: number
    activeAssetsPercentage: number
    assignedAssetsPercentage: number
    assetsWithDataMatrix: number
    dataMatrixPercentage: number
    assetsWithWarranty: number
    warrantyPercentage: number
    totalCategories: number
    totalLocations: number
    averageAssetsPerDay: number
    latestCreationDate: string
    earliestCreationDate: string
    mostExpensiveAssetValue: number | null
    leastExpensiveAssetValue: number | null
  }
}

export interface UserStatistics {
  total: { count: number }
  byStatus: { active: number; inactive: number }
  byRole: { admin: number; staff: number; employee: number }
  registrationTrends: Trend[] | null
  summary: {
    totalUsers: number
    activeUsersPercentage: number
    averageUsersPerDay: number
    latestRegistrationDate: string
    earliestRegistrationDate: string
  }
}

export interface PersonalStatistics {
  userId: string
  userName: string
  role: UserRole
  assets: {
    total: { count: number; totalValue: number }
    byCondition: { good: number; fair: number; poor: number; damaged: number }
    items:
      | { assetId: string; assetTag: string; name: string; category: string; condition: string; value: number; assignedDate: string }[]
      | null
  }
  issueReports: {
    total: { count: number }
    byStatus: { open: number; inProgress: number; resolved: number; closed: number }
    byPriority: { high: number; medium: number; low: number }
    recentIssues:
      | {
          issueId: string
          assetId: string | null
          assetTag: string | null
          title: string
          priority: string
          status: string
          reportedDate: string
        }[]
      | null
    summary: { openIssuesCount: number; resolvedIssuesCount: number; averageResolutionDays: number }
  }
  summary: { accountCreatedDate: string; accountAge: string; lastLogin: string | null; hasActiveIssues: boolean; healthScore: number }
}

export interface CategoryStatistics {
  total: { count: number }
  byHierarchy: { topLevel: number; withChildren: number; withParent: number }
  creationTrends: Trend[] | null
  summary: { totalCategories: number; maxDepthLevel: number; averageCategoriesPerDay: number; categoriesWithChildrenCount: number }
}

export interface LocationStatistics {
  total: { count: number }
  byBuilding: { building: string; count: number }[] | null
  byFloor: { floor: string; count: number }[] | null
  geographic: { withCoordinates: number; withoutCoordinates: number; averageLatitude: number | null; averageLongitude: number | null }
  creationTrends: Trend[] | null
  summary: { totalLocations: number; totalBuildings: number; totalFloors: number; coordinatesPercentage: number; averageLocationsPerDay: number }
}

export interface ScanLogStatistics {
  total: { count: number }
  byMethod: { method: ScanMethod; count: number }[] | null
  byResult: { result: ScanResult; count: number }[] | null
  geographic: { withCoordinates: number; withoutCoordinates: number }
  scanTrends: Trend[] | null
  topScanners: { userId: string; count: number }[] | null
  summary: { totalScans: number; successRate: number; scansWithCoordinates: number; coordinatesPercentage: number; averageScansPerDay: number }
}

export interface MovementStatistics {
  total: { count: number }
  byAsset: { assetId: string; assetTag: string; assetName: string; movementCount: number }[] | null
  byLocation: { locationId: string; locationCode: string; locationName: string; incomingCount: number; outgoingCount: number; netMovement: number }[] | null
  byUser: { userId: string; userName: string; movementCount: number }[] | null
  byMovementType: { locationToLocation: number; locationToUser: number; userToLocation: number; userToUser: number; newAsset: number }
  recentMovements:
    | {
        id: string
        assetTag: string
        assetName: string
        fromLocation: string | null
        toLocation: string | null
        fromUser: string | null
        toUser: string | null
        movedBy: string
        movementDate: string
        movementType: string
      }[]
    | null
  movementTrends: Trend[] | null
  summary: {
    totalMovements: number
    movementsToday: number
    movementsThisWeek: number
    movementsThisMonth: number
    mostActiveAsset: string
    mostActiveLocation: string
    mostActiveUser: string
    averageMovementsPerDay: number
  }
}

interface ScheduleDue {
  id: string
  assetId: string
  assetName: string
  assetTag: string
  maintenanceType: MaintenanceType
  nextScheduledDate: string
  title: string
  description?: string | null
}

export interface ScheduleStatistics {
  total: { count: number }
  byType: { preventive: number; corrective: number; inspection: number; calibration: number }
  byStatus: { active: number; paused: number; stopped: number; completed: number }
  byAsset: { assetId: string; assetName: string; assetTag: string; scheduleCount: number; nextMaintenance: string }[] | null
  byCreator: { userId: string; userName: string; userEmail: string; count: number }[] | null
  upcomingSchedule: (ScheduleDue & { daysUntilDue: number })[] | null
  overdueSchedule: (ScheduleDue & { daysOverdue: number })[] | null
  frequencyTrends: { frequencyMonths: number; count: number }[] | null
  summary: {
    totalSchedules: number
    upcomingMaintenanceCount: number
    overdueMaintenanceCount: number
    assetsWithScheduledMaintenance: number
    assetsWithoutScheduledMaintenance: number
    averageScheduleFrequency: number
  }
}

export interface RecordStatistics {
  total: { count: number }
  byPerformer: { userId: string; userName: string; userEmail: string; count: number; totalCost: number; averageCost: number }[] | null
  byVendor: { vendorName: string; count: number; totalCost: number; averageCost: number }[] | null
  byAsset: { assetId: string; assetName: string; assetTag: string; recordCount: number; lastMaintenance: string; totalCost: number; averageCost: number }[] | null
  costStatistics: {
    totalCost: number | null
    averageCost: number | null
    minCost: number | null
    maxCost: number | null
    recordsWithCost: number
    recordsWithoutCost: number
  }
  completionTrend: Trend[] | null
  monthlyTrends: { month: string; recordCount: number; totalCost: number }[] | null
  summary: { totalRecords: number; totalUniqueVendors: number; totalUniquePerformers: number; averageRecordsPerDay: number; assetsWithMaintenance: number }
}

export interface IssueStatistics {
  total: { count: number }
  byPriority: { low: number; medium: number; high: number; critical: number }
  byStatus: { open: number; inProgress: number; resolved: number; closed: number }
  byType: { types: Record<string, number> | null }
  creationTrends: Trend[] | null
  summary: {
    totalReports: number
    openPercentage: number
    resolvedPercentage: number
    averageResolutionTimeInDays: number
    mostCommonPriority: string
    mostCommonType: string
    criticalUnresolvedCount: number
    averageReportsPerDay: number
  }
}

export interface NotificationStatistics {
  total: { count: number }
  byType: { maintenance: number; warranty: number; issue: number; movement: number; statusChange: number; locationChange: number; categoryChange: number }
  byStatus: { read: number; unread: number }
  creationTrends: Trend[] | null
  summary: { totalNotifications: number; readPercentage: number; unreadPercentage: number; mostCommonType: string; averageNotificationsPerDay: number }
}
