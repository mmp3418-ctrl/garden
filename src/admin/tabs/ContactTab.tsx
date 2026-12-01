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
  name_ar: string
  name_en: string
  role_ar: string
  role_en: string
  phone: string
  sort_order: number
}

const emptyForm = (sortOrder: number): ContactForm => ({
  name_ar: '',
  name_en: '',
  role_ar: '',
  role_en: '',
  phone: '',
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
      .select('*')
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
    if (!form.name_ar.trim() || !form.name_en.trim()) {
      onToast({ type: 'error', message: dict.error })
      return
    }
    setSaving(true)
    try {
      const payload = {
        name_ar: form.name_ar.trim(),
        name_en: form.name_en.trim(),
        role_ar: form.role_ar.trim() || null,
        role_en: form.role_en.trim() || null,
        phone: form.phone.trim() || null,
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
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {items.length} · public.management_contacts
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
          {dict.tabs.contact.includes('وسائل')
            ? 'لا توجد جهات اتصال بعد — أضف جهة من الإدارة'
            : 'No management contacts yet — add a contact'}
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.id} className="glass rounded-2xl p-4 sm:p-5">
              <p className="font-semibold" dir="rtl">
                {item.name_ar}
              </p>
              <p className="text-sm text-[var(--text-muted)]" dir="ltr">
                {item.name_en}
              </p>
              <p className="mt-2 text-sm text-sky">
                {(item.role_ar || item.role_en || '').trim() || '—'}
              </p>
              <p className="mt-1 text-sm" dir="ltr">
                {item.phone || '—'}
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setDrawer({
                      id: item.id,
                      name_ar: item.name_ar,
                      name_en: item.name_en,
                      role_ar: item.role_ar ?? '',
                      role_en: item.role_en ?? '',
                      phone: item.phone ?? '',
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
              <AdminInput
                label="المسمى / AR"
                value={drawer.role_ar}
                onChange={(e) => setDrawer({ ...drawer, role_ar: e.target.value })}
                dir="rtl"
              />
              <AdminInput
                label="Role / EN"
                value={drawer.role_en}
                onChange={(e) => setDrawer({ ...drawer, role_en: e.target.value })}
                dir="ltr"
              />
              <AdminInput
                label="Phone"
                value={drawer.phone}
                onChange={(e) => setDrawer({ ...drawer, phone: e.target.value })}
                dir="ltr"
              />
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
