import { Building2 } from 'lucide-react'
import type { FC } from 'react'
import FacilitiesGrid from '../../components/FacilitiesGrid'
import SafeImage from '../../components/SafeImage'
import { BRAND_NAME } from '../../data/content'
import type { ServiceRow } from '../../types'
import type { AdminDictionary } from '../i18n'

export interface PreviewContent {
  hero_title_ar: string
  hero_title_en: string
  hero_subtitle_ar: string
  hero_subtitle_en: string
  main_heading_ar: string
  main_heading_en: string
  complex_overview_ar: string
  complex_overview_en: string
  facilities_heading_ar: string
  facilities_heading_en: string
  facilities_intro_ar: string
  facilities_intro_en: string
  hero_image_url: string
}

interface LivePreviewProps {
  dict: AdminDictionary
  content: PreviewContent
  previewLang: 'ar' | 'en'
  onPreviewLangChange: (lang: 'ar' | 'en') => void
  services?: Array<
    Pick<
      ServiceRow,
      | 'id'
      | 'title_ar'
      | 'title_en'
      | 'description_ar'
      | 'description_en'
      | 'icon_name'
      | 'sort_order'
      | 'category'
    >
  >
}

const LivePreview: FC<LivePreviewProps> = ({
  dict,
  content,
  previewLang,
  onPreviewLangChange,
  services = [],
}) => {
  const isAr = previewLang === 'ar'
  const pick = (ar: string, en: string): string => (isAr ? ar : en) || (isAr ? en : ar)

  const heroTitle = pick(content.hero_title_ar, content.hero_title_en)
  const heroSubtitle = pick(content.hero_subtitle_ar, content.hero_subtitle_en)
  const mainHeading = pick(content.main_heading_ar, content.main_heading_en)
  const overview = pick(content.complex_overview_ar, content.complex_overview_en)
  const facilitiesHeading = pick(content.facilities_heading_ar, content.facilities_heading_en)
  const facilitiesIntro = pick(content.facilities_intro_ar, content.facilities_intro_en)

  return (
    <div className="glass sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-2xl p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-sky">{dict.livePreview}</h3>
        <div className="flex gap-1 rounded-xl border border-[var(--glass-border)] p-1">
          <button
            type="button"
            onClick={() => onPreviewLangChange('ar')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
              isAr ? 'nav-active' : 'text-[var(--text-muted)]'
            }`}
          >
            {dict.previewLangAr}
          </button>
          <button
            type="button"
            onClick={() => onPreviewLangChange('en')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
              !isAr ? 'nav-active' : 'text-[var(--text-muted)]'
            }`}
          >
            {dict.previewLangEn}
          </button>
        </div>
      </div>

      <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-4 text-start">
        <div className="relative overflow-hidden rounded-2xl bg-hero-gradient">
          {content.hero_image_url ? (
            <SafeImage
              src={content.hero_image_url}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-60"
              fallbackClassName="absolute inset-0"
            />
          ) : null}
          <div className="relative space-y-2 p-5">
            <p className="font-display text-[11px] font-semibold text-sky" dir="ltr">
              {BRAND_NAME}
            </p>
            <h4 className="text-base font-extrabold leading-snug text-white sm:text-lg">
              {heroTitle || '—'}
            </h4>
            <p className="text-xs leading-6 text-white/80">{heroSubtitle || '—'}</p>
          </div>
        </div>

        <article className="rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] p-4">
          <div className="icon-badge mb-3 inline-flex rounded-xl p-2">
            <Building2 size={14} />
          </div>
          <p className="mb-1 font-display text-[11px] font-semibold text-sky" dir="ltr">
            {BRAND_NAME}
          </p>
          <h4 className="text-sm font-extrabold text-[var(--text-primary)]">{mainHeading || '—'}</h4>
          <p className="mt-2 text-xs leading-6 text-[var(--text-secondary)]">{overview || '—'}</p>
        </article>

        <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] p-4">
          <FacilitiesGrid
            compact
            items={services}
            heading={facilitiesHeading || '—'}
            intro={facilitiesIntro || '—'}
          />
        </div>
      </div>
    </div>
  )
}

export default LivePreview
