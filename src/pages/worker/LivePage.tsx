import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { outletStandings } from '../../lib/selectors'
import { num, papanLabel, timeAgo, todayJakarta, longDate } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { Badge, EmptyState, Spinner } from '../../components/ui'

export function LivePage() {
  const { profile } = useAuth()
  const { outlets, reports, teams, announcements, loading } = useData()
  const today = todayJakarta()
  const standings = outletStandings(outlets, reports, today)
  const total = standings.reduce((s, x) => s + x.sold, 0)
  const ann = announcements[0]

  if (loading) return <Spinner label="Memuat data live…" />

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-brand-ink">Live Hari Ini</h1>
        <p className="mt-0.5 text-sm text-brand-muted">{longDate(today)}</p>
      </div>

      {ann && (
        <div className="rounded-2xl border border-brand-accent/30 bg-brand-accent-tint p-4">
          <div className="mb-1 flex items-center gap-2 text-brand-accent">
            <Icon name="announce" size={16} />
            <span className="text-xs font-bold uppercase tracking-wide">Pengumuman dari Afyran</span>
          </div>
          <p className="font-bold text-brand-ink">{ann.title}</p>
          <p className="mt-0.5 text-sm text-brand-ink/80">{ann.body}</p>
        </div>
      )}

      <div className="card flex items-center justify-between bg-brand-primary p-5 text-white">
        <div>
          <p className="text-sm font-medium text-white/80">Total terjual semua outlet</p>
          <p className="text-3xl font-extrabold tnum">{num(total)} <span className="text-lg font-bold">pcs</span></p>
        </div>
        <Icon name="fire" size={40} className="text-white/90" />
      </div>

      {standings.length === 0 ? (
        <EmptyState icon="live" title="Belum ada laporan" hint="Laporan dari outlet akan muncul di sini secara langsung." />
      ) : (
        <div className="space-y-2">
          {standings.map((s, i) => {
            const team = teams.find((t) => t.id === s.outlet.team_id)
            const mine = s.outlet.id === profile?.outlet_id
            return (
              <div key={s.outlet.id} className={`card flex items-center gap-3 p-4 ${mine ? 'ring-2 ring-brand-primary' : ''}`}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-bg text-sm font-extrabold tnum text-brand-muted">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-bold text-brand-ink">{s.outlet.name}</p>
                    {mine && <Badge tone="primary">Kamu</Badge>}
                  </div>
                  <p className="flex items-center gap-2 text-xs text-brand-muted">
                    {team && <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: team.color }} />{team.name}</span>}
                    {s.latest ? <span>· {timeAgo(s.latest.created_at)}</span> : <span>· belum lapor</span>}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-extrabold tnum text-brand-ink">{num(s.sold)}</p>
                  <p className="text-xs text-brand-muted">sisa {s.latest ? `${papanLabel(s.latest.sisa_papan)} papan` : '-'}</p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
