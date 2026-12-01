import type { FC } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../context/SiteDataContext'
import { BRAND_NAME } from '../data/content'
import { withCacheBust } from '../utils/mediaUrl'
import SafeImage from './SafeImage'

interface BrandLogoProps {
  to?: string
  compact?: boolean
}

const BrandLogo: FC<BrandLogoProps> = ({ to = '/', compact = false }) => {
  const { settings } = useSite()
  const logoUrl = settings.logo_url?.trim() || null
  const src = logoUrl ? withCacheBust(logoUrl) : null

  return (
    <Link to={to} className="inline-flex min-w-0 items-center gap-2.5" aria-label={BRAND_NAME}>
      {src ? (
        <SafeImage
          src={src}
          alt=""
          className={`w-auto object-contain ${compact ? 'h-8' : 'h-9 sm:h-10'} max-w-[120px]`}
          fallbackClassName={`${compact ? 'h-8 w-8' : 'h-9 w-9'} rounded-xl`}
        />
      ) : (
        <span className="icon-badge inline-flex h-9 w-9 items-center justify-center rounded-xl text-sm font-extrabold">
          GC
        </span>
      )}
      <span
        className="truncate font-display text-sm font-bold tracking-wide text-[var(--text-primary)] sm:text-base"
        dir="ltr"
      >
        {BRAND_NAME}
      </span>
    </Link>
  )
}

export default BrandLogo
