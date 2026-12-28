import { LogOut } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../store/auth'
import { LogoMark } from './Logo'
import { Container, cx, LanguageToggle } from './ui'

const links = [
  { to: '/admin/dashboard', key: 'home' },
  { to: '/admin/users', key: 'users' },
  { to: '/admin/listings', key: 'listings' },
  { to: '/admin/reports', key: 'reports' },
  { to: '/admin/dvld', key: 'dvld' },
  { to: '/admin/escrow', key: 'payments' },
]

/** The bar at the top of every admin page. It is rounded like the customer bar. On a phone the links scroll sideways. */
export function AdminLayout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { logout } = useAuth()
  return (
    <div className="min-h-dvh bg-offwhite pb-10">
      <header className="relative z-30 bg-night text-white lg:pointer-events-none lg:sticky lg:top-0 lg:bg-transparent lg:px-5 lg:pt-4 lg:pb-2">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3.5 lg:pointer-events-auto lg:grid lg:h-[68px] lg:grid-cols-[1fr_auto_1fr] lg:gap-4 lg:rounded-full lg:bg-[#262626] lg:py-0 lg:ps-7 lg:pe-4 lg:shadow-[0_6px_24px_rgb(0_0_0/0.18)]">
          <Link to="/admin/dashboard" className="flex items-center gap-2.5 justify-self-start">
            <LogoMark className="h-8" />
            <span className="text-[20px] font-extrabold">{t('brand')}</span>
          </Link>
          <nav className="no-scrollbar order-last -mx-5 flex w-[calc(100%+2.5rem)] overflow-x-auto px-3 lg:order-none lg:mx-0 lg:w-auto lg:px-0 xl:gap-2">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} className={({ isActive }) => cx('grid h-11 shrink-0 place-items-center rounded-full px-3.5 text-[14px] whitespace-nowrap xl:px-4', isActive ? 'bg-white font-bold text-ink' : 'hover:bg-white/10')}>
                {t(`admin.nav.${link.key}`)}
              </NavLink>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-2 justify-self-end">
            <span className="hidden rounded-full bg-[#3a3322] px-3 py-1.5 text-[13px] font-bold text-[#d4b97a] sm:block">{t('admin.badge')}</span>
            <LanguageToggle className="!h-11 !rounded-full !border-0 !bg-transparent !text-[14px] hover:!bg-white/10" />
            <button
              onClick={() => logout().then(() => navigate('/admin'))}
              aria-label={t('profile.logout')}
              title={t('profile.logout')}
              className="press grid size-11 place-items-center rounded-full hover:bg-white/10"
            >
              <LogOut size={20} className="rtl:-scale-x-100" aria-hidden />
            </button>
          </div>
        </div>
      </header>
      <div key={pathname} className="animate-page">
        <Outlet />
      </div>
    </div>
  )
}

/** The title and spacing that every admin page shares */
export function AdminPage({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <main>
      <Container className="space-y-5 pt-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[24px] font-extrabold lg:text-[28px]">{title}</h1>
          {right}
        </div>
        {children}
      </Container>
    </main>
  )
}

const pillTones = {
  gold: 'bg-gold-tint text-[#765b26]',
  green: 'bg-[#e4f4e9] text-[#17683a]',
  red: 'bg-[#fdeaea] text-[#b3261e]',
  blue: 'bg-[#e6f3fd] text-[#1d5f9e]',
  yellow: 'bg-[#fdf1d3] text-[#7a5200]',
}
export type PillTone = keyof typeof pillTones
export const toneClass = (tone: PillTone) => pillTones[tone]

export function Pill({ tone, children }: { tone: PillTone; children: ReactNode }) {
  return <span className={cx('inline-flex items-center rounded-[9px] px-3 py-1.5 text-[13px] font-bold whitespace-nowrap', pillTones[tone])}>{children}</span>
}

// Button and input styles used on several admin pages
export const adminInput = 'h-[50px] w-full rounded-[13px] border border-[#c4c4c4] bg-white px-4 text-[15px] outline-none transition placeholder:text-[#757575] focus:border-gold focus:shadow-[0_0_0_4px_rgb(200_169_107/0.15)]'
const button = 'press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[13px] px-5 text-[14px] font-bold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50'
export const adminButton = {
  black: `${button} bg-ink text-white`,
  green: `${button} bg-[#17683a] text-white`,
  red: `${button} bg-[#fdeaea] text-[#b3261e]`,
  soft: `${button} bg-gold-tint text-[#765b26]`,
  plain: `${button} border border-[#dcdcdc] bg-white text-[#333] hover:border-gold`,
}

/** A row in a waiting list. The gold border shows which one is open. */
export function PickButton({ on, disabled, onClick, className, children }: { on: boolean; disabled?: boolean; onClick: () => void; className?: string; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cx('press w-full rounded-[14px] border-2 p-3 text-start', on ? 'border-gold bg-[#fdf9ef]' : 'border-[#ececec] bg-white hover:border-gold/60', className)}>
      {children}
    </button>
  )
}

export function InfoRows({ rows }: { rows: { label: ReactNode; value: ReactNode }[] }) {
  return (
    <dl>
      {rows.map((row, i) => (
        <div key={i} className="flex items-center justify-between gap-4 border-t border-[#ececec] py-3 text-[14px] first:border-0">
          <dt className="text-[#5f5f5f]">{row.label}</dt>
          <dd className="font-bold">{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}
