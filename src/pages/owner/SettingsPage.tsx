import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useData } from '../../context/DataContext'
import type { Profile } from '../../lib/types'
import { Icon } from '../../components/Icon'
import { Modal, Spinner } from '../../components/ui'

function slugify(name: string): string {
  return name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

export function SettingsPage() {
  const { outlets, teams, profiles, loading, refresh } = useData()
  const [savingId, setSavingId] = useState<string | null>(null)

  const [outletName, setOutletName] = useState('')
  const [addingOutlet, setAddingOutlet] = useState(false)
  const [outletErr, setOutletErr] = useState('')

  const [workerName, setWorkerName] = useState('')
  const [workerOutlet, setWorkerOutlet] = useState('')
  const [addingWorker, setAddingWorker] = useState(false)
  const [workerErr, setWorkerErr] = useState('')
  const [newCode, setNewCode] = useState<{ name: string; code: string } | null>(null)
  const [selected, setSelected] = useState<Profile | null>(null)

  if (loading) return <Spinner />

  const workers = profiles
    .filter((p) => p.role === 'worker')
    .sort((a, b) => a.display_name.localeCompare(b.display_name))

  async function update(id: string, patch: Record<string, unknown>) {
    setSavingId(id)
    await supabase.from('outlets').update(patch).eq('id', id)
    await refresh()
    setSavingId(null)
  }

  async function addOutlet() {
    const name = outletName.trim()
    if (!name) return
    setAddingOutlet(true)
    setOutletErr('')
    const slug = slugify(name) || `outlet-${Date.now()}`
    const { error } = await supabase.from('outlets').insert({ name, slug, pcs_per_papan: 158, active: true })
    setAddingOutlet(false)
    if (error) {
      setOutletErr(error.message)
      return
    }
    setOutletName('')
    await refresh()
  }

  async function addWorker() {
    const name = workerName.trim()
    if (!name || !workerOutlet) return
    setAddingWorker(true)
    setWorkerErr('')
    const { data, error } = await supabase.rpc('admin_create_worker', { p_name: name, p_outlet_id: workerOutlet })
    setAddingWorker(false)
    if (error) {
      setWorkerErr(error.message)
      return
    }
    setNewCode({ name, code: data as string })
    setWorkerName('')
    setWorkerOutlet('')
    await refresh()
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-ink">Pengaturan</h1>
        <p className="mt-0.5 text-sm text-brand-muted">Kelola outlet, pekerja, dan konversi papan</p>
      </div>

      {/* Outlets */}
      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-brand-muted">Outlet</h2>
        <div className="space-y-2">
          {outlets.map((o) => {
            const team = teams.find((t) => t.id === o.team_id)
            const count = workers.filter((w) => w.outlet_id === o.id).length
            return (
              <div key={o.id} className="card flex flex-wrap items-center gap-4 p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-bg text-brand-muted"><Icon name="store" size={20} /></span>
                <div className="min-w-[8rem] flex-1">
                  <p className="font-bold text-brand-ink">{o.name}</p>
                  <p className="text-xs text-brand-muted">{team?.name ?? 'Tanpa tim'} · {count} pekerja</p>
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

        <div className="card mt-3 flex flex-wrap items-end gap-3 p-4">
          <label className="min-w-[12rem] flex-1 block">
            <span className="label">Tambah outlet baru</span>
            <input value={outletName} onChange={(e) => setOutletName(e.target.value)} className="input" placeholder="Contoh: TSA Cibubur" />
          </label>
          <button onClick={addOutlet} disabled={addingOutlet || !outletName.trim()} className="btn-primary">
            <Icon name="plus" size={16} /> {addingOutlet ? 'Menyimpan…' : 'Tambah'}
          </button>
          {outletErr && <p className="w-full text-sm font-medium text-brand-primary">{outletErr}</p>}
        </div>
      </div>

      {/* Workers */}
      <div>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-brand-muted"><Icon name="users" size={16} /> Pekerja</h2>
        <div className="space-y-2">
          {workers.length === 0 && <p className="text-sm text-brand-muted">Belum ada pekerja. Tambahkan di bawah.</p>}
          {workers.map((w) => {
            const o = outlets.find((x) => x.id === w.outlet_id)
            return (
              <button
                key={w.id}
                onClick={() => setSelected(w)}
                className="card flex w-full items-center gap-3 p-4 text-left transition hover:border-brand-primary"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-bg text-brand-muted"><Icon name="users" size={18} /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-brand-ink">{w.display_name}</p>
                  <p className="text-xs text-brand-muted">{o?.name ?? 'Tanpa outlet'}</p>
                </div>
                {w.access_code && (
                  <span className="tnum rounded-lg bg-brand-bg px-2.5 py-1 text-sm font-bold tracking-widest text-brand-muted">••••</span>
                )}
                <Icon name="chevronRight" size={18} className="text-brand-muted" />
              </button>
            )
          })}
        </div>

        <div className="card mt-3 space-y-3 p-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-[10rem] flex-1 block">
              <span className="label">Nama pekerja</span>
              <input value={workerName} onChange={(e) => setWorkerName(e.target.value)} className="input" placeholder="Contoh: Budi" />
            </label>
            <label className="min-w-[10rem] flex-1 block">
              <span className="label">Outlet</span>
              <select value={workerOutlet} onChange={(e) => setWorkerOutlet(e.target.value)} className="input">
                <option value="">Pilih outlet…</option>
                {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </label>
            <button onClick={addWorker} disabled={addingWorker || !workerName.trim() || !workerOutlet} className="btn-primary">
              <Icon name="plus" size={16} /> {addingWorker ? 'Membuat…' : 'Tambah pekerja'}
            </button>
          </div>
          <p className="text-xs text-brand-muted">Kode masuk 4 digit dibuat otomatis. Pekerja masuk lewat tab <b className="text-brand-ink">Pekerja → “Punya kode pribadi?”</b>.</p>
          {workerErr && <p className="text-sm font-medium text-brand-primary">{workerErr}</p>}
        </div>
      </div>

      <Modal open={!!newCode} onClose={() => setNewCode(null)} title="Pekerja ditambahkan">
        {newCode && (
          <div className="space-y-4 text-center">
            <p className="text-sm text-brand-muted">Kode masuk untuk <b className="text-brand-ink">{newCode.name}</b>:</p>
            <p className="tnum text-5xl font-extrabold tracking-[0.3em] text-brand-primary">{newCode.code}</p>
            <p className="mx-auto max-w-xs text-sm text-brand-muted">Berikan kode ini ke pekerja. Mereka masuk lewat <b className="text-brand-ink">Pekerja → “Punya kode pribadi?”</b> lalu memasukkan kode.</p>
            <button onClick={() => setNewCode(null)} className="btn-primary w-full">Selesai</button>
          </div>
        )}
      </Modal>

      <WorkerModal worker={selected} onClose={() => setSelected(null)} onSaved={refresh} />
    </div>
  )
}

function WorkerModal({ worker, onClose, onSaved }: {
  worker: Profile | null
  onClose: () => void
  onSaved: () => Promise<void>
}) {
  const { outlets } = useData()
  const [outletId, setOutletId] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [saved, setSaved] = useState(false)

  // Re-seed the outlet selector each time a different worker is opened.
  const key = worker?.id ?? ''
  const [seededKey, setSeededKey] = useState('')
  if (worker && key !== seededKey) {
    setSeededKey(key)
    setOutletId(worker.outlet_id ?? '')
    setErr(''); setSaved(false)
  }

  if (!worker) return null
  const dirty = outletId !== (worker.outlet_id ?? '')

  async function move() {
    if (!worker || !outletId) return
    setBusy(true); setErr(''); setSaved(false)
    const { error } = await supabase.rpc('admin_update_worker', { p_worker_id: worker.id, p_outlet_id: outletId })
    setBusy(false)
    if (error) { setErr(error.message); return }
    setSaved(true)
    await onSaved()
  }

  return (
    <Modal open={!!worker} onClose={onClose} title={worker.display_name}>
      <div className="space-y-5">
        <div className="rounded-2xl bg-brand-bg p-4 text-center">
          <p className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wide text-brand-muted">
            <Icon name="key" size={14} /> Kode masuk
          </p>
          {worker.access_code
            ? <p className="tnum mt-1 text-4xl font-extrabold tracking-[0.3em] text-brand-primary">{worker.access_code}</p>
            : <p className="mt-2 text-sm text-brand-muted">Kode tidak tersedia. Jalankan migrasi 0002 untuk menyimpan kode pekerja.</p>}
          <p className="mt-2 text-xs text-brand-muted">Pekerja masuk lewat <b className="text-brand-ink">Pekerja → “Punya kode pribadi?”</b></p>
        </div>

        <label className="block">
          <span className="label">Pindahkan ke outlet</span>
          <select value={outletId} onChange={(e) => { setOutletId(e.target.value); setSaved(false) }} className="input">
            <option value="">Pilih outlet…</option>
            {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </label>

        {err && <p className="text-sm font-medium text-brand-primary">{err}</p>}
        {saved && !dirty && <p className="flex items-center gap-1.5 text-sm font-medium text-brand-success"><Icon name="check" size={16} /> Lokasi diperbarui.</p>}

        <button onClick={move} disabled={busy || !outletId || !dirty} className="btn-primary w-full">
          <Icon name="store" size={16} /> {busy ? 'Menyimpan…' : 'Simpan lokasi'}
        </button>
      </div>
    </Modal>
  )
}
