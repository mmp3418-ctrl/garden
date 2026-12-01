import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Live Supabase project.
 * Note: `tmwyfiskcznbwxdlfsvat` does not resolve in DNS — use this verified host.
 */
const PROJECT_SUPABASE_URL = 'https://tmwyfskcznbwxdfsnvat.supabase.co'
const PROJECT_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_0xhNbRPzH1NbQfTSA89-uA_MrYnOHfq'

function readEnv(name: string): string | undefined {
  const value = (import.meta.env[name] as string | undefined)?.trim()
  return value || undefined
}

/**
 * Prefer Vite env vars when set; always fall back to the project URL + publishable key.
 */
export const SUPABASE_URL =
  readEnv('VITE_SUPABASE_URL') ||
  readEnv('NEXT_PUBLIC_SUPABASE_URL') ||
  PROJECT_SUPABASE_URL

export const SUPABASE_ANON_KEY =
  readEnv('VITE_SUPABASE_ANON_KEY') ||
  readEnv('VITE_SUPABASE_PUBLISHABLE_KEY') ||
  readEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY') ||
  readEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY') ||
  PROJECT_SUPABASE_PUBLISHABLE_KEY

/** Alias used across the app. */
export const SUPABASE_PUBLISHABLE_KEY = SUPABASE_ANON_KEY

/** Primary Storage bucket. */
export const MEDIA_BUCKET = 'images'

/** Alternate gallery bucket name used on some projects. */
export const GALLERY_BUCKET = 'gallery'

/** Legacy media bucket. */
export const LEGACY_MEDIA_BUCKET = 'media'

/** Upload bucket preference order. */
export const STORAGE_BUCKETS = [MEDIA_BUCKET, GALLERY_BUCKET, LEGACY_MEDIA_BUCKET] as const

export function assertSupabaseConfig(): void {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    const message =
      'Supabase URL or publishable key is empty. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY / VITE_SUPABASE_PUBLISHABLE_KEY.'
    console.error('[supabase]', message)
    throw new Error(`[Config] ${message}`)
  }
}

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
