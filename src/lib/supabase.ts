import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Live project host (DNS-verified).
 * Note: `https://tmwyfiskcznbwxdlfsvat.supabase.co` does not resolve — typo of this host.
 */
const PROJECT_SUPABASE_URL = 'https://tmwyfskcznbwxdfsnvat.supabase.co'
const PROJECT_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_0xhNbRPzH1NbQfTSA89-uA_MrYnOHfq'

function readEnv(name: string): string | undefined {
  const value = (import.meta.env[name] as string | undefined)?.trim()
  return value || undefined
}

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

export const SUPABASE_PUBLISHABLE_KEY = SUPABASE_ANON_KEY

export const MEDIA_BUCKET = 'images'
export const GALLERY_BUCKET = 'gallery'
export const LEGACY_MEDIA_BUCKET = 'media'
export const STORAGE_BUCKETS = [MEDIA_BUCKET, GALLERY_BUCKET, LEGACY_MEDIA_BUCKET] as const

export function assertSupabaseConfig(): void {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error(
      '[Config] Supabase URL or publishable key is empty. Check VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.',
    )
  }
}

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
