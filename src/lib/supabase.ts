import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const FALLBACK_URL = 'https://tmwyfskcznbwxdfsnvat.supabase.co'
const FALLBACK_KEY = 'sb_publishable_0xhNbRPzH1NbQfTSA89-uA_MrYnOHfq'

function readEnv(name: string): string | undefined {
  const value = (import.meta.env[name] as string | undefined)?.trim()
  return value || undefined
}

const envUrl =
  readEnv('VITE_SUPABASE_URL') || readEnv('NEXT_PUBLIC_SUPABASE_URL')

const envAnonKey =
  readEnv('VITE_SUPABASE_ANON_KEY') || readEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY')

/** True when Vite/Vercel env vars are present (preferred over hardcoded fallbacks). */
export const HAS_SUPABASE_ENV = Boolean(envUrl && envAnonKey)

/**
 * Prefer Vite env vars; fall back to project defaults so local/dev still works.
 * On Vercel, set VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY explicitly.
 */
export const SUPABASE_URL = envUrl || FALLBACK_URL
export const SUPABASE_ANON_KEY = envAnonKey || FALLBACK_KEY

/** Canonical public Storage bucket for all uploads (logo, hero, gallery). */
export const MEDIA_BUCKET = 'images'

/** Legacy bucket — still accepted when deleting/parsing old public URLs. */
export const LEGACY_MEDIA_BUCKET = 'media'

/** Human-readable config warning for the admin UI (null when fully configured). */
export function getSupabaseEnvWarning(): string | null {
  const missing: string[] = []
  if (!envUrl) missing.push('VITE_SUPABASE_URL')
  if (!envAnonKey) missing.push('VITE_SUPABASE_ANON_KEY')
  if (missing.length === 0) return null
  return (
    `Missing environment variable(s): ${missing.join(', ')}. ` +
    `Set them in Vercel → Project Settings → Environment Variables, then redeploy. ` +
    `Using built-in fallback credentials for now.`
  )
}

export function assertSupabaseConfig(): void {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    const message =
      'Missing Env Variable: VITE_SUPABASE_URL and/or VITE_SUPABASE_ANON_KEY are empty. Set them in Vercel and redeploy.'
    console.error('[supabase]', message)
    throw new Error(`[Config] ${message}`)
  }
}

if (!HAS_SUPABASE_ENV) {
  console.warn(
    '[supabase] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not set — using project fallbacks. Configure them on Vercel for production.',
  )
}

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
