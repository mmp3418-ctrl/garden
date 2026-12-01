import { defaultSettings } from '../data/defaults'
import type { SiteSettings } from '../types'
import { hasText } from './locale'

/**
 * Admin-safe mapper: use ONLY values present in Supabase `site_settings`.
 */
export function mapDbSiteSettings(row: Partial<SiteSettings> | null | undefined): SiteSettings {
  const empty: SiteSettings = {
    ...defaultSettings,
    site_name: '',
    logo_url: null,
    hero_title_ar: '',
    hero_title_en: '',
    hero_subtitle_ar: '',
    hero_subtitle_en: '',
    hero_bg_url: null,
    about_title_ar: '',
    about_title_en: '',
    about_text_ar: '',
    about_text_en: '',
  }

  if (!row) return empty

  return {
    id: row.id ?? empty.id,
    site_name: row.site_name ?? '',
    logo_url: hasText(row.logo_url) ? row.logo_url!.trim() : null,
    hero_title_ar: row.hero_title_ar ?? '',
    hero_title_en: row.hero_title_en ?? '',
    hero_subtitle_ar: row.hero_subtitle_ar ?? '',
    hero_subtitle_en: row.hero_subtitle_en ?? '',
    hero_bg_url: hasText(row.hero_bg_url) ? row.hero_bg_url!.trim() : null,
    about_title_ar: row.about_title_ar ?? '',
    about_title_en: row.about_title_en ?? '',
    about_text_ar: row.about_text_ar ?? '',
    about_text_en: row.about_text_en ?? '',
    updated_at: row.updated_at ?? new Date().toISOString(),
  }
}

/** Public-site helper: fill gaps with brand defaults only when DB field is empty. */
export function mergeSettings(row: Partial<SiteSettings> | null | undefined): SiteSettings {
  const base = defaultSettings
  if (!row) return { ...base }

  const coalesce = (primary: string | null | undefined, fallback: string | null | undefined) => {
    if (hasText(primary)) return primary!.trim()
    if (hasText(fallback)) return fallback!.trim()
    return null
  }

  return {
    id: row.id ?? base.id,
    site_name: coalesce(row.site_name, base.site_name),
    logo_url: hasText(row.logo_url) ? row.logo_url!.trim() : base.logo_url,
    hero_title_ar: coalesce(row.hero_title_ar, base.hero_title_ar),
    hero_title_en: coalesce(row.hero_title_en, base.hero_title_en),
    hero_subtitle_ar: coalesce(row.hero_subtitle_ar, base.hero_subtitle_ar),
    hero_subtitle_en: coalesce(row.hero_subtitle_en, base.hero_subtitle_en),
    hero_bg_url: hasText(row.hero_bg_url) ? row.hero_bg_url!.trim() : base.hero_bg_url,
    about_title_ar: coalesce(row.about_title_ar, base.about_title_ar),
    about_title_en: coalesce(row.about_title_en, base.about_title_en),
    about_text_ar: coalesce(row.about_text_ar, base.about_text_ar),
    about_text_en: coalesce(row.about_text_en, base.about_text_en),
    updated_at: row.updated_at ?? base.updated_at,
  }
}
