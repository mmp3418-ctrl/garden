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
import UploadErrorAlert from '../components/UploadErrorAlert'
import type { AdminDictionary } from '../i18n'

interface Props {
  dict: AdminDictionary
  onToast: (toast: ToastState) => void
  onSaved?: () => void
}

type FormState = {
  about_title_ar: string
  about_title_en: string
  about_subtitle_ar: string
  about_subtitle_en: string
  about_text_ar: string
  about_text_en: string
  about_image_url: string
  vision_ar: string
  vision_en: string
  mission_ar: string
  mission_en: string
}

type TextFieldKey = Exclude<keyof FormState, 'about_image_url'>

function toForm(settings: SiteSettings): FormState {
  return {
    about_title_ar: settings.about_title_ar ?? '',
    about_title_en: settings.about_title_en ?? '',
    about_subtitle_ar: settings.about_subtitle_ar ?? '',
    about_subtitle_en: settings.about_subtitle_en ?? '',
    about_text_ar: settings.about_text_ar ?? '',
    about_text_en: settings.about_text_en ?? '',
    about_image_url: settings.about_image_url ?? '',
    vision_ar: settings.vision_ar ?? '',
    vision_en: settings.vision_en ?? '',
    mission_ar: settings.mission_ar ?? '',
    mission_en: settings.mission_en ?? '',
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

const AboutTab: FC<Props> = ({ dict, onToast, onSaved }) => {
  const [rowId, setRowId] = useState<string | number>('')
  const [form, setForm] = useState<FormState>(toForm(mapDbSiteSettings(null)))
  const [baseline, setBaseline] = useState<FormState>(toForm(mapDbSiteSettings(null)))
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [imageUploading, setImageUploading] = useState(false)
  const [pageError, setPageError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const imageInputRef = useRef<HTMLInputElement>(null)

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(baseline), [form, baseline])

  const load = async (): Promise<void> => {
    setLoading(true)
    const settingsRes = await supabase
      .from('site_settings')
      .select(
        'id, about_title_ar, about_title_en, about_subtitle_ar, about_subtitle_en, about_text_ar, about_text_en, about_image_url, vision_ar, vision_en, mission_ar, mission_en, updated_at',
      )
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (settingsRes.error) {
      onToast({ type: 'error', message: settingsRes.error.message || dict.error })
    }

    const row = (settingsRes.data as SiteSettings | null) ?? null
    const next = toForm(mapDbSiteSettings(row))
    setForm(next)
    setBaseline(next)
    if (row?.id != null) setRowId(row.id)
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

  const persistAboutImage = async (url: string | null): Promise<string | null> => {
    if (!rowId && rowId !== 0) {
      throw new Error(formatUploadError('database', 'Could not load site settings'))
    }
    const { data, error } = await supabase
      .from('site_settings')
      .update({ about_image_url: url, updated_at: new Date().toISOString() })
      .eq('id', rowId)
      .select('about_image_url')
      .maybeSingle()
    if (error) throw new Error(formatUploadError('database', error.message))
    return (data as { about_image_url?: string | null } | null)?.about_image_url?.trim() || null
  }

  const uploadAboutImage = async (file: File): Promise<void> => {
    setImageUploading(true)
    setPageError(null)
    try {
      const previous = form.about_image_url
      const { publicUrl } = await uploadImageToSupabase(file, 'about')
      const stored = await persistAboutImage(publicUrl)
      if (!stored || !stored.startsWith('https://')) {
        throw new Error(formatUploadError('database', 'About image was not saved. Please try again.'))
      }
      setForm((prev) => ({ ...prev, about_image_url: stored }))
      setBaseline((prev) => ({ ...prev, about_image_url: stored }))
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
      setPageError(message)
      onToast({ type: 'error', message })
    } finally {
      setImageUploading(false)
      resetFileInput(imageInputRef.current)
    }
  }

  const handleUpload = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0]
    resetFileInput(event.currentTarget)
    if (file) void uploadAboutImage(file)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault()
    setDragging(false)
    if (imageUploading) return
    const file = event.dataTransfer.files?.[0]
    if (file) void uploadAboutImage(file)
  }

  const handleRemoveImage = async (): Promise<void> => {
    if (!form.about_image_url) return
    setImageUploading(true)
    setPageError(null)
    try {
      const previous = form.about_image_url
      await persistAboutImage(null)
      setForm((prev) => ({ ...prev, about_image_url: '' }))
      setBaseline((prev) => ({ ...prev, about_image_url: '' }))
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
      setImageUploading(false)
    }
  }

  const handleSave = async (event?: FormEvent): Promise<void> => {
    event?.preventDefault()
    if (!rowId && rowId !== 0) {
      onToast({ type: 'error', message: dict.error })
      return
    }
    setSaving(true)
    try {
      const payload = {
        about_title_ar: form.about_title_ar.trim() || null,
        about_title_en: form.about_title_en.trim() || null,
        about_subtitle_ar: form.about_subtitle_ar.trim() || null,
        about_subtitle_en: form.about_subtitle_en.trim() || null,
        about_text_ar: form.about_text_ar.trim() || null,
        about_text_en: form.about_text_en.trim() || null,
        about_image_url: form.about_image_url.trim() || null,
        vision_ar: form.vision_ar.trim() || null,
        vision_en: form.vision_en.trim() || null,
        mission_ar: form.mission_ar.trim() || null,
        mission_en: form.mission_en.trim() || null,
        updated_at: new Date().toISOString(),
      }

      const { data: fresh, error } = await supabase
        .from('site_settings')
        .update(payload)
        .eq('id', rowId)
        .select('*')
        .maybeSingle()

      if (error) throw new Error(error.message)
      if (!fresh) throw new Error(dict.error)

      const synced = toForm(mapDbSiteSettings(fresh as SiteSettings))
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
        <button
          type="button"
          disabled={saving || !dirty}
          onClick={() => void handleSave()}
          className="hidden min-h-[44px] items-center justify-center rounded-xl btn-primary px-5 text-sm font-bold disabled:opacity-50 lg:inline-flex"
        >
          {saving ? dict.saving : dict.save}
        </button>
      </div>

      <UploadErrorAlert message={pageError} onDismiss={() => setPageError(null)} />

      <div className="space-y-5">
        <SectionCard title={dict.sectionOverview}>
          <div className="mb-4 grid gap-4 lg:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-[var(--glass-border)] bg-[var(--bg-deep)]">
              {form.about_image_url ? (
                <SafeImage
                  src={withCacheBust(form.about_image_url)}
                  alt={dict.aboutImage}
                  className="aspect-[16/9] w-full object-cover"
                  fallbackClassName="aspect-[16/9] w-full"
                />
              ) : (
                <div className="flex aspect-[16/9] items-center justify-center text-sm text-[var(--text-muted)]">
                  {dict.aboutImage}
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
                ref={imageInputRef}
                id="about-upload-input"
                type="file"
                accept="image/*"
                className="absolute inset-0 z-20 h-full w-full cursor-pointer opacity-0"
                disabled={imageUploading}
                onChange={handleUpload}
              />
              <UploadCloud className="relative z-10 text-cyan" size={24} />
              <p className="relative z-10 text-sm text-[var(--text-secondary)]">{dict.dropHint}</p>
              <label
                htmlFor="about-upload-input"
                className={`relative z-30 inline-flex min-h-[44px] items-center gap-2 rounded-xl btn-primary px-4 text-sm font-bold ${
                  imageUploading ? 'pointer-events-none opacity-70' : 'cursor-pointer'
                }`}
              >
                <ImagePlus size={15} />
                {imageUploading ? dict.uploading : dict.upload}
              </label>
              {form.about_image_url ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    void handleRemoveImage()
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
              label="العنوان / Title"
              valueAr={form.about_title_ar}
              valueEn={form.about_title_en}
              onChangeAr={(v) => setField('about_title_ar', v)}
              onChangeEn={(v) => setField('about_title_en', v)}
              onRestore={() => restorePair('about_title_ar', 'about_title_en')}
            />
            <BilingualField
              dict={dict}
              label="النص الفرعي / Subtitle"
              valueAr={form.about_subtitle_ar}
              valueEn={form.about_subtitle_en}
              onChangeAr={(v) => setField('about_subtitle_ar', v)}
              onChangeEn={(v) => setField('about_subtitle_en', v)}
              onRestore={() => restorePair('about_subtitle_ar', 'about_subtitle_en')}
            />
            <BilingualField
              dict={dict}
              label="النص / Body"
              valueAr={form.about_text_ar}
              valueEn={form.about_text_en}
              onChangeAr={(v) => setField('about_text_ar', v)}
              onChangeEn={(v) => setField('about_text_en', v)}
              onRestore={() => restorePair('about_text_ar', 'about_text_en')}
              rows={5}
            />
          </div>
        </SectionCard>

        <SectionCard title="الرؤية والرسالة / Vision & Mission">
          <div className="space-y-4">
            <BilingualField
              dict={dict}
              label="الرؤية / Vision"
              valueAr={form.vision_ar}
              valueEn={form.vision_en}
              onChangeAr={(v) => setField('vision_ar', v)}
              onChangeEn={(v) => setField('vision_en', v)}
              onRestore={() => restorePair('vision_ar', 'vision_en')}
              rows={4}
            />
            <BilingualField
              dict={dict}
              label="الرسالة / Mission"
              valueAr={form.mission_ar}
              valueEn={form.mission_en}
              onChangeAr={(v) => setField('mission_ar', v)}
              onChangeEn={(v) => setField('mission_en', v)}
              onRestore={() => restorePair('mission_ar', 'mission_en')}
              rows={4}
            />
          </div>
        </SectionCard>
      </div>

      <div
        className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--glass-border)] bg-[var(--nav-bg)]/95 px-4 py-3 backdrop-blur-xl lg:hidden"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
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

export default AboutTab
