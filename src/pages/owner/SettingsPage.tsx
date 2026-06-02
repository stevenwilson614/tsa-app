import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useData } from '../../context/DataContext'
import { Icon } from '../../components/Icon'
import { Spinner } from '../../components/ui'

export function SettingsPage() {
  const { outlets, teams, profiles, loading, refresh } = useData()
  const [savingId, setSavingId] = useState<string | null>(null)

  if (loading) return <Spinner />

  async function update(id: string, patch: Record<string, unknown>) {
    setSavingId(id)
    await supabase.from('outlets').update(patch).eq('id', id)
    await refresh()
    setSavingId(null)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-ink">Pengaturan</h1>
        <p className="mt-0.5 text-sm text-brand-muted">Kelola outlet, konversi papan, dan status</p>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-brand-muted">Outlet</h2>
        <div className="space-y-2">
          {outlets.map((o) => {
            const team = teams.find((t) => t.id === o.team_id)
            const worker = profiles.find((p) => p.outlet_id === o.id && p.role === 'worker')
            return (
              <div key={o.id} className="card flex flex-wrap items-center gap-4 p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-bg text-brand-muted"><Icon name="store" size={20} /></span>
                <div className="min-w-[8rem] flex-1">
                  <p className="font-bold text-brand-ink">{o.name}</p>
                  <p className="text-xs text-brand-muted">{team?.name ?? 'Tanpa tim'} · login: {worker ? 'aktif' : 'belum ada akun'}</p>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <span className="text-brand-muted">pcs / papan</span>
                  <input
                    type="number"
                    defaultValue={o.pcs_per_papan}
                    onBlur={(e) => { const v = Number(e.target.value); if (v && v !== o.pcs_per_papan) update(o.id, { pcs_per_papan: v }) }}
                    className="w-20 rounded-lg border border-brand-border px-2 py-1.5 text-right tnum font-semibold text-brand-ink outline-none focus:border-brand-primary"
                  />
                </label>
                <button
                  onClick={() => update(o.id, { active: !o.active })}
                  className={`rounded-lg px-3 py-1.5 text-sm font-bold transition ${o.active ? 'bg-brand-success-tint text-brand-success' : 'bg-brand-bg text-brand-muted'}`}
                >
                  {savingId === o.id ? '…' : o.active ? 'Aktif' : 'Nonaktif'}
                </button>
              </div>
            )
          })}
        </div>
      </div>

      <div className="card p-5">
        <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-brand-ink"><Icon name="users" size={18} /> Akun pekerja</h2>
        <p className="text-sm text-brand-muted">
          Setiap outlet punya satu akun masuk dengan nama outlet + PIN 4 digit. PIN diatur saat pembuatan akun.
          Untuk menambah atau mengganti PIN, jalankan skrip <code className="rounded bg-brand-bg px-1.5 py-0.5 text-xs">scripts/seed.mjs</code>.
        </p>
      </div>
    </div>
  )
}
