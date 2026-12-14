import { z } from 'zod'
import { ASSET_STATUSES, CONDITIONS, PRIORITIES, RESULTS, ROLES } from '@/api/enums'
import { ApiError } from '@/api/client'
import { api } from '@/api/resources'
import { LANGS } from '@/api/types'
import i18n from '@/i18n'
import { decimal, isRealDay, num, opt, parseBool, parseDay, PartialImportError, type ImportColumn, type Row } from './core'
import type { ImportSpec } from './ImportWizard'

const dayField = () => z.string().refine(isRealDay, { error: () => t('importSpecs.badDate') })
const t = (k: string) => i18n.t(k as never) as string

/**
 * One translated text column per language, e.g. `name.en-US` headed "Name (en-US)". No single
 * language column is required: the schema checks that at least one is filled, and the backend
 * translates the rest.
 */
function langColumns(key: string, label: string, example?: string): ImportColumn[] {
  return LANGS.map((l, i) => ({
    key: `${key}.${l}`,
    header: `${label} (${l})`,
    example: i === 0 ? example : undefined,
    aliases: i === 0 ? [label] : [],
  }))
}

/** Translation rows from per-language columns; languages with an empty `main` are left out. */
function translations(row: Row, fields: Record<string, string>, main: string) {
  return LANGS.flatMap((l) => {
    const entry: Record<string, string> = { langCode: l }
    for (const [payloadKey, columnKey] of Object.entries(fields)) {
      const v = row[`${columnKey}.${l}`]?.trim()
      if (v) entry[payloadKey] = v
    }
    return entry[main] ? [entry] : []
  })
}

/** Translation rows with the backend's length limits (title 200, names 100, free text 5000). */
const translationList = (main: string, max: number, others: Record<string, number> = {}) =>
  z
    .array(
      z.object({
        langCode: z.string().max(5),
        [main]: z.string().max(max),
        ...Object.fromEntries(Object.entries(others).map(([k, m]) => [k, z.string().max(m).optional()])),
      }),
    )
    .min(1, { error: () => t('importer.needName') })

/** Code -> id lookups loaded once before validation, paging through every row (100 per request). */
async function codes<T extends { id: string }>(load: (offset: number) => Promise<{ data: T[] | null }>, key: (x: T) => string) {
  const out: Record<string, string> = {}
  for (let offset = 0; offset < 10_000; offset += 100) {
    const rows = (await load(offset)).data ?? []
    for (const x of rows) out[key(x).toUpperCase()] = x.id
    if (rows.length < 100) break
  }
  return out
}

// ----- Locations -----------------------------------------------------------------------------

const locationSchema = z.object({
  locationCode: z.string().min(1).max(20),
  building: z.string().max(100).optional(),
  floor: z.string().max(20).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  translations: translationList('locationName', 100),
})

export const locationImport = (): ImportSpec<z.infer<typeof locationSchema>> => ({
  resource: 'locations',
  title: t('importSpecs.locations'),
  columns: [
    { key: 'code', header: 'Code', required: true, example: 'WH-A-01', aliases: ['locationCode', 'kode'] },
    ...langColumns('name', 'Name', 'Warehouse A, rack 1'),
    { key: 'building', header: 'Building', example: 'Warehouse A' },
    { key: 'floor', header: 'Floor', example: '1' },
    { key: 'latitude', header: 'Latitude', example: '-6.2088' },
    { key: 'longitude', header: 'Longitude', example: '106.8456' },
  ],
  notes: [t('importSpecs.noteOneLanguage'), t('importSpecs.noteUniqueCode')],
  unique: 'code',
  build: (r) => ({
    locationCode: r.code,
    building: opt(r.building),
    floor: opt(r.floor),
    latitude: decimal(r.latitude),
    longitude: decimal(r.longitude),
    translations: translations(r, { locationName: 'name' }, 'locationName'),
  }),
  schema: locationSchema,
  // The schema guarantees each translation carries langCode and the name field.
  send: (items) => api.locations.bulkCreate(items as unknown as Parameters<typeof api.locations.bulkCreate>[0]),
})

// ----- Categories ----------------------------------------------------------------------------

const categorySchema = z.object({
  categoryCode: z.string().min(1).max(20),
  parentId: z.string().optional(),
  translations: translationList('categoryName', 100, { description: 2000 }),
})

export const categoryImport = (): ImportSpec<z.infer<typeof categorySchema>> => ({
  resource: 'categories',
  title: t('importSpecs.categories'),
  columns: [
    { key: 'code', header: 'Code', required: true, example: 'LAP', aliases: ['categoryCode', 'kode'] },
    ...langColumns('name', 'Name', 'Laptops'),
    ...langColumns('description', 'Description', 'Portable computers'),
    { key: 'parent', header: 'Parent code', example: 'IT', aliases: ['parentCode'] },
  ],
  notes: [t('importSpecs.noteOneLanguage'), t('importSpecs.noteUniqueCode'), t('importSpecs.noteParent')],
  unique: 'code',
  loadContext: () => codes((offset) => api.categories.list({ limit: 100, offset }), (c) => c.categoryCode),
  build: (r, ctx) => ({
    categoryCode: r.code,
    parentId: r.parent ? (ctx[r.parent.toUpperCase()] ?? `?${r.parent}`) : undefined,
    translations: translations(r, { categoryName: 'name', description: 'description' }, 'categoryName'),
  }),
  schema: categorySchema.refine((v) => !v.parentId?.startsWith('?'), { path: ['parentId'], error: () => t('importSpecs.unknownParent') }),
  send: (items) => api.categories.bulkCreate(items as unknown as Parameters<typeof api.categories.bulkCreate>[0]),
})

// ----- Users ---------------------------------------------------------------------------------

const userSchema = z.object({
  name: z.string().min(3).max(50),
  email: z.email().max(255),
  password: z.string().min(8).max(72),
  fullName: z.string().min(3).max(100),
  role: z.enum(ROLES),
  employeeId: z.string().max(20).optional(),
  preferredLang: z.enum(LANGS).optional(),
  isActive: z.boolean().optional(),
  phoneNumber: z.string().max(20).optional(),
})

export const userImport = (): ImportSpec<z.infer<typeof userSchema>> => ({
  resource: 'users',
  title: t('importSpecs.users'),
  columns: [
    { key: 'name', header: 'Username', required: true, example: 'sari.w', aliases: ['name'] },
    { key: 'fullName', header: 'Full name', required: true, example: 'Sari Wulandari' },
    { key: 'email', header: 'Email', required: true, example: 'sari@example.com' },
    { key: 'password', header: 'Initial password', required: true, example: 'change-me-123', aliases: ['password'] },
    { key: 'role', header: 'Role', required: true, example: 'Employee' },
    { key: 'employeeId', header: 'Employee ID', example: 'EMP-0042' },
    { key: 'preferredLang', header: 'Language', example: 'id-ID' },
    { key: 'isActive', header: 'Active', example: 'yes' },
    { key: 'phoneNumber', header: 'Phone', example: '+62811000111' },
  ],
  notes: [t('importSpecs.noteRoles'), t('importSpecs.noteLanguages'), t('importSpecs.notePassword')],
  unique: ['email', 'name'],
  build: (r) => ({
    name: r.name,
    fullName: r.fullName,
    email: r.email,
    password: r.password,
    role: ROLES.find((x) => x.toLowerCase() === r.role.toLowerCase()) ?? r.role,
    employeeId: opt(r.employeeId),
    preferredLang: opt(r.preferredLang),
    isActive: r.isActive ? parseBool(r.isActive) : undefined,
    phoneNumber: opt(r.phoneNumber),
  }),
  schema: userSchema,
  send: (items) => api.users.bulkCreate(items),
})

// ----- Assets --------------------------------------------------------------------------------

const assetSchema = z
  .object({
    assetTag: z.string().min(1).max(50),
    assetName: z.string().min(1).max(200),
    categoryId: z.string().min(1),
    brand: z.string().max(100).optional(),
    model: z.string().max(100).optional(),
    serialNumber: z.string().max(100).optional(),
    purchaseDate: dayField().optional(),
    purchasePrice: z.number().positive().optional(),
    vendorName: z.string().max(150).optional(),
    warrantyEnd: dayField().optional(),
    status: z.enum(ASSET_STATUSES).optional(),
    condition: z.enum(CONDITIONS).optional(),
    locationId: z.string().optional(),
  })
  .refine((v) => !v.categoryId.startsWith('?'), { path: ['categoryId'], error: () => t('importSpecs.unknownCategory') })
  .refine((v) => !v.locationId?.startsWith('?'), { path: ['locationId'], error: () => t('importSpecs.unknownLocation') })

export const assetImport = (): ImportSpec<z.infer<typeof assetSchema>> => ({
  resource: 'assets',
  title: t('importSpecs.assets'),
  columns: [
    { key: 'tag', header: 'Asset tag', required: true, example: 'LAP-00042', aliases: ['assetTag', 'tag'] },
    { key: 'name', header: 'Asset name', required: true, example: 'ThinkPad T14', aliases: ['assetName', 'name'] },
    { key: 'category', header: 'Category code', required: true, example: 'LAP', aliases: ['categoryCode', 'category'] },
    { key: 'location', header: 'Location code', example: 'WH-A-01', aliases: ['locationCode', 'location'] },
    { key: 'brand', header: 'Brand', example: 'Lenovo' },
    { key: 'model', header: 'Model', example: 'T14 Gen 4' },
    { key: 'serial', header: 'Serial number', example: 'PF4XK9', aliases: ['serialNumber', 'serial'] },
    { key: 'purchaseDate', header: 'Purchase date', example: '2026-01-15' },
    { key: 'purchasePrice', header: 'Purchase price', example: '18500000' },
    { key: 'vendor', header: 'Vendor', example: 'PT Sumber Jaya', aliases: ['vendorName'] },
    { key: 'warrantyEnd', header: 'Warranty end', example: '2029-01-15' },
    { key: 'status', header: 'Status', example: 'Active' },
    { key: 'condition', header: 'Condition', example: 'Good' },
  ],
  notes: [t('importSpecs.noteCodes'), t('importSpecs.noteDates'), t('importSpecs.noteAssetEnums'), t('importSpecs.noteNoLabel')],
  unique: ['tag', 'serial'],
  loadContext: async () => {
    const [cats, locs] = await Promise.all([
      codes((offset) => api.categories.list({ limit: 100, offset }), (c) => c.categoryCode),
      codes((offset) => api.locations.list({ limit: 100, offset }), (l) => l.locationCode),
    ])
    return { ...Object.fromEntries(Object.entries(cats).map(([k, v]) => [`C:${k}`, v])), ...Object.fromEntries(Object.entries(locs).map(([k, v]) => [`L:${k}`, v])) }
  },
  build: (r, ctx) => ({
    assetTag: r.tag.toUpperCase(),
    assetName: r.name,
    categoryId: ctx[`C:${r.category.toUpperCase()}`] ?? `?${r.category}`,
    locationId: r.location ? (ctx[`L:${r.location.toUpperCase()}`] ?? `?${r.location}`) : undefined,
    brand: opt(r.brand),
    model: opt(r.model),
    serialNumber: opt(r.serial),
    purchaseDate: parseDay(r.purchaseDate),
    purchasePrice: num(r.purchasePrice),
    vendorName: opt(r.vendor),
    warrantyEnd: parseDay(r.warrantyEnd),
    status: ASSET_STATUSES.find((x) => x.toLowerCase() === r.status.toLowerCase()) ?? opt(r.status),
    condition: CONDITIONS.find((x) => x.toLowerCase() === r.condition.toLowerCase()) ?? opt(r.condition),
  }),
  schema: assetSchema,
  send: (items) => api.assets.bulkCreate(items),
})

// ----- Maintenance records -------------------------------------------------------------------

const recordSchema = z
  .object({
    assetId: z.string().min(1),
    maintenanceDate: dayField(),
    completionDate: dayField().optional(),
    durationMinutes: z.number().int().positive().optional(),
    performedByVendor: z.string().max(150).optional(),
    result: z.enum(RESULTS),
    actualCost: z.number().positive().optional(),
    translations: translationList('title', 200, { notes: 5000 }),
  })
  .refine((v) => !v.assetId.startsWith('?'), { path: ['assetId'], error: () => t('importSpecs.unknownAsset') })

/** Asset tag -> id via `GET /assets/tag/:tag`, cached per import run. */
async function assetIds(rows: string[]) {
  const out: Record<string, string> = {}
  const tags = [...new Set(rows.map((r) => r.toUpperCase()).filter(Boolean))]
  // Five lookups at a time; only "not found" counts as an unknown tag, other errors stop the import.
  for (let i = 0; i < tags.length; i += 5) {
    await Promise.all(
      tags.slice(i, i + 5).map(async (tag) => {
        try {
          out[`A:${tag}`] = (await api.assets.byTag(tag)).data.id
        } catch (e) {
          if (!(e instanceof ApiError && e.status === 404)) throw e
        }
      }),
    )
  }
  return out
}

export const recordImport = (): ImportSpec<z.infer<typeof recordSchema>> => ({
  resource: 'records',
  title: t('importSpecs.records'),
  columns: [
    { key: 'tag', header: 'Asset tag', required: true, example: 'LAP-00042', aliases: ['assetTag'] },
    { key: 'date', header: 'Maintenance date', required: true, example: '2026-12-01', aliases: ['maintenanceDate'] },
    ...langColumns('title', 'Title', 'Fan cleaning'),
    ...langColumns('notes', 'Notes', 'Replaced thermal paste'),
    { key: 'result', header: 'Result', required: true, example: 'Success' },
    { key: 'completed', header: 'Completed on', example: '2026-12-01', aliases: ['completionDate'] },
    { key: 'duration', header: 'Duration (minutes)', example: '45', aliases: ['durationMinutes'] },
    { key: 'vendor', header: 'Vendor', example: 'PT Servis Cepat', aliases: ['performedByVendor'] },
    { key: 'cost', header: 'Cost', example: '250000', aliases: ['actualCost'] },
  ],
  notes: [t('importSpecs.noteRecordPerformer'), t('importSpecs.noteDates'), t('importSpecs.noteResults')],
  loadContext: (rows) => assetIds(rows.map((r) => r.tag)),
  build: (r, ctx) => ({
    assetId: ctx[`A:${r.tag.toUpperCase()}`] ?? `?${r.tag}`,
    maintenanceDate: parseDay(r.date),
    completionDate: parseDay(r.completed),
    durationMinutes: num(r.duration),
    performedByVendor: opt(r.vendor),
    result: RESULTS.find((x) => x.toLowerCase() === r.result.toLowerCase()) ?? r.result,
    actualCost: num(r.cost),
    translations: translations(r, { title: 'title', notes: 'notes' }, 'title'),
  }),
  schema: recordSchema,
  send: (items) => api.records.bulkCreate(items as unknown as Parameters<typeof api.records.bulkCreate>[0]),
})

// ----- Issue reports -------------------------------------------------------------------------

const issueSchema = z
  .object({
    assetId: z.string().min(1),
    issueType: z.string().min(1).max(50),
    priority: z.enum(PRIORITIES),
    translations: translationList('title', 200, { description: 5000 }),
  })
  .refine((v) => !v.assetId.startsWith('?'), { path: ['assetId'], error: () => t('importSpecs.unknownAsset') })

export const issueImport = (): ImportSpec<z.infer<typeof issueSchema>> => ({
  resource: 'issues',
  title: t('importSpecs.issues'),
  columns: [
    { key: 'tag', header: 'Asset tag', required: true, example: 'LAP-00042', aliases: ['assetTag'] },
    { key: 'type', header: 'Issue type', required: true, example: 'Hardware', aliases: ['issueType'] },
    { key: 'priority', header: 'Priority', required: true, example: 'Medium' },
    ...langColumns('title', 'Title', 'Battery drains quickly'),
    ...langColumns('description', 'Description', 'Lasts under one hour'),
  ],
  notes: [t('importSpecs.noteIssueAsset'), t('importSpecs.notePriorities')],
  loadContext: (rows) => assetIds(rows.map((r) => r.tag)),
  build: (r, ctx) => ({
    assetId: ctx[`A:${r.tag.toUpperCase()}`] ?? `?${r.tag}`,
    issueType: r.type,
    priority: PRIORITIES.find((x) => x.toLowerCase() === r.priority.toLowerCase()) ?? r.priority,
    translations: translations(r, { title: 'title', description: 'description' }, 'title'),
  }),
  schema: issueSchema,
  // The backend rejects two reports for the same asset in one batch, so issues are sent one by one.
  send: async (items) => {
    for (let i = 0; i < items.length; i++) {
      try {
        await api.issues.create(items[i] as unknown as Parameters<typeof api.issues.create>[0])
      } catch (e) {
        throw new PartialImportError(i, e)
      }
    }
  },
})
