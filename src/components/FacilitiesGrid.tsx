import type { FC } from 'react'
import { useLanguage } from '../context/LanguageContext'
import type { ServiceRow } from '../types'
import { pickLocale } from '../utils/locale'
import ServiceIcon from './ServiceIcon'

interface FacilitiesGridProps {
  items: Array<
    Pick<
      ServiceRow,
      'id' | 'title_ar' | 'title_en' | 'description_ar' | 'description_en' | 'icon_name' | 'category'
    >
  >
  heading?: string
  intro?: string
  compact?: boolean
}

function isFacilityRow(row: FacilitiesGridProps['items'][number]): boolean {
  const value = (row.category ?? '').trim().toLowerCase()
  return value === 'recreation' || value === '' || value === 'null'
}

const FacilitiesGrid: FC<FacilitiesGridProps> = ({
  items,
  heading,
  intro,
  compact = false,
}) => {
  const { language } = useLanguage()
  const facilities = items.filter(isFacilityRow)

  if (facilities.length === 0) return null

  return (
    <section id="services" className={compact ? 'space-y-4' : 'section-pad'}>
      <div className={compact ? '' : 'container-site'}>
        {(heading || intro) && (
          <div className={`mx-auto max-w-3xl text-center ${compact ? 'mb-4' : 'mb-10'}`}>
            {heading ? (
              <h2 className={`font-extrabold text-[var(--text-primary)] ${compact ? 'text-lg' : 'text-2xl sm:text-3xl'}`}>
                {heading}
              </h2>
            ) : null}
            {intro ? (
              <p className="mt-3 text-sm leading-7 text-[var(--text-secondary)] sm:text-base">
                {intro}
              </p>
            ) : null}
          </div>
        )}

        <ul
          className={`grid gap-3 ${
            compact
              ? 'grid-cols-2 sm:grid-cols-3'
              : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
          }`}
        >
          {facilities.map((item) => {
            const title = pickLocale(language, item.title_ar, item.title_en)
            const description = pickLocale(
              language,
              item.description_ar ?? '',
              item.description_en ?? '',
            )
            return (
              <li
                key={item.id}
                className="glass-card group flex flex-col items-center rounded-2xl p-4 text-center sm:p-5"
              >
                <div className="icon-badge mb-3 inline-flex rounded-2xl p-3 transition group-hover:scale-105">
                  <ServiceIcon
                    name={item.icon_name}
                    className={compact ? 'h-5 w-5' : 'h-6 w-6'}
                  />
                </div>
                <h3 className="text-sm font-bold leading-5 text-[var(--text-primary)] sm:text-base">
                  {title}
                </h3>
                {!compact && description ? (
                  <p className="mt-2 line-clamp-3 text-xs leading-5 text-[var(--text-secondary)] sm:text-sm sm:leading-6">
                    {description}
                  </p>
                ) : null}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

export default FacilitiesGrid
