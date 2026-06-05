import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { Logo } from './Logo'
import { Icon, type IconName } from './Icon'

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/lapor', label: 'Lapor', icon: 'report' },
  { to: '/live', label: 'Live', icon: 'live' },
  { to: '/tim', label: 'Tim', icon: 'trophy' },
  { to: '/belajar', label: 'Belajar', icon: 'learn' },
]

export function WorkerLayout() {
  const { profile, logout } = useAuth()
  const { timMode } = useData()
  // The team/lomba tab only shows when the owner has switched on Mode Tim.
  const tabs = timMode ? TABS : TABS.filter((t) => t.to !== '/tim')
  return (
    <div className="mx-auto flex min-h-[100svh] max-w-md flex-col bg-brand-bg">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-brand-border bg-brand-surface/90 px-4 py-3 backdrop-blur">
        <Logo size="sm" />
        <div className="flex items-center gap-3">
          <span className="max-w-[9rem] truncate text-sm font-semibold text-brand-ink">{profile?.display_name}</span>
          <button onClick={logout} className="grid h-9 w-9 place-items-center rounded-lg text-brand-muted hover:bg-brand-bg" aria-label="Keluar">
            <Icon name="logout" size={18} />
          </button>
        </div>
      </header>

      <main className="flex-1 px-4 pb-28 pt-4">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-brand-border bg-brand-surface px-2 pb-[env(safe-area-inset-bottom)] shadow-nav">
        <div className="flex items-stretch justify-around">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-semibold transition ${
                  isActive ? 'text-brand-primary' : 'text-brand-muted'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon name={t.icon} size={22} className={isActive ? 'scale-105' : ''} />
                  {t.label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
