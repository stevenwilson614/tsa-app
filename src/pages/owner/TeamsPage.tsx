import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { soldInRange, soldOn } from '../../lib/selectors'
import { num, shortDate, todayJakarta } from '../../lib/format'
import type { Competition } from '../../lib/types'
import { Icon } from '../../components/Icon'
import { Badge, EmptyState, ProgressBar, Spinner } from '../../components/ui'

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10)
}

export function TeamsPage() {
  const { session } = useAuth()
  const { teams, outlets, reports, competitions, timMode, loading, refresh } = useData()
  const [range, setRange] = useState<'today' | 'week'>('today')
  const [togglingTim, setTogglingTim] = useState(false)
  const [timErr, setTimErr] = useState('')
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

  async function toggleTim() {
    setTogglingTim(true)
    setTimErr('')
    const { error } = await supabase.from('app_settings').upsert(
      { key: 'tim_mode', value: !timMode, updated_at: new Date().toISOString() },
      { onConflict: 'key' },
    )
    setTogglingTim(false)
    if (error) { setTimErr(error.message); return }
    await refresh()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-ink">Tim & Lomba</h1>
        <p className="mt-0.5 text-sm text-brand-muted">Bagi outlet ke tim dan pantau persaingan</p>
      </div>

      {/* Tim mode toggle */}
      <div className="card flex items-center gap-4 p-4">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${timMode ? 'bg-brand-success-tint text-brand-success' : 'bg-brand-bg text-brand-muted'}`}>
          <Icon name="power" size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-brand-ink">Mode Tim</p>
          <p className="text-xs text-brand-muted">{timMode ? 'Aktif — pekerja melihat tab Tim & lomba.' : 'Nonaktif — tab Tim disembunyikan dari pekerja.'}</p>
          {timErr && <p className="mt-1 text-xs font-medium text-brand-primary">{timErr}</p>}
        </div>
        <button
          onClick={toggleTim}
          disabled={togglingTim}
          role="switch"
          aria-checked={timMode}
          className={`relative h-7 w-12 shrink-0 rounded-full transition ${timMode ? 'bg-brand-success' : 'bg-brand-border'} disabled:opacity-50`}
        >
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${timMode ? 'left-6' : 'left-1'}`} />
        </button>
      </div>

      {/* Lomba */}
      <LombaSection competitions={competitions} userId={session?.user.id ?? null} onChanged={refresh} />

      {/* Team race */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wide text-brand-muted">Persaingan tim</h2>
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

function LombaSection({ competitions, userId, onChanged }: {
  competitions: Competition[]
  userId: string | null
  onChanged: () => Promise<void>
}) {
  const { teams, outlets, reports } = useData()
  const today = todayJakarta()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [start, setStart] = useState(today)
  const [end, setEnd] = useState(today)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function add() {
    if (!title.trim()) return
    setBusy(true); setErr('')
    const { error } = await supabase.from('competitions').insert({
      title: title.trim(), start_date: start, end_date: end, active: true, created_by: userId,
    })
    setBusy(false)
    if (error) { setErr(error.message); return }
    setTitle(''); setOpen(false)
    await onChanged()
  }

  async function toggle(c: Competition) {
    await supabase.from('competitions').update({ active: !c.active }).eq('id', c.id)
    await onChanged()
  }

  async function remove(c: Competition) {
    if (!window.confirm(`Hapus lomba "${c.title}"?`)) return
    await supabase.from('competitions').delete().eq('id', c.id)
    await onChanged()
  }

  function standings(c: Competition) {
    return teams
      .map((team) => {
        const members = outlets.filter((o) => o.team_id === team.id)
        const sold = members.reduce((s, o) => s + soldInRange(reports, o.id, c.start_date, c.end_date), 0)
        return { team, sold }
      })
      .sort((a, b) => b.sold - a.sold)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-brand-muted"><Icon name="trophy" size={16} /> Lomba</h2>
        <button onClick={() => setOpen((v) => !v)} className="btn-secondary text-sm"><Icon name="plus" size={16} /> Tambah lomba</button>
      </div>

      {open && (
        <div className="card space-y-3 p-4">
          <label className="block"><span className="label">Judul lomba</span><input value={title} onChange={(e) => setTitle(e.target.value)} className="input" placeholder="Contoh: Lomba Juni 2026" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="label">Mulai</span><input type="date" value={start} max={end} onChange={(e) => setStart(e.target.value)} className="input" /></label>
            <label className="block"><span className="label">Selesai</span><input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} className="input" /></label>
          </div>
          {err && <p className="text-sm font-medium text-brand-primary">{err}</p>}
          <button onClick={add} disabled={busy || !title.trim()} className="btn-primary w-full">{busy ? 'Menyimpan…' : 'Buat lomba'}</button>
        </div>
      )}

      {competitions.length === 0 ? (
        !open && <EmptyState icon="trophy" title="Belum ada lomba" hint="Buat lomba untuk memacu persaingan antar tim." />
      ) : (
        <div className="space-y-2">
          {competitions.map((c) => {
            const ranks = standings(c)
            const lmax = Math.max(1, ...ranks.map((r) => r.sold))
            const ended = c.end_date < today
            const ongoing = c.start_date <= today && today <= c.end_date
            return (
              <div key={c.id} className={`card p-4 ${c.active ? '' : 'opacity-60'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-extrabold text-brand-ink">{c.title}</p>
                      {ongoing && c.active && <Badge tone="success">Berlangsung</Badge>}
                      {ended && <Badge tone="neutral">Selesai</Badge>}
                      {!c.active && <Badge tone="neutral">Nonaktif</Badge>}
                    </div>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-brand-muted"><Icon name="calendar" size={13} />{shortDate(c.start_date)} – {shortDate(c.end_date)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button onClick={() => toggle(c)} className="grid h-8 w-8 place-items-center rounded-lg text-brand-muted hover:bg-brand-bg hover:text-brand-accent" aria-label={c.active ? 'Nonaktifkan' : 'Aktifkan'}>
                      <Icon name="power" size={16} />
                    </button>
                    <button onClick={() => remove(c)} className="grid h-8 w-8 place-items-center rounded-lg text-brand-muted hover:bg-brand-bg hover:text-brand-primary" aria-label="Hapus lomba">
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                </div>
                <div className="mt-3 space-y-2">
                  {ranks.map((r, i) => (
                    <div key={r.team.id}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="flex items-center gap-1.5 font-semibold text-brand-ink">
                          {ended && i === 0 && r.sold > 0 && <Icon name="trophy" size={14} className="text-brand-accent" />}
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.team.color }} />
                          {r.team.name}
                        </span>
                        <span className="tnum font-bold text-brand-ink">{num(r.sold)}</span>
                      </div>
                      <ProgressBar value={(r.sold / lmax) * 100} tone={i === 0 ? 'accent' : 'primary'} />
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
