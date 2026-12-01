import { XCircle } from 'lucide-react'
import type { FC } from 'react'

/** Persistent red alert for Storage / Database / Config upload failures. */
const UploadErrorAlert: FC<{ message: string | null; onDismiss?: () => void }> = ({
  message,
  onDismiss,
}) => {
  if (!message) return null

  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-2xl border border-red-400/50 bg-red-500/15 px-4 py-3 text-sm text-red-200"
    >
      <XCircle className="mt-0.5 shrink-0 text-red-300" size={18} />
      <p className="min-w-0 flex-1 break-words leading-6">{message}</p>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 rounded-lg px-2 py-1 text-xs text-red-200/80 hover:bg-red-500/20"
          aria-label="Dismiss"
        >
          ✕
        </button>
      ) : null}
    </div>
  )
}

export default UploadErrorAlert
