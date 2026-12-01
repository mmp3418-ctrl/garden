import { ImagePlus, RotateCcw, Trash2, UploadCloud } from 'lucide-react'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FC,
  type FormEvent,
  type ReactNode,
} from 'react'
import SafeImage from '../../components/SafeImage'
import { OFFICIAL_TEXT, type OfficialTextKey } from '../../data/officialContent'
import {
  deleteMediaByPublicUrl,
  formatUploadError,
  resetFileInput,
  uploadImageToSupabase,
} from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import type { SiteSettings } from '../../types'
import { withCacheBust } from '../../utils/mediaUrl'
import { mapDbSiteSettings } from '../../utils/siteSettings'
import { AdminTextarea } from '../components/AdminField'
import type { ToastState } from '../components/AdminToast'
import LogoManager from '../components/LogoManager'
import UploadErrorAlert from '../components/UploadErrorAlert'
import type { AdminDictionary } from '../i18n'

interface Props {
  dict: AdminDictionary
  onToast: (toast: ToastState) => void
  onSaved?: () => void
}

type FormState = {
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
  hero_bg_url: string
  logo_url: string
}
type TextFieldKey = Exclude<keyof FormState, 'hero_bg_url' | 'logo_url'>

function toForm(settings: SiteSettings): FormState {
  const hero = settings.hero_bg_url ?? settings.hero_image_url ?? ''
  return {
    hero_title_ar: settings.hero_title_ar ?? '',
    hero_title_en: settings.hero_title_en ?? '',
    hero_subtitle_ar: settings.hero_subtitle_ar ?? '',
    hero_subtitle_en: settings.hero_subtitle_en ?? '',
    main_heading_ar: settings.main_heading_ar ?? '',
    main_heading_en: settings.main_heading_en ?? '',
    complex_overview_ar: settings.complex_overview_ar ?? settings.about_ar ?? '',
    complex_overview_en: settings.complex_overview_en ?? settings.about_en ?? '',
    facilities_heading_ar: settings.facilities_heading_ar ?? '',
    facilities_heading_en: settings.facilities_heading_en ?? '',
    facilities_intro_ar: settings.facilities_intro_ar ?? '',
    facilities_intro_en: settings.facilities_intro_en ?? '',
    hero_bg_url: hero,
    logo_url: settings.logo_url ?? '',
  }
}

function SectionCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="glass space-y-5 rounded-2xl p-5 sm:p-6">
      <h3 className="text-base font-bold text-[var(--text-primary)]">{title}</h3>
      {children}
    </section>
  )
}

function BilingualField({
  dict,
  label,
  valueAr,
  valueEn,
  onChangeAr,
  onChangeEn,
  onRestore,
  rows = 3,
}: {
  dict: AdminDictionary
  label: string
  valueAr: string
  valueEn: string
  onChangeAr: (v: string) => void
  onChangeEn: (v: string) => void
  onRestore: () => void
  rows?: number
}) {
  return (
    <div className="space-y-3 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-elevated)]/25 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-cyan">{label}</p>
        <button
          type="button"
          onClick={onRestore}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--glass-border)] px-2.5 text-xs font-semibold text-[var(--text-muted)] hover:text-cyan"
        >
          <RotateCcw size={12} />
          {dict.restoreDefault}
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <AdminTextarea
            label="العربية / AR"
            value={valueAr}
            onChange={(e) => onChangeAr(e.target.value)}
            dir="rtl"
            rows={rows}
          />
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {valueAr.length} {dict.chars}
          </p>
        </div>
        <div>
          <AdminTextarea
            label="English / EN"
            value={valueEn}
            onChange={(e) => onChangeEn(e.target.value)}
            dir="ltr"
            rows={rows}
          />
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {valueEn.length} {dict.chars}
          </p>
        </div>
      </div>
    </div>
  )
}

const SiteSettingsTab: FC<Props> = ({ dict, onToast, onSaved }) => {
  const [rowId, setRowId] = useState<string | number>(1)
  const [form, setForm] = useState<FormState>(toForm(mapDbSiteSettings(null)))
  const [baseline, setBaseline] = useState<FormState>(toForm(mapDbSiteSettings(null)))
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [heroUploading, setHeroUploading] = useState(false)
  const [pageError, setPageError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const heroInputRef = useRef<HTMLInputElement>(null)

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(baseline), [form, baseline])

  const load = async (): Promise<void> => {
    setLoading(true)
    const settingsRes = await supabase.from('site_settings').select('*').eq('id', 1).maybeSingle()

    if (settingsRes.error) {
      onToast({ type: 'error', message: settingsRes.error.message || dict.error })
    }

    let row: SiteSettings | null = null
    if (!settingsRes.error && settingsRes.data) {
      row = settingsRes.data as SiteSettings
    } else {
      const fallback = await supabase
        .from('site_settings')
        .select('*')
        .order('id', { ascending: true })
        .limit(1)
        .maybeSingle()
      if (fallback.data) row = fallback.data as SiteSettings
    }

    const next = toForm(mapDbSiteSettings(row))
    setForm(next)
    setBaseline(next)
    if (row) setRowId(row.id)
    setLoading(false)
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const setField = (key: TextFieldKey, value: string): void => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const restorePair = (arKey: OfficialTextKey, enKey: OfficialTextKey): void => {
    setForm((prev) => ({
      ...prev,
      [arKey]: OFFICIAL_TEXT[arKey],
      [enKey]: OFFICIAL_TEXT[enKey],
    }))
    onToast({ type: 'success', message: dict.restored })
  }

  const persistHeroUrl = async (url: string | null): Promise<string | null> => {
    const stamp = new Date().toISOString()
    const id = rowId === 1 || rowId === '1' ? 1 : rowId
    const payload = {
      hero_bg_url: url,
      hero_image_url: url,
      updated_at: stamp,
    }

    const { data: updated, error: updateError } = await supabase
      .from('site_settings')
      .update(payload)
      .eq('id', id)
      .select('hero_bg_url')
      .maybeSingle()

    if (updateError) {
      console.error('[hero] dbError update:', updateError)
      const { data: upserted, error: upsertError } = await supabase
        .from('site_settings')
        .upsert({ id, ...payload })
        .select('hero_bg_url')
        .single()

      if (upsertError) {
        console.error('[hero] dbError upsert:', upsertError)
        throw new Error(
          formatUploadError(
            'database',
            upsertError.message || 'Failed to save hero_bg_url (check RLS on site_settings)',
          ),
        )
      }

      return (upserted as { hero_bg_url?: string | null } | null)?.hero_bg_url?.trim() || null
    }

    if (!updated && url !== null) {
      const { data: upserted, error: upsertError } = await supabase
        .from('site_settings')
        .upsert({ id, ...payload })
        .select('hero_bg_url')
        .single()

      if (upsertError) {
        throw new Error(
          formatUploadError(
            'database',
            upsertError.message || 'Failed to save hero_bg_url (no site_settings row)',
          ),
        )
      }
      return (upserted as { hero_bg_url?: string | null } | null)?.hero_bg_url?.trim() || null
    }

    return (updated as { hero_bg_url?: string | null } | null)?.hero_bg_url?.trim() || null
  }

  const uploadHero = async (file: File): Promise<void> => {
    setHeroUploading(true)
    setPageError(null)
    try {
      const previous = form.hero_bg_url
      const { publicUrl } = await uploadImageToSupabase(file, 'hero')
      const stored = await persistHeroUrl(publicUrl)
      if (!stored || !stored.startsWith('https://')) {
        throw new Error(
          formatUploadError(
            'database',
            'site_settings.hero_bg_url was not confirmed by Supabase after save',
          ),
        )
      }
      // Only mutate UI after Supabase confirms the row
      setForm((prev) => ({ ...prev, hero_bg_url: stored }))
      setBaseline((prev) => ({ ...prev, hero_bg_url: stored }))
      if (previous && previous !== stored) {
        try {
          await deleteMediaByPublicUrl(previous)
        } catch {
          /* best-effort */
        }
      }
      onToast({ type: 'success', message: dict.saved })
      onSaved?.()
    } catch (err) {
      const message = err instanceof Error ? err.message : dict.error
      console.error('[hero] upload failed:', err)
      setPageError(message)
      onToast({ type: 'error', message })
    } finally {
      setHeroUploading(false)
      resetFileInput(heroInputRef.current)
    }
  }

  const handleUpload = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0]
    resetFileInput(event.currentTarget)
    if (file) void uploadHero(file)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault()
    setDragging(false)
    if (heroUploading) return
    const file = event.dataTransfer.files?.[0]
    if (file) void uploadHero(file)
  }

  const handleRemoveHero = async (): Promise<void> => {
    if (!form.hero_bg_url) return
    setHeroUploading(true)
    setPageError(null)
    try {
      const previous = form.hero_bg_url
      await persistHeroUrl(null)
      setForm((prev) => ({ ...prev, hero_bg_url: '' }))
      setBaseline((prev) => ({ ...prev, hero_bg_url: '' }))
      try {
        await deleteMediaByPublicUrl(previous)
      } catch {
        /* best-effort */
      }
      onToast({ type: 'success', message: dict.saved })
      onSaved?.()
    } catch (err) {
      const message = err instanceof Error ? err.message : dict.error
      setPageError(message)
      onToast({ type: 'error', message })
    } finally {
      setHeroUploading(false)
    }
  }

  const handleSave = async (event?: FormEvent): Promise<void> => {
    event?.preventDefault()
    setSaving(true)
    try {
      const payload = {
        hero_title_ar: form.hero_title_ar.trim() || null,
        hero_title_en: form.hero_title_en.trim() || null,
        hero_subtitle_ar: form.hero_subtitle_ar.trim() || null,
        hero_subtitle_en: form.hero_subtitle_en.trim() || null,
        main_heading_ar: form.main_heading_ar.trim() || null,
        main_heading_en: form.main_heading_en.trim() || null,
        complex_overview_ar: form.complex_overview_ar.trim() || null,
        complex_overview_en: form.complex_overview_en.trim() || null,
        facilities_heading_ar: form.facilities_heading_ar.trim() || null,
        facilities_heading_en: form.facilities_heading_en.trim() || null,
        facilities_intro_ar: form.facilities_intro_ar.trim() || null,
        facilities_intro_en: form.facilities_intro_en.trim() || null,
        about_ar: form.complex_overview_ar.trim() || null,
        about_en: form.complex_overview_en.trim() || null,
        vision_ar: form.facilities_heading_ar.trim() || null,
        vision_en: form.facilities_heading_en.trim() || null,
        mission_ar: form.facilities_intro_ar.trim() || null,
        mission_en: form.facilities_intro_en.trim() || null,
        hero_bg_url: form.hero_bg_url.trim() || null,
        hero_image_url: form.hero_bg_url.trim() || null,
        logo_url: form.logo_url.trim() || null,
        updated_at: new Date().toISOString(),
      }

      const normalizedId = rowId === 1 || rowId === '1' ? 1 : rowId
      let { error } = await supabase.from('site_settings').update(payload).eq('id', rowId)
      if (error) {
        const upsert = await supabase.from('site_settings').upsert({ id: normalizedId, ...payload })
        error = upsert.error
      }
      if (error) throw new Error(error.message)

      const { data: fresh, error: refetchError } = await supabase
        .from('site_settings')
        .select('*')
        .eq('id', normalizedId)
        .maybeSingle()
      if (refetchError) throw new Error(refetchError.message)

      const synced = toForm(mapDbSiteSettings((fresh as SiteSettings | null) ?? { id: normalizedId, ...payload }))
      setForm(synced)
      setBaseline(synced)
      onToast({ type: 'success', message: dict.saved })
      onSaved?.()
    } catch (err) {
      onToast({ type: 'error', message: err instanceof Error ? err.message : dict.error })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-40 items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-cyan border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="relative space-y-5 pb-28">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {dirty ? (
            <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-300">
              {dict.unsaved}
            </span>
          ) : null}
          <p className="text-sm text-[var(--text-muted)]">{dict.bilingualHint}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving || !dirty}
            onClick={() => void handleSave()}
            className="hidden min-h-[44px] items-center justify-center rounded-xl btn-primary px-5 text-sm font-bold disabled:opacity-50 lg:inline-flex"
          >
            {saving ? dict.saving : dict.save}
          </button>
        </div>
      </div>

      <UploadErrorAlert message={pageError} onDismiss={() => setPageError(null)} />

      <div className="space-y-5">
          <LogoManager
            dict={dict}
            rowId={rowId}
            logoUrl={form.logo_url}
            onLogoChange={(url) => {
              setForm((prev) => ({ ...prev, logo_url: url }))
              setBaseline((prev) => ({ ...prev, logo_url: url }))
            }}
            onToast={onToast}
            onSaved={onSaved}
          />

          <SectionCard title={`${dict.sectionHero} / Hero Background`}>
            <div className="mb-2 grid gap-4 lg:grid-cols-2">
              <div className="overflow-hidden rounded-xl border border-[var(--glass-border)] bg-[var(--bg-deep)]">
                {form.hero_bg_url ? (
                  <SafeImage
                    src={withCacheBust(form.hero_bg_url)}
                    alt={dict.heroPreview}
                    className="aspect-[16/9] w-full object-cover"
                    fallbackClassName="aspect-[16/9] w-full"
                  />
                ) : (
                  <div className="flex aspect-[16/9] items-center justify-center text-sm text-[var(--text-muted)]">
                    {dict.heroImage} (hero_bg_url)
                  </div>
                )}
              </div>
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`relative flex flex-col items-center justify-center gap-3 overflow-hidden rounded-xl border-2 border-dashed px-4 py-8 text-center ${
                  dragging ? 'border-cyan bg-cyan/10' : 'border-[var(--glass-border)]'
                }`}
              >
                <input
                  ref={heroInputRef}
                  id="hero-upload-input"
                  type="file"
                  accept="image/*"
                  className="absolute inset-0 z-20 h-full w-full cursor-pointer opacity-0"
                  disabled={heroUploading}
                  onChange={handleUpload}
                />
                <UploadCloud className="relative z-10 text-cyan" size={24} />
                <p className="relative z-10 text-sm text-[var(--text-secondary)]">{dict.dropHint}</p>
                <label
                  htmlFor="hero-upload-input"
                  className={`relative z-30 inline-flex min-h-[44px] items-center gap-2 rounded-xl btn-primary px-4 text-sm font-bold ${
                    heroUploading ? 'pointer-events-none opacity-70' : 'cursor-pointer'
                  }`}
                >
                  <ImagePlus size={15} />
                  {heroUploading ? dict.uploading : dict.upload}
                </label>
                {form.hero_bg_url ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      void handleRemoveHero()
                    }}
                    className="relative z-30 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-3 text-sm font-semibold text-red-400"
                  >
                    <Trash2 size={14} />
                    {dict.remove}
                  </button>
                ) : null}
              </div>
            </div>

            <div className="space-y-4">
              <BilingualField
                dict={dict}
                label="Hero Title"
                valueAr={form.hero_title_ar}
                valueEn={form.hero_title_en}
                onChangeAr={(v) => setField('hero_title_ar', v)}
                onChangeEn={(v) => setField('hero_title_en', v)}
                onRestore={() => restorePair('hero_title_ar', 'hero_title_en')}
              />
              <BilingualField
                dict={dict}
                label="Hero Subtitle"
                valueAr={form.hero_subtitle_ar}
                valueEn={form.hero_subtitle_en}
                onChangeAr={(v) => setField('hero_subtitle_ar', v)}
                onChangeEn={(v) => setField('hero_subtitle_en', v)}
                onRestore={() => restorePair('hero_subtitle_ar', 'hero_subtitle_en')}
                rows={4}
              />
            </div>
          </SectionCard>

          <SectionCard title={dict.sectionOverview}>
            <div className="space-y-4">
              <BilingualField
                dict={dict}
                label="Main Heading"
                valueAr={form.main_heading_ar}
                valueEn={form.main_heading_en}
                onChangeAr={(v) => setField('main_heading_ar', v)}
                onChangeEn={(v) => setField('main_heading_en', v)}
                onRestore={() => restorePair('main_heading_ar', 'main_heading_en')}
              />
              <BilingualField
                dict={dict}
                label="Complex Overview"
                valueAr={form.complex_overview_ar}
                valueEn={form.complex_overview_en}
                onChangeAr={(v) => setField('complex_overview_ar', v)}
                onChangeEn={(v) => setField('complex_overview_en', v)}
                onRestore={() => restorePair('complex_overview_ar', 'complex_overview_en')}
                rows={5}
              />
            </div>
          </SectionCard>

          <SectionCard title={dict.sectionFacilities}>
            <div className="space-y-4">
              <BilingualField
                dict={dict}
                label="Facilities Heading"
                valueAr={form.facilities_heading_ar}
                valueEn={form.facilities_heading_en}
                onChangeAr={(v) => setField('facilities_heading_ar', v)}
                onChangeEn={(v) => setField('facilities_heading_en', v)}
                onRestore={() => restorePair('facilities_heading_ar', 'facilities_heading_en')}
              />
              <BilingualField
                dict={dict}
                label="Facilities Intro"
                valueAr={form.facilities_intro_ar}
                valueEn={form.facilities_intro_en}
                onChangeAr={(v) => setField('facilities_intro_ar', v)}
                onChangeEn={(v) => setField('facilities_intro_en', v)}
                onRestore={() => restorePair('facilities_intro_ar', 'facilities_intro_en')}
                rows={4}
              />
            </div>
          </SectionCard>
      </div>

      {/* Mobile sticky save */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--glass-border)] bg-[var(--nav-bg)]/95 px-4 py-3 backdrop-blur-xl lg:hidden" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
        <button
          type="button"
          disabled={saving || !dirty}
          onClick={() => void handleSave()}
          className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl btn-primary text-base font-bold disabled:opacity-50"
        >
          {saving ? dict.saving : dict.save}
        </button>
      </div>
    </div>
  )
}

export default SiteSettingsTab
