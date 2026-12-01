import { ImageOff } from 'lucide-react'
import { useState, type FC, type ImgHTMLAttributes } from 'react'
import { isUsableImageUrl } from '../lib/storage'

interface SafeImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null
  fallbackClassName?: string
}

/**
 * Renders remote Supabase (or any) image URLs with a clean fallback when empty/broken.
 */
const SafeImage: FC<SafeImageProps> = ({
  src,
  alt = '',
  className = '',
  fallbackClassName = '',
  onError,
  ...rest
}) => {
  const [failed, setFailed] = useState(false)
  const usable = isUsableImageUrl(src) && !failed

  if (!usable) {
    return (
      <div
        className={`flex items-center justify-center bg-[var(--bg-deep)] text-[var(--text-muted)] ${fallbackClassName || className}`}
        role="img"
        aria-label={alt || 'Image unavailable'}
      >
        <ImageOff size={22} className="opacity-60" />
      </div>
    )
  }

  return (
    <img
      {...rest}
      src={src!.trim()}
      alt={alt}
      className={className}
      loading={rest.loading ?? 'lazy'}
      referrerPolicy="no-referrer"
      onError={(event) => {
        setFailed(true)
        onError?.(event)
      }}
    />
  )
}

export default SafeImage
