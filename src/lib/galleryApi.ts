import type { GalleryItem } from '../types'
import { formatUploadError } from './storage'
import { supabase } from './supabase'

/** Prefer `public.gallery`; fall back to legacy `gallery_items`. */
export const GALLERY_TABLES = ['gallery', 'gallery_items'] as const
export type GalleryTableName = (typeof GALLERY_TABLES)[number]

let resolvedTable: GalleryTableName | null = null

function isMissingRelation(message: string): boolean {
  return /could not find the table|relation .* does not exist|PGRST205|404/i.test(message)
}

function normalizeRow(row: Record<string, unknown>): GalleryItem {
  const title =
    (typeof row.title === 'string' && row.title) ||
    (typeof row.title_en === 'string' && row.title_en) ||
    (typeof row.title_ar === 'string' && row.title_ar) ||
    null
  const category =
    (typeof row.category === 'string' && row.category) ||
    (typeof row.category_en === 'string' && row.category_en) ||
    (typeof row.category_ar === 'string' && row.category_ar) ||
    null

  return {
    id: String(row.id ?? ''),
    title,
    title_ar: (row.title_ar as string | null | undefined) ?? title,
    title_en: (row.title_en as string | null | undefined) ?? title,
    category_ar: (row.category_ar as string | null | undefined) ?? category,
    category_en: (row.category_en as string | null | undefined) ?? category,
    category: typeof row.category === 'string' ? row.category : category,
    image_url: (row.image_url as string | null | undefined) ?? null,
    sort_order:
      typeof row.sort_order === 'number'
        ? row.sort_order
        : row.sort_order != null
          ? Number(row.sort_order)
          : null,
    created_at: String(row.created_at ?? new Date().toISOString()),
  }
}

function sortGallery(rows: GalleryItem[]): GalleryItem[] {
  return [...rows].sort((a, b) => {
    const ao = a.sort_order ?? Number.MAX_SAFE_INTEGER
    const bo = b.sort_order ?? Number.MAX_SAFE_INTEGER
    if (ao !== bo) return ao - bo
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  })
}

async function queryTable(
  table: GalleryTableName,
  orderBy: 'sort_order' | 'created_at',
): Promise<{ rows: GalleryItem[]; error: string | null; missing: boolean }> {
  let query = supabase.from(table).select('*')
  query =
    orderBy === 'sort_order'
      ? query.order('sort_order', { ascending: true })
      : query.order('created_at', { ascending: false })

  const { data, error } = await query
  if (error) {
    return {
      rows: [],
      error: error.message,
      missing: isMissingRelation(error.message),
    }
  }
  return {
    rows: sortGallery(((data as Record<string, unknown>[]) ?? []).map(normalizeRow)),
    error: null,
    missing: false,
  }
}

export async function resolveGalleryTable(): Promise<GalleryTableName> {
  if (resolvedTable) return resolvedTable

  for (const table of GALLERY_TABLES) {
    const probe = await supabase.from(table).select('id').limit(1)
    if (!probe.error) {
      resolvedTable = table
      return table
    }
    if (!isMissingRelation(probe.error.message)) {
      resolvedTable = table
      return table
    }
  }

  resolvedTable = 'gallery'
  return 'gallery'
}

export async function fetchGalleryItems(): Promise<GalleryItem[]> {
  const preferred = await resolveGalleryTable()
  const tables: GalleryTableName[] = [
    preferred,
    ...GALLERY_TABLES.filter((name) => name !== preferred),
  ]

  const errors: string[] = []
  for (const table of tables) {
    let result = await queryTable(table, 'created_at')
    if (result.error && !/sort_order/i.test(result.error)) {
      // try sort_order if created_at failed oddly
      result = await queryTable(table, 'sort_order')
    }
    if (!result.error) {
      resolvedTable = table
      return result.rows
    }
    errors.push(`${table}: ${result.error}`)
  }

  throw new Error(
    formatUploadError(
      'database',
      `Could not load gallery (${errors.join(' | ')}). Ensure public.gallery exists.`,
    ),
  )
}

export async function countGalleryItems(): Promise<number> {
  const table = await resolveGalleryTable()
  const { count, error } = await supabase.from(table).select('id', { count: 'exact', head: true })
  if (error) {
    if (isMissingRelation(error.message) && table !== 'gallery_items') {
      const fallback = await supabase
        .from('gallery_items')
        .select('id', { count: 'exact', head: true })
      if (!fallback.error) {
        resolvedTable = 'gallery_items'
        return fallback.count ?? 0
      }
    }
    throw new Error(formatUploadError('database', error.message))
  }
  return count ?? 0
}

async function insertIntoTable(
  table: GalleryTableName,
  publicUrl: string,
  title: string,
  category: string,
): Promise<{ row: GalleryItem | null; error: string | null; missing: boolean }> {
  const attempts: Array<Record<string, unknown>> = [
    { image_url: publicUrl, category, title },
    { image_url: publicUrl, category },
    { image_url: publicUrl, title },
    { image_url: publicUrl },
    { image_url: publicUrl, category, title_en: title, title_ar: title },
  ]

  let lastError = 'Unknown database error'
  for (const payload of attempts) {
    const { data, error } = await supabase.from(table).insert(payload).select('*').single()
    if (!error && data) {
      return { row: normalizeRow(data as Record<string, unknown>), error: null, missing: false }
    }
    if (error) {
      lastError = error.message
      console.error(`[gallery] dbError insert on ${table}:`, error, payload)
      if (isMissingRelation(error.message)) {
        return { row: null, error: lastError, missing: true }
      }
      if (/row-level security|permission denied|not authorized/i.test(error.message)) {
        return { row: null, error: lastError, missing: false }
      }
    }
  }
  return { row: null, error: lastError, missing: false }
}

export async function insertGalleryItem(
  publicUrl: string,
  _sortOrder = 0,
  category = 'gallery',
  title = 'Gallery',
): Promise<GalleryItem> {
  if (!publicUrl.trim()) {
    throw new Error(formatUploadError('storage', 'Cannot insert gallery row without a public URL'))
  }

  const preferred = await resolveGalleryTable()
  const tables: GalleryTableName[] = [
    preferred,
    ...GALLERY_TABLES.filter((name) => name !== preferred),
  ]

  const errors: string[] = []
  for (const table of tables) {
    const result = await insertIntoTable(table, publicUrl, title, category)
    if (result.row) {
      resolvedTable = table
      return result.row
    }
    if (result.error) errors.push(`${table}: ${result.error}`)
  }

  throw new Error(
    formatUploadError(
      'database',
      `Failed to insert into public.gallery (${errors.join(' | ')}). Need columns image_url, category, title + open RLS.`,
    ),
  )
}

export async function deleteGalleryItem(id: string): Promise<void> {
  const table = await resolveGalleryTable()
  const { error } = await supabase.from(table).delete().eq('id', id)
  if (error) {
    throw new Error(formatUploadError('database', error.message))
  }
}

export async function updateGallerySortOrders(_items: GalleryItem[]): Promise<void> {
  // Live `gallery` table has no sort_order — no-op (order by created_at)
}
