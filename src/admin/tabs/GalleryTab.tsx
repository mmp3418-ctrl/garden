import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  ImagePlus,
  Loader2,
  Square,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FC } from 'react'
import SafeImage from '../../components/SafeImage'
import {
  countGalleryItems,
  deleteGalleryItem,
  fetchGalleryItems,
  insertGalleryItem,
  updateGallerySortOrders,
} from '../../lib/galleryApi'
import {
  deleteMediaByPublicUrl,
  formatUploadError,
  isImageFile,
  resetFileInput,
  uploadImageToSupabase,
} from '../../lib/storage'
import type { GalleryItem } from '../../types'
import { withCacheBust } from '../../utils/mediaUrl'
import type { ToastState } from '../components/AdminToast'
import UploadErrorAlert from '../components/UploadErrorAlert'
import type { AdminDictionary } from '../i18n'

interface Props {
  dict: AdminDictionary
  onToast: (toast: ToastState) => void
  onChanged?: () => void
}

const GalleryTab: FC<Props> = ({ dict, onToast, onChanged }) => {
  const [items, setItems] = useState<GalleryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<string | null>(null)
  const [pageError, setPageError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [lightbox, setLightbox] = useState<string | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const inputRef = useRef<HTMLInputElement>(null)

  const load = async (): Promise<void> => {
    setLoading(true)
    try {
      const rows = await fetchGalleryItems()
      setItems(rows)
      setPageError(null)
      setSelected(new Set())
    } catch (err) {
      const message = err instanceof Error ? err.message : dict.error
      console.error('[gallery] load failed:', err)
      setPageError(message)
      onToast({ type: 'error', message })
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!lightbox) return
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setLightbox(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox])

  const uploadFiles = async (files: FileList | File[]): Promise<void> => {
    const list = Array.from(files).filter(isImageFile)
    if (list.length === 0) {
      const message = formatUploadError(
        'storage',
        'No valid image files selected (PNG, JPG, WebP, GIF, SVG).',
      )
      setPageError(message)
      onToast({ type: 'error', message })
      return
    }

    setUploading(true)
    setPageError(null)
    setUploadProgress(`0 / ${list.length}`)

    const created: GalleryItem[] = []
    const failures: string[] = []

    try {
      const startOrder =
        items.reduce((max, item) => Math.max(max, item.sort_order ?? 0), 0) + 1

      for (let i = 0; i < list.length; i += 1) {
        const file = list[i]!
        setUploadProgress(`${i + 1} / ${list.length}`)
        try {
          let publicUrl = ''
          try {
            const uploaded = await uploadImageToSupabase(file, 'gallery')
            publicUrl = uploaded.publicUrl
            if (!publicUrl) {
              throw new Error(
                formatUploadError('storage', `No public URL returned for ${file.name}`),
              )
            }
          } catch (uploadErr) {
            console.error(`[gallery] uploadError on ${file.name}:`, uploadErr)
            throw uploadErr
          }

          try {
            const row = await insertGalleryItem(
              publicUrl,
              startOrder + i,
              'gallery',
              file.name.replace(/\.[^.]+$/, '').slice(0, 80) || 'Gallery',
            )
            created.push(row)
            setItems((prev) => [...prev, row])
          } catch (dbErr) {
            console.error(`[gallery] dbError on ${file.name}:`, dbErr)
            throw dbErr
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err)
          console.error(`[gallery] failed on ${file.name}:`, err)
          failures.push(`${file.name}: ${message}`)
        }
      }

      if (created.length > 0) {
        onToast({
          type: 'success',
          message:
            failures.length > 0
              ? `${dict.saved} (${created.length}/${list.length})`
              : dict.saved,
        })
        onChanged?.()
        await load()
        try {
          await countGalleryItems()
        } catch {
          /* counter refresh is handled by parent onChanged */
        }
      }

      if (failures.length > 0) {
        const message = failures.join(' · ')
        setPageError(message)
        onToast({ type: 'error', message })
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : dict.error
      console.error('[gallery] upload batch failed:', err)
      setPageError(message)
      onToast({ type: 'error', message })
    } finally {
      setUploading(false)
      setUploadProgress(null)
    }
  }

  const handleUpload = (event: ChangeEvent<HTMLInputElement>): void => {
    const files = event.target.files
    const list = files ? Array.from(files) : []
    resetFileInput(event.currentTarget)
    if (list.length) void uploadFiles(list)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault()
    event.stopPropagation()
    setDragging(false)
    if (uploading) return
    if (event.dataTransfer.files?.length) void uploadFiles(event.dataTransfer.files)
  }

  const openFilePicker = (): void => {
    if (uploading) return
    const input = inputRef.current
    if (!input) {
      const message = 'File input is not available. Refresh the page and try again.'
      setPageError(message)
      onToast({ type: 'error', message })
      return
    }
    resetFileInput(input)
    input.click()
  }

  const toggleSelect = (id: string): void => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAll = (): void => {
    if (selected.size === items.length) {
      setSelected(new Set())
      return
    }
    setSelected(new Set(items.map((item) => item.id)))
  }

  const deleteOne = async (item: GalleryItem): Promise<void> => {
    await deleteGalleryItem(item.id)
    if (item.image_url) {
      try {
        await deleteMediaByPublicUrl(item.image_url)
      } catch (err) {
        console.warn('[gallery] storage delete best-effort failed:', err)
      }
    }
  }

  const handleDelete = async (item: GalleryItem): Promise<void> => {
    if (!window.confirm(dict.confirmDelete)) return
    try {
      await deleteOne(item)
      onToast({ type: 'success', message: dict.saved })
      onChanged?.()
      await load()
    } catch (err) {
      const message = err instanceof Error ? err.message : dict.error
      console.error('[gallery] delete handler failed:', err)
      setPageError(message)
      onToast({ type: 'error', message })
    }
  }

  const handleBulkDelete = async (): Promise<void> => {
    if (selected.size === 0) return
    if (!window.confirm(dict.confirmDelete)) return
    try {
      const targets = items.filter((item) => selected.has(item.id))
      for (const item of targets) {
        await deleteOne(item)
      }
      onToast({ type: 'success', message: dict.saved })
      onChanged?.()
      await load()
    } catch (err) {
      const message = err instanceof Error ? err.message : dict.error
      console.error('[gallery] bulk delete failed:', err)
      setPageError(message)
      onToast({ type: 'error', message })
    }
  }

  const swapOrder = async (index: number, direction: -1 | 1): Promise<void> => {
    const target = index + direction
    if (target < 0 || target >= items.length) return
    const next = [...items]
    const [moved] = next.splice(index, 1)
    if (!moved) return
    next.splice(target, 0, moved)
    setItems(next)

    try {
      await updateGallerySortOrders(next)
      onChanged?.()
      await load()
    } catch (err) {
      const message = err instanceof Error ? err.message : dict.error
      setPageError(message)
      onToast({ type: 'error', message })
      await load()
    }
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
      <div
        role="button"
        tabIndex={0}
        onClick={openFilePicker}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            openFilePicker()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          e.stopPropagation()
          if (!uploading) setDragging(true)
        }}
        onDragEnter={(e) => {
          e.preventDefault()
          e.stopPropagation()
          if (!uploading) setDragging(true)
        }}
        onDragLeave={(e) => {
          e.preventDefault()
          setDragging(false)
        }}
        onDrop={handleDrop}
        className={`glass relative flex flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
          dragging ? 'border-sky bg-sky/10' : 'border-[var(--glass-border)]'
        } ${uploading ? 'pointer-events-none opacity-90' : 'cursor-pointer'}`}
      >
        <input
          ref={inputRef}
          id="gallery-upload-input"
          type="file"
          accept="image/*"
          multiple
          className="absolute inset-0 z-20 h-full w-full cursor-pointer opacity-0"
          disabled={uploading}
          onChange={handleUpload}
        />

        {uploading ? (
          <Loader2 className="relative z-10 animate-spin text-sky" size={28} />
        ) : (
          <UploadCloud className="relative z-10 text-sky" size={28} />
        )}
        <p className="relative z-10 text-sm text-[var(--text-secondary)]">
          {uploading
            ? `${dict.uploading}${uploadProgress ? ` (${uploadProgress})` : ''}`
            : dict.dropHint}
        </p>
        <label
          htmlFor="gallery-upload-input"
          onClick={(event) => event.stopPropagation()}
          className={`relative z-30 inline-flex min-h-[44px] items-center gap-2 rounded-xl btn-primary px-4 text-sm font-bold ${
            uploading ? 'pointer-events-none opacity-70' : 'cursor-pointer'
          }`}
        >
          {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
          {uploading ? dict.uploading : dict.upload}
        </label>
      </div>

      <UploadErrorAlert message={pageError} onDismiss={() => setPageError(null)} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--text-secondary)]">
          {items.length} {dict.stats.gallery}
          {selected.size > 0 ? ` · ${selected.size} ${dict.selected}` : ''}
        </p>
        <div className="flex flex-wrap gap-2">
          {items.length > 0 ? (
            <button
              type="button"
              disabled={uploading}
              onClick={toggleSelectAll}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--glass-border)] px-3 text-sm font-semibold disabled:opacity-50"
            >
              {selected.size === items.length ? <CheckSquare size={14} /> : <Square size={14} />}
              {dict.filterAll}
            </button>
          ) : null}
          {selected.size > 0 ? (
            <button
              type="button"
              disabled={uploading}
              onClick={() => void handleBulkDelete()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-3 text-sm font-semibold text-red-400 disabled:opacity-50"
            >
              <Trash2 size={14} />
              {dict.bulkDelete}
            </button>
          ) : null}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
          {dict.noGallery}
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item, index) => {
            const isSelected = selected.has(item.id)
            const src = item.image_url ? withCacheBust(item.image_url, item.id) : ''
            return (
              <li key={item.id}>
                <article
                  className={`glass overflow-hidden rounded-2xl ${isSelected ? 'ring-2 ring-sky' : ''}`}
                >
                  <div className="relative aspect-square bg-[var(--bg-deep)]">
                    <button
                      type="button"
                      className="absolute start-2 top-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-black/50 text-white"
                      onClick={() => toggleSelect(item.id)}
                      aria-label="Select"
                    >
                      {isSelected ? <CheckSquare size={16} /> : <Square size={16} />}
                    </button>
                    <button
                      type="button"
                      className="absolute end-2 top-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-black/50 text-red-300"
                      onClick={() => void handleDelete(item)}
                      aria-label={dict.delete}
                    >
                      <Trash2 size={15} />
                    </button>
                    <button
                      type="button"
                      className="block h-full w-full"
                      onClick={() => item.image_url && setLightbox(item.image_url)}
                    >
                      <SafeImage
                        src={src || null}
                        alt=""
                        className="h-full w-full object-cover"
                        fallbackClassName="h-full w-full"
                      />
                    </button>
                  </div>
                  <div className="flex gap-1 p-2">
                    <button
                      type="button"
                      disabled={index === 0 || uploading}
                      onClick={() => void swapOrder(index, -1)}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-lg border border-[var(--glass-border)] disabled:opacity-40"
                      aria-label={dict.reorderUp}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={index === items.length - 1 || uploading}
                      onClick={() => void swapOrder(index, 1)}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-lg border border-[var(--glass-border)] disabled:opacity-40"
                      aria-label={dict.reorderDown}
                    >
                      <ArrowDown size={14} />
                    </button>
                  </div>
                </article>
              </li>
            )
          })}
        </ul>
      )}

      {lightbox ? (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            className="absolute end-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white"
            aria-label="Close"
          >
            <X size={20} />
          </button>
          <SafeImage
            src={lightbox}
            alt=""
            className="max-h-[90vh] max-w-[min(96vw,1100px)] rounded-xl object-contain"
            fallbackClassName="h-40 w-40 rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      ) : null}
    </div>
  )
}

export default GalleryTab
