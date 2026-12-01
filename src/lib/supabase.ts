import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Exclusive Supabase project for the Admin Dashboard.
 * Old hosts/keys are never used — env leftovers cannot override these.
 */
export const SUPABASE_URL = 'https://uohojwxeiadqdauycfio.supabase.co'
export const SUPABASE_ANON_KEY =
  'sb_publishable_i1zOIw6P9V1EhhItCuyfGg_2KlJSoi1'
export const SUPABASE_PUBLISHABLE_KEY = SUPABASE_ANON_KEY

export const MEDIA_BUCKET = 'images'
export const GALLERY_BUCKET = 'gallery'
export const LEGACY_MEDIA_BUCKET = 'media'
export const STORAGE_BUCKETS = [MEDIA_BUCKET, GALLERY_BUCKET, LEGACY_MEDIA_BUCKET] as const

/** Always configured via hardcoded project credentials — no missing-env banners. */
export function assertSupabaseConfig(): void {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Supabase client is not configured.')
  }
}

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
