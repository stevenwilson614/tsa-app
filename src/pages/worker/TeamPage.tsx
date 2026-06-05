import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { soldInRange, soldOn } from '../../lib/selectors'
import { num, shortDate, todayJakarta } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { Badge, EmptyState, ProgressBar, Spinner } from '../../components/ui'

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10)
}

export function TeamPage() {
  const { profile } = useAuth()
  const { teams, outlets, reports, competitions, timMode, loading } = useData()
  const [range, setRange] = useState<'today' | 'week'>('today')
  const today = todayJakarta()
  const from = addDays(today, -6)

  if (loading) return <Spinner />
  // Owner can switch the team/lomba feature off entirely for workers.
  if (!timMode) return <Navigate to="/lapor" replace />
  if (teams.length === 0) return <EmptyState icon="trophy" title="Belum ada tim" hint="Afyran belum membagi tim." />

  const activeLomba = competitions.filter((c) => c.active && c.start_date <= today && today <= c.end_date)

  const value = (outletId: string) => (range === 'today' ? soldOn(reports, outletId, today) : soldInRange(reports, outletId, from, today))

  const standings = teams
    .map((team) => {
      const members = outlets.filter((o) => o.team_id === team.id)
      const sold = members.reduce((s, o) => s + value(o.id), 0)
      return { team, members, sold }
    })
    .sort((a, b) => b.sold - a.sold)

  const max = Math.max(1, ...standings.map((s) => s.sold))
  const myOutlet = outlets.find((o) => o.id === profile?.outlet_id)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-brand-ink">Lomba Tim</h1>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-brand-bg p-1 text-xs font-bold">
          {(['today', 'week'] as const).map((r) => (
            <button key={r} onClick={() => setRange(r)} className={`rounded-md px-3 py-1.5 transition ${range === r ? 'bg-brand-surface text-brand-primary shadow-card' : 'text-brand-muted'}`}>
              {r === 'today' ? 'Hari ini' : '7 hari'}
            </button>
          ))}
        </div>
      </div>

      {activeLomba.map((c) => (
        <div key={c.id} className="rounded-2xl border border-brand-accent/30 bg-brand-accent-tint p-4">
          <div className="flex items-center gap-2 text-brand-accent">
            <Icon name="trophy" size={16} />
            <span className="text-xs font-bold uppercase tracking-wide">Lomba berlangsung</span>
          </div>
          <p className="mt-1 font-bold text-brand-ink">{c.title}</p>
          <p className="text-xs text-brand-ink/70">Sampai {shortDate(c.end_date)} · ayo kejar target tim kamu!</p>
        </div>
      ))}

      {standings.map((s, i) => {
        const mine = myOutlet?.team_id === s.team.id
        return (
          <div key={s.team.id} className={`card p-4 ${mine ? 'ring-2 ring-brand-primary' : ''}`}>
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {i === 0 && <Icon name="trophy" size={18} className="text-brand-accent" />}
                <span className="h-3 w-3 rounded-full" style={{ background: s.team.color }} />
                <span className="font-extrabold text-brand-ink">{s.team.name}</span>
                {mine && <Badge tone="primary">Tim kamu</Badge>}
              </div>
              <span className="text-lg font-extrabold tnum text-brand-ink">{num(s.sold)}</span>
            </div>
            <ProgressBar value={(s.sold / max) * 100} tone={i === 0 ? 'accent' : 'primary'} />
            <div className="mt-3 space-y-1.5">
              {s.members
                .map((o) => ({ o, v: value(o.id) }))
                .sort((a, b) => b.v - a.v)
                .map(({ o, v }) => (
                  <div key={o.id} className="flex items-center justify-between text-sm">
                    <span className={`truncate ${o.id === myOutlet?.id ? 'font-bold text-brand-primary' : 'text-brand-muted'}`}>{o.name}</span>
                    <span className="tnum font-semibold text-brand-ink">{num(v)} pcs</span>
                  </div>
                ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
