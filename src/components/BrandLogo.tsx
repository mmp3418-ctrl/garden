import type { FC } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../context/SiteDataContext'
import { BRAND_NAME } from '../data/content'
import { withCacheBust } from '../utils/mediaUrl'
import SafeImage from './SafeImage'

interface BrandLogoProps {
  /** Pass `null` to render a non-navigating mark (admin chrome). Defaults to public `/`. */
  to?: string | null
  compact?: boolean
}

const BrandLogo: FC<BrandLogoProps> = ({ to = '/site', compact = false }) => {
  const { settings } = useSite()
  const logoUrl = settings.logo_url?.trim() || null
  const src = logoUrl ? withCacheBust(logoUrl) : null

  const inner = (
    <>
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
    </>
  )

  if (!to) {
    return (
      <div className="inline-flex min-w-0 items-center gap-2.5" aria-label={BRAND_NAME}>
        {inner}
      </div>
    )
  }

  return (
    <Link to={to} className="inline-flex min-w-0 items-center gap-2.5" aria-label={BRAND_NAME}>
      {inner}
    </Link>
  )
}

export default BrandLogo
