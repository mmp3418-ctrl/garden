import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Live, DNS-resolvable project host.
 * Typed URL `tmwyfiskcznbwxdlfsvat` does not resolve — rewrite to this host.
 */
const LIVE_SUPABASE_URL = 'https://tmwyfskcznbwxdfsnvat.supabase.co'
const LIVE_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_0xhNbRPzH1NbQfTSA89-uA_MrYnOHfq'

function readEnv(name: string): string | undefined {
  const value = (import.meta.env[name] as string | undefined)?.trim()
  return value || undefined
}

/** Rewrite known typo hostnames so misconfigured Vercel env still works. */
function normalizeSupabaseUrl(url: string): string {
  const cleaned = url.replace(/\/$/, '')
  if (/tmwyfiskcznbwxdlfsvat/i.test(cleaned)) return LIVE_SUPABASE_URL
  return cleaned
}

export const SUPABASE_URL = normalizeSupabaseUrl(
  readEnv('VITE_SUPABASE_URL') ||
    readEnv('NEXT_PUBLIC_SUPABASE_URL') ||
    LIVE_SUPABASE_URL,
)

export const SUPABASE_ANON_KEY =
  readEnv('VITE_SUPABASE_ANON_KEY') ||
  readEnv('VITE_SUPABASE_PUBLISHABLE_KEY') ||
  readEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY') ||
  readEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY') ||
  LIVE_SUPABASE_PUBLISHABLE_KEY

export const SUPABASE_PUBLISHABLE_KEY = SUPABASE_ANON_KEY

export const MEDIA_BUCKET = 'images'
export const GALLERY_BUCKET = 'gallery'
export const LEGACY_MEDIA_BUCKET = 'media'
export const STORAGE_BUCKETS = [MEDIA_BUCKET, GALLERY_BUCKET, LEGACY_MEDIA_BUCKET] as const

/** Config is always available via hardcoded live fallbacks — never banner for "missing env". */
export function assertSupabaseConfig(): void {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Supabase client is not configured.')
  }
}

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
