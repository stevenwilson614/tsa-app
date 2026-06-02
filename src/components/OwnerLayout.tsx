import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Logo } from './Logo'
import { Icon, type IconName } from './Icon'

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/owner', label: 'Dashboard', icon: 'dashboard' },
  { to: '/owner/laporan', label: 'Laporan', icon: 'chart' },
  { to: '/owner/tim', label: 'Tim & Lomba', icon: 'trophy' },
  { to: '/owner/belajar', label: 'Materi (LMS)', icon: 'learn' },
  { to: '/owner/pengumuman', label: 'Pengumuman', icon: 'announce' },
  { to: '/owner/pengaturan', label: 'Pengaturan', icon: 'settings' },
]

export function OwnerLayout() {
  const { profile, logout } = useAuth()
  return (
    <div className="flex min-h-[100svh] bg-brand-bg">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-[100svh] w-60 shrink-0 flex-col border-r border-brand-border bg-brand-surface p-4 lg:flex">
        <div className="px-2 py-2">
          <Logo />
        </div>
        <nav className="mt-4 flex flex-1 flex-col gap-1">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/owner'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  isActive ? 'bg-brand-primary-tint text-brand-primary' : 'text-brand-muted hover:bg-brand-bg'
                }`
              }
            >
              <Icon name={n.icon} size={20} />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-brand-border pt-3">
          <div className="flex items-center justify-between px-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-brand-ink">{profile?.display_name}</p>
              <p className="text-xs text-brand-muted">Pemilik</p>
            </div>
            <button onClick={logout} className="grid h-9 w-9 place-items-center rounded-lg text-brand-muted hover:bg-brand-bg" aria-label="Keluar">
              <Icon name="logout" size={18} />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-brand-border bg-brand-surface/90 px-4 py-3 backdrop-blur lg:hidden">
          <Logo size="sm" />
          <button onClick={logout} className="grid h-9 w-9 place-items-center rounded-lg text-brand-muted hover:bg-brand-bg" aria-label="Keluar">
            <Icon name="logout" size={18} />
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-5 lg:px-8">
          <Outlet />
        </main>

        {/* Mobile bottom nav (scrolls horizontally if needed) */}
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-brand-border bg-brand-surface px-2 pb-[env(safe-area-inset-bottom)] shadow-nav lg:hidden">
          <div className="flex items-stretch justify-around overflow-x-auto">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === '/owner'}
                className={({ isActive }) =>
                  `flex min-w-[4rem] flex-col items-center gap-1 py-2 text-[11px] font-semibold transition ${
                    isActive ? 'text-brand-primary' : 'text-brand-muted'
                  }`
                }
              >
                <Icon name={n.icon} size={20} />
                {n.label.split(' ')[0]}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  )
}
