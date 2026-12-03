import {
  BedDouble,
  Briefcase,
  Building2,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react'
import { useCallback, useEffect, useState, type FC } from 'react'
import { useNavigate } from 'react-router-dom'
import LanguageToggle from '../components/LanguageToggle'
import SafeImage from '../components/SafeImage'
import ThemeToggle from '../components/ThemeToggle'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { BRAND_NAME } from '../data/content'
import { countGalleryItems } from '../lib/galleryApi'
import { supabase } from '../lib/supabase'
import { withCacheBust } from '../utils/mediaUrl'
import AdminLogin from './AdminLogin'
import AdminToast, { type ToastState } from './components/AdminToast'
import StatsCards from './components/StatsCards'
import { getAdminDict } from './i18n'
import AboutTab from './tabs/AboutTab'
import AccommodationsTab from './tabs/AccommodationsTab'
import ContactInboxTab from './tabs/ContactInboxTab'
import DiningTab from './tabs/DiningTab'
import FacilitiesTab from './tabs/FacilitiesTab'
import GalleryTab from './tabs/GalleryTab'
import HomeBrandingTab from './tabs/HomeBrandingTab'
import ServicesTab from './tabs/ServicesTab'

type TabId =
  | 'home'
  | 'about'
  | 'accommodation'
  | 'facilities'
  | 'services'
  | 'dining'
  | 'gallery'
  | 'contact'

const tabs: Array<{ id: TabId; icon: typeof Home }> = [
  { id: 'home', icon: Home },
  { id: 'about', icon: Building2 },
  { id: 'accommodation', icon: BedDouble },
  { id: 'facilities', icon: Sparkles },
  { id: 'services', icon: Briefcase },
  { id: 'dining', icon: UtensilsCrossed },
  { id: 'gallery', icon: ImageIcon },
  { id: 'contact', icon: MessageSquare },
]

const AdminDashboard: FC = () => {
  const { language } = useLanguage()
  const dict = getAdminDict(language)
  const { session, loading, signOut } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<TabId>('home')
  const [toast, setToast] = useState<ToastState>(null)
  const [facilities, setFacilities] = useState(0)
  const [servicesCount, setServicesCount] = useState(0)
  const [galleryCount, setGalleryCount] = useState(0)
  const [unread, setUnread] = useState(0)
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [logoBust, setLogoBust] = useState(() => Date.now())

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const refreshStats = useCallback(async () => {
    const [facilitiesRes, servicesRes, galleryCountRes, messagesRes, settingsRes] =
      await Promise.all([
        supabase.from('facilities').select('id', { count: 'exact', head: true }),
        supabase.from('services').select('id', { count: 'exact', head: true }),
        countGalleryItems().catch((err) => {
          console.error('[admin] gallery count failed:', err)
          return 0
        }),
        supabase
          .from('contact_messages')
          .select('id', { count: 'exact', head: true })
          .eq('is_read', false),
        supabase
          .from('site_settings')
          .select('updated_at, logo_url')
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ])

    setFacilities(facilitiesRes.count ?? 0)
    setServicesCount(servicesRes.count ?? 0)
    setGalleryCount(galleryCountRes)
    setUnread(messagesRes.count ?? 0)
    const row = settingsRes.data as { updated_at?: string; logo_url?: string | null } | null
    setLastUpdated(row?.updated_at ?? null)
    setLogoUrl(row?.logo_url?.trim() || null)
    setLogoBust(Date.now())
  }, [])

  useEffect(() => {
    if (!session) return
    void refreshStats()
  }, [session, refreshStats, activeTab])

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center overflow-x-hidden bg-page text-primary">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-cyan border-t-transparent" />
      </div>
    )
  }

  if (!session) {
    return (
      <div data-admin-shell="login" className="min-h-dvh">
        <AdminLogin />
      </div>
    )
  }

  const logoSrc = logoUrl ? withCacheBust(logoUrl, logoBust) : ''

  const brandBlock = (
    <div className="flex min-w-0 items-center gap-3">
      {logoSrc ? (
        <SafeImage
          key={logoSrc}
          src={logoSrc}
          alt=""
          className="h-9 w-auto max-w-[88px] object-contain"
          fallbackClassName="h-9 w-9 rounded-xl"
        />
      ) : (
        <div className="icon-badge inline-flex rounded-xl p-2.5">
          <LayoutDashboard size={18} />
        </div>
      )}
      <div className="min-w-0">
        <p className="truncate font-display text-sm font-semibold text-sky" dir="ltr">
          {BRAND_NAME}
        </p>
        <p className="truncate text-xs text-[var(--text-muted)] lg:text-white/70">
          {dict.dashboard} · {session.username}
        </p>
      </div>
    </div>
  )

  const tabButtons = (variant: 'sidebar' | 'scroll') =>
    tabs.map(({ id, icon: Icon }) => {
      const active = activeTab === id
      if (variant === 'sidebar') {
        return (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 text-start text-sm font-semibold transition ${
              active
                ? 'nav-active'
                : 'text-white/75 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Icon size={17} />
            <span className="truncate">{dict.tabs[id]}</span>
          </button>
        )
      }
      return (
        <button
          key={id}
          type="button"
          onClick={() => setActiveTab(id)}
          className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition ${
            active
              ? 'nav-active'
              : 'border border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--text-secondary)]'
          }`}
        >
          <Icon size={15} />
          {dict.tabs[id]}
        </button>
      )
    })

  return (
    <div
      data-admin-shell="dashboard"
      className="relative min-h-dvh overflow-x-hidden bg-page text-primary"
    >
      <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(47,82,52,0.35),transparent_48%),radial-gradient(ellipse_at_bottom_right,rgba(122,188,224,0.1),transparent_42%)]" />

      <header className="nav-shell sticky top-0 z-40 lg:hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          {brandBlock}
          <div className="flex shrink-0 items-center gap-1.5">
            <LanguageToggle />
            <ThemeToggle />
            <button
              type="button"
              onClick={() => {
                signOut()
                navigate('/', { replace: true })
              }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-red-400/30 bg-red-500/10 text-red-400"
              aria-label={dict.logout}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
        <div className="admin-tab-scroll flex gap-2 overflow-x-auto border-t border-[var(--nav-border)] px-4 py-2.5">
          {tabButtons('scroll')}
        </div>
      </header>

      <div className="lg:flex lg:min-h-dvh">
        <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 flex-col border-e border-white/10 bg-surface-green text-white lg:flex">
          <div className="border-b border-white/10 px-5 py-5">{brandBlock}</div>
          <nav className="flex flex-1 flex-col gap-1.5 overflow-y-auto px-3 py-4">
            {tabButtons('sidebar')}
          </nav>
          <div className="space-y-3 border-t border-white/10 px-4 py-4">
            <div className="flex items-center gap-2">
              <LanguageToggle />
              <ThemeToggle />
            </div>
            <button
              type="button"
              onClick={() => {
                signOut()
                navigate('/', { replace: true })
              }}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-red-300/40 bg-red-500/15 text-sm font-semibold text-red-200"
            >
              <LogOut size={15} />
              {dict.logout}
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-6xl space-y-6">
            <StatsCards
              dict={dict}
              facilities={facilities}
              services={servicesCount}
              gallery={galleryCount}
              unread={unread}
              lastUpdated={lastUpdated}
              language={language}
            />

            {activeTab === 'home' ? (
              <HomeBrandingTab dict={dict} onToast={setToast} onSaved={() => void refreshStats()} />
            ) : null}
            {activeTab === 'about' ? (
              <AboutTab dict={dict} onToast={setToast} onSaved={() => void refreshStats()} />
            ) : null}
            {activeTab === 'accommodation' ? (
              <AccommodationsTab
                dict={dict}
                onToast={setToast}
                onChanged={() => void refreshStats()}
              />
            ) : null}
            {activeTab === 'facilities' ? (
              <FacilitiesTab dict={dict} onToast={setToast} onChanged={() => void refreshStats()} />
            ) : null}
            {activeTab === 'services' ? (
              <ServicesTab dict={dict} onToast={setToast} onChanged={() => void refreshStats()} />
            ) : null}
            {activeTab === 'dining' ? (
              <DiningTab dict={dict} onToast={setToast} onChanged={() => void refreshStats()} />
            ) : null}
            {activeTab === 'gallery' ? (
              <GalleryTab dict={dict} onToast={setToast} onChanged={() => void refreshStats()} />
            ) : null}
            {activeTab === 'contact' ? (
              <ContactInboxTab
                dict={dict}
                onToast={setToast}
                onChanged={() => void refreshStats()}
              />
            ) : null}
          </div>
        </main>
      </div>

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}

export default AdminDashboard
