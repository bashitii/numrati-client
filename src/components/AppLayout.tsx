import { Bell, Heart, Home, MessageCircle, Plus, Search, Sparkles, User } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { LogoMark } from './Logo'
import { useAuth } from '../store/auth'
import { Button, cx, LanguageToggle } from './ui'

const tabs: { to: string; icon: LucideIcon; key: string }[] = [
  { to: '/home', icon: Home, key: 'home' },
  { to: '/search', icon: Search, key: 'search' },
  { to: '/assistant', icon: Sparkles, key: 'assistant' },
  { to: '/favorites', icon: Heart, key: 'favorites' },
  { to: '/profile', icon: User, key: 'profile' },
]

// Matches the design: only these screens carry the bottom tab bar on phones.
const withBottomNav = ['/home', '/search', '/favorites', '/profile']

/** A rounded grey bar that floats over the page and stays at the top while scrolling */
function TopNav() {
  const { t } = useTranslation()
  const { stats } = useAuth()
  return (
    <header className="pointer-events-none sticky top-0 z-30 hidden px-5 pt-4 pb-2 lg:block">
      <div className="pointer-events-auto mx-auto grid h-[68px] max-w-[1200px] grid-cols-[1fr_auto_1fr] items-center gap-4 rounded-full bg-[#262626] ps-7 pe-3 shadow-[0_6px_24px_rgb(0_0_0/0.18)]">
        <Link to="/home" className="press group flex items-center gap-2.5 justify-self-start text-white">
          <LogoMark className="h-9 transition duration-500 group-hover:rotate-[-8deg] group-hover:scale-110" />
          <span className="text-[20px] font-bold">{t('brand')}</span>
        </Link>
        <nav className="flex items-center gap-1 xl:gap-3">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                cx(
                  'grid h-11 place-items-center rounded-full px-3.5 text-[15px] whitespace-nowrap transition-colors xl:px-5',
                  isActive ? 'bg-white font-bold text-ink' : 'text-white hover:bg-white/10',
                )
              }
            >
              {t(`nav.${tab.key}`)}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-0.5 justify-self-end xl:gap-2">
          <Link to="/chats" aria-label={t('nav.chats')} className="press grid size-11 place-items-center rounded-full text-white hover:bg-white/10">
            <MessageCircle size={20} aria-hidden />
          </Link>
          <Link to="/notifications" aria-label={t('nav.notifications')} className="press relative grid size-11 place-items-center rounded-full text-white hover:bg-white/10">
            <Bell size={20} aria-hidden />
            {Boolean(stats?.unreadNotifications) && <span className="absolute top-[11px] right-[12px] size-2.5 rounded-full bg-danger ring-2 ring-[#262626]" />}
          </Link>
          <LanguageToggle className="!h-11 !rounded-full !border-0 !bg-transparent !text-[14px] hover:!bg-white/10" />
          <Button to="/seller/new" className="ms-2 !min-h-[46px] !w-auto !rounded-full !px-6 !text-[14px] whitespace-nowrap">
            <Plus size={16} strokeWidth={2.6} aria-hidden /> {t('nav.sell')}
          </Button>
        </div>
      </div>
    </header>
  )
}

function BottomNav() {
  const { t } = useTranslation()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid h-[76px] grid-cols-5 border-t border-line/70 bg-white/90 px-2 pt-1.5 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      {tabs.map((tab) => {
        // Sanadak gets a raised gold button in the middle, like a familiar "main action" tab
        if (tab.key === 'assistant') {
          return (
            <NavLink key={tab.to} to={tab.to} aria-label={t(`nav.${tab.key}`)} className="press flex flex-col items-center gap-1 text-[11px] font-bold text-gold">
              <span className="animate-glow -mt-6 grid size-[54px] place-items-center rounded-full bg-gradient-to-br from-gold-light to-gold text-ink shadow-l3 ring-4 ring-white">
                <Sparkles size={24} strokeWidth={2.2} aria-hidden />
              </span>
              <span>{t(`nav.${tab.key}`)}</span>
            </NavLink>
          )
        }
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) => cx('press flex flex-col items-center justify-start gap-1 py-1 text-[11px]', isActive ? 'font-bold text-gold' : 'text-muted')}
          >
            {({ isActive }) => (
              <>
                <span className={cx('relative grid h-8 w-14 place-items-center rounded-full transition-colors duration-300', isActive && 'bg-gold/12')}>
                  {/* key forces the bounce to replay each time the tab becomes active */}
                  <tab.icon
                    key={String(isActive)}
                    size={22}
                    strokeWidth={isActive ? 2.4 : 1.8}
                    fill={isActive && tab.key === 'favorites' ? 'currentColor' : 'none'}
                    className={cx(isActive && 'animate-pop')}
                    aria-hidden
                  />
                </span>
                <span>{t(`nav.${tab.key}`)}</span>
              </>
            )}
          </NavLink>
        )
      })}
    </nav>
  )
}

export function AppLayout() {
  const { pathname } = useLocation()
  const showBottom = withBottomNav.includes(pathname)
  // Sanadak and an open chat fill the whole screen, so they get no extra space at the bottom
  const fullScreen = pathname === '/assistant' || pathname.startsWith('/chats/')
  return (
    <div className={cx('min-h-dvh bg-offwhite', !fullScreen && 'lg:pb-10', showBottom && 'pb-[92px]')}>
      <TopNav />
      {/* Keyed by path so every screen change plays a soft entrance */}
      <div key={pathname} className="animate-page">
        <Outlet />
      </div>
      {showBottom && <BottomNav />}
    </div>
  )
}
