import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useData } from '../../context/DataContext'
import { soldInRange, soldOn } from '../../lib/selectors'
import { num, todayJakarta } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { ProgressBar, Spinner } from '../../components/ui'

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10)
}

export function TeamsPage() {
  const { teams, outlets, reports, loading, refresh } = useData()
  const [range, setRange] = useState<'today' | 'week'>('today')
  const today = todayJakarta()
  const from = addDays(today, -6)

  if (loading) return <Spinner />

  const value = (id: string) => (range === 'today' ? soldOn(reports, id, today) : soldInRange(reports, id, from, today))

  const standings = teams
    .map((team) => {
      const members = outlets.filter((o) => o.team_id === team.id)
      return { team, members, sold: members.reduce((s, o) => s + value(o.id), 0) }
    })
    .sort((a, b) => b.sold - a.sold)
  const max = Math.max(1, ...standings.map((s) => s.sold))

  async function assign(outletId: string, teamId: string) {
    await supabase.from('outlets').update({ team_id: teamId || null }).eq('id', outletId)
    await refresh()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-ink">Tim & Lomba</h1>
          <p className="mt-0.5 text-sm text-brand-muted">Bagi outlet ke tim dan pantau persaingan</p>
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-brand-bg p-1 text-xs font-bold">
          {(['today', 'week'] as const).map((r) => (
            <button key={r} onClick={() => setRange(r)} className={`rounded-md px-3 py-1.5 transition ${range === r ? 'bg-brand-surface text-brand-primary shadow-card' : 'text-brand-muted'}`}>
              {r === 'today' ? 'Hari ini' : '7 hari'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {standings.map((s, i) => (
          <div key={s.team.id} className="card p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-2 font-extrabold text-brand-ink">
                {i === 0 && <Icon name="trophy" size={18} className="text-brand-accent" />}
                <span className="h-3 w-3 rounded-full" style={{ background: s.team.color }} />
                {s.team.name}
              </span>
              <span className="text-lg font-extrabold tnum text-brand-ink">{num(s.sold)}</span>
            </div>
            <ProgressBar value={(s.sold / max) * 100} tone={i === 0 ? 'accent' : 'primary'} />
            <p className="mt-2 text-xs text-brand-muted">{s.members.length} outlet · {s.members.map((m) => m.name.replace('TSA ', '')).join(', ') || 'belum ada'}</p>
          </div>
        ))}
      </div>

      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-brand-muted">Atur tim per outlet</h2>
        <div className="card divide-y divide-brand-border">
          {outlets.map((o) => {
            const team = teams.find((t) => t.id === o.team_id)
            return (
              <div key={o.id} className="flex items-center gap-3 px-4 py-3">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: team?.color ?? '#ECE3D6' }} />
                <span className="flex-1 font-semibold text-brand-ink">{o.name}</span>
                <select
                  value={o.team_id ?? ''}
                  onChange={(e) => assign(o.id, e.target.value)}
                  className="rounded-lg border border-brand-border bg-white px-3 py-2 text-sm font-semibold text-brand-ink outline-none focus:border-brand-primary"
                >
                  <option value="">— Tanpa tim —</option>
                  {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
