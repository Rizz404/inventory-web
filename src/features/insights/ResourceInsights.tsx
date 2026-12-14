import {
  AssetInsights,
  CategoryInsights,
  IssueInsights,
  LocationInsights,
  MaintenanceInsights,
  MovementInsights,
  NotificationInsights,
  ScanInsights,
  UserInsights,
} from './panels'

/** Default export so the insights route can lazy-load charts as one chunk. */
export default function ResourceInsights({ resource }: { resource: string }) {
  switch (resource) {
    case 'assets':
      return <AssetInsights />
    case 'users':
      return <UserInsights />
    case 'categories':
      return <CategoryInsights />
    case 'locations':
      return <LocationInsights />
    case 'scan-logs':
      return <ScanInsights />
    case 'movements':
      return <MovementInsights />
    case 'issues':
      return <IssueInsights />
    case 'maintenance':
      return <MaintenanceInsights />
    case 'notifications':
      return <NotificationInsights />
    default:
      return null
  }
}
