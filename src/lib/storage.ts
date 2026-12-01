import {
  assertSupabaseConfig,
  LEGACY_MEDIA_BUCKET,
  MEDIA_BUCKET,
  supabase,
} from './supabase'

/** Tag upload failures so the UI can show Storage vs Database vs Config clearly. */
export type UploadFailureKind = 'storage' | 'database' | 'config' | 'unknown'

export function formatUploadError(kind: UploadFailureKind, message: string): string {
  const label =
    kind === 'storage'
      ? 'Storage'
      : kind === 'database'
        ? 'Database'
        : kind === 'config'
          ? 'Missing Env Variable'
          : 'Error'
  return `[${label}] ${message}`
}

export function classifyUploadError(err: unknown): UploadFailureKind {
  const message = err instanceof Error ? err.message : String(err)
  if (/\[Config\]|Missing Env Variable|VITE_SUPABASE/i.test(message)) return 'config'
  if (/\[Database\]|row-level security|RLS|duplicate key|violates|PGRST/i.test(message)) {
    return 'database'
  }
  if (/\[Storage\]|bucket|storage|getPublicUrl|upload/i.test(message)) return 'storage'
  return 'unknown'
}

function resolveExtension(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (/^[a-z0-9]{1,8}$/.test(fromName)) {
    return fromName === 'jpeg' ? 'jpg' : fromName
  }
  switch ((file.type || '').toLowerCase()) {
    case 'image/jpeg':
      return 'jpg'
    case 'image/png':
      return 'png'
    case 'image/webp':
      return 'webp'
    case 'image/gif':
      return 'gif'
    case 'image/svg+xml':
      return 'svg'
    case 'image/bmp':
      return 'bmp'
    default:
      return 'bin'
  }
}

function resolveContentType(file: File): string {
  if (file.type && file.type.startsWith('image/')) return file.type
  switch (resolveExtension(file)) {
    case 'jpg':
      return 'image/jpeg'
    case 'png':
      return 'image/png'
    case 'webp':
      return 'image/webp'
    case 'gif':
      return 'image/gif'
    case 'svg':
      return 'image/svg+xml'
    case 'bmp':
      return 'image/bmp'
    default:
      return 'application/octet-stream'
  }
}

export function isImageFile(file: File): boolean {
  if (file.type.startsWith('image/')) return true
  return /\.(png|jpe?g|webp|gif|svg|bmp|heic|heif)$/i.test(file.name)
}

/**
 * Safe Storage object key — never includes original filename (Arabic/spaces/symbols).
 * Pattern: folder/timestamp-random.ext
 */
export function buildMediaPath(folder: string, file: File): string {
  const fileExt = resolveExtension(file)
  const safeName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`
  const cleanFolder = folder.replace(/^\/+|\/+$/g, '') || 'uploads'
  return `${cleanFolder}/${safeName}`
}

export function buildLogoPath(file: File): string {
  const fileExt = resolveExtension(file) || 'png'
  const safeName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`
  return `logos/${safeName}`
}

async function uploadToBucket(
  bucket: string,
  path: string,
  file: File,
  contentType: string,
): Promise<{ publicUrl: string; path: string; bucket: string }> {
  const { data, error: uploadError } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: true,
    contentType,
  })

  if (uploadError) {
    console.error(`[storage] uploadError (${bucket}/${path}):`, uploadError)
    throw new Error(
      formatUploadError(
        'storage',
        uploadError.message || `Upload failed for bucket "${bucket}"`,
      ),
    )
  }

  const storedPath = data?.path || path
  const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(storedPath)
  const publicUrl = urlData?.publicUrl?.trim() || ''

  if (!publicUrl || !/^https?:\/\//i.test(publicUrl)) {
    console.error('[storage] getPublicUrl returned invalid URL:', urlData)
    throw new Error(
      formatUploadError(
        'storage',
        `Upload to "${bucket}" succeeded but getPublicUrl returned an invalid URL`,
      ),
    )
  }

  return { publicUrl, path: storedPath, bucket }
}

/**
 * Upload to primary bucket `images`, then fall back to legacy `media`.
 * Always surfaces the exact Supabase error(s) if both fail.
 */
async function uploadToPath(
  path: string,
  file: File,
): Promise<{ publicUrl: string; path: string; bucket: string }> {
  assertSupabaseConfig()

  const contentType = resolveContentType(file)
  const buckets = [MEDIA_BUCKET, LEGACY_MEDIA_BUCKET]
  const errors: string[] = []

  for (const bucket of buckets) {
    try {
      return await uploadToBucket(bucket, path, file, contentType)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.error(`[storage] bucket "${bucket}" failed:`, err)
      errors.push(`${bucket}: ${message}`)
    }
  }

  throw new Error(
    formatUploadError(
      'storage',
      `Upload failed. ${errors.join(' | ')}. Create a public bucket named "${MEDIA_BUCKET}" in Supabase Storage (Dashboard → Storage → New bucket → Public ON).`,
    ),
  )
}

export async function uploadMediaFile(
  folder: string,
  file: File,
): Promise<{ publicUrl: string; path: string; bucket: string }> {
  if (!file) {
    throw new Error(formatUploadError('storage', 'No file selected'))
  }
  return uploadToPath(buildMediaPath(folder, file), file)
}

export async function uploadLogoFile(
  file: File,
): Promise<{ publicUrl: string; path: string; bucket: string }> {
  if (!file) {
    throw new Error(formatUploadError('storage', 'No file selected'))
  }
  return uploadToPath(buildLogoPath(file), file)
}

export function extractStoragePathFromPublicUrl(publicUrl: string): {
  bucket: string
  path: string
} | null {
  try {
    const buckets = [MEDIA_BUCKET, LEGACY_MEDIA_BUCKET]
    for (const bucket of buckets) {
      const marker = `/object/public/${bucket}/`
      const idx = publicUrl.indexOf(marker)
      if (idx !== -1) {
        return {
          bucket,
          path: decodeURIComponent(publicUrl.slice(idx + marker.length).split('?')[0] || ''),
        }
      }
    }
    return null
  } catch {
    return null
  }
}

export async function deleteMediaByPublicUrl(publicUrl: string): Promise<void> {
  const parsed = extractStoragePathFromPublicUrl(publicUrl)
  if (!parsed?.path) return
  const { error } = await supabase.storage.from(parsed.bucket).remove([parsed.path])
  if (error) {
    console.error('[storage] delete failed:', error)
    throw new Error(formatUploadError('storage', error.message || 'Failed to delete media file'))
  }
}

export function isUsableImageUrl(url: string | null | undefined): boolean {
  const value = (url ?? '').trim()
  if (!value) return false
  if (value.startsWith('data:') || value.startsWith('blob:')) return true
  if (value.startsWith('/')) return true
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}
