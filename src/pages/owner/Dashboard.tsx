import { useData } from '../../context/DataContext'
import { outletStandings, teamStandings } from '../../lib/selectors'
import { num, papanLabel, pcsToPapan, timeAgo, todayJakarta, longDate } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { Badge, EmptyState, Spinner, StatCard } from '../../components/ui'

export function Dashboard() {
  const { outlets, reports, teams, loading } = useData()
  const today = todayJakarta()
  const standings = outletStandings(outlets, reports, today)
  const teamRanks = teamStandings(teams, outlets, reports, today)

  if (loading) return <Spinner label="Memuat dashboard…" />

  const totalSold = standings.reduce((s, x) => s + x.sold, 0)
  const totalRemaining = standings.reduce((s, x) => s + (x.latest?.sisa_total_pcs ?? 0), 0)
  const reported = standings.filter((s) => s.latest).length
  const top = standings[0]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-ink">Dashboard</h1>
        <p className="mt-0.5 text-sm text-brand-muted">{longDate(today)}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon="box" label="Terjual hari ini" value={num(totalSold)} sub="pcs" tone="primary" />
        <StatCard icon="store" label="Sisa stok" value={papanLabel(pcsToPapan(totalRemaining))} sub={`papan · ${num(totalRemaining)} pcs`} tone="accent" />
        <StatCard icon="report" label="Outlet melapor" value={`${reported}/${outlets.length}`} sub="sudah lapor hari ini" tone="success" />
        <StatCard icon="trophy" label="Outlet terbaik" value={top?.sold ? num(top.sold) : '-'} sub={top?.outlet.name ?? '-'} />
      </div>

      {/* Team race */}
      {teamRanks.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {teamRanks.map((t, i) => (
            <div key={t.team.id} className="card flex items-center gap-3 p-4">
              <span className="h-10 w-1.5 rounded-full" style={{ background: t.team.color }} />
              <div className="flex-1">
                <p className="font-bold text-brand-ink">{t.team.name}</p>
                <p className="text-xs text-brand-muted">{t.outletCount} outlet</p>
              </div>
              {i === 0 && <Icon name="trophy" size={18} className="text-brand-accent" />}
              <span className="text-xl font-extrabold tnum text-brand-ink">{num(t.sold)}</span>
            </div>
          ))}
        </div>
      )}

      {/* Live outlet table */}
      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-brand-muted">Penjualan langsung per outlet</h2>
        {standings.length === 0 ? (
          <EmptyState icon="live" title="Belum ada laporan hari ini" />
        ) : (
          <div className="card divide-y divide-brand-border overflow-hidden">
            {standings.map((s, i) => {
              const team = teams.find((t) => t.id === s.outlet.team_id)
              return (
                <div key={s.outlet.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-bg text-xs font-extrabold tnum text-brand-muted">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-brand-ink">{s.outlet.name}</p>
                    <p className="flex items-center gap-1.5 text-xs text-brand-muted">
                      {team && <span className="h-2 w-2 rounded-full" style={{ background: team.color }} />}
                      {s.latest ? timeAgo(s.latest.created_at) : <span className="text-brand-primary">belum lapor</span>}
                    </p>
                  </div>
                  <div className="hidden text-right sm:block">
                    <p className="text-xs text-brand-muted">sisa</p>
                    <p className="font-semibold tnum text-brand-ink">{s.latest ? `${papanLabel(s.latest.sisa_papan)} papan` : '-'}</p>
                  </div>
                  <div className="w-20 text-right">
                    <p className="text-lg font-extrabold tnum text-brand-ink">{num(s.sold)}</p>
                    <p className="text-xs text-brand-muted">pcs</p>
                  </div>
                  {!s.latest && <Badge tone="primary">·</Badge>}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
