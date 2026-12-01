import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const FALLBACK_URL = 'https://tmwyfskcznbwxdfsnvat.supabase.co'
const FALLBACK_KEY = 'sb_publishable_0xhNbRPzH1NbQfTSA89-uA_MrYnOHfq'

function readEnv(name: string): string | undefined {
  const value = (import.meta.env[name] as string | undefined)?.trim()
  return value || undefined
}

/** Prefer Vite env vars; fall back to project defaults. */
export const SUPABASE_URL =
  readEnv('VITE_SUPABASE_URL') ||
  readEnv('NEXT_PUBLIC_SUPABASE_URL') ||
  FALLBACK_URL

export const SUPABASE_ANON_KEY =
  readEnv('VITE_SUPABASE_ANON_KEY') ||
  readEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY') ||
  FALLBACK_KEY

/** Canonical public Storage bucket for all uploads (logo, hero, gallery). */
export const MEDIA_BUCKET = 'images'

/** Legacy bucket — still accepted when deleting/parsing old public URLs. */
export const LEGACY_MEDIA_BUCKET = 'media'

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('[supabase] Missing URL or anon key. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
}

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
