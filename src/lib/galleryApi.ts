import type { GalleryItem } from '../types'
import { formatUploadError } from './storage'
import { supabase } from './supabase'

/** Canonical gallery table for admin + public sync. */
export const GALLERY_TABLE = 'gallery_items' as const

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

export async function fetchGalleryItems(): Promise<GalleryItem[]> {
  const { data, error } = await supabase
    .from(GALLERY_TABLE)
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(
      formatUploadError(
        'database',
        error.message || `Could not load public.${GALLERY_TABLE}`,
      ),
    )
  }

  return sortGallery(((data as Record<string, unknown>[]) ?? []).map(normalizeRow))
}

export async function countGalleryItems(): Promise<number> {
  const { count, error } = await supabase
    .from(GALLERY_TABLE)
    .select('id', { count: 'exact', head: true })

  if (error) {
    throw new Error(formatUploadError('database', error.message))
  }
  return count ?? 0
}

/**
 * Insert into public.gallery_items and require the saved row back.
 * Does not report success unless `.select().single()` returns a row.
 */
export async function insertGalleryItem(
  publicUrl: string,
  _sortOrder = 0,
  category = 'general',
  title = '',
): Promise<GalleryItem> {
  const imageUrl = publicUrl.trim()
  if (!imageUrl.startsWith('https://')) {
    throw new Error(
      formatUploadError('storage', 'Cannot insert gallery row without a valid https:// public URL'),
    )
  }

  const payload = {
    title: title || '',
    category: category || 'general',
    image_url: imageUrl,
  }

  const { data, error } = await supabase
    .from(GALLERY_TABLE)
    .insert(payload)
    .select('*')
    .single()

  if (error) {
    console.error(`[gallery] dbError insert on ${GALLERY_TABLE}:`, error, payload)
    throw new Error(
      formatUploadError(
        'database',
        error.message || `Failed to insert into public.${GALLERY_TABLE}`,
      ),
    )
  }

  if (!data) {
    throw new Error(
      formatUploadError(
        'database',
        `Insert into public.${GALLERY_TABLE} returned no row`,
      ),
    )
  }

  return normalizeRow(data as Record<string, unknown>)
}

export async function deleteGalleryItem(id: string): Promise<void> {
  const { error } = await supabase.from(GALLERY_TABLE).delete().eq('id', id)
  if (error) {
    throw new Error(formatUploadError('database', error.message))
  }
}

export async function updateGallerySortOrders(_items: GalleryItem[]): Promise<void> {
  // gallery_items has no sort_order — order by created_at
}
