import { useCallback, useEffect, useState } from 'react'
import { officialSettingsDefaults, OFFICIAL_FACILITIES } from '../data/officialContent'
import { fetchGalleryItems } from '../lib/galleryApi'
import { supabase } from '../lib/supabase'
import type { GalleryItem, ServiceRow, SiteSettings } from '../types'
import { mergeSettings } from '../utils/siteSettings'

export interface SiteData {
  settings: SiteSettings
  services: ServiceRow[]
  gallery: GalleryItem[]
}

interface SiteDataState extends SiteData {
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

const seedServices: ServiceRow[] = OFFICIAL_FACILITIES.map((item, index) => ({
  id: `seed-${index + 1}`,
  title_ar: item.title_ar,
  title_en: item.title_en,
  description_ar: item.description_ar,
  description_en: item.description_en,
  icon_name: item.icon_name,
  image_url: null,
  category: item.category ?? 'recreation',
  sort_order: item.sort_order,
  created_at: new Date().toISOString(),
}))

async function fetchSiteData(): Promise<SiteData> {
  const [settingsRes, servicesRes, gallery] = await Promise.all([
    supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
    supabase.from('services').select('*').order('sort_order', { ascending: true }),
    fetchGalleryItems().catch((err) => {
      console.error('[site] gallery fetch failed:', err)
      return [] as GalleryItem[]
    }),
  ])

  let settingsRow = settingsRes.data as SiteSettings | null
  if (!settingsRow) {
    const fallback = await supabase
      .from('site_settings')
      .select('*')
      .order('id', { ascending: true })
      .limit(1)
      .maybeSingle()
    settingsRow = (fallback.data as SiteSettings | null) ?? null
  }

  const settings = mergeSettings(settingsRow)
  const services =
    !servicesRes.error && Array.isArray(servicesRes.data) && servicesRes.data.length > 0
      ? (servicesRes.data as ServiceRow[])
      : seedServices

  return { settings, services, gallery }
}

export function useSiteData(): SiteDataState {
  const [data, setData] = useState<SiteData>({
    settings: mergeSettings(officialSettingsDefaults),
    services: seedServices,
    gallery: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true)
    setError(null)
    try {
      setData(await fetchSiteData())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load site data')
      setData({
        settings: mergeSettings(officialSettingsDefaults),
        services: seedServices,
        gallery: [],
      })
    } finally {
      if (!opts?.silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    const onChange = (): void => {
      void refresh({ silent: true })
    }

    const channel = supabase
      .channel('garden_city_live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'services' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'gallery' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'gallery_items' }, onChange)
      .subscribe()

    const onFocus = (): void => {
      void refresh({ silent: true })
    }
    window.addEventListener('focus', onFocus)

    return () => {
      window.removeEventListener('focus', onFocus)
      void supabase.removeChannel(channel)
    }
  }, [refresh])

  return { ...data, loading, error, refresh }
}
