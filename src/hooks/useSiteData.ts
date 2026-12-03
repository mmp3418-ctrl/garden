import { useCallback, useEffect, useState } from 'react'
import { fetchGalleryItems } from '../lib/galleryApi'
import { supabase } from '../lib/supabase'
import type { GalleryItem, ServiceRow, SiteSettings } from '../types'
import { mapDbSiteSettings } from '../utils/siteSettings'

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

async function fetchSiteData(): Promise<SiteData> {
  const [settingsRes, servicesRes, gallery] = await Promise.all([
    supabase
      .from('site_settings')
      .select(
        'id, site_name, logo_url, hero_title_ar, hero_title_en, hero_subtitle_ar, hero_subtitle_en, hero_bg_url, about_title_ar, about_title_en, about_subtitle_ar, about_subtitle_en, about_text_ar, about_text_en, about_image_url, vision_ar, vision_en, mission_ar, mission_en, updated_at',
      )
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('services')
      .select(
        'id, title_ar, title_en, description_ar, description_en, icon, image_url, is_active, sort_order, created_at',
      )
      .order('sort_order', { ascending: true }),
    fetchGalleryItems().catch((err) => {
      console.error('[site] gallery fetch failed:', err)
      return [] as GalleryItem[]
    }),
  ])

  if (settingsRes.error) throw new Error(settingsRes.error.message)
  if (servicesRes.error) throw new Error(servicesRes.error.message)

  return {
    settings: mapDbSiteSettings((settingsRes.data as SiteSettings | null) ?? null),
    services: (servicesRes.data as ServiceRow[]) ?? [],
    gallery,
  }
}

export function useSiteData(): SiteDataState {
  const [data, setData] = useState<SiteData>({
    settings: mapDbSiteSettings(null),
    services: [],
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
      setError(err instanceof Error ? err.message : 'Failed to load site data from Supabase')
      setData({
        settings: mapDbSiteSettings(null),
        services: [],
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
      .on('postgres_changes', { event: '*', schema: 'public', table: 'facilities' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'gallery' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'gallery_items' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'management_contacts' }, onChange)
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
