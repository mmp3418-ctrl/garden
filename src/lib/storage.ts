import {
  assertSupabaseConfig,
  MEDIA_BUCKET,
  STORAGE_BUCKETS,
  supabase,
} from './supabase'

const MAX_IMAGE_BYTES = 12 * 1024 * 1024 // 12 MB

/** Tag upload failures so the UI can show Storage vs Database vs Config clearly. */
export type UploadFailureKind = 'storage' | 'database' | 'config' | 'unknown'

export function formatUploadError(kind: UploadFailureKind, message: string): string {
  const label =
    kind === 'storage' ? 'Storage' : kind === 'database' ? 'Database' : 'Error'
  return `[${label}] ${message}`
}

export function classifyUploadError(err: unknown): UploadFailureKind {
  const message = err instanceof Error ? err.message : String(err)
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
  if (file.type?.startsWith('image/')) return true
  return /\.(png|jpe?g|webp|gif|svg|bmp|heic|heif)$/i.test(file.name)
}

/** Reset a file input so the same file can be selected again. */
export function resetFileInput(input: HTMLInputElement | null | undefined): void {
  if (input) input.value = ''
}

function randomToken(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID().replace(/-/g, '').slice(0, 8)
    }
  } catch {
    /* fall through */
  }
  return Math.random().toString(36).slice(2, 10)
}

/**
 * Safe Storage object key — never uses the original desktop filename.
 * `${folder}/${Date.now()}-${uuid8}.${ext}`
 */
export function buildMediaPath(folder: string, file: File): string {
  const ext = resolveExtension(file)
  const safeName = `${Date.now()}-${randomToken()}.${ext}`
  const cleanFolder = folder.replace(/^\/+|\/+$/g, '') || 'uploads'
  return `${cleanFolder}/${safeName}`
}

export function buildLogoPath(file: File): string {
  return buildMediaPath('logos', file)
}

/**
 * Deterministic upload to the public `images` Storage bucket.
 * Throws immediately on validation / uploadError / invalid public URL.
 */
export async function uploadImageToSupabase(
  file: File,
  folder: string,
): Promise<{ publicUrl: string; path: string; bucket: string }> {
  assertSupabaseConfig()

  if (!file) {
    throw new Error(formatUploadError('storage', 'No file selected'))
  }
  if (!file.type?.startsWith('image/')) {
    throw new Error(
      formatUploadError('storage', 'Invalid image file. Use PNG, JPG, WebP, GIF, or SVG.'),
    )
  }
  if (file.size <= 0) {
    throw new Error(formatUploadError('storage', 'Selected file is empty'))
  }
  if (file.size > MAX_IMAGE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1)
    throw new Error(
      formatUploadError(
        'storage',
        `Image is too large (${mb} MB). Maximum allowed size is 12 MB.`,
      ),
    )
  }

  const path = buildMediaPath(folder, file)
  const contentType = resolveContentType(file)
  const bucket = MEDIA_BUCKET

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

  if (!publicUrl.startsWith('https://')) {
    console.error('[storage] getPublicUrl returned invalid URL:', urlData)
    throw new Error(
      formatUploadError(
        'storage',
        `getPublicUrl failed — expected https:// URL, got "${publicUrl || '(empty)'}"`,
      ),
    )
  }

  return { publicUrl, path: storedPath, bucket }
}

/** @deprecated Prefer uploadImageToSupabase — kept for existing call sites. */
export async function uploadMediaFile(
  folder: string,
  file: File,
): Promise<{ publicUrl: string; path: string; bucket: string }> {
  return uploadImageToSupabase(file, folder)
}

/** @deprecated Prefer uploadImageToSupabase(file, 'logos') */
export async function uploadLogoFile(
  file: File,
): Promise<{ publicUrl: string; path: string; bucket: string }> {
  return uploadImageToSupabase(file, 'logos')
}

export function extractStoragePathFromPublicUrl(publicUrl: string): {
  bucket: string
  path: string
} | null {
  try {
    const buckets = [...STORAGE_BUCKETS]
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
