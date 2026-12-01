import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState, type FC, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'
import type { ManagementContact } from '../../types'
import { AdminInput } from '../components/AdminField'
import type { ToastState } from '../components/AdminToast'
import type { AdminDictionary } from '../i18n'

interface Props {
  dict: AdminDictionary
  onToast: (toast: ToastState) => void
  onSaved?: () => void
}

type ContactForm = {
  id?: string
  label_ar: string
  label_en: string
  type: string
  value: string
  is_active: boolean
  sort_order: number
}

const CONTACT_TYPES = ['phone', 'whatsapp', 'email', 'address', 'map', 'social', 'other'] as const

const emptyForm = (sortOrder: number): ContactForm => ({
  label_ar: '',
  label_en: '',
  type: 'phone',
  value: '',
  is_active: true,
  sort_order: sortOrder,
})

/** Contact Channels → `public.management_contacts` */
const ContactTab: FC<Props> = ({ dict, onToast, onSaved }) => {
  const [items, setItems] = useState<ManagementContact[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [drawer, setDrawer] = useState<ContactForm | null>(null)

  const load = async (): Promise<void> => {
    setLoading(true)
    const { data, error } = await supabase
      .from('management_contacts')
      .select('id, label_ar, label_en, type, value, is_active, sort_order, created_at')
      .order('sort_order', { ascending: true })

    if (error) {
      onToast({ type: 'error', message: error.message || dict.error })
      setItems([])
    } else {
      setItems((data as ManagementContact[]) ?? [])
    }
    setLoading(false)
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const persist = async (form: ContactForm): Promise<void> => {
    if (!form.label_ar.trim() || !form.label_en.trim() || !form.value.trim()) {
      onToast({ type: 'error', message: dict.error })
      return
    }
    setSaving(true)
    try {
      const payload = {
        label_ar: form.label_ar.trim(),
        label_en: form.label_en.trim(),
        type: form.type.trim() || 'other',
        value: form.value.trim(),
        is_active: form.is_active,
        sort_order: Number(form.sort_order) || 0,
      }
      const result = form.id
        ? await supabase.from('management_contacts').update(payload).eq('id', form.id)
        : await supabase.from('management_contacts').insert(payload)
      if (result.error) throw new Error(result.error.message)
      setDrawer(null)
      onToast({ type: 'success', message: dict.saved })
      onSaved?.()
      await load()
    } catch (err) {
      onToast({ type: 'error', message: err instanceof Error ? err.message : dict.error })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string): Promise<void> => {
    if (!window.confirm(dict.confirmDelete)) return
    const { error } = await supabase.from('management_contacts').delete().eq('id', id)
    if (error) {
      onToast({ type: 'error', message: error.message || dict.error })
      return
    }
    onToast({ type: 'success', message: dict.saved })
    onSaved?.()
    await load()
  }

  if (loading) return <p className="text-sm text-[var(--text-muted)]">{dict.loading}</p>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">{dict.tabs.contact}</h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{items.length}</p>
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
          No contact channels yet
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.id} className="glass rounded-2xl p-4 sm:p-5">
              <p className="font-semibold" dir="rtl">
                {item.label_ar}
              </p>
              <p className="text-sm text-[var(--text-muted)]" dir="ltr">
                {item.label_en}
              </p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-sky">
                {item.type}
                {(item.is_active ?? true) ? '' : ' · غير نشط / Inactive'}
              </p>
              <p className="mt-1 text-sm break-all" dir="ltr">
                {item.value}
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setDrawer({
                      id: item.id,
                      label_ar: item.label_ar,
                      label_en: item.label_en,
                      type: item.type || 'phone',
                      value: item.value,
                      is_active: item.is_active ?? true,
                      sort_order: item.sort_order ?? 0,
                    })
                  }
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl border border-[var(--glass-border)] text-sm font-semibold"
                >
                  <Pencil size={14} />
                  {dict.edit}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id)}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-red-400/30 bg-red-500/10 px-3 text-red-300"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {drawer ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-4 sm:items-center">
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault()
              void persist(drawer)
            }}
            className="glass w-full max-w-lg rounded-3xl p-5 sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold">{drawer.id ? dict.edit : dict.add}</h3>
              <button
                type="button"
                onClick={() => setDrawer(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--glass-border)]"
              >
                <X size={16} />
              </button>
            </div>
            <div className="grid gap-4">
              <AdminInput
                label="التسمية / AR"
                value={drawer.label_ar}
                onChange={(e) => setDrawer({ ...drawer, label_ar: e.target.value })}
                dir="rtl"
                required
              />
              <AdminInput
                label="Label / EN"
                value={drawer.label_en}
                onChange={(e) => setDrawer({ ...drawer, label_en: e.target.value })}
                dir="ltr"
                required
              />
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
                  النوع / Type
                </span>
                <select
                  value={drawer.type}
                  onChange={(e) => setDrawer({ ...drawer, type: e.target.value })}
                  className="w-full min-h-11 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-3.5 text-sm outline-none"
                >
                  {CONTACT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type === 'phone'
                        ? 'هاتف / Phone'
                        : type === 'whatsapp'
                          ? 'واتساب / WhatsApp'
                          : type === 'email'
                            ? 'بريد / Email'
                            : type === 'address'
                              ? 'عنوان / Address'
                              : type === 'map'
                                ? 'خريطة / Map'
                                : type === 'social'
                                  ? 'تواصل اجتماعي / Social'
                                  : 'أخرى / Other'}
                    </option>
                  ))}
                </select>
              </label>
              <AdminInput
                label="القيمة / Value"
                value={drawer.value}
                onChange={(e) => setDrawer({ ...drawer, value: e.target.value })}
                dir="ltr"
                required
              />
              <label className="flex min-h-[44px] items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={drawer.is_active}
                  onChange={(e) => setDrawer({ ...drawer, is_active: e.target.checked })}
                />
                نشط / Active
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

export default ContactTab
