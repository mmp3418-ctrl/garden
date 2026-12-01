import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/** Shared project credentials — used by public website + admin dashboard. */
const PROJECT_SUPABASE_URL = 'https://tmwyfskcznbwxdfsnvat.supabase.co'
const PROJECT_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_0xhNbRPzH1NbQfTSA89-uA_MrYnOHfq'

function readEnv(name: string): string | undefined {
  const value = (import.meta.env[name] as string | undefined)?.trim()
  return value || undefined
}

/**
 * Prefer Vite env vars when set (Vercel / local `.env`).
 * Always falls back to the shared project URL + publishable key so
 * both the public site and admin dashboard stay connected.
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

/** Alias — same publishable key used across the app. */
export const SUPABASE_PUBLISHABLE_KEY = SUPABASE_ANON_KEY

/** Canonical public Storage bucket for all uploads (logo, hero, gallery). */
export const MEDIA_BUCKET = 'images'

/** Legacy bucket — still accepted when deleting/parsing old public URLs. */
export const LEGACY_MEDIA_BUCKET = 'media'

export function assertSupabaseConfig(): void {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    const message =
      'Supabase URL or publishable key is empty. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY / VITE_SUPABASE_PUBLISHABLE_KEY.'
    console.error('[supabase]', message)
    throw new Error(`[Config] ${message}`)
  }
}

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
