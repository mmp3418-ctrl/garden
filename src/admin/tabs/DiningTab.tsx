import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Power,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type FC, type FormEvent } from 'react'
import SafeImage from '../../components/SafeImage'
import { deleteMediaByPublicUrl, resetFileInput, uploadImageToSupabase } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import type { DiningRow } from '../../types'
import { withCacheBust } from '../../utils/mediaUrl'
import { AdminInput, AdminTextarea } from '../components/AdminField'
import type { ToastState } from '../components/AdminToast'
import type { AdminDictionary } from '../i18n'

interface Props {
  dict: AdminDictionary
  onToast: (toast: ToastState) => void
  onChanged?: () => void
}

type ItemForm = {
  id?: string
  name_ar: string
  name_en: string
  description_ar: string
  description_en: string
  cuisine_ar: string
  cuisine_en: string
  hours_ar: string
  hours_en: string
  image_url: string
  is_active: boolean
  sort_order: number
}

const emptyForm = (sortOrder: number): ItemForm => ({
  name_ar: '',
  name_en: '',
  description_ar: '',
  description_en: '',
  cuisine_ar: '',
  cuisine_en: '',
  hours_ar: '',
  hours_en: '',
  image_url: '',
  is_active: true,
  sort_order: sortOrder,
})

const SELECT_FIELDS =
  'id, name_ar, name_en, description_ar, description_en, cuisine_ar, cuisine_en, hours_ar, hours_en, image_url, is_active, sort_order, created_at'

/** Dining → `public.dining` */
const DiningTab: FC<Props> = ({ dict, onToast, onChanged }) => {
  const [items, setItems] = useState<DiningRow[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [drawer, setDrawer] = useState<ItemForm | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const imageInputRef = useRef<HTMLInputElement>(null)

  const load = async (): Promise<void> => {
    setLoading(true)
    const { data, error } = await supabase
      .from('dining')
      .select(SELECT_FIELDS)
      .order('sort_order', { ascending: true })

    if (error) {
      onToast({ type: 'error', message: error.message || dict.error })
      setItems([])
    } else {
      setItems((data as DiningRow[]) ?? [])
    }
    setLoading(false)
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const uploadImage = async (file: File): Promise<void> => {
    if (!drawer) return
    setUploadingImage(true)
    try {
      const previous = drawer.image_url
      const { publicUrl } = await uploadImageToSupabase(file, 'dining')
      setDrawer({ ...drawer, image_url: publicUrl })
      if (previous && previous !== publicUrl) {
        try {
          await deleteMediaByPublicUrl(previous)
        } catch {
          /* best-effort */
        }
      }
    } catch (err) {
      onToast({ type: 'error', message: err instanceof Error ? err.message : dict.error })
    } finally {
      setUploadingImage(false)
      resetFileInput(imageInputRef.current)
    }
  }

  const persistForm = async (editing: ItemForm): Promise<void> => {
    if (!editing.name_ar.trim() || !editing.name_en.trim()) {
      onToast({ type: 'error', message: dict.error })
      return
    }
    setSaving(true)
    try {
      const payload = {
        name_ar: editing.name_ar.trim(),
        name_en: editing.name_en.trim(),
        description_ar: editing.description_ar.trim() || null,
        description_en: editing.description_en.trim() || null,
        cuisine_ar: editing.cuisine_ar.trim() || null,
        cuisine_en: editing.cuisine_en.trim() || null,
        hours_ar: editing.hours_ar.trim() || null,
        hours_en: editing.hours_en.trim() || null,
        image_url: editing.image_url.trim() || null,
        is_active: editing.is_active,
        sort_order: Number(editing.sort_order) || 0,
      }
      const result = editing.id
        ? await supabase.from('dining').update(payload).eq('id', editing.id)
        : await supabase.from('dining').insert(payload)
      if (result.error) throw new Error(result.error.message)
      setDrawer(null)
      onToast({ type: 'success', message: dict.saved })
      onChanged?.()
      await load()
    } catch (err) {
      onToast({ type: 'error', message: err instanceof Error ? err.message : dict.error })
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (item: DiningRow): Promise<void> => {
    const next = !(item.is_active ?? true)
    const { error } = await supabase.from('dining').update({ is_active: next }).eq('id', item.id)
    if (error) {
      onToast({ type: 'error', message: error.message || dict.error })
      return
    }
    onChanged?.()
    await load()
  }

  const handleDelete = async (id: string): Promise<void> => {
    if (!window.confirm(dict.confirmDelete)) return
    const { error } = await supabase.from('dining').delete().eq('id', id)
    if (error) {
      onToast({ type: 'error', message: error.message || dict.error })
      return
    }
    onToast({ type: 'success', message: dict.saved })
    onChanged?.()
    await load()
  }

  const swapOrder = async (index: number, direction: -1 | 1): Promise<void> => {
    const target = index + direction
    if (target < 0 || target >= items.length) return
    const a = items[index]
    const b = items[target]
    if (!a || !b) return
    const updates = await Promise.all([
      supabase.from('dining').update({ sort_order: b.sort_order }).eq('id', a.id),
      supabase.from('dining').update({ sort_order: a.sort_order }).eq('id', b.id),
    ])
    const failed = updates.find((res) => res.error)
    if (failed?.error) {
      onToast({ type: 'error', message: failed.error.message || dict.error })
      return
    }
    onChanged?.()
    await load()
  }

  if (loading) {
    return (
      <div className="flex min-h-40 items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-sky border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">{dict.tabs.dining}</h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {items.length} · {dict.bilingualHint}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setDrawer(
              emptyForm(items.reduce((max, item) => Math.max(max, item.sort_order ?? 0), 0) + 1),
            )
          }
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl btn-primary px-4 text-sm font-bold"
        >
          <Plus size={16} />
          {dict.add}
        </button>
      </div>

      {items.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
          {dict.noDining}
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => {
            const active = item.is_active ?? true
            return (
              <li key={item.id} className="glass flex flex-col rounded-2xl p-4 sm:p-5">
                <div className="mb-4 flex items-start gap-3">
                  {item.image_url ? (
                    <SafeImage
                      src={withCacheBust(item.image_url)}
                      alt=""
                      className="h-12 w-12 rounded-xl object-cover"
                      fallbackClassName="h-12 w-12 rounded-xl"
                    />
                  ) : (
                    <div
                      className="h-12 w-12 shrink-0 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-border)]/20"
                      aria-hidden
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-[var(--text-primary)]" dir="rtl">
                      {item.name_ar}
                    </p>
                    <p className="truncate text-sm text-[var(--text-muted)]" dir="ltr">
                      {item.name_en}
                    </p>
                    {item.cuisine_ar || item.cuisine_en ? (
                      <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                        <span dir="rtl">{item.cuisine_ar}</span>
                        {item.cuisine_ar && item.cuisine_en ? ' · ' : null}
                        <span dir="ltr">{item.cuisine_en}</span>
                      </p>
                    ) : null}
                    <p
                      className={`mt-1 text-xs font-semibold ${active ? 'text-sky' : 'text-red-300'}`}
                    >
                      {active ? dict.active : dict.inactive}
                    </p>
                  </div>
                </div>
                <div className="mt-auto flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleActive(item)}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl border border-[var(--glass-border)] text-xs font-semibold"
                  >
                    <Power size={14} />
                    {active ? 'Off' : 'On'}
                  </button>
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => void swapOrder(index, -1)}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[var(--glass-border)] px-3 disabled:opacity-40"
                    aria-label={dict.reorderUp}
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={index === items.length - 1}
                    onClick={() => void swapOrder(index, 1)}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[var(--glass-border)] px-3 disabled:opacity-40"
                    aria-label={dict.reorderDown}
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDrawer({
                        id: item.id,
                        name_ar: item.name_ar,
                        name_en: item.name_en,
                        description_ar: item.description_ar ?? '',
                        description_en: item.description_en ?? '',
                        cuisine_ar: item.cuisine_ar ?? '',
                        cuisine_en: item.cuisine_en ?? '',
                        hours_ar: item.hours_ar ?? '',
                        hours_en: item.hours_en ?? '',
                        image_url: item.image_url ?? '',
                        is_active: active,
                        sort_order: item.sort_order ?? index + 1,
                      })
                    }
                    className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[var(--glass-border)] px-3"
                    aria-label={dict.edit}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-red-400/30 bg-red-500/10 px-3 text-red-300"
                    aria-label={dict.delete}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {drawer ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-4 sm:items-center">
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault()
              void persistForm(drawer)
            }}
            className="glass max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-5 sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-base font-bold">{drawer.id ? dict.edit : dict.add}</h3>
              <button
                type="button"
                onClick={() => setDrawer(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--glass-border)]"
                aria-label={dict.cancel}
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4">
              <AdminInput
                label="الاسم / AR"
                value={drawer.name_ar}
                onChange={(e) => setDrawer({ ...drawer, name_ar: e.target.value })}
                dir="rtl"
                required
              />
              <AdminInput
                label="Name / EN"
                value={drawer.name_en}
                onChange={(e) => setDrawer({ ...drawer, name_en: e.target.value })}
                dir="ltr"
                required
              />
              <AdminTextarea
                label="الوصف / AR"
                value={drawer.description_ar}
                onChange={(e) => setDrawer({ ...drawer, description_ar: e.target.value })}
                dir="rtl"
                rows={3}
              />
              <AdminTextarea
                label="Description / EN"
                value={drawer.description_en}
                onChange={(e) => setDrawer({ ...drawer, description_en: e.target.value })}
                dir="ltr"
                rows={3}
              />
              <AdminInput
                label="المطبخ / AR"
                value={drawer.cuisine_ar}
                onChange={(e) => setDrawer({ ...drawer, cuisine_ar: e.target.value })}
                dir="rtl"
              />
              <AdminInput
                label="Cuisine / EN"
                value={drawer.cuisine_en}
                onChange={(e) => setDrawer({ ...drawer, cuisine_en: e.target.value })}
                dir="ltr"
              />
              <AdminInput
                label="ساعات العمل / AR"
                value={drawer.hours_ar}
                onChange={(e) => setDrawer({ ...drawer, hours_ar: e.target.value })}
                dir="rtl"
              />
              <AdminInput
                label="Hours / EN"
                value={drawer.hours_en}
                onChange={(e) => setDrawer({ ...drawer, hours_en: e.target.value })}
                dir="ltr"
              />
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
                  صورة المطعم / Dining Image
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  {drawer.image_url ? (
                    <SafeImage
                      src={withCacheBust(drawer.image_url)}
                      alt=""
                      className="h-16 w-16 rounded-xl object-cover"
                      fallbackClassName="h-16 w-16 rounded-xl"
                    />
                  ) : null}
                  <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl btn-primary px-4 text-sm font-bold">
                    {uploadingImage ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <ImagePlus size={16} />
                    )}
                    {uploadingImage ? dict.uploading : dict.upload}
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={uploadingImage}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        const file = e.target.files?.[0]
                        resetFileInput(e.currentTarget)
                        if (file) void uploadImage(file)
                      }}
                    />
                  </label>
                </div>
              </div>
              <label className="flex min-h-[44px] items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={drawer.is_active}
                  onChange={(e) => setDrawer({ ...drawer, is_active: e.target.checked })}
                />
                {dict.active}
              </label>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl btn-primary text-sm font-bold disabled:opacity-70"
            >
              {saving ? dict.saving : dict.save}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  )
}

export default DiningTab