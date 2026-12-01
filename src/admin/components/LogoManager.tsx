import { ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type FC } from 'react'
import SafeImage from '../../components/SafeImage'
import { BRAND_NAME } from '../../data/content'
import {
  deleteMediaByPublicUrl,
  formatUploadError,
  resetFileInput,
  uploadImageToSupabase,
} from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import { withCacheBust } from '../../utils/mediaUrl'
import type { AdminDictionary } from '../i18n'
import type { ToastState } from './AdminToast'
import UploadErrorAlert from './UploadErrorAlert'

interface LogoManagerProps {
  dict: AdminDictionary
  rowId: string | number
  logoUrl: string
  onLogoChange: (url: string) => void
  onToast: (toast: ToastState) => void
  onSaved?: () => void
}

async function persistLogoUrl(rowId: string | number, url: string | null): Promise<string | null> {
  const stamp = new Date().toISOString()
  const id = rowId === 1 || rowId === '1' ? 1 : rowId
  const payload = { logo_url: url, updated_at: stamp }

  const { data: updated, error: updateError } = await supabase
    .from('site_settings')
    .update(payload)
    .eq('id', id)
    .select('logo_url')
    .maybeSingle()

  if (updateError) {
    console.error('[logo] dbError update:', updateError)
    const { data: upserted, error: upsertError } = await supabase
      .from('site_settings')
      .upsert({ id, ...payload })
      .select('logo_url')
      .single()

    if (upsertError) {
      console.error('[logo] dbError upsert:', upsertError)
      throw new Error(
        formatUploadError(
          'database',
          upsertError.message || 'Failed to save logo_url (check RLS on site_settings)',
        ),
      )
    }

    return (upserted as { logo_url?: string | null } | null)?.logo_url?.trim() || null
  }

  if (!updated && url !== null) {
    const { data: upserted, error: upsertError } = await supabase
      .from('site_settings')
      .upsert({ id, ...payload })
      .select('logo_url')
      .single()

    if (upsertError) {
      throw new Error(
        formatUploadError(
          'database',
          upsertError.message || 'Failed to save logo_url (no site_settings row)',
        ),
      )
    }
    return (upserted as { logo_url?: string | null } | null)?.logo_url?.trim() || null
  }

  return (updated as { logo_url?: string | null } | null)?.logo_url?.trim() || null
}

const LogoManager: FC<LogoManagerProps> = ({
  dict,
  rowId,
  logoUrl,
  onLogoChange,
  onToast,
  onSaved,
}) => {
  const [logoUploading, setLogoUploading] = useState(false)
  const [pageError, setPageError] = useState<string | null>(null)
  const [bust, setBust] = useState(() => Date.now())
  const logoInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setBust(Date.now())
  }, [logoUrl])

  const previewSrc = logoUrl ? withCacheBust(logoUrl, bust) : ''

  const upload = async (file: File): Promise<void> => {
    setLogoUploading(true)
    setPageError(null)
    try {
      const previous = logoUrl
      const { publicUrl } = await uploadImageToSupabase(file, 'logos')
      const stored = await persistLogoUrl(rowId, publicUrl)
      if (!stored || !stored.startsWith('https://')) {
        throw new Error(
          formatUploadError(
            'database',
            'site_settings.logo_url was not confirmed by Supabase after save',
          ),
        )
      }
      // Only mutate UI after Supabase confirms the row
      onLogoChange(stored)
      setBust(Date.now())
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
      console.error('[logo] upload failed:', err)
      setPageError(message)
      onToast({ type: 'error', message })
    } finally {
      setLogoUploading(false)
      resetFileInput(logoInputRef.current)
    }
  }

  const handleFile = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0]
    resetFileInput(event.currentTarget)
    if (file) void upload(file)
  }

  const handleRemove = async (): Promise<void> => {
    if (!logoUrl) return
    if (!window.confirm(dict.confirmDelete)) return
    setLogoUploading(true)
    setPageError(null)
    try {
      const previous = logoUrl
      await persistLogoUrl(rowId, null)
      onLogoChange('')
      setBust(Date.now())
      try {
        await deleteMediaByPublicUrl(previous)
      } catch {
        /* best-effort */
      }
      onToast({ type: 'success', message: dict.saved })
      onSaved?.()
    } catch (err) {
      const message = err instanceof Error ? err.message : dict.error
      console.error('[logo] remove failed:', err)
      setPageError(message)
      onToast({ type: 'error', message })
    } finally {
      setLogoUploading(false)
    }
  }

  return (
    <section className="glass space-y-5 rounded-2xl p-5 sm:p-6">
      <div>
        <h3 className="text-base font-bold text-[var(--text-primary)]">{dict.websiteLogo}</h3>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{dict.logoHint}</p>
      </div>

      <UploadErrorAlert message={pageError} onDismiss={() => setPageError(null)} />

      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
        <div className="flex min-h-[5.5rem] w-full max-w-xs items-center gap-3 rounded-2xl border border-[var(--glass-border)] bg-navy px-4 py-3 sm:w-auto">
          {previewSrc ? (
            <SafeImage
              key={previewSrc}
              src={previewSrc}
              alt=""
              className="h-14 w-auto max-w-[160px] object-contain"
              fallbackClassName="h-14 w-14 rounded-xl"
            />
          ) : (
            <span className="icon-badge inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-base font-extrabold">
              GC
            </span>
          )}
          <span className="min-w-0 truncate font-display text-sm font-bold text-white" dir="ltr">
            {BRAND_NAME}
          </span>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <label
            htmlFor="logo-upload-input"
            className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl btn-primary px-5 text-sm font-bold ${
              logoUploading ? 'pointer-events-none opacity-70' : ''
            }`}
          >
            {logoUploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
            {logoUploading ? dict.logoUploading : dict.upload}
          </label>
          <input
            ref={logoInputRef}
            id="logo-upload-input"
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={logoUploading}
            onChange={handleFile}
          />
          {logoUrl ? (
            <button
              type="button"
              disabled={logoUploading}
              onClick={() => void handleRemove()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-5 text-sm font-semibold text-red-400 disabled:opacity-70"
            >
              <Trash2 size={15} />
              {dict.removeLogo}
            </button>
          ) : null}
        </div>
      </div>
    </section>
  )
}

export default LogoManager
