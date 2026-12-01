export type ServiceCategory = 'recreation' | 'service'

/** `public.site_settings` — exact live columns */
export interface SiteSettings {
  id: string | number
  site_name: string | null
  logo_url: string | null
  hero_title_ar: string | null
  hero_title_en: string | null
  hero_subtitle_ar: string | null
  hero_subtitle_en: string | null
  hero_bg_url: string | null
  about_title_ar: string | null
  about_title_en: string | null
  about_text_ar: string | null
  about_text_en: string | null
  updated_at: string
}

/** `public.services` */
export interface ServiceRow {
  id: string
  title_ar: string
  title_en: string
  description_ar: string | null
  description_en: string | null
  icon: string | null
  image_url: string | null
  is_active: boolean | null
  sort_order: number
  created_at: string
  /** Legacy optional fields kept for older callers */
  icon_name?: string | null
  category?: ServiceCategory | string | null
}

/** `public.gallery_items` (synced to `public.gallery` via DB trigger) */
export interface GalleryItem {
  id: string
  title?: string | null
  title_ar?: string | null
  title_en?: string | null
  category?: string | null
  category_ar?: string | null
  category_en?: string | null
  image_url: string | null
  sort_order?: number | null
  created_at: string
}

/** `public.facilities` */
export interface FacilityRow {
  id: string
  name_ar: string
  name_en: string
  description_ar: string | null
  description_en: string | null
  icon: string | null
  image_url: string | null
  is_active: boolean | null
  sort_order: number
  created_at: string
}

/** `public.management_contacts` */
export interface ManagementContact {
  id: string
  label_ar: string
  label_en: string
  type: string
  value: string
  is_active: boolean | null
  sort_order: number
  created_at?: string
}

/** `public.contact_messages` */
export interface ContactMessage {
  id: string
  name: string
  email: string
  phone: string | null
  subject: string | null
  message: string
  is_read: boolean | null
  created_at: string
  /** Legacy alias */
  full_name?: string
}

export type ContactMessageInsert = {
  name: string
  email: string
  phone?: string | null
  subject?: string | null
  message: string
}

/** `public.admin_credentials` */
export interface AdminCredentials {
  id: string
  username: string
  password: string
  updated_at: string
}
