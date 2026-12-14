import { z } from 'zod'
import { ASSET_STATUSES, CONDITIONS } from '@/api/enums'
import { optionalDate, optionalPositive, optionalText } from '@/lib/schema'

export const assetSchema = z
  .object({
    assetTag: z.string().trim().min(1).max(50),
    assetName: z.string().trim().min(1).max(200),
    categoryId: z.string().min(1),
    brand: optionalText(100),
    model: optionalText(100),
    serialNumber: optionalText(100),
    purchaseDate: optionalDate,
    purchasePrice: optionalPositive,
    vendorName: optionalText(150),
    warrantyEnd: optionalDate,
    status: z.enum(ASSET_STATUSES),
    condition: z.enum(CONDITIONS),
    locationId: z.string().optional(),
    assignedTo: z.string().optional(),
  })
  .refine((v) => !v.purchaseDate || !v.warrantyEnd || v.warrantyEnd >= v.purchaseDate, { path: ['warrantyEnd'], message: 'order' })

export type AssetInput = z.input<typeof assetSchema>
export type AssetOutput = z.output<typeof assetSchema>

/** Go field names for asset validation errors (gap B12). */
export const ASSET_FIELD_MAP = { AssignedTo: 'assignedTo', CategoryID: 'categoryId', LocationID: 'locationId' }
