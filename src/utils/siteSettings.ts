import { defaultSettings } from '../data/defaults'
import type { SiteSettings } from '../types'
import { hasText } from './locale'

function coalesce(
  primary: string | null | undefined,
  fallback: string | null | undefined,
): string | null {
  if (hasText(primary)) return primary!.trim()
  if (hasText(fallback)) return fallback!.trim()
  return null
}

function pickHeroBg(row: Partial<SiteSettings>): string | null {
  if (hasText(row.hero_bg_url)) return row.hero_bg_url!.trim()
  if (hasText(row.hero_image_url)) return row.hero_image_url!.trim()
  return null
}

/**
 * Admin-safe mapper: use ONLY values present in Supabase.
 * Does not inject local OFFICIAL_* copy into empty DB fields.
 */
export function mapDbSiteSettings(row: Partial<SiteSettings> | null | undefined): SiteSettings {
  const empty = {
    ...defaultSettings,
    hero_title_ar: '',
    hero_title_en: '',
    hero_subtitle_ar: '',
    hero_subtitle_en: '',
    main_heading_ar: '',
    main_heading_en: '',
    complex_overview_ar: '',
    complex_overview_en: '',
    facilities_heading_ar: '',
    facilities_heading_en: '',
    facilities_intro_ar: '',
    facilities_intro_en: '',
    about_ar: '',
    about_en: '',
    vision_ar: '',
    vision_en: '',
    mission_ar: '',
    mission_en: '',
    phone: '',
    whatsapp: '',
    email: '',
    address_ar: '',
    address_en: '',
    map_url: '',
    hero_image_url: null,
    hero_bg_url: null,
    logo_url: null,
  } satisfies SiteSettings

  if (!row) return empty

  const hero = pickHeroBg(row)

  return {
    id: row.id ?? 1,
    hero_title_ar: row.hero_title_ar ?? '',
    hero_title_en: row.hero_title_en ?? '',
    hero_subtitle_ar: row.hero_subtitle_ar ?? '',
    hero_subtitle_en: row.hero_subtitle_en ?? '',
    main_heading_ar: row.main_heading_ar ?? '',
    main_heading_en: row.main_heading_en ?? '',
    complex_overview_ar: row.complex_overview_ar ?? row.about_ar ?? '',
    complex_overview_en: row.complex_overview_en ?? row.about_en ?? '',
    facilities_heading_ar: row.facilities_heading_ar ?? row.vision_ar ?? '',
    facilities_heading_en: row.facilities_heading_en ?? row.vision_en ?? '',
    facilities_intro_ar: row.facilities_intro_ar ?? row.mission_ar ?? '',
    facilities_intro_en: row.facilities_intro_en ?? row.mission_en ?? '',
    about_ar: row.about_ar ?? row.complex_overview_ar ?? '',
    about_en: row.about_en ?? row.complex_overview_en ?? '',
    vision_ar: row.vision_ar ?? row.facilities_heading_ar ?? '',
    vision_en: row.vision_en ?? row.facilities_heading_en ?? '',
    mission_ar: row.mission_ar ?? row.facilities_intro_ar ?? '',
    mission_en: row.mission_en ?? row.facilities_intro_en ?? '',
    phone: row.phone ?? '',
    whatsapp: row.whatsapp ?? '',
    email: row.email ?? '',
    address_ar: row.address_ar ?? '',
    address_en: row.address_en ?? '',
    map_url: row.map_url ?? '',
    hero_image_url: hero,
    hero_bg_url: hero,
    logo_url: hasText(row.logo_url) ? row.logo_url!.trim() : null,
    updated_at: row.updated_at ?? new Date().toISOString(),
  }
}

/** Public-site helper: fill gaps with brand defaults only when DB field is empty. */
export function mergeSettings(row: Partial<SiteSettings> | null | undefined): SiteSettings {
  const base = defaultSettings
  if (!row) return { ...base }

  const hero = pickHeroBg(row)

  return {
    id: row.id ?? base.id,
    hero_title_ar: coalesce(row.hero_title_ar, base.hero_title_ar),
    hero_title_en: coalesce(row.hero_title_en, base.hero_title_en),
    hero_subtitle_ar: coalesce(row.hero_subtitle_ar, base.hero_subtitle_ar),
    hero_subtitle_en: coalesce(row.hero_subtitle_en, base.hero_subtitle_en),
    main_heading_ar: coalesce(row.main_heading_ar, base.main_heading_ar),
    main_heading_en: coalesce(row.main_heading_en, base.main_heading_en),
    complex_overview_ar: coalesce(
      row.complex_overview_ar,
      coalesce(row.about_ar, base.complex_overview_ar),
    ),
    complex_overview_en: coalesce(
      row.complex_overview_en,
      coalesce(row.about_en, base.complex_overview_en),
    ),
    facilities_heading_ar: coalesce(
      row.facilities_heading_ar,
      coalesce(row.vision_ar, base.facilities_heading_ar),
    ),
    facilities_heading_en: coalesce(
      row.facilities_heading_en,
      coalesce(row.vision_en, base.facilities_heading_en),
    ),
    facilities_intro_ar: coalesce(
      row.facilities_intro_ar,
      coalesce(row.mission_ar, base.facilities_intro_ar),
    ),
    facilities_intro_en: coalesce(
      row.facilities_intro_en,
      coalesce(row.mission_en, base.facilities_intro_en),
    ),
    about_ar: coalesce(row.about_ar, coalesce(row.complex_overview_ar, base.about_ar)),
    about_en: coalesce(row.about_en, coalesce(row.complex_overview_en, base.about_en)),
    vision_ar: coalesce(row.vision_ar, coalesce(row.facilities_heading_ar, base.vision_ar)),
    vision_en: coalesce(row.vision_en, coalesce(row.facilities_heading_en, base.vision_en)),
    mission_ar: coalesce(row.mission_ar, coalesce(row.facilities_intro_ar, base.mission_ar)),
    mission_en: coalesce(row.mission_en, coalesce(row.facilities_intro_en, base.mission_en)),
    phone: coalesce(row.phone, base.phone),
    whatsapp: coalesce(row.whatsapp, base.whatsapp),
    email: coalesce(row.email, base.email),
    address_ar: coalesce(row.address_ar, base.address_ar),
    address_en: coalesce(row.address_en, base.address_en),
    map_url: coalesce(row.map_url, base.map_url),
    hero_image_url: hero,
    hero_bg_url: hero,
    logo_url: hasText(row.logo_url) ? row.logo_url!.trim() : null,
    updated_at: row.updated_at ?? base.updated_at,
  }
}
