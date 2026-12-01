import {
  LEGACY_MEDIA_BUCKET,
  MEDIA_BUCKET,
  supabase,
} from './supabase'

function sanitizeFileName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9._-]/g, '')
    .toLowerCase()
}

function resolveContentType(file: File): string {
  if (file.type && file.type.startsWith('image/')) return file.type
  const ext = file.name.split('.').pop()?.toLowerCase()
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg'
    case 'png':
      return 'image/png'
    case 'webp':
      return 'image/webp'
    case 'gif':
      return 'image/gif'
    case 'svg':
      return 'image/svg+xml'
    default:
      return 'application/octet-stream'
  }
}

export function isImageFile(file: File): boolean {
  if (file.type.startsWith('image/')) return true
  return /\.(png|jpe?g|webp|gif|svg|bmp|heic|heif)$/i.test(file.name)
}

export function buildMediaPath(folder: string, fileName: string): string {
  const safe = sanitizeFileName(fileName) || 'upload.bin'
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const cleanFolder = folder.replace(/^\/+|\/+$/g, '') || 'uploads'
  return `${cleanFolder}/${stamp}-${safe}`
}

export function buildLogoPath(fileName: string): string {
  const safe = sanitizeFileName(fileName) || 'logo.png'
  const extMatch = safe.match(/\.([a-z0-9]+)$/i)
  const ext = extMatch?.[1]?.toLowerCase() || 'png'
  return `logos/logo-${Date.now()}.${ext}`
}

async function uploadToBucket(
  bucket: string,
  path: string,
  file: File,
  contentType: string,
): Promise<{ publicUrl: string; path: string; bucket: string }> {
  const { data, error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: true,
    contentType,
  })

  if (error) {
    console.error(`[storage] upload failed (${bucket}/${path}):`, error)
    throw new Error(error.message || `Upload failed for bucket "${bucket}"`)
  }

  const storedPath = data?.path || path
  const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(storedPath)
  if (!urlData?.publicUrl) {
    throw new Error(`Upload to "${bucket}" succeeded but getPublicUrl returned an empty URL`)
  }

  return { publicUrl: urlData.publicUrl, path: storedPath, bucket }
}

/**
 * Upload to primary bucket `images`, then fall back to legacy `media`.
 * Always surfaces the exact Supabase error(s) if both fail.
 */
async function uploadToPath(
  path: string,
  file: File,
): Promise<{ publicUrl: string; path: string; bucket: string }> {
  const contentType = resolveContentType(file)
  const buckets = [MEDIA_BUCKET, LEGACY_MEDIA_BUCKET]
  const errors: string[] = []

  for (const bucket of buckets) {
    try {
      return await uploadToBucket(bucket, path, file, contentType)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      errors.push(`${bucket}: ${message}`)
    }
  }

  throw new Error(
    `Storage upload failed. ${errors.join(' | ')}. Create a public bucket named "${MEDIA_BUCKET}" (or "${LEGACY_MEDIA_BUCKET}") in Supabase Storage.`,
  )
}

export async function uploadMediaFile(
  folder: string,
  file: File,
): Promise<{ publicUrl: string; path: string; bucket: string }> {
  if (!file) throw new Error('No file selected')
  return uploadToPath(buildMediaPath(folder, file.name), file)
}

export async function uploadLogoFile(
  file: File,
): Promise<{ publicUrl: string; path: string; bucket: string }> {
  if (!file) throw new Error('No file selected')
  return uploadToPath(buildLogoPath(file.name), file)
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
    throw new Error(error.message || 'Failed to delete media file')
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
