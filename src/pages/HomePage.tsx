import { Building2, Camera } from 'lucide-react'
import type { FC } from 'react'
import FacilitiesGrid from '../components/FacilitiesGrid'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import SafeImage from '../components/SafeImage'
import { SiteDataProvider, useSite } from '../context/SiteDataContext'
import { useLanguage } from '../context/LanguageContext'
import { BRAND_NAME } from '../data/content'
import { useFavicon } from '../hooks/useFavicon'
import { pickLocale } from '../utils/locale'
import { withCacheBust } from '../utils/mediaUrl'

const HomeContent: FC = () => {
  const { language } = useLanguage()
  const { settings, services, gallery } = useSite()
  useFavicon(settings.logo_url)

  const heroTitle = pickLocale(language, settings.hero_title_ar, settings.hero_title_en)
  const heroSubtitle = pickLocale(language, settings.hero_subtitle_ar, settings.hero_subtitle_en)
  const aboutTitle = pickLocale(language, settings.about_title_ar, settings.about_title_en)
  const aboutText = pickLocale(language, settings.about_text_ar, settings.about_text_en)
  const heroImage = settings.hero_bg_url?.trim() || null
  const galleryItems = gallery.filter((item) => item.image_url?.trim())

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-page text-primary">
      <Navbar />
      <main>
        <section
          id="home"
          className="relative flex min-h-dvh items-end pb-16 pt-28 md:items-center md:pb-24"
        >
          <div className="absolute inset-0 bg-hero-gradient" />
          {heroImage ? (
            <SafeImage
              src={withCacheBust(heroImage)}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-45"
              fallbackClassName="absolute inset-0"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-b from-[#162819]/35 via-[#162819]/55 to-[#162819]/92" />
          <div className="relative container-site w-full">
            <p className="mb-3 font-display text-sm font-semibold text-sky" dir="ltr">
              {settings.site_name || BRAND_NAME}
            </p>
            <h1 className="max-w-4xl text-3xl font-extrabold text-white sm:text-5xl">{heroTitle}</h1>
            <p className="mt-5 max-w-2xl text-sm leading-8 text-white/85 sm:text-base">
              {heroSubtitle}
            </p>
          </div>
        </section>

        <section id="about" className="section-pad">
          <div className="container-site">
            <article className="glass-card mx-auto max-w-4xl rounded-2xl p-6 sm:p-8">
              <div className="icon-badge mb-4 inline-flex rounded-xl p-2.5">
                <Building2 size={18} />
              </div>
              <p className="mb-2 font-display text-sm font-semibold text-sky" dir="ltr">
                {settings.site_name || BRAND_NAME}
              </p>
              <h2 className="text-2xl font-extrabold sm:text-3xl">{aboutTitle}</h2>
              <p className="mt-4 text-sm leading-8 text-[var(--text-secondary)] sm:text-base">
                {aboutText}
              </p>
            </article>
          </div>
        </section>

        <FacilitiesGrid items={services} />

        <section id="gallery" className="section-pad">
          <div className="container-site">
            <div className="mb-8 flex items-center gap-3">
              <div className="icon-badge inline-flex rounded-xl p-2.5">
                <Camera size={18} />
              </div>
              <h2 className="text-2xl font-extrabold sm:text-3xl">Gallery</h2>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {galleryItems.map((item) => (
                <li key={item.id} className="overflow-hidden rounded-2xl">
                  <SafeImage
                    src={withCacheBust(item.image_url || '')}
                    alt={item.title || ''}
                    className="aspect-[4/3] w-full object-cover"
                    fallbackClassName="aspect-[4/3] w-full"
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}

const HomePage: FC = () => (
  <SiteDataProvider>
    <HomeContent />
  </SiteDataProvider>
)

export default HomePage
